import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

const tempDbPath = path.join(os.tmpdir(), `astrivo-nova-test-${Date.now()}.db`);
process.env.SQLITE_DB_PATH = tempDbPath;

const { resetDbClientForTests, queryAll } = require("../server/database.js");
const { ensureSchema, resetSchemaCacheForTests } = require("../server/migrations.js");
const authHandler = require("../server/authHandler.js");
const adminHandler = require("../server/adminHandler.js");
const novaHandler = require("../server/novaHandler.js");
const { chunkDocumentPages, retrieveRelevantContext, validateDocumentPayload } = require("../server/nova/documents.js");
const { extractActionsFromResponse, sanitizeStreamDelta } = require("../server/nova/tools.js");
const { computeStudentAcademicSnapshot } = require("../server/nova/vtuMath.js");
const { buildProviderChain } = require("../server/nova/config.js");
const { executeNovaChain } = require("../server/nova/adapters.js");
const { wrapPcmAsWav } = require("../server/nova/tts.js");

function makeCookieJar() {
  const map = new Map();
  return {
    ingest(setCookieHeader) {
      if (!setCookieHeader) return;
      const list = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
      for (const raw of list) {
        const pair = raw.split(";")[0];
        const eq = pair.indexOf("=");
        if (eq > 0) {
          const k = pair.slice(0, eq).trim();
          const v = pair.slice(eq + 1).trim();
          if (!v || raw.includes("Max-Age=0")) map.delete(k);
          else map.set(k, v);
        }
      }
    },
    header() {
      return [...map.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
    },
    get(name) {
      const val = map.get(name);
      return val ? decodeURIComponent(val) : "";
    },
  };
}

async function invoke(handler, { method = "GET", url, body = null, jar = null, csrf = "" }, deps) {
  const headers = { "x-forwarded-for": "127.0.0.1" };
  if (jar && jar.header()) headers.cookie = jar.header();
  if (csrf) headers["x-csrf-token"] = csrf;
  const req = { method, url, body, headers, query: {}, on() {} };
  let statusCode = 200;
  let payload = null;
  const resHeaders = {};
  const chunks = [];
  const res = {
    statusCode: 200,
    writableEnded: false,
    setHeader(k, v) { resHeaders[k.toLowerCase()] = v; },
    getHeader(k) { return resHeaders[k.toLowerCase()]; },
    status(c) { statusCode = c; res.statusCode = c; return res; },
    json(obj) { payload = obj; res.writableEnded = true; return res; },
    send(raw) { payload = raw; res.writableEnded = true; return res; },
    write(chunk) { chunks.push(chunk); },
    end() { res.writableEnded = true; },
  };
  await handler(req, res, deps);
  if (jar) jar.ingest(resHeaders["set-cookie"]);
  return { status: statusCode, data: payload, headers: resHeaders, sseText: chunks.join("") };
}

test.before(async () => {
  resetDbClientForTests();
  resetSchemaCacheForTests();
  await ensureSchema();
});

test.after(() => {
  resetDbClientForTests();
  for (const suffix of ["", "-shm", "-wal"]) {
    try { fs.unlinkSync(tempDbPath + suffix); } catch {}
  }
});

test("NOVA provider architecture: missing keys -> clear 503, primary 429/401 -> fallback succeeds, timeout/all-fail clean error", async () => {
  const savedGemini = process.env.GEMINI_API_KEY;
  const savedOr = process.env.OPENROUTER_API_KEY;
  delete process.env.GEMINI_API_KEY;
  delete process.env.OPENROUTER_API_KEY;
  delete process.env.OPENAI_API_KEY;
  delete process.env.GROQ_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.XAI_API_KEY;

  await assert.rejects(
    () => executeNovaChain({ messages: [{ role: "user", content: "Hi" }] }),
    (err) => err.code === "NO_AI_PROVIDER_CONFIGURED" && err.status === 503
  );

  // Configure primary (Gemini, including mixed-case env key) + fallback (OpenRouter)
  process.env.Gemini_API_Key = "test-gem-key";
  process.env.OPENROUTER_API_KEY = "test-or-key";
  const chain = buildProviderChain();
  assert.equal(chain[0].id, "gemini");
  assert.equal(chain[1].id, "openrouter");

  // Simulate primary rate limit (429) -> fallback (OpenRouter) responds properly
  let calls = [];
  const res = await executeNovaChain(
    {
      systemInstruction: "You are NOVA.",
      messages: [{ role: "user", content: "Explain binary search with complexity." }],
      maxOutputTokens: 2048,
      stream: false,
    },
    {
      fetchImpl: async (url) => {
        calls.push(url);
        if (url.includes("generativelanguage.googleapis.com")) {
          return {
            ok: false,
            status: 429,
            json: async () => ({ error: { message: "Quota exceeded" } }),
          };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({
            choices: [
              {
                message: {
                  content: "Binary search halves a sorted array on each comparison, achieving O(log n) worst-case time.",
                },
              },
            ],
          }),
        };
      },
    }
  );
  assert.equal(res.provider, "openrouter");
  assert.ok(res.text.includes("O(log n)"));
  assert.equal(calls.length, 2);

  // Simulate both providers failing -> rejects cleanly (no fake AI answer)
  await assert.rejects(
    () =>
      executeNovaChain(
        { messages: [{ role: "user", content: "Hello" }] },
        {
          fetchImpl: async () => ({
            ok: false,
            status: 502,
            json: async () => ({ error: { message: "Upstream unavailable" } }),
          }),
        }
      ),
    (err) => err.status === 502 && err.code === "PROVIDER_ERROR"
  );

  delete process.env.Gemini_API_Key;
  if (savedGemini !== undefined) process.env.GEMINI_API_KEY = savedGemini;
  else delete process.env.GEMINI_API_KEY;
  if (savedOr !== undefined) process.env.OPENROUTER_API_KEY = savedOr;
  else delete process.env.OPENROUTER_API_KEY;
});

test("Document validation, multi-page chunking, page-cited retrieval, tools parser, and VTU snapshot math", () => {
  // Validation edge cases
  assert.equal(validateDocumentPayload({ fileName: "hack.exe", fileSize: 100, text: "abc" }).ok, false);
  assert.equal(validateDocumentPayload({ fileName: "empty.pdf", fileSize: 0, text: "" }).ok, false);
  assert.equal(validateDocumentPayload({ fileName: "huge.pdf", fileSize: 25 * 1024 * 1024, text: "hello" }).ok, false);

  const filler = "Operating systems scheduling virtual memory paging demand allocation deadlock detection algorithms and throughput analysis. ".repeat(11);
  const pages = Array.from({ length: 8 }, (_, i) => ({
    page: i + 1,
    text: `Page ${i + 1} content. ${
      i === 6
        ? "Dijkstra shortest path algorithm uses a min-priority queue to relax weighted edges across a graph. " + filler
        : filler
    }`,
  }));

  const valid = validateDocumentPayload({ fileName: "Algorithms_Notes.pdf", mimeType: "application/pdf", fileSize: 4096, pageCount: 8, pages });
  assert.equal(valid.ok, true);

  const chunks = chunkDocumentPages(valid.pages);
  assert.ok(chunks.length >= 3);

  const targeted = retrieveRelevantContext(
    [{ id: "d1", file_name: "Algorithms_Notes.pdf", chunks_json: JSON.stringify(chunks) }],
    "Explain Dijkstra on page 7",
    2
  );
  assert.ok(targeted[0].text.includes("Dijkstra"));
  assert.ok(targeted[0].text.includes("[Page 7]"));

  const globalHits = retrieveRelevantContext(
    [{ id: "d1", file_name: "Algorithms_Notes.pdf", chunks_json: JSON.stringify(chunks) }],
    "Summarize the entire PDF across all chapters",
    4
  );
  assert.ok(globalHits.length >= 1);

  // Tool action parsing & stream delta sanitization (including JARVIS website controls & invalid route filtering)
  const rawModelOut = `Here is a concise revision plan for Deadlocks.\n\n<nova_actions>\n[{"type":"save_flashcards","label":"Save 2 Flashcards","payload":{"deckTitle":"OS Deadlocks","cards":[{"front":"Deadlock","back":"Permanent blocking of processes waiting cyclically."}]}},{"type":"create_tasks","label":"Add Task","payload":{"tasks":[{"subject":"OS","title":"Review Coffman conditions","due":"2026-12-10","hours":1.5,"difficulty":3}]}},{"type":"navigate_page","label":"Open Notes","payload":{"route":"/notes"}},{"type":"navigate_page","label":"Bad Route","payload":{"route":"https://evil.test"}},{"type":"toggle_ambience","label":"Rain","payload":{"channel":"rain","volume":60}}]\n</nova_actions>`;
  assert.equal(sanitizeStreamDelta(rawModelOut), "Here is a concise revision plan for Deadlocks.");
  const { cleanText, actions } = extractActionsFromResponse(rawModelOut);
  assert.equal(cleanText, "Here is a concise revision plan for Deadlocks.");
  assert.equal(actions.length, 4);
  assert.equal(actions[0].type, "save_flashcards");
  assert.equal(actions[1].type, "create_tasks");
  assert.equal(actions[2].type, "navigate_page");
  assert.equal(actions[2].payload.route, "/notes");
  assert.equal(actions[3].type, "toggle_ambience");

  // Deterministic VTU calculation
  const vtu = computeStudentAcademicSnapshot({
    vtu_scheme: "2022",
    vtu_subjects: [
      { id: "1", semester: 1, code: "22MAT11", name: "Math", credits: 4, grade: "O" },
      { id: "2", semester: 1, code: "22PHY12", name: "Physics", credits: 4, grade: "A" },
    ],
  });
  assert.equal(vtu.headlineCgpa, 9);
  assert.equal(vtu.percentage, 90);
});

test("End-to-end NOVA authenticated endpoints, user isolation, conversations, SSE streaming & tool execution", async () => {
  const jarA = makeCookieJar();
  const jarB = makeCookieJar();

  // Unauthenticated access blocked
  const anonStatus = await invoke(novaHandler, { method: "GET", url: "/api/nova/status" });
  assert.equal(anonStatus.status, 401);
  const anonAdminNova = await invoke(adminHandler, { method: "GET", url: "/api/admin/nova/status" });
  assert.ok([401, 403].includes(anonAdminNova.status));

  // Signup Student A & Student B
  await invoke(authHandler, {
    method: "POST",
    url: "/api/auth/signup",
    jar: jarA,
    body: { name: "Nova Student A", email: "novaa@uni.edu", password: "Password123", confirmPassword: "Password123", acceptedTerms: true },
  });
  await invoke(authHandler, {
    method: "POST",
    url: "/api/auth/signup",
    jar: jarB,
    body: { name: "Nova Student B", email: "novab@uni.edu", password: "Password123", confirmPassword: "Password123", acceptedTerms: true },
  });

  const csrfA = jarA.get("astrivo_csrf");
  const csrfB = jarB.get("astrivo_csrf");

  // Student status & unconfigured 503 response must NEVER expose API keys or setup tips to ordinary students
  const savedEnvGem = process.env.GEMINI_API_KEY;
  const savedEnvGemMix = process.env.Gemini_API_Key;
  const savedEnvOr = process.env.OPENROUTER_API_KEY;
  delete process.env.GEMINI_API_KEY;
  delete process.env.Gemini_API_Key;
  delete process.env.OPENROUTER_API_KEY;

  const studentStatus = await invoke(novaHandler, { method: "GET", url: "/api/nova/status", jar: jarA });
  assert.equal(studentStatus.status, 200);
  assert.equal(studentStatus.data.setup, undefined);
  assert.ok(!JSON.stringify(studentStatus.data).includes("GEMINI_API_KEY"));

  const unconfiguredChat = await invoke(novaHandler, {
    method: "POST",
    url: "/api/nova/chat",
    jar: jarA,
    csrf: csrfA,
    body: { message: "Hi", mode: "general", stream: false },
  });
  assert.equal(unconfiguredChat.status, 503);
  assert.equal(unconfiguredChat.data.setup, undefined);
  assert.ok(!JSON.stringify(unconfiguredChat.data).includes("GEMINI_API_KEY"));
  assert.ok(!JSON.stringify(unconfiguredChat.data).includes("OPENROUTER_API_KEY"));

  // Student cookie cannot access admin NOVA diagnostics
  const studentAdminNova = await invoke(adminHandler, { method: "GET", url: "/api/admin/nova/status", jar: jarA });
  assert.ok([401, 403].includes(studentAdminNova.status));

  if (savedEnvGem !== undefined) process.env.GEMINI_API_KEY = savedEnvGem;
  if (savedEnvGemMix !== undefined) process.env.Gemini_API_Key = savedEnvGemMix;
  if (savedEnvOr !== undefined) process.env.OPENROUTER_API_KEY = savedEnvOr;

  // Upload document for Student A
  const uploadA = await invoke(novaHandler, {
    method: "POST",
    url: "/api/nova/documents",
    jar: jarA,
    csrf: csrfA,
    body: {
      fileName: "DBMS_Unit3.pdf",
      mimeType: "application/pdf",
      fileSize: 2048,
      pageCount: 2,
      pages: [
        { page: 1, text: "Normalization reduces redundancy using 1NF, 2NF, 3NF, and BCNF." },
        { page: 2, text: "ACID properties stand for Atomicity, Consistency, Isolation, Durability." },
      ],
    },
  });
  assert.equal(uploadA.status, 201);
  const docIdA = uploadA.data.document.id;

  // Fake configured provider chain for deterministic multi-turn chat + SSE streaming test
  const fakeProviderFetch = async (_url, opts) => {
    const reqPayload = JSON.parse(opts.body);
    const userPrompt = reqPayload.messages[reqPayload.messages.length - 1].content;
    const reply =
      userPrompt === "Hi"
        ? "Hey! I'm NOVA, your AI study companion. What are we working on today?"
        : `ACID stands for Atomicity, Consistency, Isolation, and Durability (see page 2).\n<nova_actions>[{"type":"save_flashcards","label":"Save ACID Flashcards","payload":{"deckTitle":"DBMS Unit 3","cards":[{"front":"ACID Properties","back":"Atomicity, Consistency, Isolation, Durability"}]}}]</nova_actions>`;
    return {
      ok: true,
      status: 200,
      json: async () => ({
        choices: [{ message: { content: reply } }],
      }),
    };
  };

  const mockDeps = {
    providerChain: [{ id: "openrouter", apiKey: "mock-key", model: "test-model", baseUrl: "https://example.test/v1/chat" }],
    fetchImpl: fakeProviderFetch,
  };

  // Conversational greeting test
  const hiRes = await invoke(
    novaHandler,
    {
      method: "POST",
      url: "/api/nova/chat",
      jar: jarA,
      csrf: csrfA,
      body: { message: "Hi", mode: "general", stream: false },
    },
    mockDeps
  );
  assert.equal(hiRes.status, 200);
  assert.ok(hiRes.data.message.content.includes("NOVA"));
  const convIdA = hiRes.data.conversation.id;

  // Document-grounded follow-up with action proposal in same conversation
  const docChatRes = await invoke(
    novaHandler,
    {
      method: "POST",
      url: "/api/nova/chat",
      jar: jarA,
      csrf: csrfA,
      body: { conversationId: convIdA, message: "Explain ACID from my PDF and make flashcards", mode: "exam", documentIds: [docIdA], stream: false },
    },
    mockDeps
  );
  assert.equal(docChatRes.status, 200);
  assert.ok(docChatRes.data.message.content.includes("Atomicity"));
  assert.equal(docChatRes.data.message.actions.length, 1);
  assert.equal(docChatRes.data.message.actions[0].type, "save_flashcards");

  // Execute Flashcard & Planner actions directly in SQLite (and verify deduplication)
  const actFlash1 = await invoke(novaHandler, {
    method: "POST",
    url: "/api/nova/actions/execute",
    jar: jarA,
    csrf: csrfA,
    body: { action: docChatRes.data.message.actions[0] },
  });
  assert.equal(actFlash1.status, 200);
  assert.equal(actFlash1.data.count, 1);

  const actTask1 = await invoke(novaHandler, {
    method: "POST",
    url: "/api/nova/actions/execute",
    jar: jarA,
    csrf: csrfA,
    body: {
      action: {
        type: "create_tasks",
        payload: { tasks: [{ subject: "DBMS", title: "Revise ACID", due: "2026-12-12", hours: 2, difficulty: 3 }] },
      },
    },
  });
  assert.equal(actTask1.status, 200);
  assert.equal(actTask1.data.count, 1);

  // Confirming same task again deduplicates cleanly
  const actTaskDup = await invoke(novaHandler, {
    method: "POST",
    url: "/api/nova/actions/execute",
    jar: jarA,
    csrf: csrfA,
    body: {
      action: {
        type: "create_tasks",
        payload: { tasks: [{ subject: "DBMS", title: "Revise ACID", due: "2026-12-12", hours: 2, difficulty: 3 }] },
      },
    },
  });
  assert.equal(actTaskDup.status, 200);
  assert.equal(actTaskDup.data.count, 0);

  // JARVIS complete_task persists completion cleanly in SQLite
  const actComplete = await invoke(novaHandler, {
    method: "POST",
    url: "/api/nova/actions/execute",
    jar: jarA,
    csrf: csrfA,
    body: { action: { type: "complete_task", payload: { titleQuery: "ACID" } } },
  });
  assert.equal(actComplete.status, 200);
  assert.equal(actComplete.data.title, "Revise ACID");

  // Isolation check: Student B cannot read/rename/delete Student A's conversation or document
  const bReadsA = await invoke(novaHandler, {
    method: "GET",
    url: `/api/nova/conversations/${convIdA}/messages`,
    jar: jarB,
  });
  assert.equal(bReadsA.status, 404);

  const bDeletesADoc = await invoke(novaHandler, {
    method: "DELETE",
    url: `/api/nova/documents/${docIdA}`,
    jar: jarB,
    csrf: csrfB,
  });
  assert.equal(bDeletesADoc.status, 404);

  // Student A can rename and fetch persisted messages
  const renameA = await invoke(novaHandler, {
    method: "PATCH",
    url: `/api/nova/conversations/${convIdA}`,
    jar: jarA,
    csrf: csrfA,
    body: { title: "DBMS Unit 3 Revision" },
  });
  assert.equal(renameA.status, 200);

  const msgsA = await invoke(novaHandler, {
    method: "GET",
    url: `/api/nova/conversations/${convIdA}/messages`,
    jar: jarA,
  });
  assert.equal(msgsA.status, 200);
  assert.equal(msgsA.data.conversation.title, "DBMS Unit 3 Revision");
  assert.equal(msgsA.data.messages.length, 4);

  const dbTasksA = await queryAll(`SELECT title FROM tasks WHERE title = 'Revise ACID'`);
  assert.equal(dbTasksA.length, 1);

  // SSE streaming mode strips action JSON tags from deltas and delivers done event cleanly
  const enc = new TextEncoder();
  const sseChunks = [
    `data: ${JSON.stringify({ choices: [{ delta: { content: "Photosynthesis " } }] })}\n\n`,
    `data: ${JSON.stringify({ choices: [{ delta: { content: "converts light into chemical energy." } }] })}\n\n`,
    `data: ${JSON.stringify({ choices: [{ delta: { content: '\n<nova_actions>[{"type":"save_notes","label":"Save Note","payload":{"title":"Biology","content":"Chloroplasts convert light energy."}}]</nova_actions>' } }] })}\n\n`,
    `data: [DONE]\n\n`,
  ];
  const streamRes = await invoke(
    novaHandler,
    {
      method: "POST",
      url: "/api/nova/chat",
      jar: jarA,
      csrf: csrfA,
      body: { conversationId: convIdA, message: "Explain photosynthesis", mode: "general", stream: true },
    },
    {
      providerChain: [{ id: "openrouter", apiKey: "mock-key", model: "test-model", baseUrl: "https://example.test/v1/chat" }],
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        body: new ReadableStream({
          start(controller) {
            for (const c of sseChunks) controller.enqueue(enc.encode(c));
            controller.close();
          },
        }),
      }),
    }
  );
  assert.equal(streamRes.status, 200);
  assert.ok(streamRes.sseText.includes("event: delta"));
  assert.ok(streamRes.sseText.includes("Photosynthesis"));
  assert.ok(streamRes.sseText.includes("event: done"));
  assert.ok(!streamRes.sseText.includes("<nova_actions>"));

  // Gemini dynamic model discovery: if default/503/404 model fails, v1beta/models discovers a working Flash model
  const discoveryRes = await executeNovaChain(
    {
      systemInstruction: "You are NOVA.",
      messages: [{ role: "user", content: "Say hello" }],
      stream: false,
    },
    {
      providerChain: [{ id: "gemini", apiKey: "disc-test-key", model: "gemini-missing-test", fallbackModels: [] }],
      fetchImpl: async (url) => {
        if (url.includes("/v1beta/models?")) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              models: [
                { name: "models/gemini-2.5-flash-discovered", supportedGenerationMethods: ["generateContent"] },
              ],
            }),
          };
        }
        if (url.includes("gemini-missing-test")) {
          return { ok: false, status: 503, json: async () => ({ error: { message: "Overloaded" } }) };
        }
        if (url.includes("gemini-2.5-flash-discovered")) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              candidates: [{ content: { parts: [{ thought: true, text: "hidden thinking" }, { text: "Hello from discovered Gemini!" }] } }],
            }),
          };
        }
        return { ok: false, status: 404, json: async () => ({ error: { message: "Not found" } }) };
      },
    }
  );
  assert.equal(discoveryRes.model, "gemini-2.5-flash-discovered");
  assert.equal(discoveryRes.text, "Hello from discovered Gemini!");

  // JARVIS Neural Voice WAV framing + /api/nova/tts + fastVoice multimodal audio turn
  const fakePcm = Buffer.from([1, 2, 3, 4, 5, 6]);
  const wavBuf = wrapPcmAsWav(fakePcm, 24000, 1, 16);
  assert.equal(wavBuf.subarray(0, 4).toString("ascii"), "RIFF");
  assert.equal(wavBuf.subarray(8, 12).toString("ascii"), "WAVE");
  assert.equal(wavBuf.length, 44 + fakePcm.length);

  process.env.GEMINI_API_KEY = "test-tts-key";
  const ttsRes = await invoke(
    novaHandler,
    {
      method: "POST",
      url: "/api/nova/tts",
      jar: jarA,
      csrf: csrfA,
      body: { text: "Hey! Ready whenever you are.", voicePreset: "jarvis" },
    },
    {
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ inlineData: { mimeType: "audio/L16;rate=24000", data: fakePcm.toString("base64") } }],
              },
            },
          ],
        }),
      }),
    }
  );
  assert.equal(ttsRes.status, 200);
  assert.equal(ttsRes.data.ok, true);
  assert.equal(ttsRes.data.mimeType, "audio/wav");

  // JARVIS fastVoice audio turn sends inline_data audio + thinkingBudget: 0
  let sentBody = null;
  const audioChatRes = await invoke(
    novaHandler,
    {
      method: "POST",
      url: "/api/nova/chat",
      jar: jarA,
      csrf: csrfA,
      body: {
        message: "",
        audioBase64: fakePcm.toString("base64"),
        audioMime: "audio/webm",
        mode: "jarvis",
        fastVoice: true,
        stream: false,
      },
    },
    {
      providerChain: [{ id: "gemini", apiKey: "mock-gem-key", model: "gemini-2.5-flash", fallbackModels: [] }],
      fetchImpl: async (_url, opts) => {
        sentBody = JSON.parse(opts.body);
        return {
          ok: true,
          status: 200,
          json: async () => ({
            candidates: [{ content: { parts: [{ text: "Hey there! How's it going?" }] } }],
          }),
        };
      },
    }
  );
  assert.equal(audioChatRes.status, 200);
  assert.equal(sentBody?.generationConfig?.thinkingConfig?.thinkingBudget, 0);
  assert.ok(sentBody?.contents?.[sentBody.contents.length - 1]?.parts?.[0]?.inline_data?.data);
  delete process.env.GEMINI_API_KEY;
});
