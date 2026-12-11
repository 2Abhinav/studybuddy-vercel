// NOVA Server Configuration & Provider Registry (Never exposes keys to client JS)

const KNOWN_PROVIDERS = ["gemini", "openrouter", "openai", "grok", "groq", "claude"];

function readEnv(...candidateNames) {
  const envEntries = Object.entries(process.env || {});
  for (const name of candidateNames) {
    const direct = process.env[name];
    if (typeof direct === "string" && direct.trim()) return direct.trim();
    const targetLower = name.toLowerCase();
    const match = envEntries.find(([k, v]) => k.toLowerCase() === targetLower && typeof v === "string" && v.trim());
    if (match) return match[1].trim();
  }
  return "";
}

function getProviderEntry(id) {
  const cleanId = String(id || "").trim().toLowerCase();
  switch (cleanId) {
    case "gemini":
      return {
        id: "gemini",
        apiKey: readEnv("GEMINI_API_KEY", "GOOGLE_GEMINI_API_KEY", "GOOGLE_API_KEY"),
        model: readEnv("GEMINI_MODEL") || "gemini-2.5-flash",
        fallbackModels: [
          "gemini-2.5-flash",
          "gemini-2.5-flash-lite",
          "gemini-flash-latest",
          "gemini-3.8-flash",
          "gemini-3-flash-preview",
          "gemini-2.0-flash",
        ],
      };
    case "openrouter":
      return {
        id: "openrouter",
        apiKey: readEnv("OPENROUTER_API_KEY"),
        model: readEnv("OPENROUTER_MODEL") || "google/gemini-2.0-flash-exp:free",
        baseUrl: "https://openrouter.ai/api/v1/chat/completions",
      };
    case "openai":
      return {
        id: "openai",
        apiKey: readEnv("OPENAI_API_KEY"),
        model: readEnv("OPENAI_MODEL") || "gpt-4o-mini",
        baseUrl: readEnv("OPENAI_BASE_URL") || "https://api.openai.com/v1/chat/completions",
      };
    case "grok":
    case "xai":
      return {
        id: "grok",
        apiKey: readEnv("XAI_API_KEY", "GROK_API_KEY"),
        model: readEnv("XAI_MODEL", "GROK_MODEL") || "grok-2-latest",
        baseUrl: "https://api.x.ai/v1/chat/completions",
      };
    case "groq":
      return {
        id: "groq",
        apiKey: readEnv("GROQ_API_KEY"),
        model: readEnv("GROQ_MODEL") || "llama-3.3-70b-versatile",
        baseUrl: "https://api.groq.com/openai/v1/chat/completions",
      };
    case "claude":
    case "anthropic":
      return {
        id: "claude",
        apiKey: readEnv("ANTHROPIC_API_KEY", "CLAUDE_API_KEY"),
        model: readEnv("CLAUDE_MODEL", "ANTHROPIC_MODEL") || "claude-sonnet-4-5",
        baseUrl: "https://api.anthropic.com/v1/messages",
      };
    default:
      return null;
  }
}

function getNovaConfig() {
  const primary = String(process.env.NOVA_PRIMARY_PROVIDER || "gemini").trim().toLowerCase();
  const fallback = String(process.env.NOVA_FALLBACK_PROVIDER || "openrouter").trim().toLowerCase();
  const maxOutputTokens = Math.max(512, Math.min(8192, Number(process.env.NOVA_MAX_OUTPUT_TOKENS || 4096) || 4096));
  const requestTimeoutMs = Math.max(5000, Math.min(90000, Number(process.env.NOVA_REQUEST_TIMEOUT_MS || 45000) || 45000));
  const rateLimitPerMin = Math.max(3, Math.min(120, Number(process.env.NOVA_RATE_LIMIT_PER_MIN || 20) || 20));
  const rateLimitPerDay = Math.max(20, Math.min(2000, Number(process.env.NOVA_RATE_LIMIT_PER_DAY || 250) || 250));

  return {
    primary,
    fallback,
    maxOutputTokens,
    requestTimeoutMs,
    rateLimitPerMin,
    rateLimitPerDay,
  };
}

function buildProviderChain() {
  const cfg = getNovaConfig();
  const order = [];
  const seen = new Set();

  const tryPush = (rawId) => {
    const entry = getProviderEntry(rawId);
    if (!entry || seen.has(entry.id) || !entry.apiKey) return;
    seen.add(entry.id);
    order.push(entry);
  };

  tryPush(cfg.primary);
  tryPush(cfg.fallback);
  for (const id of KNOWN_PROVIDERS) {
    tryPush(id);
  }
  return order;
}

function isAnyProviderConfigured() {
  return buildProviderChain().length > 0;
}

function getSetupInstructions() {
  const cfg = getNovaConfig();
  return {
    configured: isAnyProviderConfigured(),
    primaryConfigured: Boolean(getProviderEntry(cfg.primary)?.apiKey),
    fallbackConfigured: Boolean(getProviderEntry(cfg.fallback)?.apiKey),
    requiredEnvVars: [
      "GEMINI_API_KEY (Primary — get a free key at https://aistudio.google.com/apikey)",
      "OPENROUTER_API_KEY (Fallback — optional free/compatible models at https://openrouter.ai/keys)",
    ],
    steps: [
      "Create a Google Gemini API key in Google AI Studio.",
      "Open Vercel -> Project Settings -> Environment Variables (or local .env) and add GEMINI_API_KEY.",
      "Optionally add OPENROUTER_API_KEY as your automatic fallback provider.",
      "Redeploy or restart the server and send a message to NOVA.",
    ],
  };
}

function getAdminProviderDiagnostics() {
  const cfg = getNovaConfig();
  const providers = KNOWN_PROVIDERS.map((id) => {
    const entry = getProviderEntry(id);
    return {
      id,
      configured: Boolean(entry?.apiKey),
      model: entry?.model || "",
      isPrimary: id === cfg.primary,
      isFallback: id === cfg.fallback,
    };
  });
  return {
    configured: isAnyProviderConfigured(),
    primary: cfg.primary,
    fallback: cfg.fallback,
    providers,
  };
}

module.exports = {
  KNOWN_PROVIDERS,
  buildProviderChain,
  getAdminProviderDiagnostics,
  getNovaConfig,
  getProviderEntry,
  getSetupInstructions,
  isAnyProviderConfigured,
};
