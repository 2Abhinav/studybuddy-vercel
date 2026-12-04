// Vercel Serverless Function: Real-Time Co-Study Room (Supabase REST or warm fallback)

global.__sbRooms = global.__sbRooms || {};

async function loadRoom(code) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (url && key) {
    const r = await fetch(`${url}/rest/v1/studybuddy_rooms?room_code=eq.${encodeURIComponent(code)}&select=state`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (r.ok) {
      const rows = await r.json();
      if (rows[0]?.state) return { room: rows[0].state, cloud: true };
    }
    return { room: { members: {}, cheers: [], timer: null }, cloud: true };
  }
  if (!global.__sbRooms[code]) {
    global.__sbRooms[code] = { members: {}, cheers: [], timer: null };
  }
  return { room: global.__sbRooms[code], cloud: false };
}

async function saveRoom(code, state) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (url && key) {
    await fetch(`${url}/rest/v1/studybuddy_rooms`, {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates",
      },
      body: JSON.stringify({ room_code: code, state, updated_at: new Date().toISOString() }),
    });
  } else {
    global.__sbRooms[code] = state;
  }
}

module.exports = async (req, res) => {
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const code = String(req.query?.code || body.code || "NIGHT-OWLS").trim().toUpperCase() || "NIGHT-OWLS";
    const { room, cloud } = await loadRoom(code);

    const now = Date.now();
    room.members = room.members || {};
    room.cheers = room.cheers || [];

    // Prune inactive > 2 min
    for (const [mid, m] of Object.entries(room.members)) {
      if (now - (m.updated || 0) > 120000) delete room.members[mid];
    }

    if (req.method === "POST") {
      if (body.action === "heartbeat" && body.memberId) {
        room.members[body.memberId] = {
          name: body.name || "Scholar",
          status: body.status || "Online",
          xp: Number(body.xp || 0),
          level: Number(body.level || 1),
          updated: now,
        };
      } else if (body.action === "start_timer") {
        const mins = Math.max(1, Number(body.minutes || 25));
        room.timer = {
          end: now + mins * 60000,
          topic: body.topic || "Group Sprint",
          host: body.name || "Scholar",
        };
        room.cheers.push(`🚀 ${body.name || "Scholar"} started a ${mins}m group sprint: ${room.timer.topic}`);
      } else if (body.action === "stop_timer") {
        room.timer = null;
      } else if (body.action === "message" && body.text) {
        const hhmm = new Date().toTimeString().slice(0, 5);
        room.cheers.push(`${body.prefix || "💬"} ${body.name || "Scholar"}: ${String(body.text).slice(0, 240)} (${hhmm})`);
      }

      if (room.timer && room.timer.end <= now) {
        room.cheers.push(`🎉 Group Sprint (${room.timer.topic}) complete!`);
        room.timer = null;
      }
      room.cheers = room.cheers.slice(-30);
      await saveRoom(code, room);
    }

    return res.status(200).json({ code, room, cloud });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Room sync error" });
  }
};
