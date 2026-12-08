const crypto = require("crypto");
const { queryAll, queryOne, withTransaction } = require("./database");
const { ensureSchema } = require("./migrations");
const { parseBody, requireStudentSession, setSecurityHeaders } = require("./security");

function getSubPath(req, basePrefix) {
  if (req.query?.route) {
    return Array.isArray(req.query.route) ? req.query.route.join("/") : String(req.query.route);
  }
  const raw = String(req.url || "").split("?")[0];
  return raw.replace(new RegExp(`^${basePrefix}/?`), "").replace(/\/+$/, "");
}

async function loadUserStudyState(userId) {
  const [notesRows, taskRows, sessionRows, cardRows, quizRows, metaRow, notifRows] = await Promise.all([
    queryAll(`SELECT title, content FROM notes WHERE user_id = ? ORDER BY updated_at DESC`, [userId]),
    queryAll(`SELECT id, subject, title, difficulty, hours, due_date, completed FROM tasks WHERE user_id = ? ORDER BY due_date ASC`, [userId]),
    queryAll(`SELECT subject, duration, completed_at FROM focus_sessions WHERE user_id = ? ORDER BY completed_at ASC`, [userId]),
    queryAll(`SELECT id, question, answer, box, due_date FROM flashcards WHERE user_id = ?`, [userId]),
    queryAll(`SELECT score, total_questions, completed_at FROM quizzes WHERE user_id = ? ORDER BY completed_at ASC`, [userId]),
    queryOne(`SELECT meta_json FROM user_study_meta WHERE user_id = ?`, [userId]),
    queryAll(`SELECT id, title, message, read, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`, [userId]),
  ]);

  let meta = {};
  try {
    meta = metaRow?.meta_json ? JSON.parse(metaRow.meta_json) : {};
  } catch {
    meta = {};
  }

  const notebooks = {};
  for (const n of notesRows) notebooks[n.title] = n.content;

  const cards = {};
  for (const c of cardRows) cards[c.id] = { box: Number(c.box || 0), due: c.due_date || "" };

  return {
    data: {
      ...meta,
      sessions: sessionRows.map((s) => ({
        date: String(s.completed_at).slice(0, 10),
        subject: s.subject,
        minutes: Number(s.duration || 0),
      })),
      tasks: taskRows.map((t) => ({
        id: t.id,
        subject: t.subject,
        title: t.title,
        due: t.due_date,
        hours: Number(t.hours || 1),
        difficulty: Number(t.difficulty || 3),
        done: Boolean(t.completed),
      })),
      quizzes: quizRows.map((q) => ({
        date: String(q.completed_at).slice(0, 10),
        score: Number(q.score || 0),
        total: Number(q.total_questions || 0),
      })),
      notebooks,
      cards,
    },
    notifications: notifRows,
  };
}

async function saveUserStudyState(userId, studyData) {
  const now = new Date().toISOString();
  const safeData = studyData && typeof studyData === "object" ? studyData : {};

  await withTransaction(async (tx) => {
    // Sync Notebooks cleanly scoped by user_id
    await tx.execute(`DELETE FROM notes WHERE user_id = ?`, [userId]);
    for (const [title, content] of Object.entries(safeData.notebooks || {})) {
      await tx.execute(
        `INSERT INTO notes (id, user_id, title, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
        [`note_${crypto.randomUUID()}`, userId, String(title).slice(0, 180), String(content || ""), now, now]
      );
    }

    // Sync Tasks scoped by user_id
    await tx.execute(`DELETE FROM tasks WHERE user_id = ?`, [userId]);
    for (const t of Array.isArray(safeData.tasks) ? safeData.tasks : []) {
      const diff = Number(t.difficulty || 3);
      const prio = diff >= 4 ? "HIGH" : diff <= 2 ? "LOW" : "MEDIUM";
      await tx.execute(
        `INSERT INTO tasks (id, user_id, subject, title, description, priority, difficulty, hours, due_date, completed, created_at, updated_at)
         VALUES (?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?)`,
        [
          `${userId}:${String(t.id || crypto.randomUUID())}`,
          userId,
          String(t.subject || "General"),
          String(t.title || "Untitled Task"),
          prio,
          diff,
          Number(t.hours || 1),
          String(t.due || now.slice(0, 10)),
          t.done ? 1 : 0,
          now,
          now,
        ]
      );
    }

    // Sync Focus Sessions
    await tx.execute(`DELETE FROM focus_sessions WHERE user_id = ?`, [userId]);
    for (const s of Array.isArray(safeData.sessions) ? safeData.sessions : []) {
      const stamp = `${String(s.date || now.slice(0, 10))}T12:00:00.000Z`;
      await tx.execute(
        `INSERT INTO focus_sessions (id, user_id, subject, duration, started_at, completed_at, status)
         VALUES (?, ?, ?, ?, ?, ?, 'COMPLETED')`,
        [`foc_${crypto.randomUUID()}`, userId, String(s.subject || "General"), Number(s.minutes || 0), stamp, stamp]
      );
    }

    // Sync Flashcards schedule
    await tx.execute(`DELETE FROM flashcards WHERE user_id = ?`, [userId]);
    for (const [cid, sched] of Object.entries(safeData.cards || {})) {
      const [q, a] = cid.split("::");
      await tx.execute(
        `INSERT INTO flashcards (id, user_id, question, answer, box, due_date, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [`${userId}:${cid}`, userId, q || cid, a || "", Number(sched?.box || 0), String(sched?.due || ""), now, now]
      );
    }

    // Sync Quizzes
    await tx.execute(`DELETE FROM quizzes WHERE user_id = ?`, [userId]);
    for (const q of Array.isArray(safeData.quizzes) ? safeData.quizzes : []) {
      const stamp = `${String(q.date || now.slice(0, 10))}T12:00:00.000Z`;
      await tx.execute(
        `INSERT INTO quizzes (id, user_id, title, score, total_questions, completed_at) VALUES (?, ?, 'Practice Quiz', ?, ?, ?)`,
        [`qz_${crypto.randomUUID()}`, userId, Number(q.score || 0), Number(q.total || 0), stamp]
      );
    }

    // Sync secondary workspace meta (exams, courses, habits, garden, shop, prefs, mistake_vault, team_profiles)
    const metaPayload = {
      weak: safeData.weak || {},
      mistake_vault: safeData.mistake_vault || [],
      exams: safeData.exams || [],
      courses: safeData.courses || [],
      gpaScale: Number(safeData.gpaScale || 10),
      vtu_scheme: safeData.vtu_scheme === "2018" ? "2018" : "2022",
      vtu_subjects: Array.isArray(safeData.vtu_subjects) ? safeData.vtu_subjects : [],
      vtu_semesters: Array.isArray(safeData.vtu_semesters) ? safeData.vtu_semesters : [],
      syllabus: safeData.syllabus || [],
      habits: safeData.habits || [],
      garden: safeData.garden || { stage: 0, wilted: false, harvested: 0, petName: "Sage" },
      shop: safeData.shop || { spentXp: 0, unlocked: [], equippedFrame: "", equippedTitle: "", equippedSound: "bell" },
      daily_goal: Number(safeData.daily_goal || 120),
      scratchpad: String(safeData.scratchpad || ""),
      notes_draft: String(safeData.notes_draft || ""),
      theme: String(safeData.theme || "Warm Academic Light"),
      prefs: safeData.prefs || {},
      user: safeData.user || {},
      team_profiles: safeData.team_profiles || {},
      guide: safeData.guide && typeof safeData.guide === "object"
        ? {
            welcomeDismissed: Boolean(safeData.guide.welcomeDismissed),
            tourCompleted: Boolean(safeData.guide.tourCompleted),
            dontShowAgain: Boolean(safeData.guide.dontShowAgain),
            lastStep: Math.max(0, Number(safeData.guide.lastStep || 0)),
            ...(safeData.guide.updatedAt ? { updatedAt: String(safeData.guide.updatedAt) } : {}),
          }
        : {
            welcomeDismissed: false,
            tourCompleted: false,
            dontShowAgain: false,
            lastStep: 0,
          },
    };

    await tx.execute(
      `INSERT INTO user_study_meta (user_id, meta_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET meta_json = excluded.meta_json, updated_at = excluded.updated_at`,
      [userId, JSON.stringify(metaPayload), now]
    );
  });
}

async function handleStudyRequest(req, res) {
  setSecurityHeaders(res);
  await ensureSchema();
  const action = getSubPath(req, "/api/study");

  try {
    if (req.method === "GET" && (action === "state" || action === "")) {
      const auth = await requireStudentSession(req, res, false);
      if (!auth) return;
      const out = await loadUserStudyState(auth.user.id);
      return res.status(200).json({ ok: true, ...out });
    }

    if (req.method === "PUT" && (action === "state" || action === "")) {
      const auth = await requireStudentSession(req, res, true);
      if (!auth) return;
      const body = parseBody(req);
      await saveUserStudyState(auth.user.id, body.data || body);
      return res.status(200).json({ ok: true });
    }

    if (req.method === "POST" && action === "migrate-guest") {
      const auth = await requireStudentSession(req, res, true);
      if (!auth) return;
      const body = parseBody(req);
      const guest = body.data;
      if (!guest || typeof guest !== "object") return res.status(400).json({ error: "Missing guest study data." });
      await saveUserStudyState(auth.user.id, guest);
      return res.status(200).json({ ok: true });
    }

    if (req.method === "PATCH" && action === "notifications") {
      const auth = await requireStudentSession(req, res, true);
      if (!auth) return;
      const body = parseBody(req);
      if (body.id) {
        await queryOne(`UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?`, [String(body.id), auth.user.id]);
      } else {
        await queryOne(`UPDATE notifications SET read = 1 WHERE user_id = ?`, [auth.user.id]);
      }
      return res.status(200).json({ ok: true });
    }

    return res.status(404).json({ error: "Study endpoint not found." });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Study persistence error" });
  }
}

module.exports = handleStudyRequest;
