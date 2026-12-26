// Vercel Serverless Function: Authenticated Study Email Notification via Resend
const { checkRateLimit, getClientIp, parseBody, requireStudentSession, setSecurityHeaders } = require("../server/security");

function escapeHtml(raw) {
  return String(raw || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

module.exports = async (req, res) => {
  setSecurityHeaders(res);
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const auth = await requireStudentSession(req, res, true);
  if (!auth) return;

  const rl = checkRateLimit(`notify:${auth.user.id}:${getClientIp(req)}`, { windowMs: 60_000, max: 6 });
  if (!rl.allowed) {
    return res.status(429).json({ error: "Notification rate limit reached. Please wait a minute." });
  }

  try {
    const body = parseBody(req);
    const recipientEmail = String(auth.user.email || "").trim();
    if (!recipientEmail || !recipientEmail.includes("@")) {
      return res.status(400).json({ error: "No verified account email found." });
    }

    const name = escapeHtml(String(body.name || auth.user.name || "Scholar").slice(0, 60));
    const subject = String(body.subject || "Astrivo Study Reminder")
      .replace(/[\r\n]/g, " ")
      .trim()
      .slice(0, 120);
    const safeMessage = escapeHtml(String(body.message || "").slice(0, 800));

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return res.status(200).json({
        sent: false,
        mode: "browser-only",
        message: "Browser notifications are active.",
      });
    }

    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM || "Astrivo <onboarding@resend.dev>",
        to: [recipientEmail],
        subject,
        html: `<div style="font-family:Inter,sans-serif;padding:20px;background:#0B1226;color:#f8fafc;border-radius:14px;">
          <h2 style="color:#7C8BFF;margin:0 0 10px;">Astrivo · Hi ${name}</h2>
          <p style="font-size:15px;line-height:1.5;color:#e2e8f0;">${safeMessage}</p>
          <p style="font-size:12px;color:#94a3b8;margin-top:16px;">Sent to your authenticated Astrivo account.</p>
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
