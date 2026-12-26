// NOVA AI Unified Backend Handler (Auth, Ownership, Rate Limiting, Streaming, RAG & Tools)
const crypto = require("crypto");
const { execRaw, queryAll, queryOne, withTransaction } = require("./database");
const { ensureSchema } = require("./migrations");
const { parseBody, requireStudentSession, setSecurityHeaders } = require("./security");
const { getNovaConfig, isAnyProviderConfigured } = require("./nova/config");
const { NovaProviderError, executeNovaChain } = require("./nova/adapters");
const {
  MAX_UPLOAD_BYTES,
  buildDocumentMapReduceSummary,
  chunkDocumentPages,
  retrieveRelevantContext,
  validateDocumentPayload,
} = require("./nova/documents");
const { buildNovaSystemPrompt, prepareConversationWindow } = require("./nova/prompt");
const { executePersistentNovaAction, extractActionsFromResponse, sanitizeStreamDelta } = require("./nova/tools");
const { synthesizeJarvisSpeech } = require("./nova/tts");

function getSubPath(req, basePrefix) {
  if (req.query?.route) {
    return Array.isArray(req.query.route) ? req.query.route.join("/") : String(req.query.route);
  }
  const raw = String(req.url || "").split("?")[0];
  return raw.replace(new RegExp(`^${basePrefix}/?`), "").replace(/\/+$/, "");
}

function sendSseEvent(res, event, payload) {
  if (res.writableEnded) return;
  res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
}

async function enforceUserNovaRateLimit(userId) {
  const cfg = getNovaConfig();
  const minAgo = new Date(Date.now() - 60 * 1000).toISOString();
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const [minRow, dayRow] = await Promise.all([
    queryOne(`SELECT COUNT(*) AS cnt FROM nova_usage_logs WHERE user_id = ? AND created_at >= ?`, [userId, minAgo]),
    queryOne(`SELECT COUNT(*) AS cnt FROM nova_usage_logs WHERE user_id = ? AND created_at >= ?`, [userId, dayAgo]),
  ]);

  const minCount = Number(minRow?.cnt || 0);
  const dayCount = Number(dayRow?.cnt || 0);

  if (minCount >= cfg.rateLimitPerMin) {
    return {
      allowed: false,
      remainingDay: Math.max(0, cfg.rateLimitPerDay - dayCount),
      message: "You've sent several messages very quickly. Wait a few seconds before sending the next one.",
    };
  }
  if (dayCount >= cfg.rateLimitPerDay) {
    return {
      allowed: false,
      remainingDay: 0,
      message: "Daily NOVA message limit reached for your account. Quota resets every 24 hours.",
    };
  }
  return { allowed: true, remainingDay: cfg.rateLimitPerDay - dayCount };
}

async function logNovaUsage(userId, { provider = "", model = "", promptChars = 0, completionChars = 0, latencyMs = 0, status = "ok", errorCode = "" }) {
  try {
    await execRaw(
      `INSERT INTO nova_usage_logs (id, user_id, provider, model, prompt_tokens_est, completion_tokens_est, latency_ms, status, error_code, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `nv_${crypto.randomUUID()}`,
        userId,
        String(provider || "unconfigured"),
        String(model || ""),
        Math.ceil(promptChars / 4),
        Math.ceil(completionChars / 4),
        Math.max(0, Math.round(latencyMs)),
        status,
        String(errorCode || ""),
        new Date().toISOString(),
      ]
    );
  } catch {
    // Non-fatal telemetry log
  }
}

async function loadUserWorkspaceContext(userId, activeNoteTitle = "", activeNoteText = "") {
  const [notes, tasks, metaRow] = await Promise.all([
    queryAll(`SELECT title, content FROM notes WHERE user_id = ? ORDER BY updated_at DESC LIMIT 12`, [userId]),
    queryAll(`SELECT subject, title, due_date, hours, difficulty, completed FROM tasks WHERE user_id = ? ORDER BY due_date ASC LIMIT 20`, [userId]),
    queryOne(`SELECT meta_json FROM user_study_meta WHERE user_id = ?`, [userId]),
  ]);

  let meta = {};
  try {
    meta = metaRow?.meta_json ? JSON.parse(metaRow.meta_json) : {};
  } catch {
    meta = {};
  }

  return { notes, tasks, meta, activeNoteTitle, activeNoteText };
}

async function handleNovaRequest(req, res, deps = {}) {
  setSecurityHeaders(res);
  await ensureSchema();
  const action = getSubPath(req, "/api/nova");
  const body = parseBody(req);

  try {
    // 1. GET /api/nova/status (publicly safe readiness metadata without exposing provider keys or setup steps)
    if (req.method === "GET" && action === "status") {
      const cfg = getNovaConfig();
      const auth = await requireStudentSession(req, res, false);
      if (!auth) return;

      const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const dayRow = await queryOne(`SELECT COUNT(*) AS cnt FROM nova_usage_logs WHERE user_id = ? AND created_at >= ?`, [
        auth.user.id,
        dayAgo,
      ]);

      return res.status(200).json({
        ok: true,
        configured: isAnyProviderConfigured(),
        streamingSupported: true,
        maxUploadBytes: MAX_UPLOAD_BYTES,
        dailyRemaining: Math.max(0, cfg.rateLimitPerDay - Number(dayRow?.cnt || 0)),
      });
    }

    // 2. Conversations list & creation
    if (req.method === "GET" && action === "conversations") {
      const auth = await requireStudentSession(req, res, false);
      if (!auth) return;
      const q = String(req.query?.q || "").trim().toLowerCase();
      const rows = await queryAll(
        `SELECT c.id, c.title, c.mode, c.document_ids_json, c.created_at, c.updated_at,
                (SELECT m.content FROM nova_messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) AS last_message
         FROM nova_conversations c
         WHERE c.user_id = ?
         ORDER BY c.updated_at DESC
         LIMIT 60`,
        [auth.user.id]
      );
      const filtered = rows
        .map((r) => ({
          id: r.id,
          title: r.title,
          mode: r.mode || "general",
          documentIds: (() => {
            try {
              return JSON.parse(r.document_ids_json || "[]");
            } catch {
              return [];
            }
          })(),
          preview: String(r.last_message || "").slice(0, 90),
          createdAt: r.created_at,
          updatedAt: r.updated_at,
        }))
        .filter((c) => !q || c.title.toLowerCase().includes(q) || c.preview.toLowerCase().includes(q));

      return res.status(200).json({ ok: true, conversations: filtered });
    }

    if (req.method === "POST" && action === "conversations") {
      const auth = await requireStudentSession(req, res, true);
      if (!auth) return;
      const now = new Date().toISOString();
      const id = `conv_${crypto.randomUUID()}`;
      const title = String(body.title || "New Conversation").trim().slice(0, 120) || "New Conversation";
      const mode = ["general", "exam", "feynman", "code", "planner", "jarvis"].includes(body.mode) ? body.mode : "general";
      const documentIds = Array.isArray(body.documentIds) ? body.documentIds.slice(0, 8) : [];

      await execRaw(
        `INSERT INTO nova_conversations (id, user_id, title, mode, summary, document_ids_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, '', ?, ?, ?)`,
        [id, auth.user.id, title, mode, JSON.stringify(documentIds), now, now]
      );

      return res.status(201).json({
        ok: true,
        conversation: { id, title, mode, documentIds, preview: "", createdAt: now, updatedAt: now },
      });
    }

    const convMatch = action.match(/^conversations\/([^/]+)$/);
    if (convMatch) {
      const convId = decodeURIComponent(convMatch[1]);
      if (req.method === "PATCH") {
        const auth = await requireStudentSession(req, res, true);
        if (!auth) return;
        const owned = await queryOne(`SELECT id FROM nova_conversations WHERE id = ? AND user_id = ?`, [convId, auth.user.id]);
        if (!owned) return res.status(404).json({ error: "Conversation not found." });

        const now = new Date().toISOString();
        const updates = [];
        const params = [];
        if (body.title !== undefined) {
          const clean = String(body.title).trim().slice(0, 120);
          if (!clean) return res.status(400).json({ error: "Title cannot be empty." });
          updates.push("title = ?");
          params.push(clean);
        }
        if (body.mode !== undefined && ["general", "exam", "feynman", "code", "planner", "jarvis"].includes(body.mode)) {
          updates.push("mode = ?");
          params.push(body.mode);
        }
        if (Array.isArray(body.documentIds)) {
          updates.push("document_ids_json = ?");
          params.push(JSON.stringify(body.documentIds.slice(0, 8)));
        }
        if (updates.length) {
          updates.push("updated_at = ?");
          params.push(now, convId, auth.user.id);
          await execRaw(`UPDATE nova_conversations SET ${updates.join(", ")} WHERE id = ? AND user_id = ?`, params);
        }
        return res.status(200).json({ ok: true });
      }

      if (req.method === "DELETE") {
        const auth = await requireStudentSession(req, res, true);
        if (!auth) return;
        const owned = await queryOne(`SELECT id FROM nova_conversations WHERE id = ? AND user_id = ?`, [convId, auth.user.id]);
        if (!owned) return res.status(404).json({ error: "Conversation not found." });
        await withTransaction(async (tx) => {
          await tx.execute(`DELETE FROM nova_messages WHERE conversation_id = ? AND user_id = ?`, [convId, auth.user.id]);
          await tx.execute(`DELETE FROM nova_conversations WHERE id = ? AND user_id = ?`, [convId, auth.user.id]);
        });
        return res.status(200).json({ ok: true });
      }
    }

    const msgMatch = action.match(/^conversations\/([^/]+)\/messages$/);
    if (msgMatch && req.method === "GET") {
      const convId = decodeURIComponent(msgMatch[1]);
      const auth = await requireStudentSession(req, res, false);
      if (!auth) return;
      const conv = await queryOne(`SELECT * FROM nova_conversations WHERE id = ? AND user_id = ?`, [convId, auth.user.id]);
      if (!conv) return res.status(404).json({ error: "Conversation not found." });

      const rows = await queryAll(
        `SELECT id, role, content, attachments_json, actions_json, created_at
         FROM nova_messages
         WHERE conversation_id = ? AND user_id = ?
         ORDER BY created_at ASC`,
        [convId, auth.user.id]
      );

      const messages = rows.map((r) => ({
        id: r.id,
        role: r.role,
        content: r.content,
        attachments: (() => {
          try {
            return JSON.parse(r.attachments_json || "[]");
          } catch {
            return [];
          }
        })(),
        actions: (() => {
          try {
            return JSON.parse(r.actions_json || "[]");
          } catch {
            return [];
          }
        })(),
        createdAt: r.created_at,
      }));

      return res.status(200).json({
        ok: true,
        conversation: {
          id: conv.id,
          title: conv.title,
          mode: conv.mode,
          documentIds: (() => {
            try {
              return JSON.parse(conv.document_ids_json || "[]");
            } catch {
              return [];
            }
          })(),
        },
        messages,
      });
    }

    // 3. Document Upload, Listing & Deletion
    if (req.method === "GET" && action === "documents") {
      const auth = await requireStudentSession(req, res, false);
      if (!auth) return;
      const rows = await queryAll(
        `SELECT id, file_name, mime_type, file_size, page_count, char_count, scanned_notice, summary, created_at
         FROM nova_documents
         WHERE user_id = ?
         ORDER BY created_at DESC
         LIMIT 30`,
        [auth.user.id]
      );
      return res.status(200).json({
        ok: true,
        documents: rows.map((r) => ({
          id: r.id,
          fileName: r.file_name,
          mimeType: r.mime_type,
          fileSize: Number(r.file_size || 0),
          pageCount: Number(r.page_count || 1),
          charCount: Number(r.char_count || 0),
          scannedNotice: r.scanned_notice || "",
          hasSummary: Boolean(r.summary),
          createdAt: r.created_at,
        })),
      });
    }

    if (req.method === "POST" && action === "documents") {
      const auth = await requireStudentSession(req, res, true);
      if (!auth) return;

      const check = validateDocumentPayload(body);
      if (!check.ok) {
        return res.status(check.status).json({ error: check.error });
      }

      const chunks = chunkDocumentPages(check.pages);
      if (!chunks.length) {
        return res.status(422).json({ error: "No indexable text chunks could be extracted from this file." });
      }

      let digestSummary = "";
      // Pre-compute map-reduce digest for multi-chunk documents if AI provider is configured
      if (chunks.length > 2 && isAnyProviderConfigured()) {
        try {
          digestSummary = await buildDocumentMapReduceSummary(check.fileName, chunks, deps);
        } catch {
          digestSummary = "";
        }
      }

      const docId = `doc_${crypto.randomUUID()}`;
      const now = new Date().toISOString();
      await execRaw(
        `INSERT INTO nova_documents (id, user_id, file_name, mime_type, file_size, page_count, char_count, scanned_notice, chunks_json, summary, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          docId,
          auth.user.id,
          check.fileName,
          check.mimeType,
          check.fileSize,
          check.pageCount,
          check.totalChars,
          check.scannedNotice,
          JSON.stringify(chunks),
          digestSummary,
          now,
          now,
        ]
      );

      return res.status(201).json({
        ok: true,
        document: {
          id: docId,
          fileName: check.fileName,
          mimeType: check.mimeType,
          fileSize: check.fileSize,
          pageCount: check.pageCount,
          charCount: check.totalChars,
          chunkCount: chunks.length,
          scannedNotice: check.scannedNotice,
          hasSummary: Boolean(digestSummary),
          createdAt: now,
        },
      });
    }

    const docMatch = action.match(/^documents\/([^/]+)$/);
    if (docMatch && req.method === "DELETE") {
      const docId = decodeURIComponent(docMatch[1]);
      const auth = await requireStudentSession(req, res, true);
      if (!auth) return;
      const owned = await queryOne(`SELECT id FROM nova_documents WHERE id = ? AND user_id = ?`, [docId, auth.user.id]);
      if (!owned) return res.status(404).json({ error: "Document not found." });
      await execRaw(`DELETE FROM nova_documents WHERE id = ? AND user_id = ?`, [docId, auth.user.id]);
      return res.status(200).json({ ok: true });
    }

    // 4. Execute Confirmed Action on Authenticated User's Astrivo Data
    if (req.method === "POST" && action === "actions/execute") {
      const auth = await requireStudentSession(req, res, true);
      if (!auth) return;
      try {
        const result = await executePersistentNovaAction({ withTransaction, queryAll }, auth.user.id, body.action);
        return res.status(200).json(result);
      } catch (err) {
        return res.status(400).json({ error: err.message || "Could not execute action." });
      }
    }

    // 5. Image OCR Helper via Server AI Chain
    if (req.method === "POST" && action === "ocr") {
      const auth = await requireStudentSession(req, res, true);
      if (!auth) return;
      const imageBase64 = String(body.imageBase64 || "").trim();
      const imageMime = String(body.imageMime || "image/jpeg").trim();
      if (!imageBase64) return res.status(400).json({ error: "Missing image data." });
      if (imageBase64.length > 6 * 1024 * 1024) return res.status(413).json({ error: "Image payload too large." });

      try {
        const resAi = await executeNovaChain(
          {
            systemInstruction:
              String(body.systemOverride || "").trim().slice(0, 800) ||
              "Extract and organize all visible study text cleanly. Preserve formulas, headings, and format definitions as 'Term: definition' where appropriate. Do not invent illegible text.",
            messages: [{ role: "user", content: String(body.prompt || "Transcribe this study page or image clearly.") }],
            imageBase64,
            imageMime,
            maxOutputTokens: 2400,
            temperature: 0.2,
            stream: false,
          },
          deps
        );
        return res.status(200).json({ ok: true, text: resAi.text });
      } catch (err) {
        return res.status(err.status || 502).json({
          error: err.message,
          code: err.code || "PROVIDER_ERROR",
        });
      }
    }

    // 5.5 Neural Speech Synthesis Endpoint (/api/nova/tts — human-sounding JARVIS voice, never exposes API keys)
    if (req.method === "POST" && action === "tts") {
      const auth = await requireStudentSession(req, res, true);
      if (!auth) return;
      const text = String(body.text || "").trim();
      if (!text) return res.status(400).json({ error: "Missing text to synthesize." });
      const voicePreset = ["jarvis", "mentor", "empathy", "coach"].includes(body.voicePreset)
        ? body.voicePreset
        : "jarvis";
      try {
        const audio = await synthesizeJarvisSpeech({ text, voicePreset }, deps);
        if (!audio || !audio.audioBase64) {
          return res.status(200).json({ ok: false, fallback: "browser", reason: audio?.reason || "unavailable" });
        }
        return res.status(200).json({
          ok: true,
          audioBase64: audio.audioBase64,
          mimeType: audio.mimeType,
          engine: audio.engine,
        });
      } catch {
        return res.status(200).json({ ok: false, fallback: "browser" });
      }
    }

    // 6. Main Streaming / JSON Chat Endpoint (/api/nova/chat)
    if (req.method === "POST" && action === "chat") {
      const auth = await requireStudentSession(req, res, true);
      if (!auth) return;

      const audioBase64 = typeof body.audioBase64 === "string" ? body.audioBase64.trim() : "";
      const audioMime = typeof body.audioMime === "string" ? body.audioMime.trim() : "audio/webm";
      if (audioBase64.length > 4 * 1024 * 1024) {
        return res.status(413).json({ error: "Voice recording is too large." });
      }

      const rawUserMessage = String(body.message || "").trim();
      const userMessage = rawUserMessage || (audioBase64 ? "[Voice message]" : "");
      if (!userMessage) return res.status(400).json({ error: "Please enter a message for NOVA." });
      if (userMessage.length > 24000) return res.status(413).json({ error: "Message is too long (max 24,000 characters)." });

      if (!isAnyProviderConfigured() && !deps.providerChain?.length) {
        return res.status(503).json({
          error: "NOVA is currently unavailable while the workspace AI service is being set up. Please try again later.",
          code: "NO_AI_PROVIDER_CONFIGURED",
          unavailable: true,
        });
      }

      const mode = ["general", "exam", "feynman", "code", "planner", "jarvis"].includes(body.mode) ? body.mode : "general";
      const wantsStream = Boolean(body.stream) && typeof res.write === "function";
      const regenerate = Boolean(body.regenerate);
      const docIds = Array.isArray(body.documentIds) ? body.documentIds.map(String).slice(0, 8) : [];
      const attachmentMeta = Array.isArray(body.attachments) ? body.attachments.slice(0, 8) : [];
      const now = new Date().toISOString();
      const fastVoiceTurn =
        Boolean(body.fastVoice) ||
        (mode === "jarvis" && !docIds.length && (Boolean(audioBase64) || userMessage.length <= 220));

      // Run rate-limit check, conversation ensure, and workspace context load concurrently for minimum latency
      let convId = body.conversationId ? String(body.conversationId).trim() : "";
      const [rate, existingConv, studyContext] = await Promise.all([
        enforceUserNovaRateLimit(auth.user.id),
        convId ? queryOne(`SELECT * FROM nova_conversations WHERE id = ? AND user_id = ?`, [convId, auth.user.id]) : Promise.resolve(null),
        body.includeWorkspaceContext === false
          ? Promise.resolve({ notes: [], tasks: [], meta: {} })
          : loadUserWorkspaceContext(
              auth.user.id,
              String(body.activeNoteTitle || ""),
              String(body.activeNoteText || "")
            ),
      ]);

      if (!rate.allowed) {
        return res.status(429).json({ error: rate.message, code: "RATE_LIMITED" });
      }
      if (convId && !existingConv) {
        return res.status(404).json({ error: "Conversation not found." });
      }

      let conv = existingConv;
      if (!conv) {
        convId = `conv_${crypto.randomUUID()}`;
        const autoTitle = userMessage.replace(/\s+/g, " ").slice(0, 56) + (userMessage.length > 56 ? "..." : "");
        await execRaw(
          `INSERT INTO nova_conversations (id, user_id, title, mode, summary, document_ids_json, created_at, updated_at)
           VALUES (?, ?, ?, ?, '', ?, ?, ?)`,
          [convId, auth.user.id, autoTitle, mode, JSON.stringify(docIds), now, now]
        );
        conv = { id: convId, title: autoTitle, mode, summary: "", document_ids_json: JSON.stringify(docIds) };
      }

      // Load prior turns + attached docs concurrently
      const [priorRows, attachedDocs] = await Promise.all([
        queryAll(
          `SELECT id, role, content FROM nova_messages WHERE conversation_id = ? AND user_id = ? ORDER BY created_at ASC`,
          [convId, auth.user.id]
        ),
        docIds.length > 0
          ? queryAll(
              `SELECT * FROM nova_documents WHERE user_id = ? AND id IN (${docIds.map(() => "?").join(",")})`,
              [auth.user.id, ...docIds]
            )
          : Promise.resolve([]),
      ]);

      // If regenerating last reply, ignore/delete trailing assistant message cleanly
      let historySource = priorRows;
      if (regenerate && historySource.length && historySource[historySource.length - 1].role === "assistant") {
        const lastAssistantId = historySource[historySource.length - 1].id;
        await execRaw(`DELETE FROM nova_messages WHERE id = ? AND user_id = ?`, [lastAssistantId, auth.user.id]);
        historySource = historySource.slice(0, -1);
      }

      // Persist user turn cleanly unless regenerating an identical trailing user message
      const lastWasSameUserMsg =
        regenerate &&
        historySource.length > 0 &&
        historySource[historySource.length - 1].role === "user" &&
        historySource[historySource.length - 1].content === userMessage;

      const userMsgId = lastWasSameUserMsg ? historySource[historySource.length - 1].id : `msg_${crypto.randomUUID()}`;
      if (!lastWasSameUserMsg) {
        await execRaw(
          `INSERT INTO nova_messages (id, conversation_id, user_id, role, content, attachments_json, actions_json, created_at)
           VALUES (?, ?, ?, 'user', ?, ?, '[]', ?)`,
          [userMsgId, convId, auth.user.id, userMessage, JSON.stringify(attachmentMeta), now]
        );
      }

      // Summarize overflow history transparently when long conversation crosses 12 turns
      const { recentMessages, overflowMessages } = prepareConversationWindow(historySource, 12);
      let convSummary = String(conv.summary || "");
      if (overflowMessages.length >= 6 && !convSummary) {
        try {
          const sumRes = await executeNovaChain(
            {
              systemInstruction: "Summarize key facts, questions solved, and student goals from this conversation briefly.",
              messages: [
                {
                  role: "user",
                  content: overflowMessages.map((m) => `${m.role.toUpperCase()}: ${m.content}`).join("\n\n").slice(0, 10000),
                },
              ],
              maxOutputTokens: 450,
              temperature: 0.2,
              stream: false,
            },
            deps
          );
          convSummary = sumRes.text.trim();
          await execRaw(`UPDATE nova_conversations SET summary = ? WHERE id = ? AND user_id = ?`, [
            convSummary,
            convId,
            auth.user.id,
          ]);
        } catch {
          // Proceed gracefully without blocking main answer
        }
      }

      // Retrieve ranked chunks + document summaries
      const docChunks = retrieveRelevantContext(attachedDocs, userMessage, 8);
      const docSummaries = [];
      for (const d of attachedDocs) {
        if (d.summary) {
          docSummaries.push({
            fileName: d.file_name,
            pageCount: Number(d.page_count || 1),
            scannedNotice: d.scanned_notice || "",
            summary: d.summary,
          });
        }
      }

      const systemInstruction = buildNovaSystemPrompt({
        mode,
        userName: auth.user.name,
        studyContext,
        documentChunks: docChunks,
        documentSummaries: docSummaries,
        conversationSummary: convSummary,
        allowTools: true,
      });

      const messagesForModel = [
        ...recentMessages,
        ...(lastWasSameUserMsg ? [] : [{ role: "user", content: userMessage }]),
      ];

      const cfg = getNovaConfig();
      const startedAt = Date.now();
      const abortController = new AbortController();
      if (typeof req.on === "function") {
        req.on("close", () => {
          if (!res.writableEnded) abortController.abort(new Error("CLIENT_CLOSED"));
        });
      }

      if (wantsStream) {
        res.statusCode = 200;
        res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
        res.setHeader("Cache-Control", "no-cache, no-transform");
        res.setHeader("Connection", "keep-alive");
        res.flushHeaders?.();

        sendSseEvent(res, "conversation", {
          conversation: {
            id: convId,
            title: conv.title,
            mode,
            documentIds: docIds,
          },
          userMessageId: userMsgId,
        });

        let accumulatedRaw = "";
        let lastEmittedVisibleLen = 0;

        try {
          const result = await executeNovaChain(
            {
              systemInstruction,
              messages: messagesForModel,
              audioBase64,
              audioMime,
              fastVoice: fastVoiceTurn,
              maxOutputTokens: fastVoiceTurn ? Math.min(1024, cfg.maxOutputTokens) : cfg.maxOutputTokens,
              temperature: mode === "code" ? 0.35 : 0.6,
              stream: true,
            },
            {
              ...deps,
              signal: abortController.signal,
              onDelta: (chunk) => {
                accumulatedRaw += chunk;
                const cleanVisible = sanitizeStreamDelta(accumulatedRaw);
                if (cleanVisible.length > lastEmittedVisibleLen) {
                  const newPart = cleanVisible.slice(lastEmittedVisibleLen);
                  lastEmittedVisibleLen = cleanVisible.length;
                  sendSseEvent(res, "delta", { text: newPart });
                }
              },
            }
          );

          const { cleanText, actions } = extractActionsFromResponse(result.text);
          const assistantMsgId = `msg_${crypto.randomUUID()}`;
          const completedAt = new Date().toISOString();

          await withTransaction(async (tx) => {
            await tx.execute(
              `INSERT INTO nova_messages (id, conversation_id, user_id, role, content, attachments_json, actions_json, created_at)
               VALUES (?, ?, ?, 'assistant', ?, '[]', ?, ?)`,
              [assistantMsgId, convId, auth.user.id, cleanText, JSON.stringify(actions), completedAt]
            );
            await tx.execute(
              `UPDATE nova_conversations SET mode = ?, document_ids_json = ?, updated_at = ? WHERE id = ? AND user_id = ?`,
              [mode, JSON.stringify(docIds), completedAt, convId, auth.user.id]
            );
          });

          await logNovaUsage(auth.user.id, {
            provider: result.provider,
            model: result.model,
            promptChars: systemInstruction.length + userMessage.length,
            completionChars: cleanText.length,
            latencyMs: Date.now() - startedAt,
            status: "ok",
          });

          sendSseEvent(res, "done", {
            messageId: assistantMsgId,
            content: cleanText,
            actions,
            dailyRemaining: Math.max(0, rate.remainingDay - 1),
          });
          return res.end();
        } catch (err) {
          await logNovaUsage(auth.user.id, {
            provider: err.provider || "",
            status: "error",
            errorCode: err.diagnosticCode || err.code || "PROVIDER_ERROR",
            latencyMs: Date.now() - startedAt,
          });
          sendSseEvent(res, "error", {
            error: err.message || "NOVA could not complete this request.",
            code: err.code || "PROVIDER_ERROR",
            unavailable: err.code === "NO_AI_PROVIDER_CONFIGURED",
          });
          return res.end();
        }
      }

      // Non-streaming JSON mode (helpful for JSON clients & automated integration tests)
      try {
        const result = await executeNovaChain(
          {
            systemInstruction,
            messages: messagesForModel,
            audioBase64,
            audioMime,
            fastVoice: fastVoiceTurn,
            maxOutputTokens: fastVoiceTurn ? Math.min(1024, cfg.maxOutputTokens) : cfg.maxOutputTokens,
            temperature: mode === "code" ? 0.35 : 0.6,
            stream: false,
          },
          deps
        );

        const { cleanText, actions } = extractActionsFromResponse(result.text);
        const assistantMsgId = `msg_${crypto.randomUUID()}`;
        const completedAt = new Date().toISOString();

        await withTransaction(async (tx) => {
          await tx.execute(
            `INSERT INTO nova_messages (id, conversation_id, user_id, role, content, attachments_json, actions_json, created_at)
             VALUES (?, ?, ?, 'assistant', ?, '[]', ?, ?)`,
            [assistantMsgId, convId, auth.user.id, cleanText, JSON.stringify(actions), completedAt]
          );
          await tx.execute(
            `UPDATE nova_conversations SET mode = ?, document_ids_json = ?, updated_at = ? WHERE id = ? AND user_id = ?`,
            [mode, JSON.stringify(docIds), completedAt, convId, auth.user.id]
          );
        });

        await logNovaUsage(auth.user.id, {
          provider: result.provider,
          model: result.model,
          promptChars: systemInstruction.length + userMessage.length,
          completionChars: cleanText.length,
          latencyMs: Date.now() - startedAt,
          status: "ok",
        });

        return res.status(200).json({
          ok: true,
          conversation: { id: convId, title: conv.title, mode, documentIds: docIds },
          message: {
            id: assistantMsgId,
            role: "assistant",
            content: cleanText,
            actions,
            createdAt: completedAt,
          },
          dailyRemaining: Math.max(0, rate.remainingDay - 1),
        });
      } catch (err) {
        await logNovaUsage(auth.user.id, {
          provider: err.provider || "",
          status: "error",
          errorCode: err.diagnosticCode || err.code || "PROVIDER_ERROR",
          latencyMs: Date.now() - startedAt,
        });
        return res.status(err.status || 502).json({
          error: err.message || "NOVA could not complete this request.",
          code: err.code || "PROVIDER_ERROR",
          unavailable: err.code === "NO_AI_PROVIDER_CONFIGURED",
        });
      }
    }

    return res.status(404).json({ error: "NOVA endpoint not found." });
  } catch (err) {
    return res.status(500).json({ error: err.message || "NOVA internal error." });
  }
}

module.exports = handleNovaRequest;
