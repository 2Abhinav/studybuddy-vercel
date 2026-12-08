// Provider-Independent AI Adapters, Normalization, Streaming, Retries & Graceful Fallback
const { buildProviderChain, getNovaConfig, getSetupInstructions } = require("./config");

class NovaProviderError extends Error {
  constructor(message, opts = {}) {
    super(message);
    this.name = "NovaProviderError";
    this.code = opts.code || "PROVIDER_ERROR";
    this.status = opts.status || 502;
    this.retryable = Boolean(opts.retryable);
    this.provider = opts.provider || "";
  }
}

function classifyHttpError(providerId, status, rawMessage = "") {
  const msg = String(rawMessage || "").trim();
  if (status === 401 || status === 403) {
    return new NovaProviderError(
      "AI service credentials were rejected. Check the server API key configuration.",
      { code: "INVALID_CREDENTIALS", status: 502, retryable: false, provider: providerId }
    );
  }
  if (status === 429) {
    return new NovaProviderError(
      "NOVA is receiving heavy traffic right now. Please wait a moment and try again.",
      { code: "RATE_LIMITED", status: 429, retryable: true, provider: providerId }
    );
  }
  if (status === 400) {
    return new NovaProviderError(
      msg ? `Request could not be processed: ${msg.slice(0, 180)}` : "Invalid AI request payload.",
      { code: "BAD_REQUEST", status: 400, retryable: false, provider: providerId }
    );
  }
  if (status >= 500 || status === 408) {
    return new NovaProviderError(
      "AI service is temporarily unavailable. Trying backup route or please retry shortly.",
      { code: "PROVIDER_ERROR", status: 502, retryable: true, provider: providerId }
    );
  }
  return new NovaProviderError(
    msg ? msg.slice(0, 200) : `AI request failed (${status}).`,
    { code: "PROVIDER_ERROR", status: 502, retryable: false, provider: providerId }
  );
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
  } else {
    for (const m of normalizedMsgs) {
      contents.push({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      });
    }
  }

  const payload = {
    ...(systemText ? { system_instruction: { parts: [{ text: systemText }] } } : {}),
    contents,
    generationConfig: {
      maxOutputTokens: Number(request.maxOutputTokens || 4096),
      temperature: request.temperature ?? 0.55,
    },
  };

  const candidateModels = [...new Set([entry.model, ...(entry.fallbackModels || [])])];
  let lastError = null;

  for (const modelName of candidateModels) {
    const endpoint = request.stream
      ? `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:streamGenerateContent?alt=sse&key=${encodeURIComponent(entry.apiKey)}`
      : `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(entry.apiKey)}`;

    const res = await fetchImpl(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal,
    });

    if (!res.ok) {
      let errMsg = "";
      try {
        const j = await res.json();
        errMsg = j?.error?.message || "";
      } catch {}
      // If specific model ID isn't found (404) or retired/deprecated, try next candidate model
      if (res.status === 404 || /no longer available|not found|deprecated|not supported for/i.test(errMsg)) {
        lastError = classifyHttpError(entry.id, res.status, errMsg);
        continue;
      }
      throw classifyHttpError(entry.id, res.status, errMsg);
    }

    if (request.stream && res.body) {
      let fullText = "";
      await consumeSseLines(res.body, (jsonStr) => {
        try {
          const parsed = JSON.parse(jsonStr);
          const parts = parsed?.candidates?.[0]?.content?.parts || [];
          for (const part of parts) {
            if (typeof part?.text === "string" && part.text.length > 0) {
              fullText += part.text;
              onDelta?.(part.text);
            }
          }
        } catch {}
      });
      if (!fullText.trim()) {
        throw new NovaProviderError("Empty response received from model stream.", {
          code: "PROVIDER_ERROR",
          status: 502,
          retryable: true,
          provider: entry.id,
        });
      }
      return { text: fullText, provider: entry.id, model: modelName };
    }

    const data = await res.json();
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const text = parts.map((p) => p?.text || "").join("");
    if (!text.trim()) {
      throw new NovaProviderError("Model returned an empty response.", {
        code: "PROVIDER_ERROR",
        status: 502,
        retryable: true,
        provider: entry.id,
      });
    }
    return { text, provider: entry.id, model: modelName };
  }

  throw lastError || new NovaProviderError("Gemini model could not be reached.", { code: "PROVIDER_ERROR", status: 502, provider: entry.id });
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
      "NOVA AI is not configured on the server yet. Add GEMINI_API_KEY (or OPENROUTER_API_KEY) to your server environment variables.",
      { code: "NO_AI_PROVIDER_CONFIGURED", status: 503, retryable: false }
    );
    err.setup = setup;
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
