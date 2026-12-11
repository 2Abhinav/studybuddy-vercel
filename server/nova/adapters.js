// Provider-Independent AI Adapters, Normalization, Streaming, Retries & Graceful Fallback
const crypto = require("crypto");
const { buildProviderChain, getNovaConfig, getSetupInstructions } = require("./config");

const GEMINI_DISCOVERY_TTL_MS = 10 * 60 * 1000;
const geminiDiscoveryCache = new Map();

class NovaProviderError extends Error {
  constructor(message, opts = {}) {
    super(message);
    this.name = "NovaProviderError";
    this.code = opts.code || "PROVIDER_ERROR";
    this.status = opts.status || 502;
    this.retryable = Boolean(opts.retryable);
    this.provider = opts.provider || "";
    this.diagnosticCode = opts.diagnosticCode || "";
  }
}

function classifyHttpError(providerId, status, rawMessage = "", modelName = "") {
  const msg = String(rawMessage || "").trim();
  const diagnosticCode = `${providerId}:${status}${modelName ? `:${modelName}` : ""}`.slice(0, 80);

  if (status === 401 || status === 403) {
    return new NovaProviderError(
      "NOVA AI service is temporarily unavailable due to an authorization issue. Please contact an administrator or try again later.",
      { code: "INVALID_CREDENTIALS", status: 502, retryable: false, provider: providerId, diagnosticCode }
    );
  }
  if (status === 429) {
    return new NovaProviderError(
      "NOVA is receiving heavy traffic right now. Please wait a moment and try again.",
      { code: "RATE_LIMITED", status: 429, retryable: true, provider: providerId, diagnosticCode }
    );
  }
  if (status === 400) {
    return new NovaProviderError(
      "NOVA could not process this request format. Please rephrase or try a shorter prompt.",
      { code: "BAD_REQUEST", status: 400, retryable: false, provider: providerId, diagnosticCode }
    );
  }
  if (status >= 500 || status === 408) {
    return new NovaProviderError(
      "AI service is temporarily unavailable. Trying backup route or please retry shortly.",
      { code: "PROVIDER_ERROR", status: 502, retryable: true, provider: providerId, diagnosticCode }
    );
  }
  return new NovaProviderError(
    "NOVA could not reach the language service right now. Please try again shortly.",
    { code: "PROVIDER_ERROR", status: 502, retryable: false, provider: providerId, diagnosticCode }
  );
}

function rankGeminiModelId(id) {
  const s = id.toLowerCase();
  if (s === "gemini-2.5-flash") return 0;
  if (s === "gemini-3.8-flash") return 1;
  if (s === "gemini-3-flash-preview" || s === "gemini-3.0-flash") return 2;
  if (s === "gemini-2.5-flash-lite") return 3;
  if (s === "gemini-flash-latest") return 4;
  if (s.includes("flash") && !s.includes("image") && !s.includes("audio") && !s.includes("tts")) return 5;
  if (s.includes("pro") && !s.includes("image") && !s.includes("audio")) return 20;
  return 50;
}

async function discoverGeminiModels(apiKey, fetchImpl, signal) {
  const keyHash = crypto.createHash("sha256").update(String(apiKey)).digest("hex").slice(0, 16);
  const cached = geminiDiscoveryCache.get(keyHash);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.models;
  }

  try {
    const res = await fetchImpl(
      `https://generativelanguage.googleapis.com/v1beta/models?pageSize=100&key=${encodeURIComponent(apiKey)}`,
      { method: "GET", signal }
    );
    if (!res.ok) return [];
    const data = await res.json();
    const models = (Array.isArray(data?.models) ? data.models : [])
      .filter(
        (m) =>
          m?.name &&
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes("generateContent")
      )
      .map((m) => String(m.name).replace(/^models\//, ""))
      .filter(
        (id) =>
          !/embedding|imagen|veo|tts|native-audio|robotics|computer-use|aqa|bisociate/i.test(id)
      )
      .sort((a, b) => rankGeminiModelId(a) - rankGeminiModelId(b));

    const unique = [...new Set(models)].slice(0, 10);
    if (unique.length) {
      geminiDiscoveryCache.set(keyHash, { models: unique, expiresAt: Date.now() + GEMINI_DISCOVERY_TTL_MS });
    }
    return unique;
  } catch {
    return [];
  }
}

function normalizeMessages(messages) {
  return (Array.isArray(messages) ? messages : [])
    .filter((m) => m && typeof m.content === "string" && m.content.trim())
    .map((m) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: m.content.trim(),
    }));
}

async function consumeSseLines(bodyStream, onJsonOrLine) {
  const reader = bodyStream.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || "";
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || line.startsWith(":")) continue;
        if (line.startsWith("data:")) {
          const dataStr = line.slice(5).trim();
          if (dataStr === "[DONE]") return;
          onJsonOrLine(dataStr);
        }
      }
    }
    const tail = buffer.trim();
    if (tail && tail.startsWith("data:")) {
      const dataStr = tail.slice(5).trim();
      if (dataStr && dataStr !== "[DONE]") onJsonOrLine(dataStr);
    }
  } finally {
    try {
      reader.releaseLock();
    } catch {}
  }
}

async function callGemini(entry, request, { fetchImpl, signal, onDelta }) {
  const systemText = String(request.systemInstruction || "").trim();
  const normalizedMsgs = normalizeMessages(request.messages);

  const contents = [];
  if (request.imageBase64) {
    contents.push({
      role: "user",
      parts: [
        { inline_data: { mime_type: request.imageMime || "image/jpeg", data: request.imageBase64 } },
        { text: normalizedMsgs[normalizedMsgs.length - 1]?.content || "Extract and transcribe all study content accurately." },
      ],
    });
  } else if (request.audioBase64) {
    for (let i = 0; i < normalizedMsgs.length - 1; i++) {
      const m = normalizedMsgs[i];
      contents.push({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      });
    }
    const lastUserPrompt =
      normalizedMsgs[normalizedMsgs.length - 1]?.content &&
      normalizedMsgs[normalizedMsgs.length - 1].content !== "[Voice message]"
        ? normalizedMsgs[normalizedMsgs.length - 1].content
        : "Listen carefully to the student's spoken audio and respond directly and naturally.";
    contents.push({
      role: "user",
      parts: [
        { inline_data: { mime_type: request.audioMime || "audio/webm", data: request.audioBase64 } },
        { text: lastUserPrompt },
      ],
    });
  } else {
    for (const m of normalizedMsgs) {
      contents.push({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      });
    }
  }

  const baseGenConfig = {
    maxOutputTokens: Number(request.maxOutputTokens || 4096),
    temperature: request.temperature ?? 0.55,
  };

  const buildPayloadForModel = (modelName, allowFastThink) => ({
    ...(systemText ? { system_instruction: { parts: [{ text: systemText }] } } : {}),
    contents,
    generationConfig: {
      ...baseGenConfig,
      ...(allowFastThink && request.fastVoice && /gemini-2\.5/i.test(modelName)
        ? { thinkingConfig: { thinkingBudget: 0 } }
        : {}),
    },
  });

  const queue = [...new Set([entry.model, ...(entry.fallbackModels || [])].filter(Boolean))];
  const tried = new Set();
  let discoveredOnce = false;
  let allowFastThink = true;
  let lastError = null;

  while (queue.length > 0 && tried.size < 8) {
    const modelName = queue.shift();
    if (!modelName || tried.has(modelName)) continue;
    tried.add(modelName);

    const endpoint = request.stream
      ? `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:streamGenerateContent?alt=sse&key=${encodeURIComponent(entry.apiKey)}`
      : `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(entry.apiKey)}`;

    const res = await fetchImpl(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayloadForModel(modelName, allowFastThink)),
      signal,
    });

    if (!res.ok) {
      let errMsg = "";
      try {
        const j = await res.json();
        errMsg = j?.error?.message || "";
      } catch {}

      try {
        console.error("[NOVA Gemini]", modelName, res.status, String(errMsg || "").slice(0, 180));
      } catch {}

      // If thinkingConfig wasn't supported by a variant, strip it and retry same model once cleanly
      if (res.status === 400 && allowFastThink && /thinking/i.test(errMsg)) {
        allowFastThink = false;
        tried.delete(modelName);
        queue.unshift(modelName);
        continue;
      }

      lastError = classifyHttpError(entry.id, res.status, errMsg, modelName);

      // Auth rejection or rate limit: throw immediately so chain can switch to fallback provider
      if (res.status === 401 || res.status === 403 || res.status === 429) {
        throw lastError;
      }

      // If Google suggests a replacement model in the error message, prioritize it next
      const suggested = String(errMsg || "").match(/use\s+models\/([a-z0-9._-]+)/i)?.[1];
      if (suggested && !tried.has(suggested) && !queue.includes(suggested)) {
        queue.unshift(suggested);
      }

      // On first failure (404/400/5xx), dynamically discover live generateContent models for this API key
      if (!discoveredOnce) {
        discoveredOnce = true;
        const liveModels = await discoverGeminiModels(entry.apiKey, fetchImpl, signal);
        for (const lm of liveModels) {
          if (!tried.has(lm) && !queue.includes(lm)) {
            queue.push(lm);
          }
        }
      }

      continue;
    }

    if (request.stream && res.body) {
      let fullText = "";
      let streamDeltaEmitted = false;
      await consumeSseLines(res.body, (jsonStr) => {
        try {
          const parsed = JSON.parse(jsonStr);
          const parts = parsed?.candidates?.[0]?.content?.parts || [];
          for (const part of parts) {
            if (part?.thought) continue;
            if (typeof part?.text === "string" && part.text.length > 0) {
              fullText += part.text;
              streamDeltaEmitted = true;
              onDelta?.(part.text);
            }
          }
        } catch {}
      });
      if (!fullText.trim()) {
        if (!streamDeltaEmitted && queue.length > 0) {
          lastError = new NovaProviderError("Empty response received from model stream.", {
            code: "PROVIDER_ERROR",
            status: 502,
            retryable: true,
            provider: entry.id,
            diagnosticCode: `gemini:empty_stream:${modelName}`,
          });
          continue;
        }
        throw new NovaProviderError("Empty response received from model stream.", {
          code: "PROVIDER_ERROR",
          status: 502,
          retryable: true,
          provider: entry.id,
          diagnosticCode: `gemini:empty_stream:${modelName}`,
        });
      }
      return { text: fullText, provider: entry.id, model: modelName };
    }

    const data = await res.json();
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const nonThought = parts.filter((p) => !p?.thought).map((p) => p?.text || "").join("");
    const text = nonThought.trim() ? nonThought : parts.map((p) => p?.text || "").join("");
    if (!text.trim()) {
      lastError = new NovaProviderError("Model returned an empty response.", {
        code: "PROVIDER_ERROR",
        status: 502,
        retryable: true,
        provider: entry.id,
        diagnosticCode: `gemini:empty_body:${modelName}`,
      });
      continue;
    }
    return { text, provider: entry.id, model: modelName };
  }

  throw (
    lastError ||
    new NovaProviderError("NOVA AI could not complete this request right now. Please try again shortly.", {
      code: "PROVIDER_ERROR",
      status: 502,
      retryable: true,
      provider: entry.id,
    })
  );
}

async function callOpenAiCompatible(entry, request, { fetchImpl, signal, onDelta }) {
  const systemText = String(request.systemInstruction || "").trim();
  const normalizedMsgs = normalizeMessages(request.messages);

  const messages = [];
  if (systemText) messages.push({ role: "system", content: systemText });
  if (request.imageBase64) {
    messages.push({
      role: "user",
      content: [
        { type: "text", text: normalizedMsgs[normalizedMsgs.length - 1]?.content || "Extract study content." },
        { type: "image_url", image_url: { url: `data:${request.imageMime || "image/jpeg"};base64,${request.imageBase64}` } },
      ],
    });
  } else {
    for (const m of normalizedMsgs) messages.push(m);
  }

  const headers = {
    Authorization: `Bearer ${entry.apiKey}`,
    "Content-Type": "application/json",
  };
  if (entry.id === "openrouter") {
    headers["HTTP-Referer"] = process.env.APP_URL || "https://studybuddy-vercel-ashen.vercel.app";
    headers["X-Title"] = "Astrivo NOVA";
  }

  const res = await fetchImpl(entry.baseUrl, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: entry.model,
      messages,
      max_tokens: Number(request.maxOutputTokens || 4096),
      temperature: request.temperature ?? 0.55,
      stream: Boolean(request.stream),
    }),
    signal,
  });

  if (!res.ok) {
    let errMsg = "";
    try {
      const j = await res.json();
      errMsg = j?.error?.message || "";
    } catch {}
    throw classifyHttpError(entry.id, res.status, errMsg);
  }

  if (request.stream && res.body) {
    let fullText = "";
    await consumeSseLines(res.body, (jsonStr) => {
      try {
        const parsed = JSON.parse(jsonStr);
        const delta = parsed?.choices?.[0]?.delta?.content;
        if (typeof delta === "string" && delta.length > 0) {
          fullText += delta;
          onDelta?.(delta);
        }
      } catch {}
    });
    if (!fullText.trim()) {
      throw new NovaProviderError("Empty response from secondary AI stream.", {
        code: "PROVIDER_ERROR",
        status: 502,
        retryable: true,
        provider: entry.id,
      });
    }
    return { text: fullText, provider: entry.id, model: entry.model };
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content || "";
  if (!String(text).trim()) {
    throw new NovaProviderError("Empty completion response.", {
      code: "PROVIDER_ERROR",
      status: 502,
      retryable: true,
      provider: entry.id,
    });
  }
  return { text: String(text), provider: entry.id, model: entry.model };
}

async function callClaude(entry, request, { fetchImpl, signal, onDelta }) {
  const systemText = String(request.systemInstruction || "").trim();
  const normalizedMsgs = normalizeMessages(request.messages);

  const res = await fetchImpl(entry.baseUrl, {
    method: "POST",
    headers: {
      "x-api-key": entry.apiKey,
      "anthropic-version": "2023-06-01",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: entry.model,
      max_tokens: Number(request.maxOutputTokens || 4096),
      ...(systemText ? { system: systemText } : {}),
      messages: normalizedMsgs,
      stream: Boolean(request.stream),
    }),
    signal,
  });

  if (!res.ok) {
    let errMsg = "";
    try {
      const j = await res.json();
      errMsg = j?.error?.message || "";
    } catch {}
    throw classifyHttpError(entry.id, res.status, errMsg);
  }

  if (request.stream && res.body) {
    let fullText = "";
    await consumeSseLines(res.body, (jsonStr) => {
      try {
        const parsed = JSON.parse(jsonStr);
        if (parsed?.type === "content_block_delta" && typeof parsed?.delta?.text === "string") {
          fullText += parsed.delta.text;
          onDelta?.(parsed.delta.text);
        }
      } catch {}
    });
    if (!fullText.trim()) {
      throw new NovaProviderError("Empty completion from Claude.", { code: "PROVIDER_ERROR", status: 502, retryable: true, provider: entry.id });
    }
    return { text: fullText, provider: entry.id, model: entry.model };
  }

  const data = await res.json();
  const text = (data?.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n");
  if (!text.trim()) {
    throw new NovaProviderError("Empty response from Claude.", { code: "PROVIDER_ERROR", status: 502, retryable: true, provider: entry.id });
  }
  return { text, provider: entry.id, model: entry.model };
}

async function invokeSingleAdapter(entry, request, deps) {
  if (entry.id === "gemini") return callGemini(entry, request, deps);
  if (entry.id === "claude") return callClaude(entry, request, deps);
  return callOpenAiCompatible(entry, request, deps);
}

/**
 * Executes a NOVA completion or stream request across the configured provider chain
 * with timeout guards, smart single retry, and transparent fallback.
 */
async function executeNovaChain(request, options = {}) {
  const cfg = getNovaConfig();
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const timeoutMs = Math.max(2000, Number(options.timeoutMs || cfg.requestTimeoutMs));
  const chain = options.providerChain || buildProviderChain();

  if (!chain.length) {
    const setup = getSetupInstructions();
    const err = new NovaProviderError(
      "NOVA is temporarily unavailable right now. Please try again later or contact an administrator.",
      { code: "NO_AI_PROVIDER_CONFIGURED", status: 503, retryable: false, diagnosticCode: "unconfigured" }
    );
    err.adminSetup = setup;
    throw err;
  }

  let lastErr = null;
  let emittedAnyDelta = false;

  const wrappedOnDelta = (chunk) => {
    emittedAnyDelta = true;
    options.onDelta?.(chunk);
  };

  for (const entry of chain) {
    // Allow 1 retry on transient 5xx/network only when no chunks have already streamed
    const maxAttempts = 2;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const controller = new AbortController();
      const timeoutHandle = setTimeout(() => controller.abort(new Error("NOVA_TIMEOUT")), timeoutMs);

      const onExternalAbort = () => controller.abort(options.signal?.reason || new Error("CLIENT_ABORTED"));
      if (options.signal) {
        if (options.signal.aborted) {
          clearTimeout(timeoutHandle);
          throw new NovaProviderError("Generation stopped by user.", { code: "ABORTED", status: 499 });
        }
        options.signal.addEventListener("abort", onExternalAbort, { once: true });
      }

      try {
        const result = await invokeSingleAdapter(entry, request, {
          fetchImpl,
          signal: controller.signal,
          onDelta: request.stream ? wrappedOnDelta : undefined,
        });
        clearTimeout(timeoutHandle);
        if (options.signal) options.signal.removeEventListener("abort", onExternalAbort);
        return result;
      } catch (rawErr) {
        clearTimeout(timeoutHandle);
        if (options.signal) options.signal.removeEventListener("abort", onExternalAbort);

        if (options.signal?.aborted) {
          throw new NovaProviderError("Generation stopped.", { code: "ABORTED", status: 499, provider: entry.id });
        }

        let err = rawErr;
        if (!(err instanceof NovaProviderError)) {
          const isTimeout = rawErr?.name === "AbortError" || String(rawErr?.message || "").includes("NOVA_TIMEOUT");
          err = new NovaProviderError(
            isTimeout ? "AI request timed out. Retrying or switching backup route." : rawErr?.message || "Network error reaching AI provider.",
            { code: isTimeout ? "TIMEOUT" : "PROVIDER_ERROR", status: isTimeout ? 504 : 502, retryable: true, provider: entry.id }
          );
        }
        lastErr = err;

        // If chunks already reached the browser, do not replay from fallback mid-sentence
        if (emittedAnyDelta) throw err;

        // Skip second attempt on non-retryable auth/quota errors and move directly to fallback provider
        if (!err.retryable || err.code === "RATE_LIMITED" || attempt >= maxAttempts) {
          break;
        }
        await new Promise((r) => setTimeout(r, 250));
      }
    }
  }

  throw lastErr || new NovaProviderError("All configured AI providers failed to respond.", { code: "PROVIDER_ERROR", status: 502 });
}

module.exports = {
  NovaProviderError,
  classifyHttpError,
  executeNovaChain,
};
