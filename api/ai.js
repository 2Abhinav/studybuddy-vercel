// Legacy /api/ai endpoint replaced cleanly: routes image/OCR polish through NOVA's authenticated backend pipeline
const { setSecurityHeaders, requireStudentSession, parseBody } = require("../server/security");
const { executeNovaChain } = require("../server/nova/adapters");
const { isAnyProviderConfigured } = require("../server/nova/config");

module.exports = async (req, res) => {
  setSecurityHeaders(res);
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const auth = await requireStudentSession(req, res, true);
  if (!auth) return;

  if (!isAnyProviderConfigured()) {
    return res.status(503).json({
      error: "Document AI assistance is temporarily unavailable. Please try again shortly.",
      code: "NO_AI_PROVIDER_CONFIGURED",
    });
  }

  try {
    const body = parseBody(req);
    const out = await executeNovaChain({
      systemInstruction:
        String(body.systemOverride || "") ||
        "Clean and organize extracted study text accurately with headings and 'Term: definition' pairs where relevant.",
      messages: [{ role: "user", content: String(body.prompt || "Transcribe this study content cleanly.") }],
      imageBase64: body.imageBase64 ? String(body.imageBase64) : "",
      imageMime: body.imageMime ? String(body.imageMime) : "image/jpeg",
      maxOutputTokens: 2400,
      temperature: 0.25,
      stream: false,
    });
    return res.status(200).json({ text: out.text });
  } catch (err) {
    return res.status(err.status || 502).json({ error: err.message || "AI service unavailable." });
  }
};
