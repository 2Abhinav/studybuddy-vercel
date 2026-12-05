// Vercel Serverless Function: Optional Email Notification via Resend (Free tier)

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const { email, name = "Bestie", subject = "StudyBuddy Alert", message = "" } = body;
    if (!email || !String(email).includes("@")) {
      return res.status(400).json({ error: "Valid email required." });
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return res.status(200).json({
        sent: false,
        mode: "browser-only",
        message: "Browser notifications active! Add RESEND_API_KEY in Vercel Env Vars to also send real emails.",
      });
    }

    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM || "StudyBuddy <onboarding@resend.dev>",
        to: [email],
        subject,
        html: `<div style="font-family:sans-serif;padding:20px;background:#070b1a;color:#f8fafc;border-radius:14px;">
          <h2 style="color:#38bdf8;margin:0 0 10px;">📚 StudyBuddy · Yo ${name}!</h2>
          <p style="font-size:15px;line-height:1.5;color:#e2e8f0;">${message}</p>
          <p style="font-size:12px;color:#94a3b8;margin-top:16px;">Stay locked in ⚡</p>
        </div>`,
      }),
    });

    const data = await r.json();
    if (!r.ok) return res.status(502).json({ error: data?.message || "Email provider error" });
    return res.status(200).json({ sent: true, id: data.id });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Notification error" });
  }
};
