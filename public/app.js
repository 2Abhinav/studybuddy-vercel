/* StudyBuddy · Vercel Native Web App (Zero Data Loss + Roaming Guide + Co-Study) */
(() => {
  const THEMES = {
    "Cyber Indigo": ["#6366f1", "#38bdf8", "#a855f7"],
    "Emerald Matrix": ["#10b981", "#22d3ee", "#34d399"],
    "Crimson Neon": ["#f43f5e", "#fb923c", "#e879f9"],
    "Solar Gold": ["#f59e0b", "#38bdf8", "#fb7185"],
  };

  const STOPWORDS = new Set([
    "about","above","after","again","against","almost","alone","along","already","also","although",
    "always","among","another","around","because","before","being","below","between","both","cannot",
    "could","during","each","either","enough","every","explain","first","found","from","further",
    "given","having","hence","here","however","important","into","itself","just","known","large",
    "later","least","less","like","likely","made","make","many","means","might","more","most","much",
    "must","neither","never","notes","often","only","other","others","otherwise","over","particular",
    "please","quite","rather","really","regarding","several","should","since","small","some","someone",
    "something","sometimes","still","study","such","summarize","summary","than","that","their","them",
    "then","there","these","they","thing","things","think","this","those","though","through","thus",
    "today","together","topic","toward","under","until","upon","used","using","usually","very","want",
    "well","were","what","whatever","when","where","whereas","whether","which","while","whose","will",
    "with","within","without","would","your",
  ]);

  const SAMPLE_NOTES = `Operating Systems manage computer hardware and software resources.
A process is a program in execution that requires memory, CPU time, and I/O devices.
A thread is the smallest unit of CPU utilization within a process and shares memory with sibling threads.
CPU scheduling determines which ready process runs next on the processor using algorithms like Round Robin and Shortest Job First.
Deadlock occurs when two or more processes wait forever for resources held by each other.
The four necessary conditions for deadlock are mutual exclusion, hold and wait, no preemption, and circular wait.
Virtual memory uses paging to map logical addresses to physical memory frames so programs larger than RAM can execute.
A page fault happens when a program accesses a memory page not currently loaded in physical RAM.
Thrashing occurs when a system spends more time swapping pages than executing actual instructions.`;

  const PAGES = [
    { id: "dashboard", label: "📊 Dashboard" },
    { id: "planner", label: "🗓️ Study Planner" },
    { id: "timer", label: "🔒 Lock In Timer" },
    { id: "notes", label: "📝 Smart Notes" },
    { id: "tutor", label: "🤖 Ask the Tutor" },
    { id: "costudy", label: "👥 Co-Study Room" },
  ];

  const WIN_QUIPS = [
    ["💅", "ATE AND LEFT NO CRUMBS", "Pure academic weapon behavior. +XP secured!"],
    ["🔥", "NO CAP, YOU SLAYED THAT", "Main character energy unlocked FR FR."],
    ["🐐", "LOWKEY GOATED FOR THIS", "Keep cooking, bestie. Next deadline doesn't stand a chance."],
    ["⚡", "LOCKED IN & UNSTOPPABLE", "Certified scholar arc. Touch some grass soon tho."],
    ["🏆", "W IN THE CHAT", "High-key valid productivity right there."],
  ];

  const FLOP_QUIPS = [
    ["💀", "BRUH… DON'T LET THIS FLOP", "Delulu is not the solulu — lock in for 15 mins rn!"],
    ["😭", "OH NAUR, GIVING PROCRASTINATION", "Academic comeback starts in 3… 2… 1… Lock in!"],
    ["🍳", "WE MIGHT BE COOKED IF WE SKIP", "Lock back in before the deadline catches you lacking!"],
    ["👀", "BRO REALLY BAILED MID-ARC?", "Even 10 mins beats zero. Hit Lock In!"],
  ];

  function pickQuip(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  const STORAGE_KEY = "studybuddy_data_v1";
  const PROFILE_KEY = "studybuddy_profile_v1";
  const GUIDE_IMG_KEY = "studybuddy_guide_img_v1";

  const state = {
    page: "dashboard",
    notesTab: "summary",
    notesText: "",
    activeNotebook: "(Unsaved scratchpad)",
    liveFx: true,
    roamGuide: false,
    timer: { end: null, pausedLeft: null, total: 0, minutes: 0, subject: "General", isBreak: false },
    timerMsg: "",
    fcIdx: 0,
    fcFlip: false,
    fcDueOnly: false,
    quiz: null,
    quizDone: false,
    quizAnswers: {},
    quizDeadline: null,
    mockQuiz: null,
    mockDone: false,
    mockAnswers: {},
    mockDeadline: null,
    chat: [],
    feynmanChat: [],
    aiProvider: "offline",
    apiKeys: { gemini: "", groq: "", claude: "" },
    memberId: localStorage.getItem("sb_mid") || ("m_" + Math.random().toString(36).slice(2, 10)),
    memberName: localStorage.getItem("sb_mname") || "Scholar-" + Math.random().toString(36).slice(2, 6).toUpperCase(),
    roomCode: "NIGHT-OWLS",
    roomData: null,
    cloudSyncId: localStorage.getItem(PROFILE_KEY) || "",
    cloudEnabled: false,
  };
  localStorage.setItem("sb_mid", state.memberId);

  function ensureDefaults(d) {
    const out = d && typeof d === "object" ? { ...d } : {};
    out.sessions = Array.isArray(out.sessions) ? out.sessions : [];
    out.tasks = Array.isArray(out.tasks) ? out.tasks : [];
    out.quizzes = Array.isArray(out.quizzes) ? out.quizzes : [];
    out.weak = out.weak && typeof out.weak === "object" ? out.weak : {};
    out.cards = out.cards && typeof out.cards === "object" ? out.cards : {};
    out.notebooks = out.notebooks && typeof out.notebooks === "object" ? out.notebooks : {};
    out.mistake_vault = Array.isArray(out.mistake_vault) ? out.mistake_vault : [];
    out.daily_goal = Number(out.daily_goal || 120);
    out.scratchpad = String(out.scratchpad || "");
    out.theme = THEMES[out.theme] ? out.theme : "Cyber Indigo";
    out.user = out.user && typeof out.user === "object"
      ? {
          name: String(out.user.name || ""),
          email: String(out.user.email || ""),
          notifyDesktop: out.user.notifyDesktop !== false,
          notifyEmail: out.user.notifyEmail !== false,
        }
      : { name: "", email: "", notifyDesktop: true, notifyEmail: true };
    return out;
  }

  let data = ensureDefaults(JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"));

  // Check ?room=CODE invite query param
  const qp = new URLSearchParams(window.location.search);
  if (qp.get("room")) {
    state.roomCode = qp.get("room").trim().toUpperCase();
    state.page = "costudy";
  }

  function todayISO(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().slice(0, 10);
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function toast(msg) {
    const root = document.getElementById("toastRoot");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  let vibeTimer = null;
  function showVibePopup(emoji, title, sub, kind = "win") {
    const el = document.getElementById("vibePopup");
    if (!el) return;
    el.className = `vibe-popup ${kind}`;
    el.innerHTML = `<span class="vibe-emoji">${emoji}</span><div><div class="vibe-title">${esc(title)}</div><div class="vibe-sub">${esc(sub)}</div></div>`;
    if (vibeTimer) clearTimeout(vibeTimer);
    vibeTimer = setTimeout(() => el.classList.add("hidden"), 4200);
  }

  async function notifyUser(subject, body) {
    if (data.user.notifyDesktop && "Notification" in window && Notification.permission === "granted") {
      try { new Notification(subject, { body }); } catch {}
    }
    if (data.user.notifyEmail && data.user.email) {
      fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: data.user.email, name: data.user.name || "Bestie", subject, message: body }),
      }).catch(() => {});
    }
  }

  function fireConfetti() {
    const cvs = document.getElementById("confettiCanvas");
    const ctx = cvs.getContext("2d");
    cvs.width = window.innerWidth;
    cvs.height = window.innerHeight;
    const colors = [...THEMES[data.theme], "#fbbf24", "#34d399", "#f472b6"];
    const parts = Array.from({ length: 85 }, () => ({
      x: Math.random() * cvs.width,
      y: -20 - Math.random() * 140,
      vx: (Math.random() - 0.5) * 6,
      vy: 3 + Math.random() * 5,
      size: 5 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));
    let frames = 0;
    function step() {
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      for (const p of parts) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += 0.1;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      }
      frames++;
      if (frames < 130) requestAnimationFrame(step);
      else ctx.clearRect(0, 0, cvs.width, cvs.height);
    }
    requestAnimationFrame(step);
  }

  function playBellChime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.value = freq;
        const t0 = ctx.currentTime + idx * 0.11;
        g.gain.setValueAtTime(0.001, t0);
        g.gain.exponentialRampToValueAtTime(0.36, t0 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.6);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.62);
      });
    } catch {}
  }

  function persist(pushCloud = true) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    if (pushCloud && state.cloudSyncId) {
      fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: state.cloudSyncId, data }),
      }).catch(() => {});
    }
  }

  function applyTheme(name) {
    const [p, s, a] = THEMES[name] || THEMES["Cyber Indigo"];
    document.documentElement.style.setProperty("--p", p);
    document.documentElement.style.setProperty("--s", s);
    document.documentElement.style.setProperty("--a", a);
  }

  // ---------------- Core Engine Logic (Ported cleanly from engine.py) ----------------
  function computeStreak(sessions) {
    const days = new Set(sessions.filter((s) => s.minutes > 0).map((s) => s.date));
    let count = 0;
    let offset = days.has(todayISO(0)) ? 0 : -1;
    while (days.has(todayISO(offset))) {
      count++;
      offset--;
    }
    return count;
  }

  function minutesPerDay(sessions, n = 14) {
    const map = {};
    for (const s of sessions) map[s.date] = (map[s.date] || 0) + Number(s.minutes || 0);
    const out = [];
    for (let i = n - 1; i >= 0; i--) {
      const iso = todayISO(-i);
      out.push({ day: iso.slice(5), iso, minutes: map[iso] || 0 });
    }
    return out;
  }

  function priorityScore(t) {
    const daysLeft = Math.max(0, Math.round((new Date(t.due) - new Date(todayISO(0))) / 86400000));
    return (Number(t.difficulty || 3) * 2 + Number(t.hours || 1)) / Math.max(1, daysLeft + 1);
  }

  function priorityLabel(t) {
    const s = priorityScore(t);
    return s >= 2.2 ? "🔴 Urgent" : s >= 1.0 ? "🟠 Soon" : "🟢 Normal";
  }

  function computeXP(d) {
    const total =
      d.sessions.reduce((a, s) => a + Number(s.minutes || 0), 0) * 10 +
      d.tasks.filter((t) => t.done).length * 50 +
      d.quizzes.reduce((a, q) => a + Number(q.score || 0) * 20, 0);
    const level = 1 + Math.floor(total / 500);
    const inLvl = total % 500;
    const ranks = ["Novice", "Apprentice", "Scholar", "Deep Thinker", "Strategist", "Grandmaster"];
    return { total, level, inLvl, pct: inLvl / 500, rank: ranks[Math.min(level - 1, ranks.length - 1)] };
  }

  function computeReadiness(d) {
    const mins = d.sessions.reduce((a, s) => a + Number(s.minutes || 0), 0);
    const timeScore = Math.min(35, mins / 6);
    const taskScore = d.tasks.length ? (35 * d.tasks.filter((t) => t.done).length) / d.tasks.length : 15;
    const totQ = d.quizzes.reduce((a, q) => a + Number(q.total || 0), 0);
    const quizScore = totQ ? (30 * d.quizzes.reduce((a, q) => a + Number(q.score || 0), 0)) / totQ : 10;
    return Math.min(100, Math.round(timeScore + taskScore + quizScore));
  }

  function extractKeywords(text, limit = 12) {
    const freq = {};
    for (const raw of text.match(/\b[A-Za-z][A-Za-z\-]{3,}\b/g) || []) {
      const low = raw.toLowerCase();
      if (STOPWORDS.has(low)) continue;
      if (!freq[low]) freq[low] = { word: raw, count: 0 };
      freq[low].count++;
    }
    return Object.values(freq)
      .sort((a, b) => b.count - a.count)
      .slice(0, limit)
      .map((x) => x.word);
  }

  function summarizeText(text, n = 4) {
    const sents = text.replace(/\s+/g, " ").split(/(?<=[.!?])\s+/).filter((s) => s.split(" ").length >= 6);
    if (!sents.length) return [];
    const kws = new Set(extractKeywords(text, 20).map((k) => k.toLowerCase()));
    const scored = sents.map((s, idx) => {
      const hits = (s.toLowerCase().match(/\b[a-z]{4,}\b/g) || []).filter((w) => kws.has(w)).length;
      return { idx, s, score: hits / Math.sqrt(s.split(" ").length) };
    });
    const top = scored.sort((a, b) => b.score - a.score).slice(0, n).sort((a, b) => a.idx - b.idx);
    return top.map((x) => x.s);
  }

  function makeFlashcards(text) {
    const sents = text.replace(/\r/g, "").split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
    const cards = [];
    for (const s of sents) {
      const m = s.match(/^([A-Z][^:.]{2,42}?)\s+(?:is|are|means|refers to|occurs when|uses)\s+(.{12,})$/i);
      if (m) {
        cards.push({ front: `What is ${m[1].trim()}?`, back: s });
        continue;
      }
      const colon = s.match(/^([^:]{3,40}):\s*(.{12,})$/);
      if (colon) cards.push({ front: colon[1].trim(), back: colon[2].trim() });
    }
    return cards;
  }

  function cardId(card) {
    return card.front.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 36);
  }

  function smartMakeQuiz(notes, nQuestions = 5) {
    const clean = notes.replace(/\s+/g, " ").trim();
    const sents = clean.split(/(?<=[.!?])\s+/);
    const kwList = extractKeywords(notes, 45).filter((k) => k.length >= 4 && /^[A-Za-z]+$/.test(k));
    const vocab = [];
    const seen = new Set();
    for (const w of [...kwList, ...(clean.match(/\b[A-Za-z][A-Za-z\-]{4,}\b/g) || [])]) {
      const low = w.toLowerCase();
      if (!STOPWORDS.has(low) && !seen.has(low)) {
        seen.add(low);
        vocab.push(w);
      }
    }
    const kwSet = new Set(kwList.slice(0, 25).map((k) => k.toLowerCase()));
    const cues = [" is ", " are ", " means ", " refers ", " allows ", " prevents ", " uses ", " called ", " occurs "];

    const candidates = [];
    for (const s of sents) {
      const wc = s.split(" ").length;
      if (wc < 6 || wc > 40) continue;
      const tokens = s.match(/\b[A-Za-z][A-Za-z\-]{3,}\b/g) || [];
      const targets = tokens.filter((w) => {
        const low = w.toLowerCase();
        if (STOPWORDS.has(low) || w.length < 4) return false;
        return (s.match(new RegExp(`\\b${w}\\b`, "g")) || []).length === 1;
      });
      if (!targets.length) continue;
      targets.sort((a, b) => {
        const as = (kwSet.has(a.toLowerCase()) ? 2 : 0) + (a[0] === a[0].toUpperCase() ? 1 : 0);
        const bs = (kwSet.has(b.toLowerCase()) ? 2 : 0) + (b[0] === b[0].toUpperCase() ? 1 : 0);
        return bs - as || b.length - a.length;
      });
      const target = targets[0];
      const score = (cues.some((c) => s.toLowerCase().includes(c)) ? 2 : 0) + (kwSet.has(target.toLowerCase()) ? 2 : 0);
      candidates.push({ score, s, target });
    }
    candidates.sort((a, b) => b.score - a.score || Math.random() - 0.5);

    const quiz = [];
    const used = new Set();
    for (const c of candidates) {
      if (quiz.length >= nQuestions) break;
      const tl = c.target.toLowerCase();
      if (used.has(tl)) continue;
      const pool = vocab
        .filter((w) => {
          const wl = w.toLowerCase();
          return wl !== tl && !tl.includes(wl) && !wl.includes(tl);
        })
        .sort((a, b) => Math.abs(a.length - c.target.length) - Math.abs(b.length - c.target.length))
        .slice(0, 12);
      if (pool.length < 3) continue;
      const distractors = pool.sort(() => Math.random() - 0.5).slice(0, 3);
      const options = [...distractors, c.target].sort(() => Math.random() - 0.5);
      const question = c.s.replace(new RegExp(`\\b${c.target}\\b`), "_____");
      quiz.push({ question, options, answer: c.target, source: c.s });
      used.add(tl);
    }
    return quiz;
  }

  function smartOfflineAnswer(question, notes) {
    if (!notes.trim()) return "No notes loaded yet! Add notes in **Smart Notes** (or click Use sample notes).";
    const ql = question.toLowerCase();
    if (/(summarize|summary|overview|tl;dr|main points|key points)/.test(ql)) {
      const b = summarizeText(notes, 5);
      const k = extractKeywords(notes, 8).map((x) => `\`${x}\``).join(", ");
      return `**Summary of your notes:**\n${b.map((x) => `• ${x}`).join("\n")}\n\n**Key terms:** ${k}`;
    }
    const sents = notes.replace(/\r/g, "").split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.split(" ").length >= 4);
    const terms = (ql.match(/[a-z0-9\-]{2,}/g) || []).filter((t) => !STOPWORDS.has(t));
    const scored = sents.map((s, idx) => {
      const sl = s.toLowerCase();
      let sc = 0;
      for (const t of terms) {
        if (sl.includes(t)) sc += 3;
        else if (t.length >= 5 && sl.includes(t.slice(0, 5))) sc += 1.4;
      }
      if (/ is | are | means | refers to |:/.test(sl)) sc += 0.3;
      return { idx, s, sc };
    }).filter((x) => x.sc > 0).sort((a, b) => b.sc - a.sc);

    if (!scored.length) {
      const k = extractKeywords(notes, 8).map((x) => `\`${x}\``).join(", ");
      return `No exact match found in these notes.\n\n**Topics in notes:** ${k}\nTry asking about one of those, or switch to **Gemini / Groq (Free API)**!`;
    }
    return "**From your notes:**\n" + scored.slice(0, 3).map((x) => `• ${x.s}`).join("\n");
  }

  function evaluateFeynmanOffline(exp, notes) {
    const keys = extractKeywords(notes, 12);
    if (!keys.length) return "Add notes in **Smart Notes** first so I can check your explanation.";
    const low = exp.toLowerCase();
    const covered = keys.filter((k) => low.includes(k.toLowerCase()));
    const missed = keys.filter((k) => !low.includes(k.toLowerCase()));
    const pct = Math.round((100 * covered.length) / keys.length);
    const verdict = pct >= 65 ? "🔥 Solid grasp!" : pct >= 35 ? "👍 Good start — fill a few gaps!" : "📖 Needs a quick review!";
    return `${verdict} (**${pct}% Concept Coverage**)\n\n**Covered:** ${covered.join(", ") || "None yet"}\n**Missing:** ${missed.slice(0, 6).join(", ") || "None!"}\n\n${missed[0] ? smartOfflineAnswer(missed[0], notes) : ""}`;
  }

  // ---------------- Helpers ----------------
  function allSubjects() {
    const s = new Set([
      ...data.tasks.map((t) => t.subject),
      ...data.sessions.map((x) => x.subject),
      ...Object.keys(data.notebooks),
    ].filter((v) => v && v.trim()));
    return s.size ? [...s].sort() : ["General"];
  }

  function getActiveNotesContext(choice = "active") {
    if (choice === "all") return [state.notesText, ...Object.values(data.notebooks)].filter(Boolean).join("\n\n");
    if (choice.startsWith("nb:")) return data.notebooks[choice.slice(3)] || "";
    return state.notesText || Object.values(data.notebooks).join("\n\n");
  }

  function demoData() {
    return ensureDefaults({
      sessions: [
        { date: todayISO(-4), subject: "OS", minutes: 45 },
        { date: todayISO(-3), subject: "DBMS", minutes: 60 },
        { date: todayISO(-2), subject: "OS", minutes: 35 },
        { date: todayISO(-1), subject: "Algorithms", minutes: 50 },
        { date: todayISO(0), subject: "DBMS", minutes: 30 },
      ],
      tasks: [
        { id: "t1", subject: "DBMS", title: "SQL Joins & B+ Trees", due: todayISO(2), hours: 2.5, difficulty: 4, done: false },
        { id: "t2", subject: "OS", title: "Deadlocks & Paging Notes", due: todayISO(4), hours: 2.0, difficulty: 3, done: false },
        { id: "t3", subject: "Algorithms", title: "Dynamic Programming Sheet", due: todayISO(1), hours: 3.0, difficulty: 5, done: true },
      ],
      quizzes: [
        { date: todayISO(-2), score: 4, total: 5 },
        { date: todayISO(0), score: 5, total: 5 },
      ],
      notebooks: { "Operating Systems": SAMPLE_NOTES },
      mistake_vault: [],
      daily_goal: 120,
      theme: data.theme,
    });
  }

  // ---------------- Sidebar & Global UI ----------------
  function renderChrome() {
    applyTheme(data.theme);
    const u = data.user || {};
    document.getElementById("profileAvatar").textContent = u.name ? u.name[0].toUpperCase() : "👤";
    document.getElementById("profileName").textContent = u.name ? `Yo, ${u.name}` : "Sign In for Alerts";
    document.getElementById("profileSub").textContent = u.email ? `🔔 ${u.email}` : "Add name & email for ntfns";

    const xp = computeXP(data);
    document.getElementById("sidebarXp").innerHTML = `
      <div class="xp-top"><span>⚡ Lvl ${xp.level} · ${xp.rank}</span><span style="color:var(--s)">${xp.total} XP</span></div>
      <div class="xp-bar-bg"><div class="xp-bar-fill" style="width:${Math.round(xp.pct * 100)}%"></div></div>
      <div class="xp-sub">${500 - xp.inLvl} XP to Level ${xp.level + 1}</div>
    `;

    const nav = document.getElementById("navList");
    nav.innerHTML = PAGES.map(
      (p) => `<button class="nav-item ${state.page === p.id ? "active" : ""}" data-page="${p.id}">${p.label}</button>`
    ).join("");
    nav.querySelectorAll(".nav-item").forEach((btn) => {
      btn.onclick = () => {
        state.page = btn.dataset.page;
        document.getElementById("sidebar").classList.remove("open");
        render();
      };
    });

    const pending = data.tasks.filter((t) => !t.done).sort((a, b) => a.due.localeCompare(b.due));
    const dueEl = document.getElementById("sideDue");
    if (pending[0]) {
      const days = Math.round((new Date(pending[0].due) - new Date(todayISO(0))) / 86400000);
      dueEl.innerHTML = `⏳ Next due: <b>${esc(pending[0].subject)}</b> (${days <= 0 ? "today!" : `in ${days}d`})`;
    } else {
      dueEl.textContent = "✨ All caught up on tasks!";
    }

    const sel = document.getElementById("themeSelect");
    sel.innerHTML = Object.keys(THEMES).map((t) => `<option value="${t}" ${t === data.theme ? "selected" : ""}>${t}</option>`).join("");
    sel.onchange = () => {
      data.theme = sel.value;
      persist();
      renderChrome();
      if (state.page === "dashboard") drawHeroCanvas();
    };

    document.getElementById("toggleFxBtn").textContent = `✨ FX: ${state.liveFx ? "ON" : "OFF"}`;
    document.getElementById("toggleGuideBtn").textContent = state.roamGuide ? "🛑 Hide Guide" : "🎖️ Interactive Guide";
    document.getElementById("syncBadge").textContent = state.cloudSyncId ? `☁️ Sync: ${state.cloudSyncId}` : "💾 Local + Backup";

    // Streak-Saver Alert
    const todayMin = data.sessions.filter((s) => s.date === todayISO(0)).reduce((a, s) => a + Number(s.minutes || 0), 0);
    const streak = computeStreak(data.sessions);
    const alertEl = document.getElementById("streakAlert");
    if (new Date().getHours() >= 20 && todayMin === 0 && streak > 0) {
      alertEl.classList.remove("hidden");
      alertEl.innerHTML = `🔥 <b>Streak-Saver Alert!</b> 0 min logged today — run a quick sprint before midnight to protect your <b>${streak}-day streak</b>!`;
    } else {
      alertEl.classList.add("hidden");
    }
  }

  function updateTimerPill() {
    const pill = document.getElementById("globalTimerPill");
    const t = state.timer;
    if (!t.end && !t.pausedLeft) {
      pill.classList.add("hidden");
      return;
    }
    pill.classList.remove("hidden");
    const rem = t.end ? Math.max(0, Math.ceil((t.end - Date.now()) / 1000)) : Math.ceil(t.pausedLeft);
    const m = String(Math.floor(rem / 60)).padStart(2, "0");
    const s = String(rem % 60).padStart(2, "0");
    pill.innerHTML = `
      <span>${t.end ? (t.isBreak ? "☕ Touching Grass" : "🔒 LOCKED IN") : "⏸️ Chilling"}: <b>${esc(t.subject)}</b> · ${m}:${s}</span>
      <button class="btn-soft" style="padding:3px 8px;font-size:11px" id="pillPauseBtn">${t.end ? "Pause" : "Resume"}</button>
      <button class="btn-soft" style="padding:3px 8px;font-size:11px" id="pillStopBtn">Bail</button>
    `;
    document.getElementById("pillPauseBtn").onclick = () => {
      if (t.end) { t.pausedLeft = Math.max(1, (t.end - Date.now()) / 1000); t.end = null; }
      else { t.end = Date.now() + t.pausedLeft * 1000; t.pausedLeft = null; }
      updateTimerPill();
    };
    document.getElementById("pillStopBtn").onclick = () => {
      t.end = null; t.pausedLeft = null; updateTimerPill();
      const [em, ti, su] = pickQuip(FLOP_QUIPS);
      showVibePopup(em, ti, su, "flop");
      if (state.page === "timer") render();
    };
  }

  function startTimer(subject, minutes, isBreak = false) {
    const secs = Number(minutes) * 60;
    state.timer = { end: Date.now() + secs * 1000, pausedLeft: null, total: secs, minutes: Number(minutes), subject: isBreak ? "Break" : subject, isBreak };
    state.timerMsg = "";
    updateTimerPill();
  }

  function completeTimer(loggedMins = null) {
    const t = state.timer;
    if (t.isBreak) {
      state.timerMsg = "☕ Break over bestie! Time to lock back in.";
      showVibePopup("☕", "BACK TO THE GRIND", "Break finished — hit Lock In!", "win");
    } else {
      const mins = Math.max(1, Math.round(loggedMins ?? t.minutes));
      data.sessions.push({ date: todayISO(0), subject: t.subject, minutes: mins });
      persist();
      state.timerMsg = `🔥 ${mins} min of ${t.subject} locked in (+${mins * 10} XP)!`;
      const [em, ti] = pickQuip(WIN_QUIPS);
      showVibePopup(em, ti, state.timerMsg, "win");
      notifyUser("🔒 Lock-In Complete!", state.timerMsg);
    }
    state.timer = { end: null, pausedLeft: null, total: 0, minutes: 0, subject: "General", isBreak: false };
    playBellChime();
    fireConfetti();
    toast(state.timerMsg);
    render();
  }

  // Global 1-second tick for Pomodoro + Timed Quiz + Mock Exam
  setInterval(() => {
    const t = state.timer;
    if (t.end && Date.now() >= t.end) {
      completeTimer();
      return;
    }
    updateTimerPill();

    if (state.page === "timer" && (t.end || t.pausedLeft)) {
      const ringTime = document.getElementById("ringTime");
      const ringOuter = document.getElementById("ringOuter");
      if (ringTime && ringOuter) {
        const rem = t.end ? Math.max(0, (t.end - Date.now()) / 1000) : t.pausedLeft;
        const m = String(Math.floor(rem / 60)).padStart(2, "0");
        const s = String(Math.floor(rem % 60)).padStart(2, "0");
        const pct = Math.min(100, Math.max(0, (1 - rem / Math.max(1, t.total)) * 100));
        ringTime.textContent = `${m}:${s}`;
        ringOuter.style.background = `conic-gradient(${t.end ? (t.isBreak ? "var(--s)" : "var(--p)") : "#f59e0b"} ${pct}%, rgba(148,163,184,0.14) 0)`;
      }
    }

    if (state.quizDeadline && !state.quizDone && Date.now() >= state.quizDeadline) {
      gradeActiveQuiz();
      toast("⏰ Speed Quiz time's up! Auto-graded.");
    } else if (state.quizDeadline && !state.quizDone) {
      const qEl = document.getElementById("quizTimerBox");
      if (qEl) {
        const left = Math.max(0, Math.ceil((state.quizDeadline - Date.now()) / 1000));
        qEl.textContent = `⏱️ Speed Quiz: ${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
      }
    }

    if (state.mockDeadline && !state.mockDone && Date.now() >= state.mockDeadline) {
      gradeMockExam();
      toast("⏰ Mock Exam finished! Auto-graded.");
    } else if (state.mockDeadline && !state.mockDone) {
      const mEl = document.getElementById("mockTimerBox");
      if (mEl) {
        const left = Math.max(0, Math.ceil((state.mockDeadline - Date.now()) / 1000));
        mEl.textContent = `📝 Mock Exam: ${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
      }
    }
  }, 500);

  // ---------------- Modals: Command Palette & Backup/Migration ----------------
  function openModal(html) {
    document.getElementById("modalCard").innerHTML = html;
    document.getElementById("modalBackdrop").classList.remove("hidden");
  }
  function closeModal() {
    document.getElementById("modalBackdrop").classList.add("hidden");
  }
  document.getElementById("modalBackdrop").onclick = (e) => { if (e.target.id === "modalBackdrop") closeModal(); };

  function openAuthModal() {
    const u = data.user || {};
    openModal(`
      <div class="pop-head">
        <h3>🔔 Sign In & Notification Alerts</h3>
        <button class="btn-icon" id="authClose">✕</button>
      </div>
      <p style="font-size:13px;color:var(--muted);margin-bottom:12px;">
        Add your name & email to personalize your Lock-In dashboard and receive deadline / streak notifications.
      </p>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <label class="side-label">Your Name</label>
        <input id="authName" class="input-dark" value="${esc(u.name || "")}" placeholder="e.g. Aman"/>
        <label class="side-label">Email for Notifications</label>
        <input id="authEmail" type="email" class="input-dark" value="${esc(u.email || "")}" placeholder="e.g. aman@gmail.com"/>
        <label style="font-size:13px;display:flex;align-items:center;gap:8px;cursor:pointer;">
          <input type="checkbox" id="authDesk" ${u.notifyDesktop !== false ? "checked" : ""}/> Enable Desktop Push Notifications
        </label>
        <label style="font-size:13px;display:flex;align-items:center;gap:8px;cursor:pointer;">
          <input type="checkbox" id="authMail" ${u.notifyEmail !== false ? "checked" : ""}/> Enable Email Reminders (via Vercel /api/notify)
        </label>
        <div class="grid-2" style="margin-top:4px;">
          <button class="btn-primary" id="authSaveBtn">✅ Save & Sign In</button>
          <button class="btn-soft" id="authTestBtn">🔔 Test Notification</button>
        </div>
        ${u.name || u.email ? `<button class="btn-soft" style="color:#fda4af" id="authSignOut">Sign Out</button>` : ""}
      </div>
    `);
    document.getElementById("authClose").onclick = closeModal;
    document.getElementById("authSaveBtn").onclick = async () => {
      const name = document.getElementById("authName").value.trim();
      const email = document.getElementById("authEmail").value.trim();
      const notifyDesktop = document.getElementById("authDesk").checked;
      const notifyEmail = document.getElementById("authMail").checked;
      if (!name) return toast("Enter your name bestie!");
      data.user = { name, email, notifyDesktop, notifyEmail };
      state.memberName = name;
      localStorage.setItem("sb_mname", name);
      if (notifyDesktop && "Notification" in window && Notification.permission === "default") {
        await Notification.requestPermission().catch(() => {});
      }
      persist();
      closeModal();
      showVibePopup("⚡", `WELCOME BACK, ${name.toUpperCase()}`, "Notifications locked in & profile saved!", "win");
      render();
    };
    document.getElementById("authTestBtn").onclick = async () => {
      const email = document.getElementById("authEmail").value.trim();
      const name = document.getElementById("authName").value.trim() || "Bestie";
      if ("Notification" in window && Notification.permission !== "granted") {
        await Notification.requestPermission().catch(() => {});
      }
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("StudyBuddy · Lock In!", { body: `Yo ${name}, notifications are working! ⚡` });
      }
      showVibePopup("🔔", "NOTIFICATIONS ARE LIVE", email ? `Testing alert for ${email}` : "Desktop alert fired!", "win");
      if (email) {
        const r = await fetch("/api/notify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, name, subject: "StudyBuddy Test Alert ⚡", message: "Your StudyBuddy notifications are locked in!" }),
        });
        const res = await r.json();
        toast(res.sent ? `📧 Test email sent to ${email}!` : res.message || "Browser notification tested!");
      }
    };
    if (document.getElementById("authSignOut")) {
      document.getElementById("authSignOut").onclick = () => {
        data.user = { name: "", email: "", notifyDesktop: true, notifyEmail: true };
        persist();
        closeModal();
        toast("Signed out.");
        render();
      };
    }
  }

  function openBackupModal() {
    openModal(`
      <div class="pop-head">
        <h3>💾 Backup, Migration & Cloud Sync</h3>
        <button class="btn-icon" id="mClose">✕</button>
      </div>
      <p style="font-size:13px;color:var(--muted);margin-bottom:12px;">
        Import your existing Python <code>study_data.json</code> file here so you move to Vercel with <b>zero data loss</b>.
      </p>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <label class="side-label">📥 Import study_data.json</label>
        <input type="file" id="importJsonFile" accept=".json" class="input-dark"/>
        <button class="btn-primary" id="exportJsonBtn">📤 Export Backup (study_data.json)</button>
        <hr style="border-color:rgba(148,163,184,0.16);margin:6px 0;"/>
        <label class="side-label">☁️ Cloud Sync Profile ID (if Supabase env vars are set on Vercel)</label>
        <div style="display:flex;gap:8px;">
          <input type="text" id="syncIdInput" class="input-dark" value="${esc(state.cloudSyncId)}" placeholder="e.g. aman-study-2026"/>
          <button class="btn-soft" id="pullCloudBtn">Pull</button>
          <button class="btn-soft" id="pushCloudBtn">Push</button>
        </div>
        <hr style="border-color:rgba(148,163,184,0.16);margin:6px 0;"/>
        <button class="btn-soft" style="color:#fda4af;border-color:rgba(244,63,94,0.4)" id="resetAllBtn">🗑️ Reset All Local Data</button>
      </div>
    `);
    document.getElementById("mClose").onclick = closeModal;
    document.getElementById("importJsonFile").onchange = async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        const parsed = ensureDefaults(JSON.parse(await f.text()));
        data = parsed;
        persist();
        toast("✅ Imported study_data.json successfully!");
        closeModal();
        render();
      } catch {
        toast("❌ Invalid JSON file.");
      }
    };
    document.getElementById("exportJsonBtn").onclick = () => {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "study_data.json";
      a.click();
      toast("Downloaded study_data.json!");
    };
    document.getElementById("pullCloudBtn").onclick = async () => {
      const id = document.getElementById("syncIdInput").value.trim();
      if (!id) return toast("Enter a Sync ID.");
      state.cloudSyncId = id;
      localStorage.setItem(PROFILE_KEY, id);
      const r = await fetch(`/api/sync?userId=${encodeURIComponent(id)}`);
      const res = await r.json();
      if (!res.cloud) return toast("Supabase not configured on Vercel yet (using local storage).");
      if (res.data) { data = ensureDefaults(res.data); persist(false); toast("☁️ Synced from cloud!"); render(); }
      else toast("No cloud profile found yet — click Push to upload yours!");
      closeModal();
    };
    document.getElementById("pushCloudBtn").onclick = async () => {
      const id = document.getElementById("syncIdInput").value.trim();
      if (!id) return toast("Enter a Sync ID.");
      state.cloudSyncId = id;
      localStorage.setItem(PROFILE_KEY, id);
      const r = await fetch("/api/sync", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: id, data }) });
      const res = await r.json();
      toast(res.cloud ? "☁️ Saved to cloud!" : "Supabase not configured yet — saved locally.");
      closeModal();
    };
    document.getElementById("resetAllBtn").onclick = () => {
      data = ensureDefaults({});
      persist();
      toast("Data reset.");
      closeModal();
      render();
    };
  }

  function openCommandPalette() {
    const items = [
      ...PAGES.map((p) => ({ label: `Open ${p.label}`, run: () => { state.page = p.id; render(); } })),
      { label: "⚡ Start 25m Focus Sprint", run: () => { startTimer(allSubjects()[0], 25); state.page = "timer"; render(); } },
      { label: "🎯 Open Mistake Vault", run: () => { state.page = "notes"; state.notesTab = "vault"; render(); } },
      { label: "🎖️ Toggle Interactive Guide", run: () => { toggleRoamingGuide(); } },
      ...Object.keys(data.notebooks).map((nb) => ({
        label: `📓 Open Notebook: ${nb}`,
        run: () => { state.activeNotebook = nb; state.notesText = data.notebooks[nb]; state.page = "notes"; render(); },
      })),
    ];
    openModal(`
      <div class="pop-head"><h3>⌨️ Command Palette</h3><button class="btn-icon" id="cmdClose">✕</button></div>
      <input type="text" id="cmdSearch" class="input-dark" placeholder="Type to search pages, notebooks, actions…" autofocus/>
      <div id="cmdResults" style="display:flex;flex-direction:column;gap:6px;margin-top:10px;"></div>
    `);
    document.getElementById("cmdClose").onclick = closeModal;
    const inp = document.getElementById("cmdSearch");
    const box = document.getElementById("cmdResults");
    function draw(q) {
      const filtered = items.filter((i) => !q || i.label.toLowerCase().includes(q));
      box.innerHTML = filtered.map((i, idx) => `<button class="btn-soft" style="text-align:left" data-ci="${idx}">${esc(i.label)}</button>`).join("");
      box.querySelectorAll("button").forEach((b) => {
        b.onclick = () => { closeModal(); filtered[Number(b.dataset.ci)].run(); };
      });
    }
    inp.oninput = () => draw(inp.value.trim().toLowerCase());
    draw("");
    setTimeout(() => inp.focus(), 40);
  }

  function openQuickFocusModal(defaultSubj = null) {
    const subs = allSubjects();
    openModal(`
      <div class="pop-head"><h3>⏱️ Start Focus Session</h3><button class="btn-icon" id="qfClose">✕</button></div>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <label class="side-label">Subject</label>
        <select id="qfSubj" class="input-dark">${subs.map((s) => `<option ${s === defaultSubj ? "selected" : ""}>${esc(s)}</option>`).join("")}</select>
        <label class="side-label">Minutes</label>
        <input id="qfMins" type="number" min="1" max="120" value="25" class="input-dark"/>
        <button class="btn-primary" id="qfGo">▶ Start Now</button>
      </div>
    `);
    document.getElementById("qfClose").onclick = closeModal;
    document.getElementById("qfGo").onclick = () => {
      startTimer(document.getElementById("qfSubj").value, Number(document.getElementById("qfMins").value || 25));
      closeModal();
      toast("Focus timer started!");
      render();
    };
  }

  function openQuickTaskModal() {
    openModal(`
      <div class="pop-head"><h3>🗓️ Add Study Task</h3><button class="btn-icon" id="qtClose">✕</button></div>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <input id="qtSubj" class="input-dark" placeholder="Subject (e.g. DBMS)"/>
        <input id="qtTitle" class="input-dark" placeholder="Task / topic"/>
        <div class="grid-2" style="margin-top:0">
          <input id="qtDue" type="date" class="input-dark" value="${todayISO(3)}"/>
          <input id="qtHours" type="number" step="0.5" min="0.5" value="2" class="input-dark" placeholder="Hours"/>
        </div>
        <label class="side-label">Difficulty (1-5)</label>
        <input id="qtDiff" type="range" min="1" max="5" value="3"/>
        <button class="btn-primary" id="qtAdd">➕ Add Task</button>
      </div>
    `);
    document.getElementById("qtClose").onclick = closeModal;
    document.getElementById("qtAdd").onclick = () => {
      const title = document.getElementById("qtTitle").value.trim();
      if (!title) return toast("Please enter a task title.");
      data.tasks.push({
        id: "t_" + Date.now(),
        subject: document.getElementById("qtSubj").value.trim() || "General",
        title,
        due: document.getElementById("qtDue").value || todayISO(3),
        hours: Number(document.getElementById("qtHours").value || 2),
        difficulty: Number(document.getElementById("qtDiff").value || 3),
        done: false,
      });
      persist();
      closeModal();
      toast("Task added!");
      render();
    };
  }

  // ---------------- Page 1: Dashboard ----------------
  function drawHeroCanvas() {
    const cvs = document.getElementById("heroCanvas");
    if (!cvs) return;
    const ctx = cvs.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    cvs.width = cvs.offsetWidth * dpr;
    cvs.height = cvs.offsetHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const [c1, c2, c3] = THEMES[data.theme] || THEMES["Cyber Indigo"];
    const mouse = { x: -999, y: -999 };
    cvs.onmousemove = (e) => { const r = cvs.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; };
    cvs.onmouseleave = () => { mouse.x = -999; mouse.y = -999; };

    const stars = Array.from({ length: 40 }, () => ({
      x: Math.random() * cvs.offsetWidth, y: Math.random() * 210, r: 0.9 + Math.random() * 1.8,
      vx: -0.12 + Math.random() * 0.24, vy: -0.14 - Math.random() * 0.2, phase: Math.random() * 6.28,
    }));
    const palette = [c1, c2, c3, "#f472b6", "#60a5fa"];
    const books = Array.from({ length: 11 }, (_, i) => ({
      x: Math.random() * cvs.offsetWidth, y: 26 + Math.random() * 155,
      vx: (0.22 + Math.random() * 0.34) * (i % 2 === 0 ? 1 : -1), vy: (Math.random() - 0.5) * 0.2,
      size: 16 + Math.random() * 11, angle: (Math.random() - 0.5) * 0.4, spin: (Math.random() - 0.5) * 0.005,
      flap: Math.random() * 6.28, color: palette[i % palette.length], open: i % 3 !== 0,
    }));

    let last = performance.now();
    function tick(now) {
      if (!document.body.contains(cvs)) return;
      const step = Math.min(0.05, (now - last) / 1000) * 60;
      last = now;
      const cw = cvs.offsetWidth, ch = cvs.offsetHeight;
      ctx.clearRect(0, 0, cw, ch);

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.x += s.vx * step; s.y += s.vy * step; s.phase += 0.03 * step;
        if (s.y < -10) { s.y = ch + 10; s.x = Math.random() * cw; }
        if (s.x < -10) s.x = cw + 10; if (s.x > cw + 10) s.x = -10;
        for (let j = i + 1; j < stars.length; j++) {
          const d = Math.hypot(s.x - stars[j].x, s.y - stars[j].y);
          if (d < 85) {
            ctx.strokeStyle = `rgba(148,163,184,${(1 - d / 85) * 0.18})`;
            ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(stars[j].x, stars[j].y); ctx.stroke();
          }
        }
        ctx.fillStyle = `rgba(226,232,240,${0.35 + 0.45 * Math.sin(s.phase)})`;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      }

      for (const b of books) {
        const dx = b.x - mouse.x, dy = b.y - mouse.y, dist = Math.hypot(dx, dy);
        if (dist < 105 && dist > 1) { b.x += (dx / dist) * 1.4 * step; b.y += (dy / dist) * 1.4 * step; }
        b.x += b.vx * step; b.y += (b.vy + Math.sin(b.flap * 0.5) * 0.12) * step;
        b.angle += b.spin * step; b.flap += 0.04 * step;
        if (b.x > cw + 40) b.x = -40; if (b.x < -40) b.x = cw + 40;
        if (b.y > ch - 20) { b.y = ch - 20; b.vy = -Math.abs(b.vy); }
        if (b.y < 20) { b.y = 20; b.vy = Math.abs(b.vy); }
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.angle); ctx.shadowColor = b.color; ctx.shadowBlur = 14;
        const s = b.size;
        if (b.open) {
          const w = Math.sin(b.flap) * 3.5;
          ctx.fillStyle = b.color + "cc";
          ctx.beginPath(); ctx.moveTo(0, 4); ctx.quadraticCurveTo(-s * 0.6, -s * 0.35 + w, -s, -s * 0.15 + w);
          ctx.lineTo(-s * 0.85, s * 0.45); ctx.quadraticCurveTo(-s * 0.45, s * 0.3, 0, s * 0.5);
          ctx.quadraticCurveTo(s * 0.45, s * 0.3, s * 0.85, s * 0.45); ctx.lineTo(s, -s * 0.15 - w);
          ctx.quadraticCurveTo(s * 0.6, -s * 0.35 - w, 0, 4); ctx.fill();
          ctx.fillStyle = "rgba(248,250,252,0.9)";
          ctx.beginPath(); ctx.moveTo(0, 3); ctx.quadraticCurveTo(-s * 0.5, -s * 0.25 + w, -s * 0.8, -s * 0.1 + w);
          ctx.lineTo(-s * 0.7, s * 0.34); ctx.quadraticCurveTo(-s * 0.35, s * 0.22, 0, s * 0.38);
          ctx.quadraticCurveTo(s * 0.35, s * 0.22, s * 0.7, s * 0.34); ctx.lineTo(s * 0.8, -s * 0.1 - w);
          ctx.quadraticCurveTo(s * 0.5, -s * 0.25 - w, 0, 3); ctx.fill();
        } else {
          ctx.fillStyle = b.color + "dd"; ctx.beginPath(); ctx.roundRect(-s * 0.5, -s * 0.65, s, s * 1.3, 4); ctx.fill();
        }
        ctx.restore();
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function renderDashboard(root) {
    const today = todayISO(0);
    const totalMin = data.sessions.reduce((a, s) => a + Number(s.minutes || 0), 0);
    const todayMin = data.sessions.filter((s) => s.date === today).reduce((a, s) => a + Number(s.minutes || 0), 0);
    const done = data.tasks.filter((t) => t.done).length;
    const pending = data.tasks.filter((t) => !t.done);
    const totQ = data.quizzes.reduce((a, q) => a + Number(q.total || 0), 0);
    const quizPct = totQ ? Math.round((100 * data.quizzes.reduce((a, q) => a + Number(q.score || 0), 0)) / totQ) : null;
    const streak = computeStreak(data.sessions);
    const xp = computeXP(data);
    const readiness = computeReadiness(data);
    const hr = new Date().getHours();
    const who = esc(data.user?.name || "Academic Weapon");
    const greeting = hr < 12 ? `Wakey wakey, ${who} ☀️` : hr < 18 ? `Locked in mode, ${who} 🔥` : `Night-owl arc, ${who} 🦉`;
    const overdue = pending.filter((t) => t.due < today);

    const topTask = pending.length ? [...pending].sort((a, b) => priorityScore(b) - priorityScore(a))[0] : null;
    const daily14 = minutesPerDay(data.sessions, 14);
    const max14 = Math.max(15, ...daily14.map((d) => d.minutes));

    // Heatmap 12 weeks
    const dayMap = {};
    for (const s of data.sessions) dayMap[s.date] = (dayMap[s.date] || 0) + Number(s.minutes || 0);
    const start = new Date();
    start.setDate(start.getDate() - 83);
    while (start.getDay() !== 1) start.setDate(start.getDate() - 1);
    let hmCols = "";
    for (let c = 0; c < 12; c++) {
      let cells = "";
      for (let r = 0; r < 7; r++) {
        const iso = start.toISOString().slice(0, 10);
        const mins = dayMap[iso] || 0;
        const bg =
          iso > today ? "rgba(148,163,184,0.05)"
          : mins === 0 ? "rgba(148,163,184,0.12)"
          : mins < 30 ? "color-mix(in srgb, var(--p) 35%, transparent)"
          : mins < 60 ? "color-mix(in srgb, var(--p) 65%, transparent)"
          : mins < 120 ? "var(--p)" : "var(--s)";
        cells += `<div class="hm-cell" style="background:${bg}" title="${iso}: ${mins} min"></div>`;
        start.setDate(start.getDate() + 1);
      }
      hmCols += `<div class="hm-col">${cells}</div>`;
    }

    const subjTotals = {};
    for (const s of data.sessions) subjTotals[s.subject] = (subjTotals[s.subject] || 0) + Number(s.minutes || 0);
    const subjEntries = Object.entries(subjTotals).sort((a, b) => b[1] - a[1]);

    const trophies = [
      ["🔥", "First Spark", "Log first study session", totalMin >= 1],
      ["⏱️", "Hour Club", "Log 60+ total minutes", totalMin >= 60],
      ["⚡", "Streak Master", "3-day study streak", streak >= 3],
      ["✅", "Task Crusher", "Complete 3+ tasks", done >= 3],
      ["🧠", "Quiz Whiz", "Score 80%+ on a quiz", data.quizzes.some((q) => (100 * q.score) / q.total >= 80)],
      ["📚", "Archivist", "Save a subject notebook", Object.keys(data.notebooks).length >= 1],
    ];

    root.innerHTML = `
      ${state.liveFx ? `
      <div class="hero-shell" id="heroTarget">
        <canvas id="heroCanvas" class="hero-canvas"></canvas>
        <div class="hero-hud">
          <div>
            <div class="hero-badge"><span class="live-dot"></span> TODAY · LVL ${xp.level} ${xp.rank.toUpperCase()} · READINESS ${readiness}%</div>
            <h2>${greeting}</h2>
            <p>${todayMin} minutes locked in today, ${pending.length} task${pending.length === 1 ? "" : "s"} left, and a ${streak}-day streak.</p>
          </div>
          <div class="clock-card">
            <div class="clock-time" id="heroClock">${new Date().toLocaleTimeString()}</div>
            <div class="clock-hint">LOCK IN ERA ⚡</div>
          </div>
        </div>
      </div>` : ""}

      ${overdue.length ? `<div class="alert-banner">💀 <b>Bruh… ${overdue.length} overdue task${overdue.length > 1 ? "s" : ""}!</b> Don't let this arc flop — hit Lock In below!</div>` : ""}

      <div class="grid-4" id="quickActions">
        <button class="btn-primary" id="qaFocus">🔒 Lock In Now</button>
        <button class="btn-soft" id="qaTask">🗓️ Quick Task</button>
        <button class="btn-soft" id="qaNotes">📝 Smart Notes</button>
        <button class="btn-soft" id="qaRoom">👥 Co-Study Room</button>
      </div>

      ${topTask ? `
      <div class="next-move">
        <div>
          <div style="font-size:11.5px;color:var(--s);font-weight:800;">📚 NEXT BEST MOVE</div>
          <div style="font-size:15px;font-weight:600;margin-top:3px;">Tackle <b>${esc(topTask.subject)}</b> – ${esc(topTask.title)} (due ${topTask.due})</div>
        </div>
        <button class="btn-primary-sm" id="launchTopBtn">🚀 Launch 25m</button>
      </div>` : ""}

      <div class="section-title">Your overview</div>
      <div class="grid-5" id="metricsTarget">
        <div class="metric-card"><div class="metric-lbl">Total study time</div><div class="metric-val">${(totalMin / 60).toFixed(1)} h</div></div>
        <div class="metric-card"><div class="metric-lbl">Today</div><div class="metric-val">${todayMin} min</div></div>
        <div class="metric-card"><div class="metric-lbl">Day streak 🔥</div><div class="metric-val">${streak}</div></div>
        <div class="metric-card"><div class="metric-lbl">Tasks done</div><div class="metric-val">${done}/${data.tasks.length}</div></div>
        <div class="metric-card"><div class="metric-lbl">Quiz accuracy</div><div class="metric-val">${quizPct !== null ? quizPct + "%" : "–"}</div></div>
      </div>

      <div class="glass-panel" style="margin-bottom:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span style="font-size:13px;">🎯 Daily goal: <b>${todayMin} / ${data.daily_goal} min</b> (${Math.min(100, Math.round((100 * todayMin) / data.daily_goal))}%)</span>
          <input type="number" id="goalInput" min="15" max="600" step="15" value="${data.daily_goal}" class="input-dark" style="width:92px;padding:4px 8px;"/>
        </div>
        <div class="progress-bg"><div class="progress-fill" style="width:${Math.min(100, (100 * todayMin) / data.daily_goal)}%"></div></div>
      </div>

      <div class="grid-2">
        <div class="glass-panel">
          <b>⚔️ Daily Missions</b>
          <div class="quest-row ${todayMin >= 25 ? "done" : ""}"><span>⏱️ Log 25+ min today</span><b>${todayMin >= 25 ? "✅ Done" : `${todayMin}/25m`}</b></div>
          <div class="quest-row ${done >= 1 ? "done" : ""}"><span>✅ Complete 1 task</span><b>${done >= 1 ? "✅ Done" : `${done}/1`}</b></div>
          <div class="quest-row ${data.quizzes.some((q) => q.date === today) ? "done" : ""}"><span>❓ Complete 1 quiz today</span><b>${data.quizzes.some((q) => q.date === today) ? "✅ Done" : "0/1"}</b></div>
        </div>
        <div class="glass-panel" style="text-align:center;display:flex;flex-direction:column;justify-content:center;">
          <b>🛡️ Exam Readiness</b>
          <div style="font-size:44px;font-weight:800;color:var(--s);margin:6px 0;">${readiness}%</div>
          <span style="font-size:12px;color:var(--muted);">Study hours, tasks & quiz accuracy</span>
        </div>
      </div>

      <div class="glass-panel" id="heatmapTarget" style="margin-top:14px;">
        <b>📅 12-Week Study Consistency</b>
        <div class="hm-grid">${hmCols}</div>
      </div>

      <div class="glass-panel" id="trophyTarget" style="margin-top:14px;">
        <b>🏆 Achievements (${trophies.filter((t) => t[3]).length}/${trophies.length} unlocked)</b>
        <div class="badge-grid">
          ${trophies.map(([ico, name, desc, ok]) => `<div class="trophy ${ok ? "unlocked" : "locked"}"><div>${ico} <b>${name}</b></div><div style="font-size:11.5px;color:var(--muted);margin-top:3px;">${desc}</div></div>`).join("")}
        </div>
      </div>

      <div class="grid-2">
        <div class="glass-panel">
          <b>📊 Study Activity (14 Days)</b>
          <div style="display:flex;align-items:flex-end;gap:6px;height:120px;margin-top:14px;">
            ${daily14.map((d) => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;height:100%;justify-content:flex-end;" title="${d.iso}: ${d.minutes}m">
              <div style="width:100%;height:${Math.max(4, (100 * d.minutes) / max14)}%;background:linear-gradient(180deg,var(--s),var(--p));border-radius:6px 6px 2px 2px;"></div>
              <span style="font-size:9px;color:var(--muted);margin-top:4px;">${d.day.slice(3)}</span>
            </div>`).join("")}
          </div>
        </div>
        <div class="glass-panel">
          <b>📚 Subject Balance</b>
          ${subjEntries.length ? subjEntries.map(([sub, mins]) => {
            const pct = Math.round((100 * mins) / Math.max(1, totalMin));
            return `<div style="margin-top:10px;"><div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;"><span>${esc(sub)}</span><span>${mins}m (${pct}%)</span></div><div class="progress-bg"><div class="progress-fill" style="width:${pct}%"></div></div></div>`;
          }).join("") : `<p style="color:var(--muted);font-size:13px;margin-top:12px;">No sessions yet — click ✨ Demo in sidebar or Start Focus!</p>`}
        </div>
      </div>

      <div class="glass-panel" style="margin-top:14px;">
        <b>⏳ Upcoming Deadlines</b>
        ${pending.length ? pending.sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5).map((t) => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid rgba(148,163,184,0.12);">
            <span>${priorityLabel(t)} · <b>${esc(t.subject)}</b> – ${esc(t.title)} <span style="color:var(--muted)">(due ${t.due})</span></span>
            <button class="btn-soft" data-foc="${esc(t.subject)}">▶ Focus</button>
          </div>`).join("") : `<p style="color:var(--muted);font-size:13px;margin-top:8px;">No pending tasks.</p>`}
      </div>
    `;

    if (state.liveFx) drawHeroCanvas();
    const clk = document.getElementById("heroClock");
    if (clk) {
      const tmr = setInterval(() => {
        if (!document.body.contains(clk)) return clearInterval(tmr);
        clk.textContent = new Date().toLocaleTimeString();
      }, 1000);
    }

    document.getElementById("qaFocus").onclick = () => openQuickFocusModal();
    document.getElementById("qaTask").onclick = () => openQuickTaskModal();
    document.getElementById("qaNotes").onclick = () => { state.page = "notes"; render(); };
    document.getElementById("qaRoom").onclick = () => { state.page = "costudy"; render(); };
    if (topTask) {
      document.getElementById("launchTopBtn").onclick = () => { startTimer(topTask.subject, 25); state.page = "timer"; render(); };
    }
    document.getElementById("goalInput").onchange = (e) => {
      data.daily_goal = Math.max(15, Number(e.target.value || 120));
      persist();
      render();
    };
    root.querySelectorAll("[data-foc]").forEach((b) => { b.onclick = () => openQuickFocusModal(b.dataset.foc); });
  }

  // ---------------- Page 2: Study Planner ----------------
  function renderPlanner(root) {
    const pending = data.tasks.filter((t) => !t.done).sort((a, b) => priorityScore(b) - priorityScore(a));
    const finished = data.tasks.filter((t) => t.done);

    let weekHtml = "";
    for (let i = 0; i < 7; i++) {
      const iso = todayISO(i);
      const d = new Date(iso + "T00:00:00");
      const lbl = d.toLocaleDateString(undefined, { weekday: "short", day: "numeric" });
      const items = pending.filter((t) => t.due === iso).slice(0, 3);
      weekHtml += `<div class="week-day"><b style="color:${i === 0 ? "var(--s)" : "#cbd5e1"}">${lbl}</b>${
        items.length ? items.map((t) => `<div class="week-chip">${esc(t.subject)}: ${esc(t.title.slice(0, 14))}</div>`).join("") : `<div style="color:#475569;margin-top:8px">Free / Review</div>`
      }</div>`;
    }

    root.innerHTML = `
      <h2 style="margin-bottom:12px;">🗓️ Study Planner</h2>
      <div class="glass-panel" id="plannerForm">
        <div class="grid-3">
          <input id="pSubj" class="input-dark" placeholder="Subject (e.g. DBMS)"/>
          <input id="pTitle" class="input-dark" placeholder="Task / topic"/>
          <input id="pDue" type="date" class="input-dark" value="${todayISO(3)}"/>
        </div>
        <div class="grid-3" style="margin-top:10px;align-items:center;">
          <input id="pHours" type="number" step="0.5" min="0.5" value="2" class="input-dark" placeholder="Est. hours"/>
          <div><label class="side-label">Difficulty: <span id="pDiffVal">3</span>/5</label><input id="pDiff" type="range" min="1" max="5" value="3"/></div>
          <button class="btn-primary" id="pAddBtn">➕ Add Task</button>
        </div>
      </div>

      <div class="glass-panel" style="margin-top:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <b>Smart Priority List</b>
          ${pending.length ? `<button class="btn-soft" id="exportIcsBtn">📅 Export Calendar (.ics)</button>` : ""}
        </div>
        ${pending.length ? pending.map((t) => `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px 0;border-bottom:1px solid rgba(148,163,184,0.12);">
            <span>${priorityLabel(t)} · <b>${esc(t.subject)}</b> – ${esc(t.title)} <span style="color:var(--muted)">(Due ${t.due} · ${t.hours}h)</span></span>
            <div style="display:flex;gap:6px;">
              <button class="btn-soft" data-pfoc="${esc(t.subject)}">▶</button>
              <button class="btn-soft" data-pdone="${t.id}">✅</button>
              <button class="btn-soft" data-pdel="${t.id}">🗑️</button>
            </div>
          </div>`).join("") : `<p style="color:var(--muted);font-size:13px;">Nothing pending. Add a task above!</p>`}
      </div>

      <div class="glass-panel" style="margin-top:14px;">
        <b>📅 7-Day Task Roadmap</b>
        <div class="week-grid">${weekHtml}</div>
      </div>

      ${finished.length ? `<div class="glass-panel" style="margin-top:14px;"><b>✅ Completed (${finished.length})</b><div style="margin-top:6px;font-size:13px;color:var(--muted);">${finished.map((t) => `• ${esc(t.subject)} – ${esc(t.title)}`).join("<br/>")}</div></div>` : ""}
    `;

    document.getElementById("pDiff").oninput = (e) => { document.getElementById("pDiffVal").textContent = e.target.value; };
    document.getElementById("pAddBtn").onclick = () => {
      const title = document.getElementById("pTitle").value.trim();
      if (!title) return toast("Please enter a task name.");
      data.tasks.push({
        id: "t_" + Date.now(),
        subject: document.getElementById("pSubj").value.trim() || "General",
        title,
        due: document.getElementById("pDue").value || todayISO(3),
        hours: Number(document.getElementById("pHours").value || 2),
        difficulty: Number(document.getElementById("pDiff").value || 3),
        done: false,
      });
      persist();
      toast("Task added!");
      render();
    };
    root.querySelectorAll("[data-pfoc]").forEach((b) => { b.onclick = () => { startTimer(b.dataset.pfoc, 25); state.page = "timer"; render(); }; });
    root.querySelectorAll("[data-pdone]").forEach((b) => {
      b.onclick = () => {
        const t = data.tasks.find((x) => x.id === b.dataset.pdone);
        if (t) t.done = true;
        persist();
        const [em, ti, su] = pickQuip(WIN_QUIPS);
        showVibePopup(em, ti, `${t ? t.title : "Task"} done! +50 XP — ${su}`, "win");
        playBellChime();
        fireConfetti();
        notifyUser("Task Slayed! 💅", `${t ? t.title : "Task"} completed (+50 XP)`);
        render();
      };
    });
    root.querySelectorAll("[data-pdel]").forEach((b) => {
      b.onclick = () => {
        const t = data.tasks.find((x) => x.id === b.dataset.pdel);
        data.tasks = data.tasks.filter((x) => x.id !== b.dataset.pdel);
        persist();
        if (t && !t.done) {
          const [em, ti, su] = pickQuip(FLOP_QUIPS);
          showVibePopup(em, ti, `Skipped "${t.title}" — ${su}`, "flop");
        }
        render();
      };
    });
    const icsBtn = document.getElementById("exportIcsBtn");
    if (icsBtn) {
      icsBtn.onclick = () => {
        const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//StudyBuddy//EN"];
        for (const t of pending) {
          const d = t.due.replace(/-/g, "");
          lines.push("BEGIN:VEVENT", `UID:${t.id}@studybuddy`, `DTSTART:${d}T180000`, `DTEND:${d}T190000`, `SUMMARY:[${t.subject}] ${t.title}`, "END:VEVENT");
        }
        lines.push("END:VCALENDAR");
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" }));
        a.download = "studybuddy_roadmap.ics";
        a.click();
        toast("Exported calendar (.ics)!");
      };
    }
  }

  // ---------------- Page 3: Focus Timer & Audio Studio ----------------
  let soundState = { ctx: null, nodes: [], gain: null, playing: false };
  function renderTimer(root) {
    const subs = allSubjects();
    const t = state.timer;
    const rem = t.end ? Math.max(0, (t.end - Date.now()) / 1000) : (t.pausedLeft || 0);
    const pct = t.total ? Math.min(100, Math.max(0, (1 - rem / t.total) * 100)) : 0;
    const m = String(Math.floor(rem / 60)).padStart(2, "0");
    const s = String(Math.floor(rem % 60)).padStart(2, "0");

    root.innerHTML = `
      <h2 style="margin-bottom:12px;">🔒 Lock-In Timer</h2>
      <div class="glass-panel">
        <div class="grid-3">
          <select id="tSubj" class="input-dark">${subs.map((x) => `<option ${x === t.subject ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>
          <input id="tMins" type="number" min="1" max="120" value="25" class="input-dark"/>
          <button class="btn-primary" id="tStartCustom">🔒 Lock In Custom</button>
        </div>
        <div class="grid-4" style="margin-top:12px;">
          <button class="btn-soft" id="pre25">⚡ 25m Lock-In</button>
          <button class="btn-soft" id="pre50">🔥 50m Monk Mode</button>
          <button class="btn-soft" id="pre90">🧠 90m God Mode</button>
          <button class="btn-soft" id="preBrk">☕ Touch Grass (5m)</button>
        </div>

        <div class="ring-wrap" id="timerRingTarget">
          <div class="ring-outer" id="ringOuter" style="background:conic-gradient(${t.end ? (t.isBreak ? "var(--s)" : "var(--p)") : "#f59e0b"} ${pct}%, rgba(148,163,184,0.14) 0)">
            <div class="ring-inner">
              <div class="ring-time" id="ringTime">${m}:${s}</div>
              <div class="ring-sub">${t.end ? (t.isBreak ? "☕ Touching Grass" : `🔒 LOCKED IN · ${esc(t.subject)}`) : t.pausedLeft ? "⏸️ Chilling" : "Pick a mode to lock in"}</div>
            </div>
          </div>
        </div>

        <div style="display:flex;justify-content:center;gap:10px;">
          ${t.end || t.pausedLeft ? `<button class="btn-soft" id="tPause">${t.end ? "⏸ Chill" : "🔒 Resume Lock-In"}</button><button class="btn-soft" id="tStop">💀 Bail</button>` : ""}
          ${(t.end || t.pausedLeft) && !t.isBreak ? `<button class="btn-primary-sm" id="tLogEarly">✓ Log Elapsed</button>` : ""}
        </div>
        ${state.timerMsg ? `<p style="text-align:center;color:#34d399;margin-top:10px;font-weight:700;">${esc(state.timerMsg)}</p>` : ""}
      </div>

      <div class="glass-panel" id="audioStudioTarget" style="margin-top:14px;">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <b>🎧 Focus Audio Studio</b>
          <select id="sndMode" class="input-dark" style="width:210px;">
            <option value="pad">🎹 Ambient Lo-Fi Synth Pad</option>
            <option value="rain">🌧️ Soft Rain</option>
            <option value="brown">🌊 Deep Brown Noise</option>
            <option value="tone">⚡ 40Hz Focus Pulse</option>
          </select>
          <button class="btn-primary-sm" id="sndToggle">${soundState.playing ? "⏹ Mute" : "▶ Play Audio"}</button>
          <button class="btn-soft" id="sndBell">🔔 Test Bell</button>
          <label style="font-size:12px;color:var(--muted);">Vol <input id="sndVol" type="range" min="10" max="100" value="70" style="width:90px;vertical-align:middle;"/></label>
        </div>
      </div>

      <div class="grid-2">
        <div class="glass-panel">
          <b>🧘 60s Box Breathing Reset</b>
          <div style="display:flex;align-items:center;gap:18px;margin-top:12px;">
            <div id="breathOrb" style="width:54px;height:54px;border-radius:50%;background:radial-gradient(circle,var(--s),var(--p));box-shadow:0 0 24px var(--s);transition:transform 3.8s ease-in-out;"></div>
            <div>
              <div id="breathTxt" style="font-weight:700;">Box Breathing (4-4-4)</div>
              <button class="btn-soft" id="breathBtn" style="margin-top:8px;">Start 60s Reset</button>
            </div>
          </div>
        </div>
        <div class="glass-panel">
          <b>📝 Manual Log</b>
          <div style="display:flex;gap:8px;margin-top:10px;">
            <input id="manSubj" class="input-dark" value="${esc(subs[0])}" placeholder="Subject"/>
            <input id="manMin" type="number" class="input-dark" value="30" min="5" max="300" style="width:90px;"/>
            <button class="btn-primary-sm" id="manLogBtn">Log</button>
          </div>
        </div>
      </div>
    `;

    const subj = () => document.getElementById("tSubj").value;
    document.getElementById("tStartCustom").onclick = () => { startTimer(subj(), document.getElementById("tMins").value); render(); };
    document.getElementById("pre25").onclick = () => { startTimer(subj(), 25); render(); };
    document.getElementById("pre50").onclick = () => { startTimer(subj(), 50); render(); };
    document.getElementById("pre90").onclick = () => { startTimer(subj(), 90); render(); };
    document.getElementById("preBrk").onclick = () => { startTimer(subj(), 5, true); render(); };

    if (document.getElementById("tPause")) {
      document.getElementById("tPause").onclick = () => {
        if (t.end) { t.pausedLeft = Math.max(1, (t.end - Date.now()) / 1000); t.end = null; }
        else { t.end = Date.now() + t.pausedLeft * 1000; t.pausedLeft = null; }
        render();
      };
      document.getElementById("tStop").onclick = () => {
        t.end = null; t.pausedLeft = null;
        const [em, ti, su] = pickQuip(FLOP_QUIPS);
        showVibePopup(em, ti, su, "flop");
        render();
      };
    }
    if (document.getElementById("tLogEarly")) {
      document.getElementById("tLogEarly").onclick = () => {
        const elapsed = Math.max(1, Math.round((t.total - rem) / 60));
        completeTimer(elapsed);
      };
    }

    // Audio Studio
    document.getElementById("sndBell").onclick = playBellChime;
    document.getElementById("sndToggle").onclick = () => {
      if (soundState.playing) {
        soundState.nodes.forEach((n) => { try { n.stop && n.stop(); n.disconnect(); } catch {} });
        soundState.nodes = [];
        soundState.playing = false;
        render();
        return;
      }
      const c = soundState.ctx || (soundState.ctx = new (window.AudioContext || window.webkitAudioContext)());
      if (c.state === "suspended") c.resume();
      const g = c.createGain();
      g.gain.value = (Number(document.getElementById("sndVol").value) / 100) * 0.65;
      g.connect(c.destination);
      soundState.gain = g;
      soundState.nodes.push(g);
      const mode = document.getElementById("sndMode").value;
      if (mode === "pad") {
        [130.81, 196, 246.94, 293.66].forEach((f, i) => {
          const o = c.createOscillator(), og = c.createGain();
          o.type = i === 0 ? "triangle" : "sine"; o.frequency.value = f; og.gain.value = 0.18;
          o.connect(og); og.connect(g); o.start(); soundState.nodes.push(o, og);
        });
      } else if (mode === "tone") {
        const o = c.createOscillator(), og = c.createGain();
        o.frequency.value = 180; og.gain.value = 0.28; o.connect(og); og.connect(g); o.start(); soundState.nodes.push(o, og);
      } else {
        const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), out = buf.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < buf.length; i++) {
          const w = Math.random() * 2 - 1;
          if (mode === "brown") { lastOut = (lastOut + 0.04 * w) / 1.04; out[i] = Math.max(-1, Math.min(1, lastOut * 5.2)); }
          else out[i] = w * 0.65;
        }
        const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
        const flt = c.createBiquadFilter(); flt.type = mode === "rain" ? "bandpass" : "lowpass"; flt.frequency.value = mode === "rain" ? 1100 : 380;
        src.connect(flt); flt.connect(g); src.start(); soundState.nodes.push(src, flt);
      }
      soundState.playing = true;
      document.getElementById("sndToggle").textContent = "⏹ Mute";
    };
    document.getElementById("sndVol").oninput = (e) => { if (soundState.gain) soundState.gain.gain.value = (Number(e.target.value) / 100) * 0.65; };

    // Box Breathing
    let bTimer = null;
    document.getElementById("breathBtn").onclick = () => {
      const orb = document.getElementById("breathOrb"), txt = document.getElementById("breathTxt"), btn = document.getElementById("breathBtn");
      if (bTimer) { clearInterval(bTimer); bTimer = null; orb.style.transform = "scale(1)"; txt.textContent = "Box Breathing (4-4-4)"; btn.textContent = "Start 60s Reset"; return; }
      let step = 0;
      const steps = [["Inhale slowly… (4s)", 1.55], ["Hold steady… (4s)", 1.55], ["Exhale gently… (4s)", 0.9], ["Rest empty… (4s)", 0.9]];
      btn.textContent = "Stop";
      const run = () => {
        const [tStr, sc] = steps[step % 4];
        txt.textContent = tStr; orb.style.transform = `scale(${sc})`;
        step++;
        if (step >= 16) { clearInterval(bTimer); bTimer = null; txt.textContent = "Reset complete!"; orb.style.transform = "scale(1)"; btn.textContent = "Start 60s Reset"; }
      };
      run();
      bTimer = setInterval(run, 4000);
    };

    document.getElementById("manLogBtn").onclick = () => {
      const mins = Math.max(1, Number(document.getElementById("manMin").value || 30));
      const s = document.getElementById("manSubj").value.trim() || "General";
      data.sessions.push({ date: todayISO(0), subject: s, minutes: mins });
      persist();
      toast(`Logged ${mins}m for ${s}!`);
      render();
    };
  }

  // ---------------- Page 4: Smart Notes Studio ----------------
  function gradeActiveQuiz() {
    if (!state.quiz) return;
    const answers = state.quiz.map((_, i) => state.quizAnswers[i] || null);
    const score = state.quiz.filter((q, i) => answers[i] === q.answer).length;
    data.quizzes.push({ date: todayISO(0), score, total: state.quiz.length });
    const existing = new Set(data.mistake_vault.map((x) => x.question));
    let added = 0;
    state.quiz.forEach((q, i) => {
      if (answers[i] !== q.answer && !existing.has(q.question)) {
        data.mistake_vault.push({ question: q.question, options: q.options, answer: q.answer, source: q.source, streak: 0 });
        existing.add(q.question);
        added++;
      }
    });
    persist();
    state.quizDone = true;
    state.quizDeadline = null;
    if (added) toast(`🎯 ${added} missed question(s) added to Mistake Vault!`);
    if (score / Math.max(1, state.quiz.length) >= 0.6) {
      const [em, ti] = pickQuip(WIN_QUIPS);
      showVibePopup(em, ti, `Scored ${score}/${state.quiz.length} on that quiz!`, "win");
      fireConfetti();
    } else {
      const [em, ti, su] = pickQuip(FLOP_QUIPS);
      showVibePopup(em, ti, `Scored ${score}/${state.quiz.length} — hit Mistake Vault! ${su}`, "flop");
    }
    render();
  }

  function gradeMockExam() {
    if (!state.mockQuiz) return;
    const answers = state.mockQuiz.map((_, i) => state.mockAnswers[i] || null);
    const score = state.mockQuiz.filter((q, i) => answers[i] === q.answer).length;
    data.quizzes.push({ date: todayISO(0), score, total: state.mockQuiz.length });
    const existing = new Set(data.mistake_vault.map((x) => x.question));
    state.mockQuiz.forEach((q, i) => {
      if (answers[i] !== q.answer && !existing.has(q.question)) {
        data.mistake_vault.push({ question: q.question, options: q.options, answer: q.answer, source: q.source, streak: 0 });
        existing.add(q.question);
      }
    });
    persist();
    state.mockDone = true;
    state.mockDeadline = null;
    render();
  }

  function drawConceptMapCanvas(terms) {
    const cvs = document.getElementById("conceptCanvas");
    if (!cvs) return;
    const ctx = cvs.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    cvs.width = cvs.offsetWidth * dpr; cvs.height = 330 * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = cvs.offsetWidth, H = 330;
    const [c1, c2] = THEMES[data.theme] || THEMES["Cyber Indigo"];
    const nodes = [{ label: "CORE NOTES", x: W / 2, y: H / 2, vx: 0, vy: 0, r: 28, core: true }];
    terms.slice(0, 10).forEach((t, i) => {
      const a = (i / Math.max(1, Math.min(10, terms.length))) * Math.PI * 2;
      nodes.push({ label: t, x: W / 2 + Math.cos(a) * (95 + (i % 2) * 35), y: H / 2 + Math.sin(a) * (95 + (i % 2) * 35), vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4, r: 18, core: false });
    });
    let drag = null;
    cvs.onmousedown = (e) => {
      const r = cvs.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
      drag = nodes.find((n) => Math.hypot(n.x - mx, n.y - my) < n.r + 12) || null;
    };
    window.onmousemove = (e) => {
      if (!drag) return;
      const r = cvs.getBoundingClientRect();
      drag.x = Math.max(30, Math.min(W - 30, e.clientX - r.left));
      drag.y = Math.max(30, Math.min(H - 30, e.clientY - r.top));
    };
    window.onmouseup = () => { drag = null; };
    function loop() {
      if (!document.body.contains(cvs)) return;
      ctx.clearRect(0, 0, W, H);
      for (let i = 1; i < nodes.length; i++) {
        const n = nodes[i];
        if (n !== drag) { n.x += n.vx; n.y += n.vy; if (n.x < 45 || n.x > W - 45) n.vx *= -1; if (n.y < 36 || n.y > H - 30) n.vy *= -1; }
        ctx.strokeStyle = c2 + "55"; ctx.beginPath(); ctx.moveTo(nodes[0].x, nodes[0].y); ctx.lineTo(n.x, n.y); ctx.stroke();
      }
      for (const n of nodes) {
        ctx.save(); ctx.shadowColor = n.core ? c2 : c1; ctx.shadowBlur = 16;
        ctx.fillStyle = n.core ? c1 : "#1e293b"; ctx.strokeStyle = n.core ? "#fff" : c2; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
        ctx.fillStyle = "#f8fafc"; ctx.font = "600 12px sans-serif"; ctx.textAlign = "center";
        ctx.fillText(n.label, n.x, n.y + n.r + 14);
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  function renderNotes(root) {
    const nbNames = ["(Unsaved scratchpad)", ...Object.keys(data.notebooks).sort()];
    const tools = [
      ["summary", "📌", "Summary"],
      ["map", "🕸️", "Concept Map"],
      ["cards", "🃏", "Flashcards"],
      ["quiz", "❓", "Smart Quiz"],
      ["vault", "🎯", `Mistake Vault (${data.mistake_vault.length})`],
      ["mock", "📝", "Mock Exam"],
    ];

    const notes = state.notesText;
    const words = notes.trim() ? notes.trim().split(/\s+/).length : 0;

    let bodyHtml = "";
    if (state.notesTab === "vault") {
      bodyHtml = `
        <div class="glass-panel" style="border-color:var(--s);">
          <b>🎯 Mistake Vault · Weakness Gauntlet</b>
          <p style="font-size:12.5px;color:var(--muted);margin:4px 0 12px;">Answer each missed question right <b>2 times in a row</b> to master & clear it.</p>
          ${data.mistake_vault.length ? data.mistake_vault.map((item, idx) => `
            <div class="glass-panel" style="margin-top:10px;">
              <div><b>Q${idx + 1}.</b> ${esc(item.question)} <span style="color:var(--s)">(Streak: ${item.streak}/2)</span></div>
              <div style="display:flex;flex-wrap:wrap;gap:12px;margin:10px 0;">
                ${item.options.map((opt) => `<label style="cursor:pointer;"><input type="radio" name="mv_${idx}" value="${esc(opt)}"/> ${esc(opt)}</label>`).join("")}
              </div>
              <button class="btn-primary-sm" data-mvchk="${idx}">Check Answer</button>
            </div>`).join("") : `<p style="color:#34d399;font-weight:700;">🎉 Mistake Vault is clear!</p>`}
        </div>`;
    } else if (state.notesTab === "mock") {
      const allSrc = { ...(notes.trim() ? { "Active Notes": notes } : {}), ...Object.fromEntries(Object.entries(data.notebooks).map(([k, v]) => [`Notebook: ${k}`, v])) };
      bodyHtml = `
        <div class="glass-panel">
          <b>📝 Multi-Notebook Mock Exam Arena</b>
          <div style="display:flex;gap:10px;margin:10px 0;flex-wrap:wrap;align-items:center;">
            <select id="mockTime" class="input-dark" style="width:160px;">
              <option value="0">Untimed</option><option value="5">5 Minutes</option><option value="10">10 Minutes</option><option value="15">15 Minutes</option>
            </select>
            <button class="btn-primary" id="startMockBtn">🚀 Start 10-Question Mock Exam</button>
            <span id="mockTimerBox" style="font-weight:700;color:#fbbf24;"></span>
          </div>
          ${state.mockQuiz ? state.mockQuiz.map((q, i) => `
            <div style="padding:10px 0;border-bottom:1px solid rgba(148,163,184,0.12);">
              <div><b>Exam Q${i + 1}.</b> ${esc(q.question)}</div>
              <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:6px;">
                ${q.options.map((o) => `<label><input type="radio" name="mq_${i}" value="${esc(o)}" ${state.mockAnswers[i] === o ? "checked" : ""} ${state.mockDone ? "disabled" : ""}/> ${esc(o)}</label>`).join("")}
              </div>
            </div>`).join("") + (!state.mockDone ? `<button class="btn-primary" id="submitMockBtn" style="margin-top:12px;">Finish & Grade</button>` : `<p style="color:#34d399;font-weight:700;margin-top:10px;">Score: ${state.mockQuiz.filter((q, i) => state.mockAnswers[i] === q.answer).length}/${state.mockQuiz.length}</p>`) : `<p style="color:var(--muted);font-size:13px;">Combines ${Object.keys(allSrc).length} available note source(s).</p>`}
        </div>`;
    } else if (words < 30) {
      bodyHtml = `<div class="glass-panel"><p style="color:var(--muted);">Add at least ~30 words of notes above (or click <b>Use Sample OS Notes</b>) to unlock Summary, Concept Map, Flashcards, and Smart Quiz.</p></div>`;
    } else if (state.notesTab === "summary") {
      const sents = summarizeText(notes, 4);
      const kws = extractKeywords(notes, 12);
      bodyHtml = `
        <div class="glass-panel">
          <div class="grid-3" style="margin-bottom:12px;">
            <div class="metric-card"><div class="metric-lbl">Words</div><div class="metric-val">${words}</div></div>
            <div class="metric-card"><div class="metric-lbl">Key Terms</div><div class="metric-val">${kws.length}</div></div>
            <div class="metric-card"><div class="metric-lbl">Read Time</div><div class="metric-val">${Math.max(1, Math.round(words / 200))} min</div></div>
          </div>
          <b>📌 Summary</b>
          <ul style="margin:8px 0 12px 18px;line-height:1.6;">${sents.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
          <b>🔑 Keywords</b>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">${kws.map((k) => `<span class="sync-badge" style="color:var(--s)">${esc(k)}</span>`).join("")}</div>
        </div>`;
    } else if (state.notesTab === "map") {
      bodyHtml = `<div class="glass-panel"><b>🕸️ Interactive Concept Map (Drag any node!)</b><canvas id="conceptCanvas" style="width:100%;height:330px;display:block;margin-top:8px;cursor:grab;background:#070b19;border-radius:14px;"></canvas></div>`;
    } else if (state.notesTab === "cards") {
      const allCards = makeFlashcards(notes);
      const cards = state.fcDueOnly ? allCards.filter((c) => !data.cards[cardId(c)] || data.cards[cardId(c)].due <= todayISO(0)) : allCards;
      if (!cards.length) {
        bodyHtml = `<div class="glass-panel"><p>No cards found (or all due cards reviewed!). Try definition sentences like "X is Y".</p></div>`;
      } else {
        state.fcIdx = Math.min(state.fcIdx, cards.length - 1);
        const card = cards[state.fcIdx];
        const box = data.cards[cardId(card)]?.box || 0;
        bodyHtml = `
          <div class="glass-panel">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span style="font-size:12.5px;color:var(--muted);">Card ${state.fcIdx + 1}/${cards.length} · Leitner Box ${box}/5</span>
              <label style="font-size:12.5px;"><input type="checkbox" id="fcDueChk" ${state.fcDueOnly ? "checked" : ""}/> Due only</label>
            </div>
            <div class="fc-card" id="fcBox">
              <h3>${esc(card.front)}</h3>
              ${state.fcFlip ? `<div class="fc-ans">✅ ${esc(card.back)}</div>` : `<p style="font-size:12px;color:var(--muted);margin-top:8px;">Click card or Flip to reveal answer</p>`}
            </div>
            <div class="grid-3">
              <button class="btn-soft" id="fcPrev">◀ Prev</button>
              <button class="btn-primary-sm" id="fcFlipBtn">🔄 Flip</button>
              <button class="btn-soft" id="fcNext">Next ▶</button>
            </div>
            ${state.fcFlip ? `<div class="grid-2" style="margin-top:10px;"><button class="btn-soft" id="fcKnow">✅ I Knew It</button><button class="btn-soft" id="fcSoon">🔁 Show Again Soon</button></div>` : ""}
          </div>`;
      }
    } else if (state.notesTab === "quiz") {
      bodyHtml = `
        <div class="glass-panel">
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px;">
            <select id="qSpeed" class="input-dark" style="width:160px;">
              <option value="0">Untimed</option><option value="60">⏱️ 60s Speed Mode</option><option value="120">⏱️ 120s Exam Mode</option>
            </select>
            <button class="btn-primary" id="genQuizBtn">🎲 Generate Smart Quiz</button>
            <span id="quizTimerBox" style="font-weight:700;color:#fbbf24;"></span>
          </div>
          ${state.quiz ? state.quiz.map((q, i) => `
            <div style="padding:10px 0;border-bottom:1px solid rgba(148,163,184,0.12);">
              <div><b>Q${i + 1}.</b> ${esc(q.question)}</div>
              <div style="display:flex;flex-wrap:wrap;gap:14px;margin-top:7px;">
                ${q.options.map((o) => `<label style="cursor:pointer;"><input type="radio" name="qz_${i}" value="${esc(o)}" ${state.quizAnswers[i] === o ? "checked" : ""} ${state.quizDone ? "disabled" : ""}/> ${esc(o)}</label>`).join("")}
              </div>
              ${state.quizDone && state.quizAnswers[i] !== q.answer ? `<div style="color:#fda4af;font-size:12.5px;margin-top:5px;">Answer: <b>${esc(q.answer)}</b> (Saved to Mistake Vault) <button class="btn-soft" style="padding:2px 8px;font-size:11px;margin-left:6px;" data-askmiss="${i}">🤖 Ask Tutor</button></div>` : ""}
            </div>`).join("") + (!state.quizDone ? `<button class="btn-primary" id="submitQuizBtn" style="margin-top:12px;">Submit Answers</button>` : `<h3 style="color:#34d399;margin-top:10px;">Score: ${state.quiz.filter((q, i) => state.quizAnswers[i] === q.answer).length}/${state.quiz.length}</h3>`) : `<p style="color:var(--muted);font-size:13px;">Uses domain keywords from your notes—no random filler options!</p>`}
        </div>`;
    }

    root.innerHTML = `
      <h2 style="margin-bottom:10px;">📝 Smart Notes Studio</h2>
      <div class="glass-panel">
        <div class="grid-3">
          <select id="nbSelect" class="input-dark">${nbNames.map((n) => `<option ${n === state.activeNotebook ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>
          <input id="nbSaveName" class="input-dark" value="${state.activeNotebook === "(Unsaved scratchpad)" ? "" : esc(state.activeNotebook)}" placeholder="Save as subject (e.g. DBMS)"/>
          <button class="btn-primary-sm" id="nbSaveBtn">💾 Save Notebook</button>
        </div>
        <div class="grid-2" style="margin-top:10px;">
          <div>
            <label class="side-label">📄 Upload TXT / MD or Photo OCR</label>
            <input type="file" id="noteFileUp" accept=".txt,.md,.png,.jpg,.jpeg" class="input-dark" style="margin-top:4px;"/>
          </div>
          <div>
            <label class="side-label">🎬 Import YouTube Lecture Captions</label>
            <div style="display:flex;gap:6px;margin-top:4px;">
              <input id="ytUrlInp" class="input-dark" placeholder="https://youtube.com/watch?v=..."/>
              <button class="btn-soft" id="ytFetchBtn">⬇ Fetch</button>
            </div>
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin:10px 0 6px;">
          <button class="btn-soft" id="loadSampleBtn">⚡ Use Sample OS Notes</button>
          <span style="font-size:12px;color:var(--muted);">${words} words</span>
        </div>
        <textarea id="notesTextarea" rows="7" placeholder="Paste your lecture notes here…">${esc(notes)}</textarea>
      </div>

      <div class="section-title">🚀 Choose Your Study Tool</div>
      <div class="grid-6" id="studioBar" style="margin-bottom:14px;">
        ${tools.map(([k, ico, lbl]) => `<button class="studio-btn ${state.notesTab === k ? "active" : ""}" data-st="${k}"><span style="font-size:20px">${ico}</span><span>${lbl}</span></button>`).join("")}
      </div>
      ${bodyHtml}
    `;

    document.getElementById("nbSelect").onchange = (e) => {
      state.activeNotebook = e.target.value;
      if (data.notebooks[state.activeNotebook]) state.notesText = data.notebooks[state.activeNotebook];
      render();
    };
    document.getElementById("nbSaveBtn").onclick = () => {
      const name = document.getElementById("nbSaveName").value.trim();
      if (!name) return toast("Enter a notebook name.");
      data.notebooks[name] = state.notesText;
      state.activeNotebook = name;
      persist();
      toast(`Saved notebook "${name}"!`);
      render();
    };
    document.getElementById("loadSampleBtn").onclick = () => { state.notesText = SAMPLE_NOTES; state.quiz = null; render(); };
    document.getElementById("notesTextarea").oninput = (e) => { state.notesText = e.target.value; };
    document.getElementById("ytFetchBtn").onclick = async () => {
      const url = document.getElementById("ytUrlInp").value.trim();
      if (!url) return toast("Paste a YouTube URL.");
      toast("Fetching captions…");
      const r = await fetch(`/api/youtube?url=${encodeURIComponent(url)}`);
      const res = await r.json();
      if (!r.ok) return toast("❌ " + (res.error || "Failed"));
      state.notesText = res.transcript;
      toast("🎬 Imported YouTube transcript!");
      render();
    };
    document.getElementById("noteFileUp").onchange = async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      if (/\.(txt|md)$/i.test(f.name)) {
        state.notesText = await f.text();
        toast("Loaded text file!");
        render();
      } else {
        const key = state.apiKeys.gemini || state.apiKeys.claude;
        const prov = state.apiKeys.gemini ? "gemini" : "claude";
        if (!key) return toast("Add a free Gemini API key in Ask the Tutor first to run Photo OCR!");
        const b64 = await new Promise((res) => { const rd = new FileReader(); rd.onload = () => res(rd.result.split(",")[1]); rd.readAsDataURL(f); });
        toast("Reading photo with Vision AI…");
        const r = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ provider: prov, apiKey: key, imageBase64: b64, imageMime: f.type || "image/jpeg" }) });
        const out = await r.json();
        if (out.text) { state.notesText = out.text; toast("📷 Photo transcribed!"); render(); }
        else toast("❌ " + (out.error || "OCR failed"));
      }
    };

    root.querySelectorAll("[data-st]").forEach((b) => { b.onclick = () => { state.notesTab = b.dataset.st; render(); }; });
    if (state.notesTab === "map" && words >= 30) drawConceptMapCanvas(extractKeywords(notes, 10));

    if (state.notesTab === "cards") {
      const chk = document.getElementById("fcDueChk");
      if (chk) chk.onchange = () => { state.fcDueOnly = chk.checked; render(); };
      const flip = () => { state.fcFlip = !state.fcFlip; render(); };
      if (document.getElementById("fcBox")) document.getElementById("fcBox").onclick = flip;
      if (document.getElementById("fcFlipBtn")) document.getElementById("fcFlipBtn").onclick = flip;
      if (document.getElementById("fcPrev")) document.getElementById("fcPrev").onclick = () => { state.fcIdx = Math.max(0, state.fcIdx - 1); state.fcFlip = false; render(); };
      if (document.getElementById("fcNext")) document.getElementById("fcNext").onclick = () => { state.fcIdx++; state.fcFlip = false; render(); };
      const rateCard = (knew) => {
        const allC = makeFlashcards(notes);
        const cards = state.fcDueOnly ? allC.filter((c) => !data.cards[cardId(c)] || data.cards[cardId(c)].due <= todayISO(0)) : allC;
        const cid = cardId(cards[state.fcIdx]);
        const cur = data.cards[cid]?.box || 0;
        const nextBox = knew ? Math.min(5, cur + 1) : 1;
        data.cards[cid] = { box: nextBox, due: todayISO([1, 2, 4, 8, 16][nextBox - 1]) };
        persist();
        state.fcIdx++; state.fcFlip = false; render();
      };
      if (document.getElementById("fcKnow")) document.getElementById("fcKnow").onclick = () => rateCard(true);
      if (document.getElementById("fcSoon")) document.getElementById("fcSoon").onclick = () => rateCard(false);
    }

    if (state.notesTab === "quiz") {
      const gen = document.getElementById("genQuizBtn");
      if (gen) gen.onclick = () => {
        state.quiz = smartMakeQuiz(notes, 5);
        state.quizDone = false; state.quizAnswers = {};
        const sec = Number(document.getElementById("qSpeed").value || 0);
        state.quizDeadline = sec ? Date.now() + sec * 1000 : null;
        render();
      };
      root.querySelectorAll('input[name^="qz_"]').forEach((inp) => { inp.onchange = () => { state.quizAnswers[Number(inp.name.slice(3))] = inp.value; }; });
      const sub = document.getElementById("submitQuizBtn");
      if (sub) sub.onclick = gradeActiveQuiz;
      root.querySelectorAll("[data-askmiss]").forEach((b) => {
        b.onclick = () => {
          const q = state.quiz[Number(b.dataset.askmiss)];
          state.pendingTutorQ = `Explain why "${q.answer}" is the correct concept in: ${q.source}`;
          state.page = "tutor";
          render();
        };
      });
    }

    if (state.notesTab === "vault") {
      root.querySelectorAll("[data-mvchk]").forEach((b) => {
        b.onclick = () => {
          const i = Number(b.dataset.mvchk);
          const sel = root.querySelector(`input[name="mv_${i}"]:checked`)?.value;
          const item = data.mistake_vault[i];
          if (sel === item.answer) {
            item.streak++;
            if (item.streak >= 2) { data.mistake_vault.splice(i, 1); toast("🏆 Mastered & cleared!"); }
            else toast("✅ Right! 1 more time to clear.");
          } else { item.streak = 0; toast(`❌ Answer: ${item.answer}`); }
          persist(); render();
        };
      });
    }

    if (state.notesTab === "mock") {
      const sb = document.getElementById("startMockBtn");
      if (sb) sb.onclick = () => {
        const combined = [notes, ...Object.values(data.notebooks)].filter(Boolean).join("\n\n");
        state.mockQuiz = smartMakeQuiz(combined, 10);
        state.mockDone = false; state.mockAnswers = {};
        const mins = Number(document.getElementById("mockTime").value || 0);
        state.mockDeadline = mins ? Date.now() + mins * 60000 : null;
        render();
      };
      root.querySelectorAll('input[name^="mq_"]').forEach((inp) => { inp.onchange = () => { state.mockAnswers[Number(inp.name.slice(3))] = inp.value; }; });
      const sm = document.getElementById("submitMockBtn");
      if (sm) sm.onclick = gradeMockExam;
    }
  }

  // ---------------- Page 5: Ask the Tutor (Offline + Gemini/Groq/Claude + Feynman) ----------------
  function renderTutor(root) {
    const nbChoices = [["active", "Active Smart Notes"], ["all", "All Saved Notebooks"], ...Object.keys(data.notebooks).map((k) => [`nb:${k}`, `Notebook: ${k}`])];
    state.tutorCtx = state.tutorCtx || "active";
    state.tutorMode = state.tutorMode || "qa";

    root.innerHTML = `
      <h2 style="margin-bottom:10px;">🤖 Ask the Tutor</h2>
      <div class="glass-panel" id="tutorConfigTarget">
        <div class="grid-3">
          <select id="tProv" class="input-dark">
            <option value="offline" ${state.aiProvider === "offline" ? "selected" : ""}>Offline (Smart Built-in)</option>
            <option value="gemini" ${state.aiProvider === "gemini" ? "selected" : ""}>Google Gemini (Free API)</option>
            <option value="groq" ${state.aiProvider === "groq" ? "selected" : ""}>Groq Llama 3.3 (Free API)</option>
            <option value="claude" ${state.aiProvider === "claude" ? "selected" : ""}>Claude (Anthropic)</option>
          </select>
          <select id="tStyle" class="input-dark">
            <option value="qa" ${state.tutorMode === "qa" ? "selected" : ""}>💬 Q&A Tutor</option>
            <option value="feynman" ${state.tutorMode === "feynman" ? "selected" : ""}>🧠 Feynman Mode (Teach Me)</option>
          </select>
          <select id="tCtx" class="input-dark">${nbChoices.map(([v, l]) => `<option value="${esc(v)}" ${state.tutorCtx === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>
        </div>
        ${state.aiProvider !== "offline" ? `
          <div style="margin-top:10px;">
            <input id="tApiKey" type="password" class="input-dark" value="${esc(state.apiKeys[state.aiProvider] || "")}"
              placeholder="Paste ${state.aiProvider.toUpperCase()} API key (${state.aiProvider === "gemini" ? "Free: aistudio.google.com/apikey" : state.aiProvider === "groq" ? "Free: console.groq.com/keys" : "Anthropic key"})"/>
          </div>` : ""}
      </div>

      <div class="glass-panel" style="margin-top:12px;">
        <div id="chatLog" style="display:flex;flex-direction:column;gap:10px;max-height:360px;overflow-y:auto;margin-bottom:12px;">
          ${(state.tutorMode === "feynman" ? state.feynmanChat : state.chat).map((m) => `
            <div style="padding:10px 14px;border-radius:14px;background:${m.role === "user" ? "color-mix(in srgb, var(--p) 26%, rgba(15,23,42,0.9))" : "rgba(15,23,42,0.8)"};border:1px solid var(--border);white-space:pre-wrap;font-size:13.5px;line-height:1.5;">
              <b>${m.role === "user" ? "You" : "StudyBuddy"}:</b>\n${esc(m.content)}
            </div>`).join("") || `<p style="color:var(--muted);font-size:13px;">${state.tutorMode === "feynman" ? "Teach me a concept from your notes in plain English — I'll score coverage and point out gaps!" : "Ask anything about your notes, or type 'summarize'!"}</p>`}
        </div>
        <div style="display:flex;gap:8px;">
          <button class="btn-soft" id="micBtn" title="Speak your question">🎙️</button>
          <input id="tutorInput" class="input-dark" placeholder="${state.tutorMode === "feynman" ? "Explain a topic in your own words…" : "Ask a question about your notes…"}"/>
          <button class="btn-primary-sm" id="tutorSendBtn">Send</button>
        </div>
      </div>
    `;

    document.getElementById("tProv").onchange = (e) => { state.aiProvider = e.target.value; render(); };
    document.getElementById("tStyle").onchange = (e) => { state.tutorMode = e.target.value; render(); };
    document.getElementById("tCtx").onchange = (e) => { state.tutorCtx = e.target.value; };
    if (document.getElementById("tApiKey")) {
      document.getElementById("tApiKey").oninput = (e) => { state.apiKeys[state.aiProvider] = e.target.value; };
    }

    const inp = document.getElementById("tutorInput");
    if (state.pendingTutorQ) { inp.value = state.pendingTutorQ; state.pendingTutorQ = null; }

    document.getElementById("micBtn").onclick = () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) return toast("Voice dictation needs Chrome/Brave/Edge.");
      const rec = new SR();
      rec.lang = "en-US";
      document.getElementById("micBtn").textContent = "🔴";
      rec.onresult = (e) => { inp.value = e.results[0][0].transcript; };
      rec.onend = () => { if (document.getElementById("micBtn")) document.getElementById("micBtn").textContent = "🎙️"; };
      rec.start();
    };

    async function sendMsg() {
      const q = inp.value.trim();
      if (!q) return;
      const notes = getActiveNotesContext(state.tutorCtx);
      const list = state.tutorMode === "feynman" ? state.feynmanChat : state.chat;
      list.push({ role: "user", content: q });
      inp.value = "";
      render();

      let reply = "";
      const key = state.apiKeys[state.aiProvider];
      if (state.aiProvider === "offline" || !key) {
        reply = state.tutorMode === "feynman" ? evaluateFeynmanOffline(q, notes) : smartOfflineAnswer(q, notes);
      } else {
        try {
          const sys = state.tutorMode === "feynman" ? `Grade this student's Feynman explanation against their notes (give Clarity Score 0-100%, strengths, and gaps):\n\n${notes.slice(0, 12000)}` : "";
          const r = await fetch("/api/ai", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ provider: state.aiProvider, apiKey: key, prompt: q, notes, history: list.slice(0, -1), systemOverride: sys }),
          });
          const out = await r.json();
          reply = out.text || `⚠️ ${out.error || "AI failed"} — Offline fallback:\n\n${smartOfflineAnswer(q, notes)}`;
        } catch {
          reply = smartOfflineAnswer(q, notes);
        }
      }
      list.push({ role: "assistant", content: reply });
      render();
      const log = document.getElementById("chatLog");
      if (log) log.scrollTop = log.scrollHeight;
    }
    document.getElementById("tutorSendBtn").onclick = sendMsg;
    inp.onkeydown = (e) => { if (e.key === "Enter") sendMsg(); };
  }

  // ---------------- Page 6: Real-Time Co-Study Room ----------------
  let roomPollTimer = null;
  async function syncRoom(actionPayload = null) {
    const t = state.timer;
    const status = t.end ? `🔥 Focusing ${t.subject}` : t.pausedLeft ? `⏸️ Paused` : "🟢 Online";
    const xp = computeXP(data);
    const body = actionPayload || { action: "heartbeat", code: state.roomCode, memberId: state.memberId, name: state.memberName, status, xp: xp.total, level: xp.level };
    try {
      const r = await fetch("/api/room", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, code: state.roomCode, name: state.memberName }) });
      const res = await r.json();
      if (r.ok && res.room) {
        state.roomData = res.room;
        state.cloudEnabled = !!res.cloud;
        if (state.page === "costudy") drawCoStudyFeed();
      }
    } catch {}
  }

  function drawCoStudyFeed() {
    const feedEl = document.getElementById("coStudyFeed");
    if (!feedEl || !state.roomData) return;
    const rm = state.roomData;
    const members = Object.values(rm.members || {}).sort((a, b) => b.xp - a.xp);
    let grpHtml = "";
    if (rm.timer && rm.timer.end > Date.now()) {
      const rem = Math.ceil((rm.timer.end - Date.now()) / 1000);
      grpHtml = `<div class="live-pill" style="margin-bottom:12px;"><span>🔥 Group Sprint (${esc(rm.timer.topic)}) by ${esc(rm.timer.host)}</span><span>⏱️ ${String(Math.floor(rem / 60)).padStart(2, "0")}:${String(rem % 60).padStart(2, "0")}</span></div>`;
    }
    feedEl.innerHTML = `
      ${grpHtml}
      <div class="grid-2" style="margin-top:0">
        <div class="glass-panel">
          <b>👥 Room ${esc(state.roomCode)} (${members.length} studying)</b>
          ${members.map((m, i) => `<div class="quest-row"><span><b>#${i + 1} ${esc(m.name)}</b> (Lvl ${m.level}) · ${esc(m.status)}</span><b style="color:var(--s)">${m.xp} XP</b></div>`).join("") || `<p style="color:var(--muted);font-size:13px;">Connecting…</p>`}
        </div>
        <div class="glass-panel">
          <b>💬 Live Room Chat</b>
          <div style="max-height:200px;overflow-y:auto;margin-top:8px;font-size:13px;line-height:1.5;">
            ${(rm.cheers || []).slice(-10).reverse().map((c) => `<div>${esc(c)}</div>`).join("") || `<p style="color:var(--muted);">Say hi or start a group timer!</p>`}
          </div>
        </div>
      </div>
    `;
  }

  function renderCoStudy(root) {
    const inviteUrl = `${window.location.origin}/?room=${encodeURIComponent(state.roomCode)}`;
    root.innerHTML = `
      <h2 style="margin-bottom:10px;">👥 Real-Time Co-Study Room</h2>
      <div class="glass-panel" id="coStudyTarget">
        <div class="grid-3">
          <input id="rmName" class="input-dark" value="${esc(state.memberName)}" placeholder="Your name"/>
          <input id="rmCode" class="input-dark" value="${esc(state.roomCode)}" placeholder="Room code"/>
          <button class="btn-soft" id="copyInviteBtn">🔗 Copy Invite Link</button>
        </div>
        <div class="grid-4" style="margin-top:10px;">
          <input id="grpTopic" class="input-dark" value="Deep Work Sprint" placeholder="Topic"/>
          <button class="btn-primary-sm" id="grp25Btn">▶ Group 25m</button>
          <button class="btn-soft" id="grp50Btn">🔥 Group 50m</button>
          <button class="btn-soft" id="grpStopBtn">⏹ End Timer</button>
        </div>
      </div>
      <div id="coStudyFeed" style="margin-top:12px;"></div>
      <div class="glass-panel" style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;">
        <input id="rmChatInp" class="input-dark" style="flex:1;" placeholder="Send a message or cheer to the room…"/>
        <button class="btn-primary-sm" id="rmSendBtn">Send 💬</button>
        <button class="btn-soft" id="ch1Btn">🔥 Cheer</button>
        <button class="btn-soft" id="ch2Btn">⚡ Focus</button>
      </div>
    `;
    document.getElementById("rmName").onchange = (e) => { state.memberName = e.target.value.trim() || "Scholar"; localStorage.setItem("sb_mname", state.memberName); syncRoom(); };
    document.getElementById("rmCode").onchange = (e) => { state.roomCode = e.target.value.trim().toUpperCase() || "NIGHT-OWLS"; syncRoom(); };
    document.getElementById("copyInviteBtn").onclick = () => { navigator.clipboard.writeText(inviteUrl); toast("🔗 Invite link copied!"); };
    document.getElementById("grp25Btn").onclick = () => syncRoom({ action: "start_timer", minutes: 25, topic: document.getElementById("grpTopic").value });
    document.getElementById("grp50Btn").onclick = () => syncRoom({ action: "start_timer", minutes: 50, topic: document.getElementById("grpTopic").value });
    document.getElementById("grpStopBtn").onclick = () => syncRoom({ action: "stop_timer" });
    document.getElementById("rmSendBtn").onclick = () => {
      const inp = document.getElementById("rmChatInp");
      if (!inp.value.trim()) return;
      syncRoom({ action: "message", text: inp.value.trim() });
      inp.value = "";
    };
    document.getElementById("ch1Btn").onclick = () => syncRoom({ action: "message", prefix: "🔥", text: "Keep grinding!" });
    document.getElementById("ch2Btn").onclick = () => syncRoom({ action: "message", prefix: "⚡", text: "Locked in!" });

    syncRoom();
    if (roomPollTimer) clearInterval(roomPollTimer);
    roomPollTimer = setInterval(() => { if (state.page === "costudy") syncRoom(); else { clearInterval(roomPollTimer); roomPollTimer = null; } }, 2500);
  }

  // ---------------- Real Full-Screen Walking Character Guide ----------------
  const ROAM_SPOTS = [
    { page: "dashboard", sel: "#heroTarget", title: "1/7 · Flying Books HUD", text: "Look here! Glowing books react to your mouse, alongside your live clock, XP Rank, and Exam Readiness!" },
    { page: "dashboard", sel: "#metricsTarget", title: "2/7 · Live Overview KPIs", text: "Every minute studied, streak day, completed task, and quiz score updates these cards instantaneously!" },
    { page: "dashboard", sel: "#heatmapTarget", title: "3/7 · 12-Week Heatmap", text: "Hover over any square to inspect daily focus minutes—keep building that glowing streak!" },
    { page: "timer", sel: "#timerRingTarget", title: "4/7 · Circular Pomodoro & Audio", text: "Pick Sprint 25m or Deep Work 50m! Plus Ambient Synth Pad, Soft Rain, and 60s Box Breathing right below!" },
    { page: "notes", sel: "#studioBar", title: "5/7 · Smart Notes Studio", text: "Explore Summary, draggable Concept Maps, Leitner Flashcards, Smart Quizzes, Mistake Vault, and Mock Exams!" },
    { page: "tutor", sel: "#tutorConfigTarget", title: "6/7 · Free AI & Feynman Tutor", text: "Search notes offline, plug in a Free Gemini or Groq key, dictate via Mic, or teach me in Feynman Mode!" },
    { page: "costudy", sel: "#coStudyTarget", title: "7/7 · Real-Time Study Room", text: "Invite friends with one link to share a synchronized group Pomodoro timer, live chat, and XP leaderboard!" },
  ];

  let roamState = { idx: 0, auto: true, voice: false, timer: null, typeTimer: null, lastX: 290 };

  function buildSvgFallback() {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 230"><ellipse cx="90" cy="216" rx="46" ry="9" fill="rgba(0,0,0,0.4)"/><rect x="60" y="182" width="22" height="30" rx="5" fill="#231c18"/><rect x="98" y="182" width="22" height="30" rx="5" fill="#231c18"/><ellipse cx="69" cy="213" rx="14" ry="6" fill="#0f172a"/><ellipse cx="111" cy="213" rx="14" ry="6" fill="#0f172a"/><path d="M44 126 C40 105,140 105,136 126 L142 184 C142 192,38 192,38 184 Z" fill="#2d2521" stroke="#1a1512" stroke-width="2"/><ellipse cx="42" cy="160" rx="9" ry="12" fill="#f6cfb2"/><ellipse cx="138" cy="160" rx="9" ry="12" fill="#f6cfb2"/><ellipse cx="90" cy="68" rx="44" ry="44" fill="#f6cfb2"/><path d="M46 54 C44 18,62 12,90 12 C118 12,136 18,134 54 C126 38,112 34,90 34 C68 34,54 38,46 54 Z" fill="#2a221d"/><path d="M63 54 Q71 50 79 54 M101 54 Q109 50 117 54" stroke="#1e1b18" stroke-width="3" fill="none"/><path d="M64 62 Q71 59 78 62 M102 62 Q109 59 116 62" stroke="#1e1b18" stroke-width="2.5" fill="none"/><path d="M83 88 Q90 93 97 88" stroke="#be6b5c" stroke-width="2.6" fill="none"/></svg>`;
    return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
  }

  function applyTransparentSticker(rawDataUrl, imgEl) {
    const tmp = new Image();
    tmp.onload = () => {
      try {
        const cw = 240, ch = Math.round((tmp.height / tmp.width) * 240) || 240;
        const cvs = document.createElement("canvas");
        cvs.width = cw; cvs.height = ch;
        const ctx = cvs.getContext("2d");
        ctx.drawImage(tmp, 0, 0, cw, ch);
        const im = ctx.getImageData(0, 0, cw, ch), d = im.data, vis = new Uint8Array(cw * ch), q = [];
        const isBg = (i) => d[i] >= 228 && d[i + 1] >= 228 && d[i + 2] >= 228;
        for (let x = 0; x < cw; x++) q.push(x, (ch - 1) * cw + x);
        for (let y = 0; y < ch; y++) q.push(y * cw, y * cw + cw - 1);
        while (q.length) {
          const p = q.pop();
          if (vis[p]) continue;
          vis[p] = 1;
          const idx = p * 4;
          if (!isBg(idx)) continue;
          d[idx + 3] = 0;
          const x = p % cw, y = (p / cw) | 0;
          if (x > 0) q.push(p - 1); if (x < cw - 1) q.push(p + 1);
          if (y > 0) q.push(p - cw); if (y < ch - 1) q.push(p + cw);
        }
        ctx.putImageData(im, 0, 0);
        imgEl.src = cvs.toDataURL("image/png");
      } catch { imgEl.src = rawDataUrl; }
    };
    tmp.src = rawDataUrl;
  }

  function stopRoamingGuide() {
    state.roamGuide = false;
    if (roamState.timer) clearInterval(roamState.timer);
    if (roamState.typeTimer) clearInterval(roamState.typeTimer);
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch {}
    document.querySelectorAll(".sb-spotlight").forEach((el) => el.classList.remove("sb-spotlight"));
    document.getElementById("sb-roam-root")?.remove();
    renderChrome();
  }

  function startRoamingGuide() {
    state.roamGuide = true;
    renderChrome();
    if (document.getElementById("sb-roam-root")) return;

    const root = document.createElement("div");
    root.id = "sb-roam-root";
    root.innerHTML = `
      <div class="sb-bubble">
        <div class="sb-b-title">
          <span id="sbGTitle">🎖️ Supreme Guide</span>
          <button class="btn-icon" id="sbGClose">✕</button>
        </div>
        <div class="sb-b-text" id="sbGText"></div>
        <div class="sb-b-ctrls">
          <button class="btn-soft" style="padding:4px 9px;font-size:11px" id="sbGPrev">◀</button>
          <button class="btn-primary-sm" style="padding:4px 10px;font-size:11px" id="sbGAuto">⏸ Auto</button>
          <button class="btn-soft" style="padding:4px 9px;font-size:11px" id="sbGNext">Next ▶</button>
          <button class="btn-soft" style="padding:4px 9px;font-size:11px" id="sbGVoice">🔇</button>
          <label class="btn-soft" style="padding:4px 8px;font-size:11px;cursor:pointer;" title="Upload kim.jpg">📸<input type="file" id="sbGPhoto" accept="image/*" style="display:none"/></label>
        </div>
      </div>
      <div class="sb-actor" id="sbActor">
        <img class="sb-kim-img" id="sbKimImg" alt="Guide"/>
        <div class="sb-stick"></div>
      </div>
    `;
    document.body.appendChild(root);

    const imgEl = document.getElementById("sbKimImg");
    const savedImg = localStorage.getItem(GUIDE_IMG_KEY);
    if (savedImg) applyTransparentSticker(savedImg, imgEl);
    else imgEl.src = buildSvgFallback();

    document.getElementById("sbGPhoto").onchange = (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try { localStorage.setItem(GUIDE_IMG_KEY, rd.result); } catch {}
        applyTransparentSticker(rd.result, imgEl);
        toast("📸 Character photo updated!");
      };
      rd.readAsDataURL(f);
    };

    function speak(txt) {
      if (!roamState.voice || !("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(txt);
      u.volume = 1; u.rate = 1.02; u.pitch = 0.92;
      window.speechSynthesis.speak(u);
    }

    function goSpot(n) {
      roamState.idx = (n + ROAM_SPOTS.length) % ROAM_SPOTS.length;
      const spot = ROAM_SPOTS[roamState.idx];
      if (state.page !== spot.page) { state.page = spot.page; render(); }

      document.querySelectorAll(".sb-spotlight").forEach((el) => el.classList.remove("sb-spotlight"));
      document.getElementById("sbGTitle").textContent = "🎖️ " + spot.title;
      if (roamState.typeTimer) clearInterval(roamState.typeTimer);
      const tBox = document.getElementById("sbGText");
      let c = 0;
      roamState.typeTimer = setInterval(() => { c += 3; tBox.textContent = spot.text.slice(0, c); if (c >= spot.text.length) clearInterval(roamState.typeTimer); }, 18);
      speak(spot.text);

      setTimeout(() => {
        const target = document.querySelector(spot.sel);
        let dx = Math.min(window.innerWidth - 260, Math.max(280, window.innerWidth * 0.45));
        let dy = Math.min(window.innerHeight - 190, Math.max(200, window.innerHeight * 0.48));
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "center" });
          setTimeout(() => {
            target.classList.add("sb-spotlight");
            const r = target.getBoundingClientRect();
            dx = r.left > 240 ? Math.min(window.innerWidth - 220, r.left - 135) : Math.min(window.innerWidth - 240, r.right + 20);
            dy = Math.max(195, Math.min(window.innerHeight - 170, r.top + Math.min(r.height * 0.45, 90)));
            walkTo(dx, dy, r.left + r.width / 2);
          }, 300);
        } else {
          walkTo(dx, dy, dx + 120);
        }
      }, 80);
    }

    function walkTo(x, y, faceX) {
      const actor = document.getElementById("sbActor");
      if (!actor) return;
      actor.classList.add("walking");
      actor.classList.toggle("flip", x < roamState.lastX);
      root.style.left = Math.round(x) + "px";
      root.style.top = Math.round(y) + "px";
      roamState.lastX = x;
      setTimeout(() => {
        if (!actor) return;
        actor.classList.remove("walking");
        actor.classList.toggle("flip", faceX < x);
      }, 1200);
    }

    document.getElementById("sbGClose").onclick = stopRoamingGuide;
    document.getElementById("sbGPrev").onclick = () => goSpot(roamState.idx - 1);
    document.getElementById("sbGNext").onclick = () => goSpot(roamState.idx + 1);
    document.getElementById("sbGAuto").onclick = function () { roamState.auto = !roamState.auto; this.textContent = roamState.auto ? "⏸ Auto" : "▶ Play"; };
    document.getElementById("sbGVoice").onclick = function () {
      roamState.voice = !roamState.voice;
      this.textContent = roamState.voice ? "🔊" : "🔇";
      if (roamState.voice) speak(ROAM_SPOTS[roamState.idx].text);
      else window.speechSynthesis?.cancel();
    };

    goSpot(0);
    roamState.timer = setInterval(() => { if (roamState.auto && state.roamGuide) goSpot(roamState.idx + 1); }, 6200);
  }

  function toggleRoamingGuide() {
    if (state.roamGuide) stopRoamingGuide();
    else startRoamingGuide();
  }

  // ---------------- Global Listeners & Render Loop ----------------
  document.getElementById("openAuthBtn").onclick = openAuthModal;
  document.getElementById("openCmdBtn").onclick = openCommandPalette;
  document.getElementById("openBackupBtn").onclick = openBackupModal;
  document.getElementById("loadDemoBtn").onclick = () => { data = demoData(); persist(); showVibePopup("✨", "DEMO DATA LOADED", "Go explore the Lock-In dashboard!", "win"); render(); };
  document.getElementById("toggleFxBtn").onclick = () => { state.liveFx = !state.liveFx; render(); };
  document.getElementById("toggleGuideBtn").onclick = toggleRoamingGuide;
  document.getElementById("mobileMenuBtn").onclick = () => document.getElementById("sidebar").classList.toggle("open");

  const scratchModal = document.getElementById("scratchModal");
  const scratchTa = document.getElementById("scratchTextarea");
  scratchTa.value = data.scratchpad;
  document.getElementById("scratchBtn").onclick = () => scratchModal.classList.toggle("hidden");
  document.getElementById("closeScratchBtn").onclick = () => scratchModal.classList.add("hidden");
  scratchTa.oninput = () => { data.scratchpad = scratchTa.value; persist(); };

  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openCommandPalette();
    }
  });

  function render() {
    renderChrome();
    updateTimerPill();
    const root = document.getElementById("pageRoot");
    root.classList.remove("anim-enter");
    void root.offsetWidth;
    root.classList.add("anim-enter");
    if (state.page === "dashboard") renderDashboard(root);
    else if (state.page === "planner") renderPlanner(root);
    else if (state.page === "timer") renderTimer(root);
    else if (state.page === "notes") renderNotes(root);
    else if (state.page === "tutor") renderTutor(root);
    else if (state.page === "costudy") renderCoStudy(root);
  }

  render();
})();
