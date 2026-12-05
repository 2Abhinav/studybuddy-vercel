// Vercel Serverless Function: Multi-provider AI Tutor & Vision OCR (Gemini Free / Groq Free / Claude)

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const {
      provider = "gemini",
      apiKey = "",
      prompt = "",
      notes = "",
      history = [],
      systemOverride = "",
      imageBase64 = "",
      imageMime = "image/jpeg",
    } = body;

    const visionPrompt =
      prompt ||
      "Extract and organize ALL study content from this image or document with 100% accuracy. Fix broken line wraps, preserve formulas and headings, and format key definitions clearly as 'Term: definition' or complete 'X is Y' sentences so summaries and flashcards work cleanly. Do not add commentary.";

    const systemText =
      systemOverride ||
      `You are Nova, Astrivo's concise, accurate AI study tutor. Ground your answers in the student's notes below when relevant.\n\nSTUDENT NOTES:\n${String(notes).slice(0, 14000)}`;

    if (provider === "gemini") {
      const key = (apiKey || process.env.GEMINI_API_KEY || "").trim();
      if (!key) return res.status(400).json({ error: "Missing Gemini API key." });

      const contents = [];
      if (!imageBase64) {
        for (const m of history.slice(-6)) {
          contents.push({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: String(m.content || "") }],
          });
        }
        contents.push({ role: "user", parts: [{ text: prompt }] });
      } else {
        contents.push({
          role: "user",
          parts: [
            { inline_data: { mime_type: imageMime, data: imageBase64 } },
            { text: visionPrompt },
          ],
        });
      }

      const payload = imageBase64
        ? { contents }
        : { system_instruction: { parts: [{ text: systemText }] }, contents };

      let lastErr = "Gemini request failed";
      for (const model of ["gemini-2.5-flash", "gemini-2.0-flash"]) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
        const r = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await r.json();
        if (r.ok && data?.candidates?.[0]?.content?.parts?.[0]?.text) {
          return res.status(200).json({ text: data.candidates[0].content.parts[0].text });
        }
        lastErr = data?.error?.message || `Gemini HTTP ${r.status}`;
      }
      return res.status(502).json({ error: lastErr });
    }

    if (provider === "groq") {
      const key = (apiKey || process.env.GROQ_API_KEY || "").trim();
      if (!key) return res.status(400).json({ error: "Missing Groq API key." });

      const messages = [{ role: "system", content: systemText }];
      for (const m of history.slice(-6)) {
        messages.push({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content || "") });
      }
      messages.push({ role: "user", content: prompt });

      const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages,
          temperature: 0.4,
        }),
      });
      const data = await r.json();
      if (r.ok && data?.choices?.[0]?.message?.content) {
        return res.status(200).json({ text: data.choices[0].message.content });
      }
      return res.status(502).json({ error: data?.error?.message || `Groq HTTP ${r.status}` });
    }

    if (provider === "claude") {
      const key = (apiKey || process.env.ANTHROPIC_API_KEY || "").trim();
      if (!key) return res.status(400).json({ error: "Missing Anthropic API key." });

      const messages = [];
      if (!imageBase64) {
        for (const m of history.slice(-6)) {
          messages.push({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content || "") });
        }
        messages.push({ role: "user", content: prompt });
      } else {
        messages.push({
          role: "user",
          content: [
            imageMime === "application/pdf"
              ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: imageBase64 } }
              : { type: "image", source: { type: "base64", media_type: imageMime, data: imageBase64 } },
            { type: "text", text: visionPrompt },
          ],
        });
      }

      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": key,
          "anthropic-version": "2023-06-01",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: process.env.STUDYBUDDY_MODEL || "claude-sonnet-4-5",
          max_tokens: 1400,
          system: imageBase64 ? "Transcribe study notes cleanly." : systemText,
          messages,
        }),
      });
      const data = await r.json();
      const text = (data?.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n");
      if (r.ok && text) {
        return res.status(200).json({ text });
      }
      return res.status(502).json({ error: data?.error?.message || `Claude HTTP ${r.status}` });
    }

    return res.status(400).json({ error: `Unknown provider: ${provider}` });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Internal AI proxy error" });
  }
};
