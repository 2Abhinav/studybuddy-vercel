// NOVA Agent Tool Parser, Validator & User-Scoped SQLite Action Executor
const crypto = require("crypto");

const ALLOWED_ACTION_TYPES = new Set([
  "save_flashcards",
  "save_notes",
  "create_tasks",
  "start_timer",
  "launch_quiz",
  "navigate_page",
  "control_timer",
  "complete_task",
  "toggle_ambience",
  "switch_theme",
]);

const ALLOWED_ROUTES = new Set([
  "/dashboard",
  "/planner",
  "/cgpa",
  "/focus",
  "/notes",
  "/flashcards",
  "/quizzes",
  "/nova",
  "/jarvis",
  "/study-rooms",
  "/goals",
  "/analytics",
  "/vault",
  "/achievements",
  "/profile",
  "/settings",
  "/backup",
  "/about",
]);

function extractActionsFromResponse(rawText) {
  const source = String(rawText || "");
  const match = source.match(/<nova_actions>\s*([\s\S]*?)\s*<\/nova_actions>/i);
  if (!match) {
    return { cleanText: source.trim(), actions: [] };
  }

  const cleanText = source.replace(match[0], "").trim();
  let parsed = [];
  try {
    const rawJson = JSON.parse(match[1].trim());
    if (Array.isArray(rawJson)) parsed = rawJson;
  } catch {
    return { cleanText, actions: [] };
  }

  const sanitized = [];
  for (let i = 0; i < parsed.length && i < 6; i++) {
    const item = parsed[i];
    if (!item || !ALLOWED_ACTION_TYPES.has(item.type) || !item.payload || typeof item.payload !== "object") {
      continue;
    }

    if (item.type === "save_flashcards") {
      const cards = (Array.isArray(item.payload.cards) ? item.payload.cards : [])
        .filter((c) => c && String(c.front || "").trim() && String(c.back || "").trim())
        .slice(0, 30)
        .map((c) => ({
          front: String(c.front).trim().slice(0, 240),
          back: String(c.back).trim().slice(0, 600),
        }));
      if (!cards.length) continue;
      sanitized.push({
        id: `act_${i}_${cards.length}`,
        type: "save_flashcards",
        label: String(item.label || `Save ${cards.length} Flashcards`).slice(0, 60),
        payload: {
          deckTitle: String(item.payload.deckTitle || "NOVA Flashcards").trim().slice(0, 100),
          cards,
        },
      });
    } else if (item.type === "save_notes") {
      const title = String(item.payload.title || "NOVA Study Notes").trim().slice(0, 160);
      const content = String(item.payload.content || "").trim();
      if (!content) continue;
      sanitized.push({
        id: `act_${i}_notes`,
        type: "save_notes",
        label: String(item.label || `Save "${title}" to Notes`).slice(0, 60),
        payload: { title, content: content.slice(0, 40000) },
      });
    } else if (item.type === "create_tasks") {
      const today = new Date().toISOString().slice(0, 10);
      const tasks = (Array.isArray(item.payload.tasks) ? item.payload.tasks : [])
        .filter((t) => t && String(t.title || "").trim())
        .slice(0, 15)
        .map((t) => ({
          subject: String(t.subject || "General").trim().slice(0, 60),
          title: String(t.title).trim().slice(0, 160),
          due: /^\d{4}-\d{2}-\d{2}$/.test(String(t.due || "")) ? String(t.due) : today,
          hours: Math.max(0.5, Math.min(16, Number(t.hours || 1.5))),
          difficulty: Math.max(1, Math.min(5, Math.round(Number(t.difficulty || 3)))),
        }));
      if (!tasks.length) continue;
      sanitized.push({
        id: `act_${i}_tasks`,
        type: "create_tasks",
        label: String(item.label || `Add ${tasks.length} Tasks to Planner`).slice(0, 60),
        payload: { tasks },
      });
    } else if (item.type === "start_timer") {
      const minutes = Math.max(1, Math.min(180, Math.round(Number(item.payload.minutes || 25))));
      sanitized.push({
        id: `act_${i}_timer`,
        type: "start_timer",
        label: String(item.label || `Start ${minutes}m Focus Timer`).slice(0, 60),
        payload: {
          subject: String(item.payload.subject || "Deep Study").trim().slice(0, 60),
          minutes,
          isBreak: Boolean(item.payload.isBreak),
        },
      });
    } else if (item.type === "launch_quiz") {
      const questions = (Array.isArray(item.payload.questions) ? item.payload.questions : [])
        .filter(
          (q) =>
            q &&
            String(q.question || "").trim() &&
            Array.isArray(q.options) &&
            q.options.length >= 2 &&
            q.options.includes(q.answer)
        )
        .slice(0, 20)
        .map((q) => ({
          question: String(q.question).trim().slice(0, 400),
          options: q.options.slice(0, 4).map((o) => String(o).trim()),
          answer: String(q.answer).trim(),
          source: String(q.source || "NOVA Exam Prep").trim().slice(0, 120),
        }));
      if (!questions.length) continue;
      sanitized.push({
        id: `act_${i}_quiz`,
        type: "launch_quiz",
        label: String(item.label || `Launch ${questions.length}-Question Quiz`).slice(0, 60),
        payload: {
          title: String(item.payload.title || "NOVA Practice Quiz").trim().slice(0, 120),
          questions,
        },
      });
    } else if (item.type === "navigate_page") {
      const route = String(item.payload.route || "").trim();
      if (!ALLOWED_ROUTES.has(route)) continue;
      sanitized.push({
        id: `act_${i}_nav`,
        type: "navigate_page",
        label: String(item.label || `Open ${route.replace("/", "") || "dashboard"}`).slice(0, 60),
        payload: { route },
      });
    } else if (item.type === "control_timer") {
      const command = String(item.payload.command || "").trim().toLowerCase();
      if (!["pause", "resume", "stop", "zen"].includes(command)) continue;
      sanitized.push({
        id: `act_${i}_tctrl`,
        type: "control_timer",
        label: String(item.label || `Timer: ${command}`).slice(0, 60),
        payload: { command },
      });
    } else if (item.type === "complete_task") {
      const titleQuery = String(item.payload.titleQuery || "").trim().slice(0, 160);
      if (!titleQuery) continue;
      sanitized.push({
        id: `act_${i}_done`,
        type: "complete_task",
        label: String(item.label || `Complete "${titleQuery}"`).slice(0, 60),
        payload: { titleQuery },
      });
    } else if (item.type === "toggle_ambience") {
      const channel = String(item.payload.channel || "rain").trim().toLowerCase();
      if (!["rain", "cafe", "fire", "brown", "off"].includes(channel)) continue;
      const volume = Math.max(0, Math.min(100, Math.round(Number(item.payload.volume ?? 55))));
      sanitized.push({
        id: `act_${i}_amb`,
        type: "toggle_ambience",
        label: String(item.label || (channel === "off" ? "Stop Ambient Sound" : `Play ${channel} ambience`)).slice(0, 60),
        payload: { channel, volume },
      });
    } else if (item.type === "switch_theme") {
      const colorMode = String(item.payload.colorMode || "").trim().toLowerCase();
      if (!["dark", "light"].includes(colorMode)) continue;
      sanitized.push({
        id: `act_${i}_theme`,
        type: "switch_theme",
        label: String(item.label || `Switch to ${colorMode} mode`).slice(0, 60),
        payload: { colorMode },
      });
    }
  }

  return { cleanText, actions: sanitized };
}

/**
 * Strips any partial <nova_actions> tag while streaming live SSE deltas to UI.
 */
function sanitizeStreamDelta(fullAccumulatedText) {
  const idx = fullAccumulatedText.search(/<nova_actions/i);
  if (idx === -1) return fullAccumulatedText;
  return fullAccumulatedText.slice(0, idx).trimEnd();
}

/**
 * Executes persistent Astrivo actions (`save_flashcards`, `save_notes`, `create_tasks`)
 * directly in the authenticated user's SQLite rows cleanly without creating duplicates.
 */
async function executePersistentNovaAction({ withTransaction, queryAll }, userId, action) {
  if (!action || !ALLOWED_ACTION_TYPES.has(action.type) || !action.payload) {
    throw new Error("Invalid action payload.");
  }

  const now = new Date().toISOString();
  const today = now.slice(0, 10);

  if (action.type === "save_notes") {
    const title = String(action.payload.title || "NOVA Notes").trim().slice(0, 160);
    const content = String(action.payload.content || "").trim();
    if (!content) throw new Error("Cannot save empty notes.");

    const existing = await queryAll(`SELECT id, title, content FROM notes WHERE user_id = ?`, [userId]);
    const match = existing.find((n) => n.title.toLowerCase() === title.toLowerCase());

    await withTransaction(async (tx) => {
      if (match) {
        // Avoid duplicating identically titled notebook; merge or update if not already appended
        const nextContent = match.content.includes(content) ? match.content : `${match.content}\n\n${content}`.trim();
        await tx.execute(`UPDATE notes SET content = ?, updated_at = ? WHERE id = ? AND user_id = ?`, [
          nextContent,
          now,
          match.id,
          userId,
        ]);
      } else {
        await tx.execute(
          `INSERT INTO notes (id, user_id, title, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
          [`note_${crypto.randomUUID()}`, userId, title, content, now, now]
        );
      }
    });

    return {
      ok: true,
      type: "save_notes",
      title,
      content,
      message: match ? `Updated notebook "${title}".` : `Saved new notebook "${title}".`,
    };
  }

  if (action.type === "save_flashcards") {
    const deckTitle = String(action.payload.deckTitle || "NOVA Flashcards").trim().slice(0, 120);
    const cards = (Array.isArray(action.payload.cards) ? action.payload.cards : []).filter(
      (c) => c && String(c.front || "").trim() && String(c.back || "").trim()
    );
    if (!cards.length) throw new Error("No valid flashcards to save.");

    // Format as clean Term: Definition lines so Astrivo's Flashcards engine picks them up directly
    const formattedLines = cards
      .map((c) => `${String(c.front).replace(/[:\r\n]+/g, " ").trim()}: ${String(c.back).replace(/[\r\n]+/g, " ").trim()}`)
      .join("\n");

    const existingNotes = await queryAll(`SELECT id, title, content FROM notes WHERE user_id = ?`, [userId]);
    const noteTitle = deckTitle;
    const noteMatch = existingNotes.find((n) => n.title.toLowerCase() === noteTitle.toLowerCase());

    const createdCardEntries = {};
    await withTransaction(async (tx) => {
      if (noteMatch) {
        const linesToAdd = formattedLines
          .split("\n")
          .filter((l) => !noteMatch.content.includes(l))
          .join("\n");
        if (linesToAdd) {
          await tx.execute(`UPDATE notes SET content = ?, updated_at = ? WHERE id = ? AND user_id = ?`, [
            `${noteMatch.content}\n${linesToAdd}`.trim(),
            now,
            noteMatch.id,
            userId,
          ]);
        }
      } else {
        await tx.execute(
          `INSERT INTO notes (id, user_id, title, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
          [`note_${crypto.randomUUID()}`, userId, noteTitle, formattedLines, now, now]
        );
      }

      for (const c of cards) {
        const cleanFront = `Define: ${String(c.front).replace(/[:\r\n]+/g, " ").trim()}`;
        const cleanBack = String(c.back).replace(/[\r\n]+/g, " ").trim();
        const cid = cleanFront.slice(0, 60) + "::" + cleanBack.slice(0, 40);
        const scopedId = `${userId}:${cid}`;
        createdCardEntries[cid] = { box: 0, due: today };
        await tx.execute(
          `INSERT INTO flashcards (id, user_id, question, answer, box, due_date, created_at, updated_at)
           VALUES (?, ?, ?, ?, 0, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET question = excluded.question, answer = excluded.answer, updated_at = excluded.updated_at`,
          [scopedId, userId, cleanFront, cleanBack, today, now, now]
        );
      }
    });

    return {
      ok: true,
      type: "save_flashcards",
      notebookTitle: noteTitle,
      notebookContent: formattedLines,
      cards: createdCardEntries,
      count: cards.length,
      message: `Saved ${cards.length} flashcards to "${noteTitle}".`,
    };
  }

  if (action.type === "create_tasks") {
    const incoming = (Array.isArray(action.payload.tasks) ? action.payload.tasks : []).filter(
      (t) => t && String(t.title || "").trim()
    );
    if (!incoming.length) throw new Error("No valid tasks to save.");

    const existing = await queryAll(`SELECT subject, title, due_date FROM tasks WHERE user_id = ?`, [userId]);
    const existingKeys = new Set(existing.map((t) => `${t.subject}::${t.title}::${t.due_date}`.toLowerCase()));

    const addedTasks = [];
    await withTransaction(async (tx) => {
      for (const t of incoming) {
        const subject = String(t.subject || "General").trim().slice(0, 60);
        const title = String(t.title).trim().slice(0, 160);
        const due = /^\d{4}-\d{2}-\d{2}$/.test(String(t.due || "")) ? String(t.due) : today;
        const key = `${subject}::${title}::${due}`.toLowerCase();
        if (existingKeys.has(key)) continue;
        existingKeys.add(key);

        const diff = Math.max(1, Math.min(5, Math.round(Number(t.difficulty || 3))));
        const hours = Math.max(0.5, Math.min(16, Number(t.hours || 1.5)));
        const prio = diff >= 4 ? "HIGH" : diff <= 2 ? "LOW" : "MEDIUM";
        const shortId = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const scopedId = `${userId}:${shortId}`;

        await tx.execute(
          `INSERT INTO tasks (id, user_id, subject, title, description, priority, difficulty, hours, due_date, completed, created_at, updated_at)
           VALUES (?, ?, ?, ?, '', ?, ?, ?, ?, 0, ?, ?)`,
          [scopedId, userId, subject, title, prio, diff, hours, due, now, now]
        );
        addedTasks.push({ id: shortId, subject, title, due, hours, difficulty: diff, done: false });
      }
    });

    return {
      ok: true,
      type: "create_tasks",
      tasks: addedTasks,
      count: addedTasks.length,
      message: addedTasks.length
        ? `Added ${addedTasks.length} task${addedTasks.length > 1 ? "s" : ""} to your Planner.`
        : "Those tasks are already in your Planner.",
    };
  }

  if (action.type === "complete_task") {
    const q = String(action.payload.titleQuery || "").trim().toLowerCase();
    if (!q) throw new Error("Missing task title to complete.");
    const pending = await queryAll(`SELECT id, title, subject FROM tasks WHERE user_id = ? AND completed = 0`, [userId]);
    const match =
      pending.find((t) => String(t.title || "").toLowerCase() === q) ||
      pending.find((t) => String(t.title || "").toLowerCase().includes(q) || q.includes(String(t.title || "").toLowerCase()));

    if (!match) {
      return { ok: true, type: "complete_task", matchedId: "", message: `No matching pending task found for "${action.payload.titleQuery}".` };
    }

    await withTransaction(async (tx) => {
      await tx.execute(`UPDATE tasks SET completed = 1, updated_at = ? WHERE id = ? AND user_id = ?`, [now, match.id, userId]);
    });

    const clientId = String(match.id).startsWith(`${userId}:`) ? String(match.id).slice(userId.length + 1) : match.id;
    return {
      ok: true,
      type: "complete_task",
      matchedId: clientId,
      title: match.title,
      message: `Marked "${match.title}" as completed.`,
    };
  }

  return { ok: true, type: action.type, message: "Action ready in workspace." };
}

module.exports = {
  ALLOWED_ACTION_TYPES,
  extractActionsFromResponse,
  sanitizeStreamDelta,
  executePersistentNovaAction,
};
