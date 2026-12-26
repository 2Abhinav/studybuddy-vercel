// Vercel Serverless Function: Real-Time Co-Study Room (Turso libSQL / SQLite Persistent & Authenticated)
const { getDbInfo, queryOne, execRaw } = require("../server/database");
const { ensureSchema } = require("../server/migrations");
const { parseBody, requireStudentSession, setSecurityHeaders } = require("../server/security");

function sanitizeText(s, maxLen = 200) {
  return String(s || "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .trim()
    .slice(0, maxLen);
}

async function loadRoom(code) {
  await ensureSchema();
  const isTurso = getDbInfo().mode === "turso";
  const row = await queryOne(`SELECT state_json FROM co_study_rooms WHERE room_code = ?`, [code]);
  if (row?.state_json) {
    try {
      const parsed = JSON.parse(row.state_json);
      if (parsed && typeof parsed === "object") {
        return { room: parsed, cloud: isTurso };
      }
    } catch {}
  }
  return { room: { members: {}, cheers: [], timer: null }, cloud: isTurso };
}

async function saveRoom(code, state) {
  const nowIso = new Date().toISOString();
  await execRaw(
    `INSERT INTO co_study_rooms (room_code, state_json, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(room_code) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at`,
    [code, JSON.stringify(state), nowIso]
  );
}

module.exports = async (req, res) => {
  setSecurityHeaders(res);
  if (!["GET", "POST"].includes(req.method || "")) {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const auth = await requireStudentSession(req, res, req.method === "POST");
  if (!auth) return;

  try {
    const body = parseBody(req);
    let queryCode = req.query?.code;
    if (!queryCode && req.url) {
      try {
        queryCode = new URL(req.url, "http://localhost").searchParams.get("code");
      } catch {}
    }
    const rawCode = queryCode || body.code || "NIGHT-OWLS";
    const code = String(rawCode).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 24).toUpperCase() || "NIGHT-OWLS";
    const { room, cloud } = await loadRoom(code);

    const now = Date.now();
    room.members = room.members || {};
    room.cheers = Array.isArray(room.cheers) ? room.cheers : [];

    // Prune inactive > 2 min
    for (const [mid, m] of Object.entries(room.members)) {
      if (now - (m?.updated || 0) > 120000) delete room.members[mid];
    }

    if (req.method === "POST") {
      const displayName = sanitizeText(body.name || auth.user.name || "Scholar", 40) || "Scholar";
      if (body.action === "heartbeat" && body.memberId) {
        const mid = sanitizeText(body.memberId, 48);
        if (mid) {
          room.members[mid] = {
            name: displayName,
            status: sanitizeText(body.status || "Online", 32),
            xp: Math.max(0, Number(body.xp || 0) || 0),
            level: Math.max(1, Number(body.level || 1) || 1),
            updated: now,
          };
        }
      } else if (body.action === "start_timer") {
        const mins = Math.max(1, Math.min(180, Number(body.minutes || 25) || 25));
        const topic = sanitizeText(body.topic || "Group Sprint", 60) || "Group Sprint";
        room.timer = {
          end: now + mins * 60000,
          topic,
          host: displayName,
        };
        room.cheers.push(`🚀 ${displayName} started a ${mins}m group sprint: ${topic}`);
      } else if (body.action === "stop_timer") {
        room.timer = null;
      } else if (body.action === "message" && body.text) {
        const hhmm = new Date().toTimeString().slice(0, 5);
        const prefix = sanitizeText(body.prefix || "💬", 8) || "💬";
        const msg = sanitizeText(body.text, 240);
        if (msg) room.cheers.push(`${prefix} ${displayName}: ${msg} (${hhmm})`);
      }

      if (room.timer && room.timer.end <= now) {
        room.cheers.push(`🎉 Group Sprint (${sanitizeText(room.timer.topic, 60)}) complete!`);
        room.timer = null;
      }
      room.cheers = room.cheers.slice(-30);
      await saveRoom(code, room);
    }

    return res.status(200).json({ code, room, cloud });
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Room sync error" });
  }
};
