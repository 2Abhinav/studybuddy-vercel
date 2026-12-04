// Vercel Serverless Function: Cloud Data Sync (Optional Supabase Postgres Persistence)

module.exports = async (req, res) => {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    return res.status(200).json({ cloud: false, message: "Using local browser storage + JSON backup." });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const userId = String(req.query?.userId || body.userId || "").trim();
    if (!userId) return res.status(400).json({ error: "Missing userId" });

    if (req.method === "GET") {
      const r = await fetch(
        `${url}/rest/v1/studybuddy_profiles?user_id=eq.${encodeURIComponent(userId)}&select=data,updated_at`,
        { headers: { apikey: key, Authorization: `Bearer ${key}` } }
      );
      const rows = await r.json();
      return res.status(200).json({ cloud: true, data: rows[0]?.data || null });
    }

    if (req.method === "POST") {
      const r = await fetch(`${url}/rest/v1/studybuddy_profiles`, {
        method: "POST",
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates",
        },
        body: JSON.stringify({
          user_id: userId,
          data: body.data || {},
          updated_at: new Date().toISOString(),
        }),
      });
      if (!r.ok) {
        const txt = await r.text();
        return res.status(502).json({ error: txt });
      }
      return res.status(200).json({ cloud: true, ok: true });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Cloud sync error" });
  }
};
