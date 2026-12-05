/* Astrivo · Flow Studio (Bento UI + 12 Themes + Nova AI + Smooth GPU Guide) */
(() => {
  const APP_NAME = "Astrivo";
  const TUTOR_NAME = "Nova";
  const THEMES = {
    "Midnight Bento": { mode: "dark", bg: "#070a14", p: "#6366f1", s: "#38bdf8", a: "#a855f7" },
    "Aurora Mint": { mode: "dark", bg: "#04100f", p: "#10b981", s: "#2dd4bf", a: "#38bdf8" },
    "Sunset Espresso": { mode: "dark", bg: "#120907", p: "#f97316", s: "#fbbf24", a: "#f43f5e" },
    "Cyber Lime": { mode: "dark", bg: "#050505", p: "#84cc16", s: "#22d3ee", a: "#a3e635" },
    "Obsidian Gold": { mode: "dark", bg: "#08070a", p: "#f59e0b", s: "#fde047", a: "#fb7185" },
    "Crimson Velvet": { mode: "dark", bg: "#11060b", p: "#f43f5e", s: "#ec4899", a: "#a855f7" },
    "Synthwave Night": { mode: "dark", bg: "#0b0416", p: "#ec4899", s: "#22d3ee", a: "#8b5cf6" },
    "Deep Ocean": { mode: "dark", bg: "#040c18", p: "#3b82f6", s: "#06b6d4", a: "#6366f1" },
    "Nordic Daylight": { mode: "light", bg: "#f1f5f9", p: "#4f46e5", s: "#0284c7", a: "#7c3aed" },
    "Sakura Paper": { mode: "light", bg: "#fdf2f6", p: "#e11d48", s: "#9333ea", a: "#f59e0b" },
    "Matcha Cream": { mode: "light", bg: "#f2f7f2", p: "#16a34a", s: "#0d9488", a: "#65a30d" },
    "Warm Latte": { mode: "light", bg: "#faf5ee", p: "#ea580c", s: "#d97706", a: "#e11d48" },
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
    { id: "dashboard", label: "📊 Home" },
    { id: "planner", label: "🗓️ Planner" },
    { id: "timer", label: "⏱️ Focus Studio" },
    { id: "notes", label: "📝 Smart Notes" },
    { id: "tutor", label: "🤖 Nova AI" },
    { id: "costudy", label: "👥 Study Room" },
  ];

  const WIN_QUIPS = [
    ["💅", "ATE & LEFT NO CRUMBS", "Pure academic weapon energy. XP secured!"],
    ["✨", "MAIN CHARACTER MOMENT", "High-key valid productivity right there."],
    ["🐐", "LOWKEY GOATED FOR THIS", "Keep cooking, bestie. Deadlines don't stand a chance."],
    ["🌊", "PURE FLOW STATE", "Effortless execution. Keep that streak glowing!"],
    ["🏆", "CERTIFIED GENIUS ARC", "W in the chat. Take a sip of water!"],
  ];

  const FLOP_QUIPS = [
    ["💀", "BRUH DON'T FUMBLE THIS", "Delulu is not the solulu — start a quick 15m sprint!"],
    ["😭", "GIVING PROCRASTINATION RN", "Comeback arc starts in 3… 2… 1…"],
    ["👀", "NOT THE SKIP ARC", "Even 10 minutes beats zero. You got this!"],
    ["🍳", "WE MIGHT BE COOKED IF WE SKIP", "Knock out just one small task to bounce back!"],
  ];

  const pickQuip = (arr) => arr[Math.floor(Math.random() * arr.length)];

  const STORAGE_KEY = "studybuddy_data_v1";
  const PROFILE_KEY = "studybuddy_profile_v1";
  const GUIDE_IMG_KEY = "studybuddy_guide_img_v1";

  const state = {
    page: "dashboard",
    notesTab: "summary",
    notesText: "",
    activeNotebook: "(Unsaved scratchpad)",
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
  };
  localStorage.setItem("sb_mid", state.memberId);

  const WIDGET_META = {
    metrics: "📊 Key Metrics & XP Shop",
    countdown: "⏳ Exam Countdowns & GPA",
    habits: "✅ Daily Habit Tracker",
    garden: "🌱 Focus Garden & Pet",
    quests: "⚔️ Daily Missions & Goal",
    heatmap: "📅 12-Week Heatmap",
    wrapped: "🏆 Study Wrapped & Badges",
  };

  const SHOP_ITEMS = [
    { id: "av-frame-fire", kind: "frame", label: "🔥 Flame Ring", cost: 120 },
    { id: "av-frame-diamond", kind: "frame", label: "💎 Diamond Aura", cost: 250 },
    { id: "av-frame-cyber", kind: "frame", label: "⚡ Cyber Glow", cost: 400 },
    { id: "av-frame-crown", kind: "frame", label: "👑 Gold Crown", cost: 650 },
    { id: "title:Academic Weapon", kind: "title", label: "🎯 Title: Academic Weapon", cost: 180 },
    { id: "title:Night Owl", kind: "title", label: "🦉 Title: Night Owl", cost: 220 },
    { id: "title:Main Character", kind: "title", label: "✨ Title: Main Character", cost: 500 },
    { id: "snd:crystal", kind: "sound", label: "💎 Crystal Chime Pack", cost: 150 },
    { id: "snd:retro", kind: "sound", label: "🕹️ 8-Bit Victory Sound", cost: 300 },
  ];

  const WALLPAPER_PRESETS = {
    "None": "",
    "Aurora Grid": "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><defs><radialGradient id="a" cx="25%" cy="20%" r="55%"><stop offset="0%" stop-color="#6366f1"/><stop offset="100%" stop-color="#050814" stop-opacity="0"/></radialGradient><radialGradient id="b" cx="80%" cy="75%" r="55%"><stop offset="0%" stop-color="#06b6d4"/><stop offset="100%" stop-color="#050814" stop-opacity="0"/></radialGradient></defs><rect width="800" height="500" fill="#050814"/><rect width="800" height="500" fill="url(#a)"/><rect width="800" height="500" fill="url(#b)"/></svg>`),
    "Starfield": "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><rect width="800" height="500" fill="#030612"/><circle cx="90" cy="70" r="2" fill="#fff"/><circle cx="220" cy="140" r="1.5" fill="#38bdf8"/><circle cx="380" cy="60" r="2.2" fill="#a855f7"/><circle cx="520" cy="180" r="1.8" fill="#fff"/><circle cx="690" cy="90" r="2" fill="#38bdf8"/><circle cx="150" cy="340" r="1.6" fill="#fff"/><circle cx="430" cy="390" r="2.1" fill="#f472b6"/><circle cx="710" cy="320" r="1.8" fill="#fff"/><circle cx="610" cy="430" r="2.2" fill="#38bdf8"/></svg>`),
    "Sunset Warm": "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><defs><linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#31102f"/><stop offset="50%" stop-color="#7c2d12"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs><rect width="800" height="500" fill="url(#s)"/><circle cx="560" cy="160" r="110" fill="#fb923c" opacity="0.35"/></svg>`),
  };

  function ensureDefaults(d) {
    const out = d && typeof d === "object" ? { ...d } : {};
    out.sessions = Array.isArray(out.sessions) ? out.sessions : [];
    out.tasks = Array.isArray(out.tasks) ? out.tasks : [];
    out.quizzes = Array.isArray(out.quizzes) ? out.quizzes : [];
    out.weak = out.weak && typeof out.weak === "object" ? out.weak : {};
    out.cards = out.cards && typeof out.cards === "object" ? out.cards : {};
    out.notebooks = out.notebooks && typeof out.notebooks === "object" ? out.notebooks : {};
    out.mistake_vault = Array.isArray(out.mistake_vault) ? out.mistake_vault : [];
    out.exams = Array.isArray(out.exams) ? out.exams : [];
    out.courses = Array.isArray(out.courses) ? out.courses : [];
    out.gpaScale = Number(out.gpaScale || 10);
    out.syllabus = Array.isArray(out.syllabus) ? out.syllabus : [];
    out.habits = Array.isArray(out.habits) && out.habits.length ? out.habits : [
      { id: "h1", label: "💧 Hydrate 2L", history: {} },
      { id: "h2", label: "🔁 20m Revision", history: {} },
      { id: "h3", label: "💻 Practice / DSA", history: {} },
      { id: "h4", label: "😴 Sleep 7h+", history: {} },
    ];
    out.garden = out.garden && typeof out.garden === "object"
      ? { stage: Number(out.garden.stage || 0), wilted: Boolean(out.garden.wilted), harvested: Number(out.garden.harvested || 0), petName: String(out.garden.petName || "Mochi") }
      : { stage: 0, wilted: false, harvested: 0, petName: "Mochi" };
    out.shop = out.shop && typeof out.shop === "object"
      ? { spentXp: Number(out.shop.spentXp || 0), unlocked: Array.isArray(out.shop.unlocked) ? out.shop.unlocked : [], equippedFrame: String(out.shop.equippedFrame || ""), equippedTitle: String(out.shop.equippedTitle || ""), equippedSound: String(out.shop.equippedSound || "bell") }
      : { spentXp: 0, unlocked: [], equippedFrame: "", equippedTitle: "", equippedSound: "bell" };
    out.daily_goal = Number(out.daily_goal || 120);
    out.scratchpad = String(out.scratchpad || "");
    out.theme = THEMES[out.theme] ? out.theme : "Midnight Bento";
    const defOrder = ["metrics", "countdown", "habits", "garden", "quests", "heatmap", "wrapped"];
    const wOrder = Array.isArray(out.prefs?.widgetOrder) ? [...new Set([...out.prefs.widgetOrder.filter((k) => WIDGET_META[k]), ...defOrder])] : defOrder;
    out.prefs = out.prefs && typeof out.prefs === "object"
      ? {
          font: out.prefs.font || "modern",
          radius: Number(out.prefs.radius || 20),
          fx: out.prefs.fx !== false,
          bgfx: out.prefs.bgfx || "orbs",
          density: out.prefs.density || "cozy",
          accent: String(out.prefs.accent || ""),
          showDock: out.prefs.showDock !== false,
          wallpaper: String(out.prefs.wallpaper || ""),
          wpBlur: Number(out.prefs.wpBlur ?? 8),
          wpDim: Number(out.prefs.wpDim ?? 0.55),
          autoTheme: Boolean(out.prefs.autoTheme),
          uiSounds: out.prefs.uiSounds !== false,
          cardTilt: out.prefs.cardTilt !== false,
          widgets: { metrics: true, countdown: true, habits: true, garden: true, quests: true, heatmap: true, wrapped: true, ...(out.prefs.widgets || {}) },
          widgetOrder: wOrder,
        }
      : { font: "modern", radius: 20, fx: true, bgfx: "orbs", density: "cozy", accent: "", showDock: true, wallpaper: "", wpBlur: 8, wpDim: 0.55, autoTheme: false, uiSounds: true, cardTilt: true, widgets: { metrics: true, countdown: true, habits: true, garden: true, quests: true, heatmap: true, wrapped: true }, widgetOrder: defOrder };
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

  const qp = new URLSearchParams(window.location.search);
  if (qp.get("room")) {
    state.roomCode = qp.get("room").trim().toUpperCase();
    state.page = "costudy";
  }

  function todayISO(offset = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d.toISOString().slice(0, 10);
  }

  function esc(str) {
    return String(str ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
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

  function fireConfetti() {
    if (!data.prefs.fx) return;
    const cvs = document.getElementById("confettiCanvas");
    const ctx = cvs.getContext("2d");
    cvs.width = window.innerWidth; cvs.height = window.innerHeight;
    const th = THEMES[data.theme] || THEMES["Midnight Bento"];
    const colors = [th.p, th.s, th.a, "#fbbf24", "#34d399", "#f472b6"];
    const parts = Array.from({ length: 80 }, () => ({
      x: Math.random() * cvs.width, y: -20 - Math.random() * 120,
      vx: (Math.random() - 0.5) * 6, vy: 3 + Math.random() * 5, size: 5 + Math.random() * 6,
      rot: Math.random() * 6.28, color: colors[Math.floor(Math.random() * colors.length)],
    }));
    let frames = 0;
    function step() {
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      for (const p of parts) {
        p.x += p.vx; p.y += p.vy; p.rot += 0.1;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6); ctx.restore();
      }
      if (++frames < 120) requestAnimationFrame(step);
      else ctx.clearRect(0, 0, cvs.width, cvs.height);
    }
    requestAnimationFrame(step);
  }

  let _tapCtx = null;
  function playUiTap() {
    if (!data?.prefs?.uiSounds) return;
    try {
      const c = _tapCtx || (_tapCtx = new (window.AudioContext || window.webkitAudioContext)());
      if (c.state === "suspended") c.resume();
      const o = c.createOscillator(), g = c.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(520, c.currentTime);
      o.frequency.exponentialRampToValueAtTime(860, c.currentTime + 0.025);
      g.gain.setValueAtTime(0.032, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0005, c.currentTime + 0.03);
      o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.035);
    } catch {}
  }

  function floatXpPopup(label) {
    const el = document.createElement("div");
    el.className = "xp-float";
    el.textContent = label;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1500);
  }

  function playBellChime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
      const pack = data.shop?.equippedSound || "bell";
      const notes = pack === "snd:crystal" ? [659.25, 880, 1174.66, 1567.98] : pack === "snd:retro" ? [440, 554.37, 659.25, 880, 1108.73] : [523.25, 659.25, 783.99, 1046.5];
      const wave = pack === "snd:retro" ? "square" : pack === "snd:crystal" ? "sine" : "triangle";
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = wave; osc.frequency.value = freq;
        const t0 = ctx.currentTime + idx * 0.1;
        g.gain.setValueAtTime(0.001, t0); g.gain.exponentialRampToValueAtTime(pack === "snd:retro" ? 0.14 : 0.34, t0 + 0.025);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.56);
        osc.connect(g); g.connect(ctx.destination); osc.start(t0); osc.stop(t0 + 0.6);
      });
    } catch {}
  }

  function notifyUser(subject, body) {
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

  function applyPreferences() {
    let themeKey = data.theme;
    if (data.prefs.autoTheme) {
      const hr = new Date().getHours();
      const wantLight = hr >= 6 && hr < 19;
      if (wantLight && (THEMES[themeKey]?.mode || "dark") !== "light") themeKey = "Nordic Daylight";
      else if (!wantLight && (THEMES[themeKey]?.mode || "dark") !== "dark") themeKey = "Midnight Bento";
    }
    const th = THEMES[themeKey] || THEMES["Midnight Bento"];
    const root = document.documentElement;
    root.style.setProperty("--p", data.prefs.accent || th.p);
    root.style.setProperty("--s", th.s);
    root.style.setProperty("--a", th.a);
    root.style.setProperty("--bg", th.bg);
    root.style.setProperty("--radius", `${data.prefs.radius || 20}px`);
    root.style.setProperty("--wp-blur", `${data.prefs.wpBlur ?? 8}px`);
    root.style.setProperty("--wp-dim", String(data.prefs.wpDim ?? 0.55));
    document.body.dataset.mode = th.mode;
    document.body.dataset.font = data.prefs.font || "modern";
    document.body.dataset.fx = data.prefs.fx ? "full" : "calm";
    document.body.dataset.bgfx = data.prefs.bgfx || "orbs";
    document.body.dataset.density = data.prefs.density || "cozy";
    document.body.dataset.tilt = data.prefs.cardTilt ? "on" : "off";

    const wpEl = document.getElementById("wallpaperLayer");
    if (wpEl) {
      if (data.prefs.wallpaper) {
        wpEl.classList.remove("hidden");
        wpEl.style.backgroundImage = `url("${data.prefs.wallpaper}")`;
      } else {
        wpEl.classList.add("hidden");
        wpEl.style.backgroundImage = "";
      }
    }

    const bt = document.querySelector(".brand-title");
    if (bt && bt.firstChild && bt.firstChild.nodeType === 3) bt.firstChild.nodeValue = APP_NAME;
    document.title = `${APP_NAME} · Flow Studio`;
  }

  // ---------------- Core Study Algorithms ----------------
  function computeStreak(sessions) {
    const days = new Set(sessions.filter((s) => s.minutes > 0).map((s) => s.date));
    let count = 0, offset = days.has(todayISO(0)) ? 0 : -1;
    while (days.has(todayISO(offset))) { count++; offset--; }
    return count;
  }

  function minutesPerDay(sessions, n = 14) {
    const map = {};
    for (const s of sessions) map[s.date] = (map[s.date] || 0) + Number(s.minutes || 0);
    return Array.from({ length: n }, (_, k) => {
      const iso = todayISO(-(n - 1 - k));
      return { day: iso.slice(5), iso, minutes: map[iso] || 0 };
    });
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
    return Object.values(freq).sort((a, b) => b.count - a.count).slice(0, limit).map((x) => x.word);
  }

  function summarizeText(text, n = 4) {
    const sents = text.replace(/\s+/g, " ").split(/(?<=[.!?])\s+/).filter((s) => s.split(" ").length >= 6);
    if (!sents.length) return [];
    const kws = new Set(extractKeywords(text, 20).map((k) => k.toLowerCase()));
    return sents
      .map((s, idx) => ({ idx, s, score: (s.toLowerCase().match(/\b[a-z]{4,}\b/g) || []).filter((w) => kws.has(w)).length / Math.sqrt(s.split(" ").length) }))
      .sort((a, b) => b.score - a.score).slice(0, n).sort((a, b) => a.idx - b.idx).map((x) => x.s);
  }

  function makeFlashcards(text) {
    const sents = text.replace(/\r/g, "").split(/(?<=[.!?])\s+|\n+/).map((s) => s.replace(/^\s*(?:[•\-\*]|\d+[\.\)])\s+/, "").trim()).filter(Boolean);
    const cards = [];
    const seen = new Set();
    const pushCard = (front, back) => {
      const k = front.toLowerCase().slice(0, 40);
      if (seen.has(k) || back.length < 10) return;
      seen.add(k);
      cards.push({ front, back });
    };
    for (const s of sents) {
      const m = s.match(/^([A-Z][^:.]{2,46}?)\s+(?:is|are|means|refers to|occurs when|uses|consists of)\s+(.{10,})$/i);
      if (m) { pushCard(`What is ${m[1].trim()}?`, s); continue; }
      const colon = s.match(/^([^:]{3,46}):\s*(.{10,})$/);
      if (colon) { pushCard(colon[1].trim(), colon[2].trim()); continue; }
      const dash = s.match(/^([A-Za-z0-9][^—\-]{2,40}?)\s+[—\-]\s+(.{12,})$/);
      if (dash) { pushCard(dash[1].trim(), dash[2].trim()); }
    }
    if (cards.length < 4) {
      const kws = extractKeywords(text, 12);
      for (const s of sents) {
        if (cards.length >= 8) break;
        if (s.split(" ").length < 7) continue;
        const hit = kws.find((k) => new RegExp(`\\b${k}\\b`, "i").test(s));
        if (hit) pushCard(`Explain "${hit}"`, s);
      }
    }
    return cards;
  }

  const cardId = (card) => card.front.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 36);

  function smartMakeQuiz(notes, nQuestions = 5) {
    const clean = notes.replace(/\s+/g, " ").trim();
    const sents = clean.split(/(?<=[.!?])\s+/);
    const kwList = extractKeywords(notes, 45).filter((k) => k.length >= 4 && /^[A-Za-z]+$/.test(k));
    const vocab = [];
    const seen = new Set();
    for (const w of [...kwList, ...(clean.match(/\b[A-Za-z][A-Za-z\-]{4,}\b/g) || [])]) {
      const low = w.toLowerCase();
      if (!STOPWORDS.has(low) && !seen.has(low)) { seen.add(low); vocab.push(w); }
    }
    const kwSet = new Set(kwList.slice(0, 25).map((k) => k.toLowerCase()));
    const cues = [" is ", " are ", " means ", " refers ", " allows ", " prevents ", " uses ", " called ", " occurs "];
    const candidates = [];
    for (const s of sents) {
      const wc = s.split(" ").length;
      if (wc < 6 || wc > 40) continue;
      const targets = (s.match(/\b[A-Za-z][A-Za-z\-]{3,}\b/g) || []).filter(
        (w) => !STOPWORDS.has(w.toLowerCase()) && (s.match(new RegExp(`\\b${w}\\b`, "g")) || []).length === 1
      );
      if (!targets.length) continue;
      targets.sort((a, b) => (kwSet.has(b.toLowerCase()) ? 2 : 0) - (kwSet.has(a.toLowerCase()) ? 2 : 0) || b.length - a.length);
      const target = targets[0];
      const score = (cues.some((c) => s.toLowerCase().includes(c)) ? 2 : 0) + (kwSet.has(target.toLowerCase()) ? 2 : 0);
      candidates.push({ score, s, target });
    }
    candidates.sort((a, b) => b.score - a.score || Math.random() - 0.5);
    const quiz = [], used = new Set();
    for (const c of candidates) {
      if (quiz.length >= nQuestions) break;
      const tl = c.target.toLowerCase();
      if (used.has(tl)) continue;
      const pool = vocab.filter((w) => { const wl = w.toLowerCase(); return wl !== tl && !tl.includes(wl) && !wl.includes(tl); })
        .sort((a, b) => Math.abs(a.length - c.target.length) - Math.abs(b.length - c.target.length)).slice(0, 12);
      if (pool.length < 3) continue;
      const options = [...pool.sort(() => Math.random() - 0.5).slice(0, 3), c.target].sort(() => Math.random() - 0.5);
      quiz.push({ question: c.s.replace(new RegExp(`\\b${c.target}\\b`), "_____"), options, answer: c.target, source: c.s });
      used.add(tl);
    }
    return quiz;
  }

  function smartOfflineAnswer(question, notes) {
    if (!notes.trim()) return "No notes loaded yet! Add notes in **Smart Notes** (or click Use Sample OS Notes).";
    const ql = question.toLowerCase();
    if (/(summarize|summary|overview|tl;dr|main points|key points)/.test(ql)) {
      const b = summarizeText(notes, 5), k = extractKeywords(notes, 8).map((x) => `\`${x}\``).join(", ");
      return `**Summary of your notes:**\n${b.map((x) => `• ${x}`).join("\n")}\n\n**Key terms:** ${k}`;
    }
    const sents = notes.replace(/\r/g, "").split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.split(" ").length >= 4);
    const terms = (ql.match(/[a-z0-9\-]{2,}/g) || []).filter((t) => !STOPWORDS.has(t));
    const scored = sents.map((s) => {
      const sl = s.toLowerCase();
      let sc = 0;
      for (const t of terms) {
        if (sl.includes(t)) sc += 3;
        else if (t.length >= 5 && sl.includes(t.slice(0, 5))) sc += 1.4;
      }
      if (/ is | are | means | refers to |:/.test(sl)) sc += 0.3;
      return { s, sc };
    }).filter((x) => x.sc > 0).sort((a, b) => b.sc - a.sc);
    if (!scored.length) {
      return `No exact match found.\n\n**Topics in notes:** ${extractKeywords(notes, 8).join(", ")}\nTry one of those or switch to **Gemini / Groq (Free API)**!`;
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

  function allSubjects() {
    const s = new Set([...data.tasks.map((t) => t.subject), ...data.sessions.map((x) => x.subject), ...Object.keys(data.notebooks)].filter((v) => v && v.trim()));
    return s.size ? [...s].sort() : ["General"];
  }

  function getActiveNotesContext(choice = "active") {
    if (choice === "all") return [state.notesText, ...Object.values(data.notebooks)].filter(Boolean).join("\n\n");
    if (choice.startsWith("nb:")) return data.notebooks[choice.slice(3)] || "";
    return state.notesText || Object.values(data.notebooks).join("\n\n");
  }

  function demoData() {
    return ensureDefaults({
      ...data,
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
    });
  }

  // ---------------- Top Navbar, Feature Dock, Mobile Nav & Customize Drawer ----------------
  function getFeatureItems() {
    return [
      ...PAGES.map((p) => ({ label: p.label, tag: "Page", dock: false, run: () => { state.page = p.id; render(); } })),
      { label: "⚡ 25m Study Sprint", tag: "Focus", dock: true, run: () => { startTimer(allSubjects()[0], 25); state.page = "timer"; render(); } },
      { label: "🧘 Zen Mode", tag: "Focus", dock: true, run: openZenMode },
      { label: "🗓️ Timetable & Syllabus", tag: "Planner", dock: true, run: () => { state.page = "planner"; render(); } },
      { label: "🕸️ Mind Map", tag: "Notes", dock: true, run: () => { state.page = "notes"; state.notesTab = "map"; render(); } },
      { label: "🃏 3D Flashcards", tag: "Notes", dock: true, run: () => { state.page = "notes"; state.notesTab = "cards"; render(); } },
      { label: "🎯 Mistake Vault", tag: "Drill", dock: true, run: () => { state.page = "notes"; state.notesTab = "vault"; render(); } },
      { label: "📝 Mock Exam", tag: "Exam", dock: true, run: () => { state.page = "notes"; state.notesTab = "mock"; render(); } },
      { label: "🧠 Feynman AI", tag: "Tutor", dock: true, run: () => { state.page = "tutor"; state.tutorMode = "feynman"; render(); } },
      { label: "🪙 XP Shop", tag: "Rewards", dock: true, run: openXpShopModal },
      { label: "📊 Study Wrapped", tag: "Stats", dock: true, run: openWrappedModal },
      { label: "🎨 Themes & Layout", tag: "Style", dock: false, run: openCustomizeDrawer },
      { label: "🎙️ Interactive Guide", tag: "Tour", dock: true, run: () => { if (!state.roamGuide) startRoamingGuide(true); else stopRoamingGuide(); } },
      { label: "✨ Replay Welcome", tag: "Intro", dock: false, run: () => showWelcomeOverlay(true) },
      ...Object.keys(data.notebooks).map((nb) => ({ label: `📓 ${nb}`, tag: "Notebook", dock: false, run: () => { state.activeNotebook = nb; state.notesText = data.notebooks[nb]; state.page = "notes"; render(); } })),
    ];
  }

  function renderChrome() {
    applyPreferences();
    const xp = computeXP(data);
    const availXp = Math.max(0, xp.total - (data.shop?.spentXp || 0));
    const titleStr = data.shop?.equippedTitle ? `${data.shop.equippedTitle.replace("title:", "")} · ` : "";
    document.getElementById("brandXpLine").textContent = `${titleStr}Lvl ${xp.level} · ${availXp} XP`;

    const u = data.user || {};
    const avEl = document.getElementById("profileAvatar");
    avEl.textContent = u.name ? u.name[0].toUpperCase() : "👤";
    avEl.className = `mini-av ${data.shop?.equippedFrame || ""}`.trim();
    document.getElementById("profileName").textContent = u.name ? u.name : "Sign In";

    const nav = document.getElementById("navList");
    nav.innerHTML = PAGES.map((p) => `<button class="nav-pill ${state.page === p.id ? "active" : ""}" data-page="${p.id}">${p.label}</button>`).join("");
    nav.querySelectorAll(".nav-pill").forEach((btn) => {
      btn.onclick = () => { state.page = btn.dataset.page; render(); };
    });

    const mob = document.getElementById("mobileBottomNav");
    if (mob) {
      mob.innerHTML = PAGES.map((p) => {
        const [ico, ...rest] = p.label.split(" ");
        return `<button class="mob-tab ${state.page === p.id ? "active" : ""}" data-mpage="${p.id}"><span style="font-size:17px">${ico}</span><span>${rest[0] || ico}</span></button>`;
      }).join("");
      mob.querySelectorAll(".mob-tab").forEach((b) => { b.onclick = () => { state.page = b.dataset.mpage; render(); }; });
    }

    const dock = document.getElementById("featureDock");
    if (dock) {
      dock.classList.toggle("hidden", data.prefs.showDock === false);
      const dockItems = getFeatureItems().filter((i) => i.dock);
      dock.innerHTML = dockItems.map((i, idx) => `<button class="dock-chip" data-di="${idx}">${esc(i.label)}</button>`).join("");
      dock.querySelectorAll(".dock-chip").forEach((btn) => {
        btn.onclick = () => dockItems[Number(btn.dataset.di)].run();
      });
    }

    document.getElementById("toggleGuideBtn").textContent = state.roamGuide ? "🛑 Hide Guide" : "🎙️ Guide";

    const todayMin = data.sessions.filter((s) => s.date === todayISO(0)).reduce((a, s) => a + Number(s.minutes || 0), 0);
    const streak = computeStreak(data.sessions);
    const alertEl = document.getElementById("streakAlert");
    if (new Date().getHours() >= 20 && todayMin === 0 && streak > 0) {
      alertEl.classList.remove("hidden");
      alertEl.innerHTML = `🔥 <b>Streak-Saver:</b> 0 min logged today — run a quick sprint before midnight to protect your <b>${streak}-day streak</b>!`;
    } else {
      alertEl.classList.add("hidden");
    }
  }

  function openCustomizeDrawer() {
    const backdrop = document.getElementById("drawerBackdrop");
    const panel = document.getElementById("customizeDrawer");
    backdrop.classList.remove("hidden");

    const drawContent = () => {
      const activeTh = THEMES[data.theme] || THEMES["Midnight Bento"];
      panel.innerHTML = `
        <div class="pop-head">
          <h3>🎨 Customize Studio</h3>
          <button class="btn-icon" id="closeDrawerBtn">✕</button>
        </div>
        <p style="font-size:12.5px;color:var(--muted);margin-bottom:14px;">12 themes, wallpapers, bento widget layout, fonts & tactile FX.</p>

        <div>
          <b style="font-size:12px;color:var(--muted);">12 COLOR THEMES (DARK & LIGHT)</b>
          <div class="theme-swatch-grid">
            ${Object.entries(THEMES).map(([name, th]) => `
              <button class="swatch-btn ${data.theme === name ? "active" : ""}" data-th="${esc(name)}">
                <span class="swatch-dot" style="background:linear-gradient(135deg,${th.p},${th.s});"></span>
                <span>${esc(name)}</span>
              </button>`).join("")}
          </div>
          <label style="font-size:12.5px;display:flex;align-items:center;gap:8px;cursor:pointer;margin-top:10px;">
            <input type="checkbox" id="autoThemeToggle" ${data.prefs.autoTheme ? "checked" : ""}/> 🌓 Auto Light (Day) / Dark (Night)
          </label>
        </div>

        <div style="margin-top:16px;">
          <b style="font-size:12px;color:var(--muted);">CUSTOM ACCENT COLOR</b>
          <div style="display:flex;align-items:center;gap:10px;margin-top:6px;">
            <input type="color" id="accentColorPicker" value="${esc(data.prefs.accent || activeTh.p)}" style="width:48px;height:34px;border:none;background:none;cursor:pointer;padding:0;"/>
            <span style="font-size:12px;color:var(--muted);flex:1;">${data.prefs.accent ? "Custom: " + esc(data.prefs.accent) : "Theme default"}</span>
            <button class="btn-soft" style="padding:5px 10px;font-size:11.5px;" id="accentResetBtn">Default</button>
          </div>
        </div>

        <div style="margin-top:16px;">
          <b style="font-size:12px;color:var(--muted);">CUSTOM WALLPAPER & EFFECTS</b>
          <div class="grid-4" style="margin-top:8px;gap:6px;">
            ${Object.keys(WALLPAPER_PRESETS).map((k) => `<button class="btn-soft" style="padding:6px 4px;font-size:11px;${data.prefs.wallpaper === WALLPAPER_PRESETS[k] ? "border-color:var(--s);color:var(--s)" : ""}" data-wpp="${esc(k)}">${esc(k)}</button>`).join("")}
          </div>
          <div style="display:flex;gap:8px;margin-top:8px;align-items:center;">
            <label class="btn-soft" style="flex:1;text-align:center;font-size:12px;">🖼️ Upload Photo/GIF<input type="file" id="wpFileUp" accept="image/*" style="display:none;"/></label>
          </div>
          <div class="grid-2" style="margin-top:8px;gap:8px;">
            <label style="font-size:11.5px;color:var(--muted);">Blur (${data.prefs.wpBlur ?? 8}px)<input type="range" id="wpBlurRange" min="0" max="24" value="${data.prefs.wpBlur ?? 8}"/></label>
            <label style="font-size:11.5px;color:var(--muted);">Dim (${Math.round((data.prefs.wpDim ?? 0.55) * 100)}%)<input type="range" id="wpDimRange" min="0" max="90" value="${Math.round((data.prefs.wpDim ?? 0.55) * 100)}"/></label>
          </div>
        </div>

        <div style="margin-top:16px;">
          <b style="font-size:12px;color:var(--muted);">BACKGROUND STYLE</b>
          <div class="grid-3" style="margin-top:8px;">
            ${[["orbs", "✨ Orbs"], ["grid", "📐 Grid"], ["clean", "⬛ Solid"]].map(([k, l]) => `
              <button class="btn-soft" style="${data.prefs.bgfx === k ? "border-color:var(--s);color:var(--s)" : ""}" data-bgfx="${k}">${l}</button>`).join("")}
          </div>
        </div>

        <div style="margin-top:16px;">
          <b style="font-size:12px;color:var(--muted);">TYPOGRAPHY & DENSITY</b>
          <div class="grid-3" style="margin-top:8px;">
            ${[["modern", "Sans"], ["editorial", "Serif"], ["tech", "Mono"]].map(([k, l]) => `
              <button class="btn-soft" style="${data.prefs.font === k ? "border-color:var(--s);color:var(--s)" : ""}" data-fnt="${k}">${l}</button>`).join("")}
          </div>
          <div class="grid-2" style="margin-top:8px;">
            ${[["cozy", "🛋️ Cozy Cards"], ["compact", "⚡ Compact Grid"]].map(([k, l]) => `
              <button class="btn-soft" style="${data.prefs.density === k ? "border-color:var(--s);color:var(--s)" : ""}" data-den="${k}">${l}</button>`).join("")}
          </div>
        </div>

        <div style="margin-top:16px;">
          <b style="font-size:12px;color:var(--muted);">CARD ROUNDNESS (${data.prefs.radius}px)</b>
          <input type="range" id="radRange" min="8" max="28" value="${data.prefs.radius}" style="margin-top:8px;width:100%;"/>
        </div>

        <div style="margin-top:14px;display:flex;flex-direction:column;gap:8px;">
          <label style="font-size:13px;display:flex;align-items:center;gap:8px;cursor:pointer;"><input type="checkbox" id="fxToggle" ${data.prefs.fx ? "checked" : ""}/> ✨ Enable Animations & Confetti</label>
          <label style="font-size:13px;display:flex;align-items:center;gap:8px;cursor:pointer;"><input type="checkbox" id="soundFxToggle" ${data.prefs.uiSounds ? "checked" : ""}/> 🔊 Tactile UI Click Sounds</label>
          <label style="font-size:13px;display:flex;align-items:center;gap:8px;cursor:pointer;"><input type="checkbox" id="tiltToggle" ${data.prefs.cardTilt ? "checked" : ""}/> ✨ 3D Mouse Spotlight Glow</label>
          <label style="font-size:13px;display:flex;align-items:center;gap:8px;cursor:pointer;"><input type="checkbox" id="dockToggle" ${data.prefs.showDock !== false ? "checked" : ""}/> ⚡ Show Top Quick-Tools Dock</label>
        </div>

        <hr style="border-color:var(--border);margin:16px 0;"/>
        <b style="font-size:12px;color:var(--muted);">DASHBOARD BENTO WIDGETS (SHOW & ORDER)</b>
        <div style="display:flex;flex-direction:column;gap:6px;margin-top:8px;">
          ${(data.prefs.widgetOrder || Object.keys(WIDGET_META)).map((wk, idx, arr) => `
            <div class="layout-row">
              <label style="display:flex;align-items:center;gap:7px;cursor:pointer;"><input type="checkbox" data-wtog="${wk}" ${data.prefs.widgets[wk] !== false ? "checked" : ""}/><span>${esc(WIDGET_META[wk] || wk)}</span></label>
              <div style="display:flex;gap:4px;">
                <button class="btn-icon" style="padding:2px 5px;font-size:12px;" data-wup="${idx}" ${idx === 0 ? "disabled" : ""}>▲</button>
                <button class="btn-icon" style="padding:2px 5px;font-size:12px;" data-wdn="${idx}" ${idx === arr.length - 1 ? "disabled" : ""}>▼</button>
              </div>
            </div>`).join("")}
        </div>

        <hr style="border-color:var(--border);margin:16px 0;"/>
        <b style="font-size:12px;color:var(--muted);">DATA & EXTRAS</b>
        <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">
          <button class="btn-primary-sm" id="drShopBtn">🪙 Open XP Rewards Shop</button>
          <button class="btn-soft" id="drBackupBtn">💾 Import / Export study_data.json</button>
          <button class="btn-soft" id="drDemoBtn">✨ Load Sample Demo Data</button>
          <button class="btn-soft" id="drWelcomeBtn">🎬 Replay Welcome Intro</button>
        </div>
      `;
      document.getElementById("closeDrawerBtn").onclick = () => backdrop.classList.add("hidden");
      panel.querySelectorAll("[data-th]").forEach((b) => { b.onclick = () => { data.theme = b.dataset.th; data.prefs.accent = ""; persist(); render(); drawContent(); }; });
      document.getElementById("autoThemeToggle").onchange = (e) => { data.prefs.autoTheme = e.target.checked; persist(); render(); drawContent(); };
      document.getElementById("accentColorPicker").oninput = (e) => { data.prefs.accent = e.target.value; persist(); applyPreferences(); };
      document.getElementById("accentResetBtn").onclick = () => { data.prefs.accent = ""; persist(); applyPreferences(); drawContent(); };
      panel.querySelectorAll("[data-wpp]").forEach((b) => { b.onclick = () => { data.prefs.wallpaper = WALLPAPER_PRESETS[b.dataset.wpp] || ""; persist(); applyPreferences(); drawContent(); }; });
      document.getElementById("wpFileUp").onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        const rd = new FileReader();
        rd.onload = () => {
          try { data.prefs.wallpaper = rd.result; persist(); applyPreferences(); toast("🖼️ Wallpaper updated!"); } catch { toast("Image too large for browser storage — try a smaller file."); }
        };
        rd.readAsDataURL(f);
      };
      document.getElementById("wpBlurRange").oninput = (e) => { data.prefs.wpBlur = Number(e.target.value); persist(); applyPreferences(); };
      document.getElementById("wpDimRange").oninput = (e) => { data.prefs.wpDim = Number(e.target.value) / 100; persist(); applyPreferences(); };
      panel.querySelectorAll("[data-bgfx]").forEach((b) => { b.onclick = () => { data.prefs.bgfx = b.dataset.bgfx; persist(); applyPreferences(); drawContent(); }; });
      panel.querySelectorAll("[data-fnt]").forEach((b) => { b.onclick = () => { data.prefs.font = b.dataset.fnt; persist(); applyPreferences(); drawContent(); }; });
      panel.querySelectorAll("[data-den]").forEach((b) => { b.onclick = () => { data.prefs.density = b.dataset.den; persist(); applyPreferences(); drawContent(); }; });
      document.getElementById("radRange").oninput = (e) => { data.prefs.radius = Number(e.target.value); persist(); applyPreferences(); };
      document.getElementById("fxToggle").onchange = (e) => { data.prefs.fx = e.target.checked; persist(); applyPreferences(); };
      document.getElementById("soundFxToggle").onchange = (e) => { data.prefs.uiSounds = e.target.checked; persist(); };
      document.getElementById("tiltToggle").onchange = (e) => { data.prefs.cardTilt = e.target.checked; persist(); applyPreferences(); };
      document.getElementById("dockToggle").onchange = (e) => { data.prefs.showDock = e.target.checked; persist(); renderChrome(); };
      panel.querySelectorAll("[data-wtog]").forEach((chk) => {
        chk.onchange = () => { data.prefs.widgets[chk.dataset.wtog] = chk.checked; persist(); if (state.page === "dashboard") render(); };
      });
      panel.querySelectorAll("[data-wup]").forEach((b) => {
        b.onclick = () => { const i = Number(b.dataset.wup); const o = data.prefs.widgetOrder; [o[i - 1], o[i]] = [o[i], o[i - 1]]; persist(); drawContent(); if (state.page === "dashboard") render(); };
      });
      panel.querySelectorAll("[data-wdn]").forEach((b) => {
        b.onclick = () => { const i = Number(b.dataset.wdn); const o = data.prefs.widgetOrder; [o[i + 1], o[i]] = [o[i], o[i + 1]]; persist(); drawContent(); if (state.page === "dashboard") render(); };
      });
      document.getElementById("drShopBtn").onclick = () => { backdrop.classList.add("hidden"); openXpShopModal(); };
      document.getElementById("drBackupBtn").onclick = () => { backdrop.classList.add("hidden"); openBackupModal(); };
      document.getElementById("drDemoBtn").onclick = () => { data = demoData(); persist(); backdrop.classList.add("hidden"); showVibePopup("✨", "DEMO DATA LOADED", "Ready to explore every feature!", "win"); render(); };
      document.getElementById("drWelcomeBtn").onclick = () => { backdrop.classList.add("hidden"); showWelcomeOverlay(true); };
    };
    drawContent();
  }
  document.getElementById("drawerBackdrop").onclick = (e) => { if (e.target.id === "drawerBackdrop") e.currentTarget.classList.add("hidden"); };

  // ---------------- Timer State, Garden Growth & Zen Sync ----------------
  function updateTimerPill() {
    const pill = document.getElementById("globalTimerPill");
    const t = state.timer;
    if (!t.end && !t.pausedLeft) { pill.classList.add("hidden"); return; }
    pill.classList.remove("hidden");
    const rem = t.end ? Math.max(0, Math.ceil((t.end - Date.now()) / 1000)) : Math.ceil(t.pausedLeft);
    const m = String(Math.floor(rem / 60)).padStart(2, "0"), s = String(rem % 60).padStart(2, "0");
    pill.innerHTML = `
      <span>${t.end ? (t.isBreak ? "☕ Break" : "⏱️ Focus") : "⏸️ Paused"} · <b>${esc(t.subject)}</b> · <span class="mono">${m}:${s}</span></span>
      <button class="pill-btn" style="padding:3px 9px" id="pillPauseBtn">${t.end ? "Pause" : "Resume"}</button>
      <button class="pill-btn" style="padding:3px 9px" id="pillZenBtn">🧘 Zen</button>
      <button class="pill-btn" style="padding:3px 9px" id="pillStopBtn">Stop</button>
    `;
    document.getElementById("pillPauseBtn").onclick = () => {
      if (t.end) { t.pausedLeft = Math.max(1, (t.end - Date.now()) / 1000); t.end = null; }
      else { t.end = Date.now() + t.pausedLeft * 1000; t.pausedLeft = null; }
      updateTimerPill();
    };
    document.getElementById("pillZenBtn").onclick = openZenMode;
    document.getElementById("pillStopBtn").onclick = () => {
      if (!t.isBreak) { data.garden.wilted = true; persist(); }
      t.end = null; t.pausedLeft = null; updateTimerPill();
      const [em, ti, su] = pickQuip(FLOP_QUIPS);
      showVibePopup(em, ti, `${su} (Plant wilted 🌱)`, "flop");
      if (state.page === "timer" || state.page === "dashboard") render();
    };
  }

  function startTimer(subject, minutes, isBreak = false) {
    const secs = Number(minutes) * 60;
    state.timer = { end: Date.now() + secs * 1000, pausedLeft: null, total: secs, minutes: Number(minutes), subject: isBreak ? "Break" : subject, isBreak };
    state.timerMsg = "";
    data.garden.wilted = false;
    updateTimerPill();
  }

  function completeTimer(loggedMins = null) {
    const t = state.timer;
    if (t.isBreak) {
      state.timerMsg = "☕ Break complete! Ready to dive back in.";
      showVibePopup("☕", "RECHARGED & READY", "Break finished — jump into your next sprint!", "win");
    } else {
      const mins = Math.max(1, Math.round(loggedMins ?? t.minutes));
      data.sessions.push({ date: todayISO(0), subject: t.subject, minutes: mins });
      data.garden.wilted = false;
      data.garden.stage = (data.garden.stage || 0) + 1;
      let gardenNote = "🌱 Plant grew!";
      if (data.garden.stage >= 4) {
        data.garden.stage = 0;
        data.garden.harvested = (data.garden.harvested || 0) + 1;
        gardenNote = `🌸 Full plant harvested! (${data.garden.harvested} total)`;
      }
      persist();
      state.timerMsg = `🔥 ${mins}m ${t.subject} (+${mins * 10} XP) · ${gardenNote}`;
      floatXpPopup(`+${mins * 10} XP ⚡`);
      const [em, ti] = pickQuip(WIN_QUIPS);
      showVibePopup(em, ti, state.timerMsg, "win");
      notifyUser("⏱️ Focus Session Complete!", state.timerMsg);
    }
    state.timer = { end: null, pausedLeft: null, total: 0, minutes: 0, subject: "General", isBreak: false };
    playBellChime();
    fireConfetti();
    render();
  }

  setInterval(() => {
    const t = state.timer;
    if (t.end && Date.now() >= t.end) { completeTimer(); return; }
    updateTimerPill();

    const rem = t.end ? Math.max(0, (t.end - Date.now()) / 1000) : (t.pausedLeft || 0);
    const zenClock = document.getElementById("zenClock");
    if (zenClock && (t.end || t.pausedLeft)) {
      zenClock.textContent = `${String(Math.floor(rem / 60)).padStart(2, "0")}:${String(Math.floor(rem % 60)).padStart(2, "0")}`;
    }

    if (state.page === "timer" && (t.end || t.pausedLeft)) {
      const ringTime = document.getElementById("ringTime"), ringOuter = document.getElementById("ringOuter");
      if (ringTime && ringOuter) {
        const pct = Math.min(100, Math.max(0, (1 - rem / Math.max(1, t.total)) * 100));
        ringTime.textContent = `${String(Math.floor(rem / 60)).padStart(2, "0")}:${String(Math.floor(rem % 60)).padStart(2, "0")}`;
        ringOuter.style.background = `conic-gradient(${t.end ? (t.isBreak ? "var(--s)" : "var(--p)") : "#f59e0b"} ${pct}%, var(--surface-soft) 0)`;
      }
    }
    if (state.quizDeadline && !state.quizDone && Date.now() >= state.quizDeadline) {
      gradeActiveQuiz(); toast("⏰ Speed Quiz finished!");
    } else if (state.quizDeadline && !state.quizDone) {
      const qEl = document.getElementById("quizTimerBox");
      if (qEl) { const l = Math.max(0, Math.ceil((state.quizDeadline - Date.now()) / 1000)); qEl.textContent = `⏱️ ${String(Math.floor(l / 60)).padStart(2, "0")}:${String(l % 60).padStart(2, "0")}`; }
    }
    if (state.mockDeadline && !state.mockDone && Date.now() >= state.mockDeadline) {
      gradeMockExam(); toast("⏰ Mock Exam finished!");
    } else if (state.mockDeadline && !state.mockDone) {
      const mEl = document.getElementById("mockTimerBox");
      if (mEl) { const l = Math.max(0, Math.ceil((state.mockDeadline - Date.now()) / 1000)); mEl.textContent = `📝 ${String(Math.floor(l / 60)).padStart(2, "0")}:${String(l % 60).padStart(2, "0")}`; }
    }
  }, 500);

  // ---------------- Modals: Find Anything, Sign-In, Backup, Quick Add ----------------
  function openModal(html) { document.getElementById("modalCard").innerHTML = html; document.getElementById("modalBackdrop").classList.remove("hidden"); }
  function closeModal() { document.getElementById("modalBackdrop").classList.add("hidden"); }
  document.getElementById("modalBackdrop").onclick = (e) => { if (e.target.id === "modalBackdrop") closeModal(); };

  function openAuthModal() {
    const u = data.user || {};
    openModal(`
      <div class="pop-head"><h3>🔔 Profile & Notification Alerts</h3><button class="btn-icon" id="authClose">✕</button></div>
      <p style="font-size:13px;color:var(--muted);margin-bottom:12px;">Add your name & email to personalize your dashboard and enable deadline / streak alerts.</p>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <input id="authName" class="input-dark" value="${esc(u.name || "")}" placeholder="Your name (e.g. Abhinav)"/>
        <input id="authEmail" type="email" class="input-dark" value="${esc(u.email || "")}" placeholder="Email for notifications"/>
        <label style="font-size:13px;display:flex;align-items:center;gap:8px;cursor:pointer;"><input type="checkbox" id="authDesk" ${u.notifyDesktop !== false ? "checked" : ""}/> Desktop Push Notifications</label>
        <label style="font-size:13px;display:flex;align-items:center;gap:8px;cursor:pointer;"><input type="checkbox" id="authMail" ${u.notifyEmail !== false ? "checked" : ""}/> Email Reminders (via /api/notify)</label>
        <div class="grid-2" style="margin-top:4px;">
          <button class="btn-primary" id="authSaveBtn">✅ Save Profile</button>
          <button class="btn-soft" id="authTestBtn">🔔 Test Alert</button>
        </div>
        ${u.name || u.email ? `<button class="btn-soft" style="color:#f43f5e" id="authSignOut">Sign Out</button>` : ""}
      </div>
    `);
    document.getElementById("authClose").onclick = closeModal;
    document.getElementById("authSaveBtn").onclick = async () => {
      const name = document.getElementById("authName").value.trim(), email = document.getElementById("authEmail").value.trim();
      if (!name) return toast("Enter your name first!");
      data.user = { name, email, notifyDesktop: document.getElementById("authDesk").checked, notifyEmail: document.getElementById("authMail").checked };
      state.memberName = name; localStorage.setItem("sb_mname", name);
      if (data.user.notifyDesktop && "Notification" in window && Notification.permission === "default") await Notification.requestPermission().catch(() => {});
      persist(); closeModal(); showVibePopup("⚡", `WELCOME BACK, ${name.toUpperCase()}`, "Profile & alerts are all set!", "win"); render();
    };
    document.getElementById("authTestBtn").onclick = async () => {
      const email = document.getElementById("authEmail").value.trim(), name = document.getElementById("authName").value.trim() || "Bestie";
      if ("Notification" in window && Notification.permission !== "granted") await Notification.requestPermission().catch(() => {});
      if ("Notification" in window && Notification.permission === "granted") new Notification(APP_NAME, { body: `Hey ${name}, alerts are live! ⚡` });
      showVibePopup("🔔", "ALERTS ARE WORKING", email ? `Testing alert for ${email}` : "Browser notification fired!", "win");
      if (email) {
        const r = await fetch("/api/notify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, name, subject: `${APP_NAME} Test Alert ⚡`, message: `Your ${APP_NAME} notifications are active!` }) });
        const res = await r.json(); toast(res.sent ? `📧 Email sent to ${email}!` : res.message || "Alert fired!");
      }
    };
    if (document.getElementById("authSignOut")) {
      document.getElementById("authSignOut").onclick = () => { data.user = { name: "", email: "", notifyDesktop: true, notifyEmail: true }; persist(); closeModal(); render(); };
    }
  }

  function openBackupModal() {
    openModal(`
      <div class="pop-head"><h3>💾 Backup & Data Migration</h3><button class="btn-icon" id="mClose">✕</button></div>
      <p style="font-size:13px;color:var(--muted);margin-bottom:12px;">Import your existing <code>study_data.json</code> so you keep all sessions, tasks, quizzes, and notebooks.</p>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <input type="file" id="importJsonFile" accept=".json" class="input-dark"/>
        <button class="btn-primary" id="exportJsonBtn">📤 Export Backup (study_data.json)</button>
        <hr style="border-color:var(--border);margin:4px 0;"/>
        <div style="display:flex;gap:8px;">
          <input type="text" id="syncIdInput" class="input-dark" value="${esc(state.cloudSyncId)}" placeholder="Cloud Sync ID (optional)"/>
          <button class="btn-soft" id="pullCloudBtn">Pull</button>
          <button class="btn-soft" id="pushCloudBtn">Push</button>
        </div>
        <button class="btn-soft" style="color:#f43f5e" id="resetAllBtn">🗑️ Reset All Data</button>
      </div>
    `);
    document.getElementById("mClose").onclick = closeModal;
    document.getElementById("importJsonFile").onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { data = ensureDefaults(JSON.parse(await f.text())); persist(); toast("✅ Imported study_data.json!"); closeModal(); render(); } catch { toast("❌ Invalid JSON file."); }
    };
    document.getElementById("exportJsonBtn").onclick = () => {
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })); a.download = "study_data.json"; a.click(); toast("Exported study_data.json!");
    };
    document.getElementById("pullCloudBtn").onclick = async () => {
      const id = document.getElementById("syncIdInput").value.trim(); if (!id) return toast("Enter a Sync ID.");
      state.cloudSyncId = id; localStorage.setItem(PROFILE_KEY, id);
      const res = await (await fetch(`/api/sync?userId=${encodeURIComponent(id)}`)).json();
      if (!res.cloud) return toast("Using local storage (Supabase env vars not set).");
      if (res.data) { data = ensureDefaults(res.data); persist(false); toast("☁️ Pulled from cloud!"); render(); } else toast("No cloud profile yet — click Push!");
      closeModal();
    };
    document.getElementById("pushCloudBtn").onclick = async () => {
      const id = document.getElementById("syncIdInput").value.trim(); if (!id) return toast("Enter a Sync ID.");
      state.cloudSyncId = id; localStorage.setItem(PROFILE_KEY, id);
      const res = await (await fetch("/api/sync", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: id, data }) })).json();
      toast(res.cloud ? "☁️ Pushed to cloud!" : "Saved locally!"); closeModal();
    };
    document.getElementById("resetAllBtn").onclick = () => { data = ensureDefaults({}); persist(); toast("Data reset."); closeModal(); render(); };
  }

  function initTopSearch() {
    const inp = document.getElementById("topSearchInput");
    const box = document.getElementById("topSearchResults");
    if (!inp || !box) return;
    let activeList = [];
    const draw = (q) => {
      const items = getFeatureItems();
      activeList = items.filter((i) => !q || i.label.toLowerCase().includes(q) || i.tag.toLowerCase().includes(q));
      box.innerHTML = activeList.slice(0, 10).map((i, idx) =>
        `<button class="search-item" data-si="${idx}"><span>${esc(i.label)}</span><span class="search-tag">${esc(i.tag)}</span></button>`
      ).join("") || `<div style="padding:10px;font-size:12.5px;color:var(--muted);">No matching tool or notebook.</div>`;
      box.querySelectorAll("[data-si]").forEach((btn) => {
        btn.onmousedown = (e) => {
          e.preventDefault();
          const item = activeList[Number(btn.dataset.si)];
          box.classList.add("hidden");
          inp.value = "";
          if (item) item.run();
        };
      });
      box.classList.remove("hidden");
    };
    inp.onfocus = () => draw(inp.value.trim().toLowerCase());
    inp.oninput = () => draw(inp.value.trim().toLowerCase());
    inp.onkeydown = (e) => {
      if (e.key === "Enter" && activeList[0]) { e.preventDefault(); box.classList.add("hidden"); inp.value = ""; activeList[0].run(); inp.blur(); }
      else if (e.key === "Escape") { box.classList.add("hidden"); inp.blur(); }
    };
    inp.onblur = () => setTimeout(() => box.classList.add("hidden"), 150);
  }

  function openCommandPalette() {
    const items = getFeatureItems();
    openModal(`
      <div class="pop-head"><h3>✨ All ${APP_NAME} Features</h3><button class="btn-icon" id="cmdClose">✕</button></div>
      <input type="text" id="cmdSearch" class="input-dark" placeholder="Filter or tap any tool below (no typing needed)…" autofocus/>
      <div id="cmdResults" class="grid-2" style="margin-top:10px;gap:8px;"></div>
    `);
    document.getElementById("cmdClose").onclick = closeModal;
    const inp = document.getElementById("cmdSearch"), box = document.getElementById("cmdResults");
    const draw = (q) => {
      const list = items.filter((i) => !q || i.label.toLowerCase().includes(q) || i.tag.toLowerCase().includes(q));
      box.innerHTML = list.map((i, idx) => `<button class="btn-soft" style="text-align:left;display:flex;justify-content:space-between;align-items:center;" data-ci="${idx}"><span>${esc(i.label)}</span><span class="search-tag">${esc(i.tag)}</span></button>`).join("");
      box.querySelectorAll("button").forEach((b) => { b.onclick = () => { closeModal(); list[Number(b.dataset.ci)].run(); }; });
    };
    inp.oninput = () => draw(inp.value.trim().toLowerCase());
    draw(""); setTimeout(() => inp.focus(), 40);
  }

  function openQuickFocusModal(defaultSubj = null) {
    const subs = allSubjects();
    openModal(`
      <div class="pop-head"><h3>⏱️ Start a Focus Session</h3><button class="btn-icon" id="qfClose">✕</button></div>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <select id="qfSubj" class="input-dark">${subs.map((s) => `<option ${s === defaultSubj ? "selected" : ""}>${esc(s)}</option>`).join("")}</select>
        <input id="qfMins" type="number" min="1" max="120" value="25" class="input-dark"/>
        <button class="btn-primary" id="qfGo">▶ Start Sprint</button>
      </div>
    `);
    document.getElementById("qfClose").onclick = closeModal;
    document.getElementById("qfGo").onclick = () => { startTimer(document.getElementById("qfSubj").value, Number(document.getElementById("qfMins").value || 25)); closeModal(); toast("Timer started!"); render(); };
  }

  function openQuickTaskModal() {
    openModal(`
      <div class="pop-head"><h3>🗓️ Add Study Task</h3><button class="btn-icon" id="qtClose">✕</button></div>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <input id="qtSubj" class="input-dark" placeholder="Subject (e.g. DBMS)"/>
        <input id="qtTitle" class="input-dark" placeholder="Task / topic"/>
        <div class="grid-2" style="margin-top:0"><input id="qtDue" type="date" class="input-dark" value="${todayISO(3)}"/><input id="qtHours" type="number" step="0.5" min="0.5" value="2" class="input-dark"/></div>
        <input id="qtDiff" type="range" min="1" max="5" value="3"/>
        <button class="btn-primary" id="qtAdd">➕ Add Task</button>
      </div>
    `);
    document.getElementById("qtClose").onclick = closeModal;
    document.getElementById("qtAdd").onclick = () => {
      const title = document.getElementById("qtTitle").value.trim(); if (!title) return toast("Enter a task title.");
      data.tasks.push({ id: "t_" + Date.now(), subject: document.getElementById("qtSubj").value.trim() || "General", title, due: document.getElementById("qtDue").value || todayISO(3), hours: Number(document.getElementById("qtHours").value || 2), difficulty: Number(document.getElementById("qtDiff").value || 3), done: false });
      persist(); closeModal(); toast("Task added!"); render();
    };
  }

  // ---------------- Shared Multi-Channel Lo-Fi & Ambient Mixer ----------------
  const mixerState = { ctx: null, vols: { rain: 0, cafe: 0, fire: 0, brown: 0 }, gains: {}, srcs: [] };
  function isMixerActive() { return Object.values(mixerState.vols).some((v) => v > 0); }
  function updateEqVisuals() {
    document.querySelectorAll(".eq-bars").forEach((el) => el.classList.toggle("playing", isMixerActive()));
  }
  function setMixerChannel(ch, val) {
    mixerState.vols[ch] = Number(val);
    if (!mixerState.ctx && mixerState.vols[ch] > 0) {
      const c = mixerState.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const makeNoise = (type, freq, q) => {
        const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), out = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < buf.length; i++) {
          const w = Math.random() * 2 - 1;
          if (type === "brown") { last = (last + 0.03 * w) / 1.03; out[i] = Math.max(-1, Math.min(1, last * 5)); }
          else if (type === "fire") { out[i] = (Math.random() < 0.002 ? (Math.random() * 2 - 1) * 1.4 : w * 0.25); }
          else out[i] = w * 0.6;
        }
        const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
        const flt = c.createBiquadFilter(); flt.type = type === "brown" ? "lowpass" : "bandpass";
        flt.frequency.value = freq; if (q) flt.Q.value = q;
        const g = c.createGain(); g.gain.value = 0;
        src.connect(flt); flt.connect(g); g.connect(c.destination); src.start();
        mixerState.srcs.push(src);
        return g;
      };
      mixerState.gains = {
        rain: makeNoise("rain", 1150, 0.8),
        cafe: makeNoise("cafe", 520, 1.4),
        fire: makeNoise("fire", 900, 0.7),
        brown: makeNoise("brown", 320, 0.5),
      };
    }
    if (mixerState.ctx && mixerState.ctx.state === "suspended") mixerState.ctx.resume();
    if (mixerState.gains[ch]) mixerState.gains[ch].gain.value = (mixerState.vols[ch] / 100) * 0.55;
    updateEqVisuals();
  }

  // ---------------- XP Rewards Shop ----------------
  function openXpShopModal() {
    const drawShop = () => {
      const xp = computeXP(data);
      const balance = Math.max(0, xp.total - (data.shop.spentXp || 0));
      openModal(`
        <div class="pop-head"><h3>🪙 XP Rewards Shop</h3><button class="btn-icon" id="shopClose">✕</button></div>
        <div class="glass-panel" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <span>Available Balance</span><b style="font-size:20px;color:var(--s);">${balance} XP</b>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${SHOP_ITEMS.map((item) => {
            const owned = data.shop.unlocked.includes(item.id);
            const equipped = (item.kind === "frame" && data.shop.equippedFrame === item.id) || (item.kind === "title" && data.shop.equippedTitle === item.id) || (item.kind === "sound" && data.shop.equippedSound === item.id);
            return `<div class="quest-row ${equipped ? "done" : ""}" style="margin-top:0;">
              <span><b>${esc(item.label)}</b></span>
              ${owned
                ? `<button class="btn-soft" style="padding:5px 11px;font-size:12px;" data-eq="${esc(item.id)}">${equipped ? "✅ Equipped" : "Equip"}</button>`
                : `<button class="btn-primary-sm" style="padding:5px 12px;font-size:12px;" data-buy="${esc(item.id)}">Buy (${item.cost} XP)</button>`}
            </div>`;
          }).join("")}
        </div>
      `);
      document.getElementById("shopClose").onclick = closeModal;
      document.querySelectorAll("[data-buy]").forEach((b) => {
        b.onclick = () => {
          const item = SHOP_ITEMS.find((x) => x.id === b.dataset.buy);
          if (!item || balance < item.cost) return toast("Not enough XP yet — finish a sprint or task!");
          data.shop.spentXp += item.cost;
          data.shop.unlocked.push(item.id);
          if (item.kind === "frame") data.shop.equippedFrame = item.id;
          if (item.kind === "title") data.shop.equippedTitle = item.id;
          if (item.kind === "sound") data.shop.equippedSound = item.id;
          persist(); fireConfetti(); playBellChime(); renderChrome(); drawShop();
        };
      });
      document.querySelectorAll("[data-eq]").forEach((b) => {
        b.onclick = () => {
          const item = SHOP_ITEMS.find((x) => x.id === b.dataset.eq);
          if (!item) return;
          if (item.kind === "frame") data.shop.equippedFrame = data.shop.equippedFrame === item.id ? "" : item.id;
          if (item.kind === "title") data.shop.equippedTitle = data.shop.equippedTitle === item.id ? "" : item.id;
          if (item.kind === "sound") data.shop.equippedSound = item.id;
          persist(); renderChrome(); drawShop();
        };
      });
    };
    drawShop();
  }

  // ---------------- Fullscreen Zen Focus Mode ----------------
  function openZenMode() {
    const ov = document.getElementById("zenOverlay");
    if (!ov) return;
    const quotes = [
      "Protect your attention like it's priceless.",
      "One clean 25-minute block beats 3 hours of scrolling.",
      "Tiny consistent reps compound into effortless wins.",
      "Quiet the noise. Finish one thing well.",
    ];
    const t = state.timer;
    const rem = t.end ? Math.max(0, (t.end - Date.now()) / 1000) : (t.pausedLeft || 1500);
    const fmt = `${String(Math.floor(rem / 60)).padStart(2, "0")}:${String(Math.floor(rem % 60)).padStart(2, "0")}`;
    ov.classList.remove("hidden");
    ov.innerHTML = `
      <div class="welcome-pill">🧘 ZEN FOCUS MODE</div>
      <div class="zen-ring-time" id="zenClock">${fmt}</div>
      <div style="font-size:14px;color:var(--s);font-weight:700;">${t.end || t.pausedLeft ? esc(t.subject) : "Ready for deep focus"}</div>
      <div class="eq-bars ${isMixerActive() ? "playing" : ""}">${Array(5).fill('<div class="eq-bar"></div>').join("")}</div>
      <p class="zen-quote">"${quotes[Math.floor(Math.random() * quotes.length)]}"</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
        ${!(t.end || t.pausedLeft) ? `<button class="btn-primary" id="zenStart25">⚡ Start 25m Sprint</button>` : `<button class="btn-primary" id="zenPauseBtn">${t.end ? "⏸ Pause" : "▶ Resume"}</button>`}
        <button class="btn-soft" id="zenRainBtn">${mixerState.vols.rain > 0 ? "🔇 Mute Rain" : "🌧️ Play Rain"}</button>
        <button class="btn-soft" id="zenExitBtn">✕ Exit Zen</button>
      </div>
    `;
    if (document.getElementById("zenStart25")) {
      document.getElementById("zenStart25").onclick = () => { startTimer(allSubjects()[0], 25); openZenMode(); };
    }
    if (document.getElementById("zenPauseBtn")) {
      document.getElementById("zenPauseBtn").onclick = () => {
        if (state.timer.end) { state.timer.pausedLeft = Math.max(1, (state.timer.end - Date.now()) / 1000); state.timer.end = null; }
        else { state.timer.end = Date.now() + state.timer.pausedLeft * 1000; state.timer.pausedLeft = null; }
        updateTimerPill(); openZenMode();
      };
    }
    document.getElementById("zenRainBtn").onclick = () => { setMixerChannel("rain", mixerState.vols.rain > 0 ? 0 : 60); openZenMode(); };
    document.getElementById("zenExitBtn").onclick = () => ov.classList.add("hidden");
  }

  // ---------------- Study Wrapped + Weak-Spot Report ----------------
  function getWrappedStats() {
    const subjMap = {};
    for (const s of data.sessions) subjMap[s.subject] = (subjMap[s.subject] || 0) + Number(s.minutes || 0);
    const sorted = Object.entries(subjMap).sort((a, b) => b[1] - a[1]);
    const totalMin = data.sessions.reduce((a, s) => a + Number(s.minutes || 0), 0);
    return {
      topSubject: sorted[0]?.[0] || "None yet",
      topSubjectMins: sorted[0]?.[1] || 0,
      weakestTopic: Object.entries(data.weak).sort((a, b) => b[1] - a[1])[0]?.[0] || "All clear!",
      totalHours: (totalMin / 60).toFixed(1),
      streak: computeStreak(data.sessions),
      readiness: computeReadiness(data),
      harvested: data.garden?.harvested || 0,
    };
  }

  function openWrappedModal() {
    const w = getWrappedStats();
    openModal(`
      <div class="pop-head"><h3>📊 Your Study Wrapped</h3><button class="btn-icon" id="wrClose">✕</button></div>
      <div class="hero-shell" style="min-height:auto;padding:22px;">
        <div class="hero-badge">✨ PERSONAL STUDY REPORT</div>
        <h2 style="margin-top:10px;">${w.totalHours} hrs Focused</h2>
        <div class="grid-2" style="margin-top:14px;gap:10px;">
          <div style="background:rgba(0,0,0,0.28);padding:10px;border-radius:12px;"><small>Top Subject</small><div style="font-weight:800;font-size:15px;">${esc(w.topSubject)} (${w.topSubjectMins}m)</div></div>
          <div style="background:rgba(0,0,0,0.28);padding:10px;border-radius:12px;"><small>Best Streak</small><div style="font-weight:800;font-size:15px;">${w.streak} days 🔥</div></div>
          <div style="background:rgba(0,0,0,0.28);padding:10px;border-radius:12px;"><small>Exam Readiness</small><div style="font-weight:800;font-size:15px;">${w.readiness}% 🛡️</div></div>
          <div style="background:rgba(0,0,0,0.28);padding:10px;border-radius:12px;"><small>Plants Grown</small><div style="font-weight:800;font-size:15px;">${w.harvested} 🌸</div></div>
        </div>
      </div>
      <button class="btn-primary" id="dlWrappedBtn" style="width:100%;margin-top:12px;">📥 Download Shareable Card (PNG)</button>
    `);
    document.getElementById("wrClose").onclick = closeModal;
    document.getElementById("dlWrappedBtn").onclick = () => {
      const cvs = document.createElement("canvas"); cvs.width = 900; cvs.height = 520;
      const ctx = cvs.getContext("2d"), th = THEMES[data.theme] || THEMES["Midnight Bento"];
      const gr = ctx.createLinearGradient(0, 0, 900, 520); gr.addColorStop(0, th.p); gr.addColorStop(1, "#070a14");
      ctx.fillStyle = gr; ctx.fillRect(0, 0, 900, 520);
      ctx.fillStyle = "#fff"; ctx.font = "bold 44px sans-serif"; ctx.fillText(`${APP_NAME} · Study Wrapped`, 50, 86);
      ctx.fillStyle = th.s; ctx.font = "bold 62px sans-serif"; ctx.fillText(`${w.totalHours} Hours Studied`, 50, 185);
      ctx.fillStyle = "#e2e8f0"; ctx.font = "28px sans-serif";
      ctx.fillText(`Top Subject: ${w.topSubject} (${w.topSubjectMins} min)`, 50, 270);
      ctx.fillText(`Streak: ${w.streak} days   ·   Readiness: ${w.readiness}%`, 50, 330);
      ctx.fillText(`Harvested Focus Plants: ${w.harvested}`, 50, 390);
      const a = document.createElement("a"); a.href = cvs.toDataURL("image/png"); a.download = "study_wrapped.png"; a.click();
      toast("📥 Downloaded Study Wrapped PNG!");
    };
  }

  function computeGpa() {
    if (!data.courses.length) return "0.00";
    const scale10 = data.gpaScale === 10;
    const pts10 = { "O": 10, "A+": 9.5, "A": 9, "B+": 8, "B": 7, "C": 6, "D": 5, "F": 0 };
    const pts4 = { "O": 4.0, "A+": 4.0, "A": 3.7, "B+": 3.3, "B": 3.0, "C": 2.3, "D": 1.5, "F": 0 };
    let totC = 0, totP = 0;
    for (const c of data.courses) {
      const cr = Number(c.credits || 3);
      totC += cr;
      totP += cr * ((scale10 ? pts10 : pts4)[c.grade] ?? (scale10 ? 8 : 3.0));
    }
    return totC ? (totP / totC).toFixed(2) : "0.00";
  }

  function openExamModal() {
    openModal(`
      <div class="pop-head"><h3>⏳ Add Exam Countdown</h3><button class="btn-icon" id="exClose">✕</button></div>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <input id="exSubj" class="input-dark" placeholder="Subject (e.g. DBMS)"/>
        <input id="exTitle" class="input-dark" placeholder="Exam name (e.g. Midsem / Final)"/>
        <input id="exDate" type="datetime-local" class="input-dark" value="${todayISO(7)}T09:00"/>
        <button class="btn-primary" id="exAddBtn">⏳ Add Countdown</button>
      </div>
    `);
    document.getElementById("exClose").onclick = closeModal;
    document.getElementById("exAddBtn").onclick = () => {
      const title = document.getElementById("exTitle").value.trim(), subj = document.getElementById("exSubj").value.trim() || "Exam";
      if (!title) return toast("Enter exam name.");
      data.exams.push({ id: "ex_" + Date.now(), subject: subj, title, date: document.getElementById("exDate").value || (todayISO(7) + "T09:00") });
      persist(); closeModal(); toast("⏳ Countdown added!"); render();
    };
  }

  // ---------------- Page 1: Bento Dashboard ----------------
  function drawHeroCanvas() {
    const cvs = document.getElementById("heroCanvas");
    if (!cvs || !data.prefs.fx) return;
    const ctx = cvs.getContext("2d"), dpr = window.devicePixelRatio || 1;
    cvs.width = cvs.offsetWidth * dpr; cvs.height = cvs.offsetHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const th = THEMES[data.theme] || THEMES["Midnight Bento"], mouse = { x: -999, y: -999 };
    cvs.onmousemove = (e) => { const r = cvs.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; };
    cvs.onmouseleave = () => { mouse.x = -999; mouse.y = -999; };
    const stars = Array.from({ length: 34 }, () => ({ x: Math.random() * cvs.offsetWidth, y: Math.random() * 210, r: 0.9 + Math.random() * 1.8, vx: -0.1 + Math.random() * 0.2, vy: -0.12 - Math.random() * 0.16, phase: Math.random() * 6.28 }));
    const books = Array.from({ length: 9 }, (_, i) => ({ x: Math.random() * cvs.offsetWidth, y: 26 + Math.random() * 150, vx: (0.2 + Math.random() * 0.3) * (i % 2 === 0 ? 1 : -1), vy: (Math.random() - 0.5) * 0.18, size: 15 + Math.random() * 10, angle: (Math.random() - 0.5) * 0.4, spin: (Math.random() - 0.5) * 0.005, flap: Math.random() * 6.28, color: [th.p, th.s, th.a, "#f472b6"][i % 4], open: i % 3 !== 0 }));
    let last = performance.now();
    function tick(now) {
      if (!document.body.contains(cvs)) return;
      const step = Math.min(0.05, (now - last) / 1000) * 60; last = now;
      const cw = cvs.offsetWidth, ch = cvs.offsetHeight; ctx.clearRect(0, 0, cw, ch);
      for (const s of stars) {
        s.x += s.vx * step; s.y += s.vy * step; s.phase += 0.03 * step;
        if (s.y < -10) { s.y = ch + 10; s.x = Math.random() * cw; }
        if (s.x < -10) s.x = cw + 10; if (s.x > cw + 10) s.x = -10;
        ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.4 * Math.sin(s.phase)})`; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.28); ctx.fill();
      }
      for (const b of books) {
        const dx = b.x - mouse.x, dy = b.y - mouse.y, dist = Math.hypot(dx, dy);
        if (dist < 100 && dist > 1) { b.x += (dx / dist) * 1.3 * step; b.y += (dy / dist) * 1.3 * step; }
        b.x += b.vx * step; b.y += (b.vy + Math.sin(b.flap * 0.5) * 0.12) * step; b.angle += b.spin * step; b.flap += 0.04 * step;
        if (b.x > cw + 40) b.x = -40; if (b.x < -40) b.x = cw + 40;
        if (b.y > ch - 20) { b.y = ch - 20; b.vy = -Math.abs(b.vy); } if (b.y < 20) { b.y = 20; b.vy = Math.abs(b.vy); }
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.angle);
        const s = b.size; ctx.fillStyle = b.color + "cc";
        if (b.open) {
          const w = Math.sin(b.flap) * 3.5;
          ctx.beginPath(); ctx.moveTo(0, 4); ctx.quadraticCurveTo(-s * 0.6, -s * 0.35 + w, -s, -s * 0.15 + w); ctx.lineTo(-s * 0.85, s * 0.45); ctx.quadraticCurveTo(-s * 0.45, s * 0.3, 0, s * 0.5); ctx.quadraticCurveTo(s * 0.45, s * 0.3, s * 0.85, s * 0.45); ctx.lineTo(s, -s * 0.15 - w); ctx.quadraticCurveTo(s * 0.6, -s * 0.35 - w, 0, 4); ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.88)"; ctx.beginPath(); ctx.moveTo(0, 3); ctx.quadraticCurveTo(-s * 0.5, -s * 0.25 + w, -s * 0.8, -s * 0.1 + w); ctx.lineTo(-s * 0.7, s * 0.34); ctx.quadraticCurveTo(-s * 0.35, s * 0.22, 0, s * 0.38); ctx.quadraticCurveTo(s * 0.35, s * 0.22, s * 0.7, s * 0.34); ctx.lineTo(s * 0.8, -s * 0.1 - w); ctx.quadraticCurveTo(s * 0.5, -s * 0.25 - w, 0, 3); ctx.fill();
        } else { ctx.beginPath(); ctx.roundRect(-s * 0.5, -s * 0.65, s, s * 1.3, 4); ctx.fill(); }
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
    const overdue = pending.filter((t) => t.due < today);
    const totQ = data.quizzes.reduce((a, q) => a + Number(q.total || 0), 0);
    const quizPct = totQ ? Math.round((100 * data.quizzes.reduce((a, q) => a + Number(q.score || 0), 0)) / totQ) : null;
    const streak = computeStreak(data.sessions);
    const xp = computeXP(data);
    const readiness = computeReadiness(data);

    const hr = new Date().getHours();
    const who = esc(data.user?.name || "Bestie");
    const greeting = hr < 12 ? `Rise & shine, ${who} ☀️` : hr < 17 ? `Let's cook today, ${who} 🔥` : hr < 22 ? `Evening flow, ${who} ✨` : `Night-owl energy, ${who} 🦉`;
    const topTask = pending.length ? [...pending].sort((a, b) => priorityScore(b) - priorityScore(a))[0] : null;
    const daily14 = minutesPerDay(data.sessions, 14);
    const max14 = Math.max(15, ...daily14.map((d) => d.minutes));

    const dayMap = {};
    for (const s of data.sessions) dayMap[s.date] = (dayMap[s.date] || 0) + Number(s.minutes || 0);
    const start = new Date(); start.setDate(start.getDate() - 83);
    while (start.getDay() !== 1) start.setDate(start.getDate() - 1);
    let hmCols = "";
    for (let c = 0; c < 12; c++) {
      let cells = "";
      for (let r = 0; r < 7; r++) {
        const iso = start.toISOString().slice(0, 10), mins = dayMap[iso] || 0;
        const bg = iso > today ? "var(--surface-soft)" : mins === 0 ? "var(--surface-soft)" : mins < 30 ? "color-mix(in srgb, var(--p) 35%, transparent)" : mins < 60 ? "color-mix(in srgb, var(--p) 65%, transparent)" : mins < 120 ? "var(--p)" : "var(--s)";
        cells += `<div class="hm-cell" style="background:${bg};opacity:${iso > today ? 0.35 : 1}" title="${iso}: ${mins} min"></div>`;
        start.setDate(start.getDate() + 1);
      }
      hmCols += `<div class="hm-col">${cells}</div>`;
    }

    const trophies = [
      ["🔥", "First Spark", "Log first session", totalMin >= 1],
      ["⏱️", "Hour Club", "60+ total minutes", totalMin >= 60],
      ["⚡", "Streak Master", "3-day study streak", streak >= 3],
      ["✅", "Task Crusher", "Complete 3+ tasks", done >= 3],
      ["🧠", "Quiz Whiz", "Score 80%+ on a quiz", data.quizzes.some((q) => (100 * q.score) / q.total >= 80)],
      ["📚", "Archivist", "Save a notebook", Object.keys(data.notebooks).length >= 1],
    ];

    const wOn = data.prefs.widgets || {};
    const availXp = Math.max(0, xp.total - (data.shop?.spentXp || 0));
    const wr = getWrappedStats();
    const gardenIcons = ["🌱 Seed", "🌿 Sprout", "🪴 Fern", "🌳 Young Tree", "🌸 Blossom"];
    const gIdx = Math.min(4, data.garden?.stage || 0);

    const habitStreak = (h) => {
      let c = 0, off = h.history?.[today] ? 0 : -1;
      while (h.history?.[todayISO(off)]) { c++; off--; }
      return c;
    };

    const fmtExamDiff = (isoStr) => {
      const diff = new Date(isoStr) - Date.now();
      if (isNaN(diff)) return "Date TBD";
      if (diff <= 0) return "Today / Passed";
      const d = Math.floor(diff / 86400000), h = Math.floor((diff % 86400000) / 3600000), m = Math.floor((diff % 3600000) / 60000);
      return `${d}d ${h}h ${m}m left`;
    };

    const widgetBlocks = {
      metrics: () => `
        <div class="grid-5" id="metricsTarget" style="margin-bottom:14px;">
          <div class="metric-card"><div class="metric-lbl">Total study</div><div class="metric-val">${(totalMin / 60).toFixed(1)} h</div></div>
          <div class="metric-card"><div class="metric-lbl">Today</div><div class="metric-val">${todayMin} min</div></div>
          <div class="metric-card"><div class="metric-lbl">Streak 🔥</div><div class="metric-val">${streak}d</div></div>
          <div class="metric-card"><div class="metric-lbl">Tasks done</div><div class="metric-val">${done}/${data.tasks.length}</div></div>
          <div class="metric-card" style="cursor:pointer;" id="xpShopDashBtn" title="Spend XP in Rewards Shop"><div class="metric-lbl">🪙 XP Balance</div><div class="metric-val">${availXp}</div></div>
        </div>`,
      countdown: () => `
        <div class="glass-panel" style="margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <b>⏳ Exam Countdowns & 🎓 GPA: <span style="color:var(--s)">${computeGpa()}/${data.gpaScale}</span></b>
            <div style="display:flex;gap:8px;">
              <button class="btn-soft" style="padding:5px 10px;font-size:12px;" id="openExamModalBtn">➕ Add Exam</button>
              <button class="btn-soft" style="padding:5px 10px;font-size:12px;" id="goGpaPlannerBtn">🎓 GPA & Syllabus</button>
            </div>
          </div>
          ${data.exams.length ? `<div class="countdown-grid">${data.exams.map((ex) => `
            <div class="countdown-card">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <b style="font-size:13px;">${esc(ex.subject)}</b>
                <button class="btn-icon" style="padding:0 4px;font-size:12px;" data-exdel="${ex.id}">✕</button>
              </div>
              <div style="font-size:12px;color:var(--muted);">${esc(ex.title)}</div>
              <div class="mono" style="font-size:14px;font-weight:800;color:var(--s);margin-top:2px;">${fmtExamDiff(ex.date)}</div>
            </div>`).join("")}</div>` : `<p style="font-size:12.5px;color:var(--muted);margin-top:8px;">No exams added yet — click <b>➕ Add Exam</b> to track live countdowns!</p>`}
        </div>`,
      habits: () => `
        <div class="glass-panel" style="margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <b>✅ Daily Habits & Routines</b>
            <button class="btn-soft" style="padding:4px 10px;font-size:12px;" id="addHabitBtn">➕ Habit</button>
          </div>
          <div class="habit-strip">
            ${data.habits.map((h) => {
              const on = Boolean(h.history?.[today]);
              const st = habitStreak(h);
              return `<button class="habit-chip ${on ? "done" : ""}" data-hbtog="${h.id}"><span>${on ? "✅" : "⬜"} ${esc(h.label)}</span>${st ? `<small style="opacity:0.8">🔥${st}d</small>` : ""}</button>`;
            }).join("")}
          </div>
        </div>`,
      garden: () => `
        <div class="glass-panel" style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;">
          <div>
            <b>🌱 Focus Garden & Desk Pet (${esc(data.garden?.petName || "Mochi")})</b>
            <p style="font-size:12.5px;color:var(--muted);margin-top:4px;">${data.garden?.wilted ? "🥀 Sprout wilted after early stop — finish a sprint to revive it!" : `Current Stage: <b>${gardenIcons[gIdx]}</b> (${gIdx}/4) · Harvested: <b>🌸 ×${data.garden?.harvested || 0}</b>`}</p>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            <span style="font-size:28px;">${data.garden?.wilted ? "🥀" : gardenIcons[gIdx].split(" ")[0]} 🐾</span>
            <button class="btn-soft" style="padding:6px 10px;font-size:12px;" id="renamePetBtn">✏️ Rename Pet</button>
          </div>
        </div>`,
      quests: () => `
        <div class="grid-2" style="margin-bottom:14px;margin-top:0;">
          <div class="glass-panel">
            <b>⚔️ Daily Missions</b>
            <div class="quest-row ${todayMin >= 25 ? "done" : ""}"><span>⏱️ Study 25+ min today</span><b>${todayMin >= 25 ? "✅ Done" : `${todayMin}/25m`}</b></div>
            <div class="quest-row ${done >= 1 ? "done" : ""}"><span>✅ Finish 1 task</span><b>${done >= 1 ? "✅ Done" : `${done}/1`}</b></div>
            <div class="quest-row ${data.quizzes.some((q) => q.date === today) ? "done" : ""}"><span>❓ Take 1 quiz today</span><b>${data.quizzes.some((q) => q.date === today) ? "✅ Done" : "0/1"}</b></div>
          </div>
          <div class="glass-panel">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <b>🎯 Daily Goal (${todayMin}/${data.daily_goal}m)</b>
              <input type="number" id="goalInput" min="15" max="600" step="15" value="${data.daily_goal}" class="input-dark" style="width:86px;padding:4px 8px;"/>
            </div>
            <div class="progress-bg" style="margin:12px 0;"><div class="progress-fill" style="width:${Math.min(100, (100 * todayMin) / data.daily_goal)}%"></div></div>
            <div style="font-size:12.5px;color:var(--muted);">📊 <b>14-Day Trend:</b></div>
            <div style="display:flex;align-items:flex-end;gap:5px;height:62px;margin-top:8px;">
              ${daily14.map((d) => `<div style="flex:1;height:${Math.max(8, (100 * d.minutes) / max14)}%;background:linear-gradient(180deg,var(--s),var(--p));border-radius:4px;" title="${d.iso}: ${d.minutes}m"></div>`).join("")}
            </div>
          </div>
        </div>`,
      heatmap: () => `
        <div class="glass-panel" id="heatmapTarget" style="margin-bottom:14px;">
          <b>📅 12-Week Study Consistency</b>
          <div class="hm-grid">${hmCols}</div>
        </div>`,
      wrapped: () => `
        <div class="glass-panel" id="trophyTarget" style="margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
            <b>📊 Study Wrapped & Trophies (${trophies.filter((t) => t[3]).length}/${trophies.length})</b>
            <button class="btn-primary-sm" id="wrappedOpenBtn">📥 Shareable Wrapped Card</button>
          </div>
          <div style="font-size:12.5px;color:var(--muted);margin-bottom:10px;">Top Subject: <b>${esc(wr.topSubject)}</b> · Weak Spot: <b>${esc(wr.weakestTopic)}</b> · Harvested Plants: <b>${wr.harvested} 🌸</b></div>
          <div class="badge-grid">
            ${trophies.map(([ico, name, desc, ok]) => `<div class="trophy ${ok ? "unlocked" : "locked"}"><div>${ico} <b>${name}</b></div><div style="font-size:11.5px;color:var(--muted);margin-top:3px;">${desc}</div></div>`).join("")}
          </div>
        </div>`,
    };

    const widgetsHtml = (data.prefs.widgetOrder || Object.keys(WIDGET_META))
      .filter((k) => wOn[k] !== false && widgetBlocks[k])
      .map((k) => widgetBlocks[k]())
      .join("");

    root.innerHTML = `
      <div class="bento-hero">
        <div class="hero-shell" id="heroTarget">
          <canvas id="heroCanvas" class="hero-canvas"></canvas>
          <div class="hero-hud">
            <div>
              <div class="hero-badge"><span class="live-dot"></span> ${new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} · LVL ${xp.level} ${xp.rank.toUpperCase()}</div>
              <h2>${greeting}</h2>
              <p>${todayMin} min studied today · ${pending.length} task${pending.length === 1 ? "" : "s"} pending · ${streak}-day streak.</p>
            </div>
            <div style="display:flex;gap:10px;pointer-events:auto;flex-wrap:wrap;">
              <button class="btn-primary-sm" id="qaFocus">⏱️ Start Sprint</button>
              <button class="btn-soft" style="background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.28)" id="qaTask">➕ Quick Task</button>
              <button class="btn-soft" style="background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.28)" id="qaZen">🧘 Zen Mode</button>
            </div>
          </div>
        </div>

        <div class="glass-panel" style="display:flex;flex-direction:column;justify-content:space-between;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:12px;color:var(--muted);font-weight:700;">LIVE CLOCK</span>
            <span class="clock-time" id="heroClock" style="font-size:18px;color:var(--s);">${new Date().toLocaleTimeString()}</span>
          </div>
          <div style="text-align:center;margin:8px 0;">
            <div style="font-size:12px;color:var(--muted);font-weight:700;">🛡️ EXAM READINESS</div>
            <div class="metric-val" style="font-size:42px;">${readiness}%</div>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px;">
              <span>XP Progress</span><b>${xp.inLvl}/500</b>
            </div>
            <div class="progress-bg"><div class="progress-fill" style="width:${Math.round(xp.pct * 100)}%"></div></div>
          </div>
        </div>
      </div>

      ${overdue.length ? `<div class="alert-banner">💀 <b>Heads up:</b> ${overdue.length} overdue task${overdue.length > 1 ? "s" : ""} waiting! Knock one out to keep your momentum going.</div>` : ""}

      <div class="finder-strip" id="finderStrip">
        <span style="font-size:12px;color:var(--muted);font-weight:700;">⚡ Quick Jump:</span>
        <button class="finder-chip" data-jump="notes:map">🕸️ Mind Map</button>
        <button class="finder-chip" data-jump="notes:cards">🃏 3D Flashcards</button>
        <button class="finder-chip" data-jump="notes:vault">🎯 Mistake Vault (${data.mistake_vault.length})</button>
        <button class="finder-chip" data-jump="notes:mock">📝 Mock Exam</button>
        <button class="finder-chip" data-jump="tutor:feynman">🧠 Feynman Mode</button>
        <button class="finder-chip" data-jump="timer:">🎧 Lo-Fi Mixer</button>
        <button class="finder-chip" data-jump="costudy:">👥 Co-Study</button>
        <button class="finder-chip" id="customizeHomeBtn">🧩 Customize Bento</button>
      </div>

      ${topTask ? `
      <div class="glass-panel" style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px;">
        <div>
          <div style="font-size:11.5px;color:var(--s);font-weight:800;">🎯 RECOMMENDED NEXT STEP</div>
          <div style="font-size:15px;font-weight:700;margin-top:2px;">${esc(topTask.subject)} – ${esc(topTask.title)} <span style="color:var(--muted);font-weight:500;">(due ${topTask.due})</span></div>
        </div>
        <button class="btn-primary-sm" id="launchTopBtn">▶ Launch 25m</button>
      </div>` : ""}

      ${widgetsHtml}

      <footer class="dev-credits">
        <span>Built with ✨ by</span>
        <span class="dev-badge">👑 Main Lead Dev · Abhinav</span>
        <span class="dev-badge">⚡ Co-Devs · Mrityunjay · Agrima · Aman</span>
      </footer>
    `;

    drawHeroCanvas();
    const clk = document.getElementById("heroClock");
    if (clk) {
      const tmr = setInterval(() => { if (!document.body.contains(clk)) return clearInterval(tmr); clk.textContent = new Date().toLocaleTimeString(); }, 1000);
    }
    document.getElementById("qaFocus").onclick = () => openQuickFocusModal();
    document.getElementById("qaTask").onclick = () => openQuickTaskModal();
    document.getElementById("qaZen").onclick = openZenMode;
    document.getElementById("customizeHomeBtn").onclick = openCustomizeDrawer;
    if (topTask) document.getElementById("launchTopBtn").onclick = () => { startTimer(topTask.subject, 25); state.page = "timer"; render(); };
    if (document.getElementById("goalInput")) document.getElementById("goalInput").onchange = (e) => { data.daily_goal = Math.max(15, Number(e.target.value || 120)); persist(); render(); };
    if (document.getElementById("xpShopDashBtn")) document.getElementById("xpShopDashBtn").onclick = openXpShopModal;
    if (document.getElementById("openExamModalBtn")) document.getElementById("openExamModalBtn").onclick = openExamModal;
    if (document.getElementById("goGpaPlannerBtn")) document.getElementById("goGpaPlannerBtn").onclick = () => { state.page = "planner"; render(); };
    if (document.getElementById("wrappedOpenBtn")) document.getElementById("wrappedOpenBtn").onclick = openWrappedModal;
    if (document.getElementById("renamePetBtn")) document.getElementById("renamePetBtn").onclick = () => {
      const n = prompt("Name your desk pet:", data.garden?.petName || "Mochi");
      if (n && n.trim()) { data.garden.petName = n.trim(); persist(); render(); }
    };
    if (document.getElementById("addHabitBtn")) document.getElementById("addHabitBtn").onclick = () => {
      const lbl = prompt("New daily habit (e.g. 📖 Read 10 pages):");
      if (lbl && lbl.trim()) { data.habits.push({ id: "h_" + Date.now(), label: lbl.trim(), history: {} }); persist(); render(); }
    };
    root.querySelectorAll("[data-hbtog]").forEach((b) => {
      b.onclick = () => {
        const h = data.habits.find((x) => x.id === b.dataset.hbtog); if (!h) return;
        h.history = h.history || {};
        if (h.history[today]) delete h.history[today];
        else { h.history[today] = true; floatXpPopup(`Habit Done! 🔥`); }
        persist(); render();
      };
    });
    root.querySelectorAll("[data-exdel]").forEach((b) => {
      b.onclick = () => { data.exams = data.exams.filter((x) => x.id !== b.dataset.exdel); persist(); render(); };
    });
    root.querySelectorAll("[data-jump]").forEach((b) => {
      b.onclick = () => {
        const [pg, sub] = b.dataset.jump.split(":");
        state.page = pg;
        if (pg === "notes" && sub) state.notesTab = sub;
        if (pg === "tutor" && sub) state.tutorMode = sub;
        render();
      };
    });
  }

  // ---------------- Page 2: Study Planner + Timetable + Syllabus + GPA ----------------
  function renderPlanner(root) {
    const pending = data.tasks.filter((t) => !t.done).sort((a, b) => priorityScore(b) - priorityScore(a));
    const slots = ["🌅 Morning", "☀️ Afternoon", "🌙 Evening"];
    let weekHtml = "";
    for (let i = 0; i < 7; i++) {
      const iso = todayISO(i), d = new Date(iso + "T00:00:00");
      const dueHere = pending.filter((t) => t.due === iso);
      const suggested = dueHere.length ? dueHere : (pending[i % Math.max(1, pending.length)] ? [pending[i % pending.length]] : []);
      weekHtml += `<div class="week-day"><b style="color:${i === 0 ? "var(--s)" : "var(--text)"}">${d.toLocaleDateString(undefined, { weekday: "short", day: "numeric" })}</b>${
        suggested.slice(0, 2).map((t, k) => `<div class="week-chip">${slots[k % 3]}<br/>${esc(t.subject)}: ${esc(t.title.slice(0, 14))}</div>`).join("") || `<div style="color:var(--muted);margin-top:8px">Light Review</div>`
      }</div>`;
    }

    const sylBySubj = {};
    for (const s of data.syllabus) {
      if (!sylBySubj[s.subject]) sylBySubj[s.subject] = [];
      sylBySubj[s.subject].push(s);
    }

    root.innerHTML = `
      <h2 style="margin-bottom:12px;">🗓️ Study Planner, Syllabus & GPA</h2>
      <div class="glass-panel">
        <div class="grid-3">
          <input id="pSubj" class="input-dark" placeholder="Subject (e.g. DBMS)"/>
          <input id="pTitle" class="input-dark" placeholder="Task / topic"/>
          <input id="pDue" type="date" class="input-dark" value="${todayISO(3)}"/>
        </div>
        <div class="grid-3" style="margin-top:10px;align-items:center;">
          <input id="pHours" type="number" step="0.5" min="0.5" value="2" class="input-dark" placeholder="Est. hours"/>
          <div><label style="font-size:12px;color:var(--muted);">Difficulty: <span id="pDiffVal">3</span>/5</label><input id="pDiff" type="range" min="1" max="5" value="3"/></div>
          <button class="btn-primary" id="pAddBtn">➕ Add Task</button>
        </div>
      </div>

      <div class="glass-panel" style="margin-top:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <b>Smart Priority List</b>
          ${pending.length ? `<button class="btn-soft" id="exportIcsBtn">📅 Export Calendar (.ics)</button>` : ""}
        </div>
        ${pending.length ? pending.map((t) => `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px 0;border-bottom:1px solid var(--border);">
            <span>${priorityLabel(t)} · <b>${esc(t.subject)}</b> – ${esc(t.title)} <span style="color:var(--muted)">(Due ${t.due} · ${t.hours}h)</span></span>
            <div style="display:flex;gap:6px;">
              <button class="btn-soft" data-pfoc="${esc(t.subject)}">▶</button>
              <button class="btn-soft" data-pdone="${t.id}">✅</button>
              <button class="btn-soft" data-pdel="${t.id}">🗑️</button>
            </div>
          </div>`).join("") : `<p style="color:var(--muted);font-size:13px;">All caught up! Add a task above.</p>`}
      </div>

      <div class="glass-panel" style="margin-top:14px;">
        <b>📅 Smart 7-Day Study Timetable</b>
        <div class="week-grid">${weekHtml}</div>
      </div>

      <div class="grid-2" style="margin-top:14px;">
        <div class="glass-panel">
          <b>📚 Syllabus Progress Tracker</b>
          <div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap;">
            <input id="sylSubj" class="input-dark" style="flex:1;min-width:100px;" placeholder="Subject"/>
            <input id="sylTop" class="input-dark" style="flex:2;min-width:130px;" placeholder="Chapter / Unit name"/>
            <button class="btn-primary-sm" id="sylAddBtn">➕</button>
          </div>
          ${Object.entries(sylBySubj).map(([sub, items]) => {
            const pct = Math.round((100 * items.filter((i) => i.done).length) / items.length);
            return `<div style="margin-top:12px;">
              <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;"><b>${esc(sub)}</b><span>${pct}% Mastered</span></div>
              <div class="progress-bg" style="margin-bottom:6px;"><div class="progress-fill" style="width:${pct}%"></div></div>
              ${items.map((it) => `<div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;padding:3px 0;"><label style="cursor:pointer;"><input type="checkbox" data-syltog="${it.id}" ${it.done ? "checked" : ""}/> <span style="${it.done ? "text-decoration:line-through;opacity:0.6" : ""}">${esc(it.topic)}</span></label><button class="btn-icon" style="font-size:12px;" data-syldel="${it.id}">✕</button></div>`).join("")}
            </div>`;
          }).join("") || `<p style="font-size:12.5px;color:var(--muted);margin-top:10px;">Add chapters to track your % syllabus mastery.</p>`}
        </div>

        <div class="glass-panel">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <b>🎓 GPA Calculator · <span style="color:var(--s)">${computeGpa()}/${data.gpaScale}</span></b>
            <button class="btn-soft" style="padding:4px 9px;font-size:11.5px;" id="toggleScaleBtn">${data.gpaScale}-pt Scale</button>
          </div>
          <div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap;">
            <input id="gpaSubj" class="input-dark" style="flex:2;min-width:110px;" placeholder="Course"/>
            <input id="gpaCr" type="number" min="1" max="10" value="4" class="input-dark" style="width:68px;" title="Credits"/>
            <select id="gpaGr" class="input-dark" style="width:76px;"><option>O</option><option>A+</option><option selected>A</option><option>B+</option><option>B</option><option>C</option><option>D</option></select>
            <button class="btn-primary-sm" id="gpaAddBtn">➕</button>
          </div>
          <div style="margin-top:10px;">
            ${data.courses.map((c) => `<div class="quest-row"><span><b>${esc(c.name)}</b> (${c.credits} cr)</span><span><b style="color:var(--s)">${esc(c.grade)}</b> <button class="btn-icon" style="font-size:12px;" data-gpdel="${c.id}">✕</button></span></div>`).join("") || `<p style="font-size:12.5px;color:var(--muted);">Add your semester courses to track GPA.</p>`}
          </div>
        </div>
      </div>
    `;

    document.getElementById("pDiff").oninput = (e) => { document.getElementById("pDiffVal").textContent = e.target.value; };
    document.getElementById("pAddBtn").onclick = () => {
      const title = document.getElementById("pTitle").value.trim(); if (!title) return toast("Enter a task name.");
      data.tasks.push({ id: "t_" + Date.now(), subject: document.getElementById("pSubj").value.trim() || "General", title, due: document.getElementById("pDue").value || todayISO(3), hours: Number(document.getElementById("pHours").value || 2), difficulty: Number(document.getElementById("pDiff").value || 3), done: false });
      persist(); toast("Task added!"); render();
    };
    root.querySelectorAll("[data-pfoc]").forEach((b) => { b.onclick = () => { startTimer(b.dataset.pfoc, 25); state.page = "timer"; render(); }; });
    root.querySelectorAll("[data-pdone]").forEach((b) => {
      b.onclick = () => {
        const t = data.tasks.find((x) => x.id === b.dataset.pdone); if (t) t.done = true; persist();
        floatXpPopup("+50 XP ✅");
        const [em, ti, su] = pickQuip(WIN_QUIPS); showVibePopup(em, ti, `${t ? t.title : "Task"} done! +50 XP — ${su}`, "win");
        playBellChime(); fireConfetti(); notifyUser("Task Completed! 💅", `${t?.title || "Task"} (+50 XP)`); render();
      };
    });
    root.querySelectorAll("[data-pdel]").forEach((b) => {
      b.onclick = () => {
        const t = data.tasks.find((x) => x.id === b.dataset.pdel);
        data.tasks = data.tasks.filter((x) => x.id !== b.dataset.pdel); persist();
        if (t && !t.done) { const [em, ti, su] = pickQuip(FLOP_QUIPS); showVibePopup(em, ti, `Skipped "${t.title}" — ${su}`, "flop"); }
        render();
      };
    });
    document.getElementById("sylAddBtn").onclick = () => {
      const topic = document.getElementById("sylTop").value.trim(); if (!topic) return toast("Enter chapter name.");
      data.syllabus.push({ id: "sy_" + Date.now(), subject: document.getElementById("sylSubj").value.trim() || "General", topic, done: false });
      persist(); render();
    };
    root.querySelectorAll("[data-syltog]").forEach((c) => {
      c.onchange = () => { const it = data.syllabus.find((x) => x.id === c.dataset.syltog); if (it) it.done = c.checked; persist(); render(); };
    });
    root.querySelectorAll("[data-syldel]").forEach((b) => {
      b.onclick = () => { data.syllabus = data.syllabus.filter((x) => x.id !== b.dataset.syldel); persist(); render(); };
    });
    document.getElementById("toggleScaleBtn").onclick = () => { data.gpaScale = data.gpaScale === 10 ? 4 : 10; persist(); render(); };
    document.getElementById("gpaAddBtn").onclick = () => {
      const name = document.getElementById("gpaSubj").value.trim(); if (!name) return toast("Enter course name.");
      data.courses.push({ id: "c_" + Date.now(), name, credits: Number(document.getElementById("gpaCr").value || 4), grade: document.getElementById("gpaGr").value });
      persist(); render();
    };
    root.querySelectorAll("[data-gpdel]").forEach((b) => {
      b.onclick = () => { data.courses = data.courses.filter((x) => x.id !== b.dataset.gpdel); persist(); render(); };
    });
    if (document.getElementById("exportIcsBtn")) {
      document.getElementById("exportIcsBtn").onclick = () => {
        const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Astrivo//EN"];
        for (const t of pending) { const d = t.due.replace(/-/g, ""); lines.push("BEGIN:VEVENT", `UID:${t.id}@astrivo`, `DTSTART:${d}T180000`, `DTEND:${d}T190000`, `SUMMARY:[${t.subject}] ${t.title}`, "END:VEVENT"); }
        lines.push("END:VCALENDAR");
        const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" })); a.download = "astrivo_roadmap.ics"; a.click(); toast("Exported calendar (.ics)!");
      };
    }
  }

  // ---------------- Page 3: Focus Studio + Multi-Channel Lo-Fi Mixer ----------------
  function renderTimer(root) {
    const subs = allSubjects(), t = state.timer;
    const rem = t.end ? Math.max(0, (t.end - Date.now()) / 1000) : (t.pausedLeft || 0);
    const pct = t.total ? Math.min(100, Math.max(0, (1 - rem / t.total) * 100)) : 0;
    const m = String(Math.floor(rem / 60)).padStart(2, "0"), s = String(Math.floor(rem % 60)).padStart(2, "0");

    root.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px;">
        <h2>⏱️ Deep Focus Studio</h2>
        <button class="pill-accent" id="zenModeBtn">🧘 Enter Fullscreen Zen Mode</button>
      </div>
      <div class="glass-panel">
        <div class="grid-3">
          <select id="tSubj" class="input-dark">${subs.map((x) => `<option ${x === t.subject ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>
          <input id="tMins" type="number" min="1" max="120" value="25" class="input-dark"/>
          <button class="btn-primary" id="tStartCustom">▶ Start Custom</button>
        </div>
        <div class="grid-4" style="margin-top:12px;">
          <button class="btn-soft" id="pre25">⚡ 25m Sprint</button>
          <button class="btn-soft" id="pre50">🔥 50m Deep Flow</button>
          <button class="btn-soft" id="pre90">🧠 90m Marathon</button>
          <button class="btn-soft" id="preBrk">☕ Chill Break (5m)</button>
        </div>

        <div class="ring-wrap" id="timerRingTarget">
          <div class="ring-outer" id="ringOuter" style="background:conic-gradient(${t.end ? (t.isBreak ? "var(--s)" : "var(--p)") : "#f59e0b"} ${pct}%, var(--surface-soft) 0)">
            <div class="ring-inner">
              <div class="ring-time" id="ringTime">${m}:${s}</div>
              <div class="ring-sub">${t.end ? (t.isBreak ? "☕ Chill Break" : `Flowing · ${esc(t.subject)}`) : t.pausedLeft ? "⏸️ Paused" : "Ready when you are"}</div>
            </div>
          </div>
        </div>

        <div style="display:flex;justify-content:center;gap:10px;">
          ${t.end || t.pausedLeft ? `<button class="btn-soft" id="tPause">${t.end ? "⏸ Pause" : "▶ Resume"}</button><button class="btn-soft" id="tStop">⏹ Stop</button>` : ""}
          ${(t.end || t.pausedLeft) && !t.isBreak ? `<button class="btn-primary-sm" id="tLogEarly">✓ Log Elapsed</button>` : ""}
        </div>
        ${state.timerMsg ? `<p style="text-align:center;color:#10b981;margin-top:10px;font-weight:700;">${esc(state.timerMsg)}</p>` : ""}
      </div>

      <div class="glass-panel" id="audioStudioTarget" style="margin-top:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <b>🎧 Multi-Channel Ambient Mixer</b>
            <div class="eq-bars ${isMixerActive() ? "playing" : ""}">${Array(5).fill('<div class="eq-bar"></div>').join("")}</div>
          </div>
          <div style="display:flex;gap:8px;">
            <button class="btn-soft" id="sndMuteAll">🔇 Mute All</button>
            <button class="btn-soft" id="sndBell">🔔 Test Bell</button>
          </div>
        </div>
        <div class="mixer-grid">
          ${[["rain", "🌧️ Soft Rain"], ["cafe", "☕ Café Murmur"], ["fire", "🔥 Fireplace"], ["brown", "🌊 Brown Noise"]].map(([k, lbl]) => `
            <div class="mixer-ch">
              <div style="display:flex;justify-content:space-between;margin-bottom:6px;"><b>${lbl}</b><span class="mono" id="mxv_${k}">${mixerState.vols[k]}%</span></div>
              <input type="range" min="0" max="100" value="${mixerState.vols[k]}" data-mx="${k}" style="width:100%;"/>
            </div>`).join("")}
        </div>
      </div>

      <div class="grid-2">
        <div class="glass-panel">
          <b>🧘 60s Box Breathing Reset</b>
          <div style="display:flex;align-items:center;gap:18px;margin-top:12px;">
            <div id="breathOrb" style="width:54px;height:54px;border-radius:50%;background:radial-gradient(circle,var(--s),var(--p));box-shadow:0 0 24px var(--s);transition:transform 3.8s ease-in-out;"></div>
            <div><div id="breathTxt" style="font-weight:700;">Box Breathing (4-4-4)</div><button class="btn-soft" id="breathBtn" style="margin-top:8px;">Start 60s Reset</button></div>
          </div>
        </div>
        <div class="glass-panel">
          <b>📝 Log Past Study Session</b>
          <div style="display:flex;gap:8px;margin-top:10px;">
            <input id="manSubj" class="input-dark" value="${esc(subs[0])}" placeholder="Subject"/>
            <input id="manMin" type="number" class="input-dark" value="30" min="5" max="300" style="width:90px;"/>
            <button class="btn-primary-sm" id="manLogBtn">Log</button>
          </div>
        </div>
      </div>
    `;

    const subj = () => document.getElementById("tSubj").value;
    document.getElementById("zenModeBtn").onclick = openZenMode;
    document.getElementById("tStartCustom").onclick = () => { startTimer(subj(), document.getElementById("tMins").value); render(); };
    document.getElementById("pre25").onclick = () => { startTimer(subj(), 25); render(); };
    document.getElementById("pre50").onclick = () => { startTimer(subj(), 50); render(); };
    document.getElementById("pre90").onclick = () => { startTimer(subj(), 90); render(); };
    document.getElementById("preBrk").onclick = () => { startTimer(subj(), 5, true); render(); };

    if (document.getElementById("tPause")) {
      document.getElementById("tPause").onclick = () => { if (t.end) { t.pausedLeft = Math.max(1, (t.end - Date.now()) / 1000); t.end = null; } else { t.end = Date.now() + t.pausedLeft * 1000; t.pausedLeft = null; } render(); };
      document.getElementById("tStop").onclick = () => {
        if (!t.isBreak) { data.garden.wilted = true; persist(); }
        t.end = null; t.pausedLeft = null; const [em, ti, su] = pickQuip(FLOP_QUIPS); showVibePopup(em, ti, `${su} (Plant wilted 🌱)`, "flop"); render();
      };
    }
    if (document.getElementById("tLogEarly")) document.getElementById("tLogEarly").onclick = () => completeTimer(Math.max(1, Math.round((t.total - rem) / 60)));

    document.getElementById("sndBell").onclick = playBellChime;
    document.getElementById("sndMuteAll").onclick = () => {
      ["rain", "cafe", "fire", "brown"].forEach((k) => setMixerChannel(k, 0));
      render();
    };
    root.querySelectorAll("[data-mx]").forEach((sl) => {
      sl.oninput = () => {
        setMixerChannel(sl.dataset.mx, sl.value);
        const l = document.getElementById("mxv_" + sl.dataset.mx);
        if (l) l.textContent = sl.value + "%";
      };
    });

    let bTimer = null;
    document.getElementById("breathBtn").onclick = () => {
      const orb = document.getElementById("breathOrb"), txt = document.getElementById("breathTxt"), btn = document.getElementById("breathBtn");
      if (bTimer) { clearInterval(bTimer); bTimer = null; orb.style.transform = "scale(1)"; txt.textContent = "Box Breathing (4-4-4)"; btn.textContent = "Start 60s Reset"; return; }
      let step = 0; const steps = [["Inhale slowly… (4s)", 1.55], ["Hold steady… (4s)", 1.55], ["Exhale gently… (4s)", 0.9], ["Rest empty… (4s)", 0.9]]; btn.textContent = "Stop";
      const run = () => { const [tStr, sc] = steps[step % 4]; txt.textContent = tStr; orb.style.transform = `scale(${sc})`; if (++step >= 16) { clearInterval(bTimer); bTimer = null; txt.textContent = "Reset complete!"; orb.style.transform = "scale(1)"; btn.textContent = "Start 60s Reset"; } };
      run(); bTimer = setInterval(run, 4000);
    };
    document.getElementById("manLogBtn").onclick = () => {
      const mins = Math.max(1, Number(document.getElementById("manMin").value || 30)), s = document.getElementById("manSubj").value.trim() || "General";
      data.sessions.push({ date: todayISO(0), subject: s, minutes: mins }); persist(); toast(`Logged ${mins}m for ${s}!`); render();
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
    state.quiz.forEach((q, i) => { if (answers[i] !== q.answer && !existing.has(q.question)) { data.mistake_vault.push({ question: q.question, options: q.options, answer: q.answer, source: q.source, streak: 0 }); existing.add(q.question); added++; } });
    persist(); state.quizDone = true; state.quizDeadline = null;
    if (added) toast(`🎯 ${added} missed question(s) added to Mistake Vault!`);
    if (score / Math.max(1, state.quiz.length) >= 0.6) { const [em, ti] = pickQuip(WIN_QUIPS); showVibePopup(em, ti, `Scored ${score}/${state.quiz.length}!`, "win"); fireConfetti(); }
    else { const [em, ti, su] = pickQuip(FLOP_QUIPS); showVibePopup(em, ti, `Scored ${score}/${state.quiz.length} — hit Mistake Vault! ${su}`, "flop"); }
    render();
  }

  function gradeMockExam() {
    if (!state.mockQuiz) return;
    const answers = state.mockQuiz.map((_, i) => state.mockAnswers[i] || null);
    const score = state.mockQuiz.filter((q, i) => answers[i] === q.answer).length;
    data.quizzes.push({ date: todayISO(0), score, total: state.mockQuiz.length });
    const existing = new Set(data.mistake_vault.map((x) => x.question));
    state.mockQuiz.forEach((q, i) => { if (answers[i] !== q.answer && !existing.has(q.question)) { data.mistake_vault.push({ question: q.question, options: q.options, answer: q.answer, source: q.source, streak: 0 }); existing.add(q.question); } });
    persist(); state.mockDone = true; state.mockDeadline = null; render();
  }

  function drawConceptMapCanvas(terms) {
    const cvs = document.getElementById("conceptCanvas"); if (!cvs) return;
    const ctx = cvs.getContext("2d"), dpr = window.devicePixelRatio || 1;
    cvs.width = cvs.offsetWidth * dpr; cvs.height = 330 * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = cvs.offsetWidth, H = 330, th = THEMES[data.theme] || THEMES["Midnight Bento"];
    const nodes = [{ label: "CORE NOTES", x: W / 2, y: H / 2, vx: 0, vy: 0, r: 28, core: true }];
    terms.slice(0, 10).forEach((t, i) => { const a = (i / Math.max(1, Math.min(10, terms.length))) * 6.28; nodes.push({ label: t, x: W / 2 + Math.cos(a) * (95 + (i % 2) * 35), y: H / 2 + Math.sin(a) * (95 + (i % 2) * 35), vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4, r: 18, core: false }); });
    let drag = null;
    cvs.onmousedown = (e) => { const r = cvs.getBoundingClientRect(); drag = nodes.find((n) => Math.hypot(n.x - (e.clientX - r.left), n.y - (e.clientY - r.top)) < n.r + 12) || null; };
    window.onmousemove = (e) => { if (!drag) return; const r = cvs.getBoundingClientRect(); drag.x = Math.max(30, Math.min(W - 30, e.clientX - r.left)); drag.y = Math.max(30, Math.min(H - 30, e.clientY - r.top)); };
    window.onmouseup = () => { drag = null; };
    function loop() {
      if (!document.body.contains(cvs)) return;
      ctx.clearRect(0, 0, W, H);
      for (let i = 1; i < nodes.length; i++) {
        const n = nodes[i]; if (n !== drag) { n.x += n.vx; n.y += n.vy; if (n.x < 45 || n.x > W - 45) n.vx *= -1; if (n.y < 36 || n.y > H - 30) n.vy *= -1; }
        ctx.strokeStyle = th.s + "55"; ctx.beginPath(); ctx.moveTo(nodes[0].x, nodes[0].y); ctx.lineTo(n.x, n.y); ctx.stroke();
      }
      for (const n of nodes) {
        ctx.save(); ctx.shadowColor = n.core ? th.s : th.p; ctx.shadowBlur = 16; ctx.fillStyle = n.core ? th.p : "#1e293b"; ctx.strokeStyle = n.core ? "#fff" : th.s; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, 6.28); ctx.fill(); ctx.stroke(); ctx.restore();
        ctx.fillStyle = "#f8fafc"; ctx.font = "600 12px sans-serif"; ctx.textAlign = "center"; ctx.fillText(n.label, n.x, n.y + n.r + 14);
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  // ---------------- Multi-Format Smart File Reader (PDF / Word / Image / Text + AI / OCR) ----------------
  const _extCache = {};
  function loadExtScript(src) {
    if (_extCache[src]) return _extCache[src];
    _extCache[src] = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src; s.async = true;
      s.onload = () => resolve();
      s.onerror = () => { delete _extCache[src]; reject(new Error("Failed to load reader library: " + src)); };
      document.head.appendChild(s);
    });
    return _extCache[src];
  }

  function cleanExtractedText(raw) {
    return String(raw || "")
      .replace(/\r\n?/g, "\n")
      .replace(/([a-zA-Z])-\n([a-zA-Z])/g, "$1$2")
      .split("\n")
      .filter((ln) => !/^\s*(?:page\s+\d+(?:\s+of\s+\d+)?|\d{1,4})\s*$/i.test(ln))
      .reduce((acc, ln) => {
        const t = ln.trim();
        if (!t) { acc.push(""); return acc; }
        const prev = acc[acc.length - 1];
        const isList = /^(?:[•\-\*]|\d+[\.\)]|[A-Z][A-Za-z0-9\s]{1,34}:)/.test(t);
        if (prev && !isList && !/[.!?:\)]$/.test(prev)) acc[acc.length - 1] = prev + " " + t;
        else acc.push(t);
        return acc;
      }, [])
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  async function tryAiCall(payload) {
    const order = payload.imageBase64
      ? (state.apiKeys.claude && !state.apiKeys.gemini ? ["claude", "gemini"] : ["gemini", "claude"])
      : [state.aiProvider !== "offline" ? state.aiProvider : "gemini", "groq", "claude"];
    for (const prov of [...new Set(order)]) {
      try {
        const r = await fetch("/api/ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, provider: prov, apiKey: state.apiKeys[prov] || "" }),
        });
        const out = await r.json();
        if (r.ok && out.text) return out.text.trim();
      } catch {}
    }
    return null;
  }

  async function polishWithAiIfAvailable(rawText, setStatus) {
    const cleaned = cleanExtractedText(rawText);
    if (!cleaned || cleaned.length < 30) return cleaned;
    setStatus("🧠 Structuring study notes…");
    const aiText = await tryAiCall({
      prompt: `Clean and organize these study notes cleanly for flashcards, summaries, and quizzes. Fix any OCR/PDF errors, keep all facts and formulas, and write clear "Term: definition" or "X is Y" lines:\n\n${cleaned.slice(0, 12000)}`,
      systemOverride: "You clean raw document/OCR text into accurate, structured student notes without adding fluff.",
    });
    return aiText || cleaned;
  }

  function compressDataUrl(dataUrl, maxDim = 1800) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const cvs = document.createElement("canvas");
        cvs.width = Math.max(1, Math.round(img.width * scale));
        cvs.height = Math.max(1, Math.round(img.height * scale));
        const ctx = cvs.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, cvs.width, cvs.height);
        ctx.drawImage(img, 0, 0, cvs.width, cvs.height);
        resolve(cvs.toDataURL("image/jpeg", 0.88).split(",")[1]);
      };
      img.onerror = () => resolve(dataUrl.split(",")[1] || "");
      img.src = dataUrl;
    });
  }

  async function ocrOffline(source, setStatus) {
    setStatus("🔎 Loading offline OCR engine…");
    await loadExtScript("https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js");
    const res = await window.Tesseract.recognize(source, "eng", {
      logger: (m) => {
        if (m.status === "recognizing text") setStatus(`🔎 Reading text (OCR ${Math.round((m.progress || 0) * 100)}%)…`);
      },
    });
    return res?.data?.text || "";
  }

  async function readImageSmart(fileOrDataUrl, setStatus) {
    const dataUrl = typeof fileOrDataUrl === "string"
      ? fileOrDataUrl
      : await new Promise((res) => { const rd = new FileReader(); rd.onload = () => res(rd.result); rd.readAsDataURL(fileOrDataUrl); });
    setStatus("🤖 Reading image with AI Vision…");
    const b64 = await compressDataUrl(dataUrl);
    const aiText = await tryAiCall({ imageBase64: b64, imageMime: "image/jpeg" });
    if (aiText) return aiText;
    return await ocrOffline(dataUrl, setStatus);
  }

  async function extractPdfSmart(file, setStatus) {
    setStatus("📕 Loading PDF reader…");
    await loadExtScript("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js");
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

    const buf = await file.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
    const total = Math.min(pdf.numPages, 35);
    const pageTexts = [];
    let scannedPages = 0;

    for (let p = 1; p <= total; p++) {
      setStatus(`📕 Reading PDF page ${p}/${total}…`);
      const page = await pdf.getPage(p);
      const tc = await page.getTextContent();
      const lines = {};
      for (const item of tc.items || []) {
        const y = Math.round((item.transform?.[5] || 0) / 4) * 4;
        if (!lines[y]) lines[y] = [];
        lines[y].push({ x: item.transform?.[4] || 0, str: item.str || "" });
      }
      const txt = Object.keys(lines)
        .sort((a, b) => Number(b) - Number(a))
        .map((y) => lines[y].sort((a, b) => a.x - b.x).map((i) => i.str).join(" ").replace(/\s+/g, " ").trim())
        .filter(Boolean)
        .join("\n");

      if (txt.replace(/\s+/g, "").length >= 25) {
        pageTexts.push(txt);
      } else {
        scannedPages++;
        if (scannedPages <= 8) {
          setStatus(`🖼️ Scanning image page ${p}/${total}…`);
          const vp = page.getViewport({ scale: 2.0 });
          const cvs = document.createElement("canvas");
          cvs.width = vp.width; cvs.height = vp.height;
          await page.render({ canvasContext: cvs.getContext("2d"), viewport: vp }).promise;
          const imgTxt = await readImageSmart(cvs.toDataURL("image/jpeg", 0.9), setStatus);
          if (imgTxt.trim()) pageTexts.push(imgTxt.trim());
        }
      }
    }

    let combined = pageTexts.join("\n\n");
    if (!combined.trim() && file.size <= 3.5 * 1024 * 1024) {
      setStatus("🤖 Sending PDF directly to AI…");
      const b64 = await new Promise((res) => { const rd = new FileReader(); rd.onload = () => res(rd.result.split(",")[1]); rd.readAsDataURL(file); });
      const aiPdf = await tryAiCall({ imageBase64: b64, imageMime: "application/pdf" });
      if (aiPdf) combined = aiPdf;
    }
    return await polishWithAiIfAvailable(combined, setStatus);
  }

  async function extractAnyFile(file, setStatus) {
    const name = file.name.toLowerCase();
    const type = (file.type || "").toLowerCase();

    if (type.startsWith("image/") || /\.(png|jpe?g|webp|bmp|gif|tiff?)$/.test(name)) {
      return cleanExtractedText(await readImageSmart(file, setStatus));
    }
    if (type === "application/pdf" || /\.pdf$/.test(name)) {
      return await extractPdfSmart(file, setStatus);
    }
    if (/\.docx$/.test(name) || type.includes("wordprocessingml")) {
      setStatus("📘 Reading Word (.docx) document…");
      await loadExtScript("https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.8.0/mammoth.browser.min.js");
      const res = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
      return await polishWithAiIfAvailable(res.value || "", setStatus);
    }
    if (/\.doc$/.test(name) || type === "application/msword") {
      setStatus("📘 Extracting legacy Word (.doc) text…");
      const raw = new TextDecoder("utf-8", { fatal: false }).decode(await file.arrayBuffer());
      const runs = raw.match(/[A-Za-z0-9][A-Za-z0-9 ,.;:()'"\-/\n]{12,}/g) || [];
      return await polishWithAiIfAvailable(runs.join("\n"), setStatus);
    }
    if (/\.rtf$/.test(name)) {
      const rtf = await file.text();
      const plain = rtf.replace(/\\par[d]?/g, "\n").replace(/\{\*?\\[^}]+\}|\\[a-z]+\d*\s?|[{}]/g, "");
      return await polishWithAiIfAvailable(plain, setStatus);
    }
    if (/\.html?$/.test(name)) {
      const doc = new DOMParser().parseFromString(await file.text(), "text/html");
      return cleanExtractedText(doc.body?.innerText || doc.body?.textContent || "");
    }
    setStatus("📄 Reading text file…");
    return cleanExtractedText(await file.text());
  }

  // ---------------- Page 4: Smart Notes Studio ----------------
  function renderNotes(root) {
    const nbNames = ["(Unsaved scratchpad)", ...Object.keys(data.notebooks).sort()];
    const tools = [
      ["summary", "📌", "Summary"], ["map", "🕸️", "Concept Map"], ["cards", "🃏", "3D Flashcards"],
      ["quiz", "❓", "Smart Quiz"], ["vault", "🎯", `Mistake Vault (${data.mistake_vault.length})`], ["mock", "📝", "Mock Exam"],
    ];
    const notes = state.notesText, words = notes.trim() ? notes.trim().split(/\s+/).length : 0;

    let bodyHtml = "";
    if (state.notesTab === "vault") {
      bodyHtml = `<div class="glass-panel" style="border-color:var(--s);"><b>🎯 Mistake Vault</b><p style="font-size:12.5px;color:var(--muted);margin:4px 0 12px;">Answer each missed question right <b>2 times in a row</b> to master & clear it.</p>${
        data.mistake_vault.length ? data.mistake_vault.map((item, idx) => `<div class="glass-panel" style="margin-top:10px;"><div><b>Q${idx + 1}.</b> ${esc(item.question)} <span style="color:var(--s)">(Streak: ${item.streak}/2)</span></div><div style="display:flex;flex-wrap:wrap;gap:12px;margin:10px 0;">${item.options.map((opt) => `<label style="cursor:pointer;"><input type="radio" name="mv_${idx}" value="${esc(opt)}"/> ${esc(opt)}</label>`).join("")}</div><button class="btn-primary-sm" data-mvchk="${idx}">Check Answer</button></div>`).join("") : `<p style="color:#10b981;font-weight:700;">🎉 Mistake Vault is completely clear!</p>`
      }</div>`;
    } else if (state.notesTab === "mock") {
      bodyHtml = `<div class="glass-panel"><b>📝 Multi-Notebook Mock Exam</b><div style="display:flex;gap:10px;margin:10px 0;flex-wrap:wrap;align-items:center;"><select id="mockTime" class="input-dark" style="width:160px;"><option value="0">Untimed</option><option value="5">5 Minutes</option><option value="10">10 Minutes</option><option value="15">15 Minutes</option></select><button class="btn-primary" id="startMockBtn">🚀 Start 10-Question Exam</button><span id="mockTimerBox" class="mono" style="font-weight:700;color:#f59e0b;"></span></div>${
        state.mockQuiz ? state.mockQuiz.map((q, i) => `<div style="padding:10px 0;border-bottom:1px solid var(--border);"><div><b>Exam Q${i + 1}.</b> ${esc(q.question)}</div><div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:6px;">${q.options.map((o) => `<label><input type="radio" name="mq_${i}" value="${esc(o)}" ${state.mockAnswers[i] === o ? "checked" : ""} ${state.mockDone ? "disabled" : ""}/> ${esc(o)}</label>`).join("")}</div></div>`).join("") + (!state.mockDone ? `<button class="btn-primary" id="submitMockBtn" style="margin-top:12px;">Finish & Grade</button>` : `<p style="color:#10b981;font-weight:700;margin-top:10px;">Score: ${state.mockQuiz.filter((q, i) => state.mockAnswers[i] === q.answer).length}/${state.mockQuiz.length}</p>`) : `<p style="color:var(--muted);font-size:13px;">Combines your active notes and saved Subject Notebooks.</p>`
      }</div>`;
    } else if (words < 30) {
      bodyHtml = `<div class="glass-panel"><p style="color:var(--muted);">Add ~30 words above (or click <b>Use Sample OS Notes</b>) to unlock Summary, Concept Map, 3D Flashcards, and Smart Quiz.</p></div>`;
    } else if (state.notesTab === "summary") {
      const sents = summarizeText(notes, 4), kws = extractKeywords(notes, 12);
      bodyHtml = `<div class="glass-panel"><div class="grid-3" style="margin-bottom:12px;"><div class="metric-card"><div class="metric-lbl">Words</div><div class="metric-val">${words}</div></div><div class="metric-card"><div class="metric-lbl">Key Terms</div><div class="metric-val">${kws.length}</div></div><div class="metric-card"><div class="metric-lbl">Read Time</div><div class="metric-val">${Math.max(1, Math.round(words / 200))} min</div></div></div><b>📌 Summary</b><ul style="margin:8px 0 12px 18px;line-height:1.6;">${sents.map((s) => `<li>${esc(s)}</li>`).join("")}</ul><b>🔑 Keywords</b><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">${kws.map((k) => `<span class="pill-btn">${esc(k)}</span>`).join("")}</div></div>`;
    } else if (state.notesTab === "map") {
      bodyHtml = `<div class="glass-panel"><b>🕸️ Interactive Concept Map (Drag nodes around!)</b><canvas id="conceptCanvas" style="width:100%;height:330px;display:block;margin-top:8px;cursor:grab;background:#070b19;border-radius:14px;"></canvas></div>`;
    } else if (state.notesTab === "cards") {
      const allCards = makeFlashcards(notes);
      const cards = state.fcDueOnly ? allCards.filter((c) => !data.cards[cardId(c)] || data.cards[cardId(c)].due <= todayISO(0)) : allCards;
      if (!cards.length) { bodyHtml = `<div class="glass-panel"><p>No cards found (or all reviewed today!). Try "X is Y" sentences.</p></div>`; }
      else {
        state.fcIdx = Math.min(state.fcIdx, cards.length - 1);
        const card = cards[state.fcIdx], box = data.cards[cardId(card)]?.box || 0;
        bodyHtml = `
          <div class="glass-panel">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span style="font-size:12.5px;color:var(--muted);">Card ${state.fcIdx + 1}/${cards.length} · Leitner Box ${box}/5</span>
              <label style="font-size:12.5px;"><input type="checkbox" id="fcDueChk" ${state.fcDueOnly ? "checked" : ""}/> Due only</label>
            </div>
            <div class="fc-scene">
              <div class="fc-flipper ${state.fcFlip ? "flipped" : ""}" id="fcBox">
                <div class="fc-face"><h3>${esc(card.front)}</h3><span style="font-size:12px;color:var(--muted);margin-top:10px;">Tap card to flip 🔄</span></div>
                <div class="fc-face fc-back"><b>✅ Answer</b><p style="margin-top:8px;font-size:15px;line-height:1.5;">${esc(card.back)}</p></div>
              </div>
            </div>
            <div class="grid-3">
              <button class="btn-soft" id="fcPrev">◀ Prev</button>
              <button class="btn-primary-sm" id="fcFlipBtn">🔄 Flip 3D</button>
              <button class="btn-soft" id="fcNext">Next ▶</button>
            </div>
            ${state.fcFlip ? `<div class="grid-2" style="margin-top:10px;"><button class="btn-soft" id="fcKnow">✅ I Knew It</button><button class="btn-soft" id="fcSoon">🔁 Show Again Soon</button></div>` : ""}
          </div>`;
      }
    } else if (state.notesTab === "quiz") {
      bodyHtml = `<div class="glass-panel"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px;"><select id="qSpeed" class="input-dark" style="width:160px;"><option value="0">Untimed</option><option value="60">⏱️ 60s Speed Mode</option><option value="120">⏱️ 120s Exam Mode</option></select><button class="btn-primary" id="genQuizBtn">🎲 Generate Smart Quiz</button><span id="quizTimerBox" class="mono" style="font-weight:700;color:#f59e0b;"></span></div>${
        state.quiz ? state.quiz.map((q, i) => `<div style="padding:10px 0;border-bottom:1px solid var(--border);"><div><b>Q${i + 1}.</b> ${esc(q.question)}</div><div style="display:flex;flex-wrap:wrap;gap:14px;margin-top:7px;">${q.options.map((o) => `<label style="cursor:pointer;"><input type="radio" name="qz_${i}" value="${esc(o)}" ${state.quizAnswers[i] === o ? "checked" : ""} ${state.quizDone ? "disabled" : ""}/> ${esc(o)}</label>`).join("")}</div>${state.quizDone && state.quizAnswers[i] !== q.answer ? `<div style="color:#f43f5e;font-size:12.5px;margin-top:5px;">Answer: <b>${esc(q.answer)}</b> <button class="btn-soft" style="padding:2px 8px;font-size:11px;margin-left:6px;" data-askmiss="${i}">🤖 Ask ${TUTOR_NAME}</button></div>` : ""}</div>`).join("") + (!state.quizDone ? `<button class="btn-primary" id="submitQuizBtn" style="margin-top:12px;">Submit Answers</button>` : `<h3 style="color:#10b981;margin-top:10px;">Score: ${state.quiz.filter((q, i) => state.quizAnswers[i] === q.answer).length}/${state.quiz.length}</h3>`) : `<p style="color:var(--muted);font-size:13px;">Smart distractors built directly from your notes' domain terms.</p>`
      }</div>`;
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
            <label style="font-size:12px;color:var(--muted);font-weight:700;">📎 Upload PDF, Word, Image, or Text (All Formats · AI + OCR)</label>
            <label class="dropzone" id="noteDropZone">
              <span id="noteReadStatus" style="font-size:12.5px;color:var(--muted);font-weight:600;">Drop PDF / DOCX / Photo / TXT or click to browse…</span>
              <span class="pill-btn" style="padding:4px 10px;">Browse</span>
              <input type="file" id="noteFileUp" accept=".pdf,.doc,.docx,.txt,.md,.rtf,.csv,.tsv,.json,.html,.htm,.log,.png,.jpg,.jpeg,.webp,.bmp,.gif,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/*,text/*" style="display:none;"/>
            </label>
          </div>
          <div><label style="font-size:12px;color:var(--muted);font-weight:700;">🎬 Import YouTube Captions</label><div style="display:flex;gap:6px;margin-top:4px;"><input id="ytUrlInp" class="input-dark" placeholder="https://youtube.com/watch?v=..."/><button class="btn-soft" id="ytFetchBtn">⬇ Fetch</button></div></div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin:10px 0 6px;flex-wrap:wrap;gap:8px;">
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn-soft" id="loadSampleBtn">⚡ Sample Notes</button>
            <button class="btn-soft" id="voiceNotesBtn">🎤 Voice Notes</button>
            <button class="btn-primary-sm" id="aiPolishBtn" title="Clean up notes & generate crisp definitions for flashcards/summary">✨ AI Polish & Structure</button>
          </div>
          <span style="font-size:12px;color:var(--muted);">${words} words · ${makeFlashcards(notes).length} flashcards ready</span>
        </div>
        <textarea id="notesTextarea" rows="6" placeholder="Paste lecture notes or upload any PDF / Word / Photo / TXT above…">${esc(notes)}</textarea>
      </div>

      <div class="section-title">🚀 Study Tools</div>
      <div class="grid-6" id="studioBar" style="margin-bottom:14px;">
        ${tools.map(([k, ico, lbl]) => `<button class="studio-btn ${state.notesTab === k ? "active" : ""}" data-st="${k}"><span style="font-size:20px">${ico}</span><span>${lbl}</span></button>`).join("")}
      </div>
      ${bodyHtml}
    `;

    document.getElementById("nbSelect").onchange = (e) => { state.activeNotebook = e.target.value; if (data.notebooks[state.activeNotebook]) state.notesText = data.notebooks[state.activeNotebook]; render(); };
    document.getElementById("nbSaveBtn").onclick = () => { const name = document.getElementById("nbSaveName").value.trim(); if (!name) return toast("Enter a notebook name."); data.notebooks[name] = state.notesText; state.activeNotebook = name; persist(); toast(`Saved "${name}"!`); render(); };
    document.getElementById("loadSampleBtn").onclick = () => { state.notesText = SAMPLE_NOTES; state.quiz = null; state.fcIdx = 0; state.fcFlip = false; render(); };
    document.getElementById("notesTextarea").oninput = (e) => { state.notesText = e.target.value; };
    document.getElementById("voiceNotesBtn").onclick = () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) return toast("Voice dictation needs Chrome / Edge SpeechRecognition.");
      if (state._sr) { state._sr.stop(); state._sr = null; toast("🎤 Stopped recording."); document.getElementById("voiceNotesBtn").textContent = "🎤 Voice Notes"; return; }
      const rec = new SR(); rec.continuous = true; rec.interimResults = true; rec.lang = "en-US";
      let base = state.notesText ? state.notesText.trim() + "\n" : "";
      rec.onresult = (ev) => {
        let txt = ""; for (let i = 0; i < ev.results.length; i++) txt += ev.results[i][0].transcript;
        state.notesText = base + txt.trim();
        const ta = document.getElementById("notesTextarea"); if (ta) ta.value = state.notesText;
      };
      rec.onend = () => { state._sr = null; const vb = document.getElementById("voiceNotesBtn"); if (vb) vb.textContent = "🎤 Voice Notes"; };
      rec.start(); state._sr = rec;
      document.getElementById("voiceNotesBtn").textContent = "🛑 Stop Mic";
      toast("🎤 Listening… speak your study notes!");
    };
    document.getElementById("aiPolishBtn").onclick = async () => {
      if (!state.notesText.trim()) return toast("Add or upload notes first!");
      const btn = document.getElementById("aiPolishBtn");
      btn.disabled = true; btn.textContent = "🧠 Polishing…";
      state.notesText = await polishWithAiIfAvailable(state.notesText, (msg) => { btn.textContent = msg; });
      state.quiz = null; state.fcIdx = 0; state.fcFlip = false;
      toast(`✨ Polished! ${makeFlashcards(state.notesText).length} flashcards & summary ready.`);
      render();
    };
    document.getElementById("ytFetchBtn").onclick = async () => {
      const url = document.getElementById("ytUrlInp").value.trim(); if (!url) return toast("Paste a YouTube URL.");
      toast("Fetching captions…"); const r = await fetch(`/api/youtube?url=${encodeURIComponent(url)}`); const res = await r.json();
      if (!r.ok) return toast("❌ " + (res.error || "Failed")); state.notesText = res.transcript; state.quiz = null; toast("🎬 Imported transcript!"); render();
    };

    const handleFileUpload = async (f) => {
      if (!f) return;
      const stEl = document.getElementById("noteReadStatus");
      const setStatus = (msg) => { if (stEl) stEl.textContent = msg; };
      try {
        const text = await extractAnyFile(f, setStatus);
        if (!text || !text.trim()) {
          setStatus("⚠️ Could not find readable text in this file.");
          return toast("⚠️ No readable text found in file.");
        }
        state.notesText = text;
        state.quiz = null;
        state.fcIdx = 0;
        state.fcFlip = false;
        const wc = text.trim().split(/\s+/).length;
        const fcCount = makeFlashcards(text).length;
        toast(`✅ Read ${f.name}: ${wc} words · ${fcCount} flashcards ready!`);
        render();
      } catch (err) {
        setStatus("❌ Failed to read file");
        toast("❌ " + (err?.message || "Could not read file."));
      }
    };

    const fileInput = document.getElementById("noteFileUp");
    const dropZone = document.getElementById("noteDropZone");
    fileInput.onchange = (e) => handleFileUpload(e.target.files[0]);
    dropZone.ondragover = (e) => { e.preventDefault(); dropZone.classList.add("dragover"); };
    dropZone.ondragleave = () => dropZone.classList.remove("dragover");
    dropZone.ondrop = (e) => {
      e.preventDefault(); dropZone.classList.remove("dragover");
      if (e.dataTransfer?.files?.[0]) handleFileUpload(e.dataTransfer.files[0]);
    };
    root.querySelectorAll("[data-st]").forEach((b) => { b.onclick = () => { state.notesTab = b.dataset.st; render(); }; });
    if (state.notesTab === "map" && words >= 30) drawConceptMapCanvas(extractKeywords(notes, 10));
    if (state.notesTab === "cards") {
      if (document.getElementById("fcDueChk")) document.getElementById("fcDueChk").onchange = (e) => { state.fcDueOnly = e.target.checked; render(); };
      const toggleFlip = () => { state.fcFlip = !state.fcFlip; const el = document.getElementById("fcBox"); if (el) el.classList.toggle("flipped", state.fcFlip); setTimeout(() => render(), 240); };
      if (document.getElementById("fcBox")) document.getElementById("fcBox").onclick = toggleFlip;
      if (document.getElementById("fcFlipBtn")) document.getElementById("fcFlipBtn").onclick = toggleFlip;
      if (document.getElementById("fcPrev")) document.getElementById("fcPrev").onclick = () => { state.fcIdx = Math.max(0, state.fcIdx - 1); state.fcFlip = false; render(); };
      if (document.getElementById("fcNext")) document.getElementById("fcNext").onclick = () => { state.fcIdx++; state.fcFlip = false; render(); };
      const rate = (knew) => {
        const allC = makeFlashcards(notes), cards = state.fcDueOnly ? allC.filter((c) => !data.cards[cardId(c)] || data.cards[cardId(c)].due <= todayISO(0)) : allC;
        const cid = cardId(cards[state.fcIdx]), cur = data.cards[cid]?.box || 0, nextBox = knew ? Math.min(5, cur + 1) : 1;
        data.cards[cid] = { box: nextBox, due: todayISO([1, 2, 4, 8, 16][nextBox - 1]) }; persist(); state.fcIdx++; state.fcFlip = false; render();
      };
      if (document.getElementById("fcKnow")) document.getElementById("fcKnow").onclick = () => rate(true);
      if (document.getElementById("fcSoon")) document.getElementById("fcSoon").onclick = () => rate(false);
    }
    if (state.notesTab === "quiz") {
      if (document.getElementById("genQuizBtn")) document.getElementById("genQuizBtn").onclick = () => { state.quiz = smartMakeQuiz(notes, 5); state.quizDone = false; state.quizAnswers = {}; const sec = Number(document.getElementById("qSpeed").value || 0); state.quizDeadline = sec ? Date.now() + sec * 1000 : null; render(); };
      root.querySelectorAll('input[name^="qz_"]').forEach((i) => { i.onchange = () => { state.quizAnswers[Number(i.name.slice(3))] = i.value; }; });
      if (document.getElementById("submitQuizBtn")) document.getElementById("submitQuizBtn").onclick = gradeActiveQuiz;
      root.querySelectorAll("[data-askmiss]").forEach((b) => { b.onclick = () => { const q = state.quiz[Number(b.dataset.askmiss)]; state.pendingTutorQ = `Explain why "${q.answer}" is the correct concept in: ${q.source}`; state.page = "tutor"; render(); }; });
    }
    if (state.notesTab === "vault") {
      root.querySelectorAll("[data-mvchk]").forEach((b) => {
        b.onclick = () => {
          const i = Number(b.dataset.mvchk), sel = root.querySelector(`input[name="mv_${i}"]:checked`)?.value, item = data.mistake_vault[i];
          if (sel === item.answer) { item.streak++; if (item.streak >= 2) { data.mistake_vault.splice(i, 1); toast("🏆 Mastered & cleared!"); } else toast("✅ Right! 1 more time to clear."); }
          else { item.streak = 0; toast(`❌ Answer: ${item.answer}`); }
          persist(); render();
        };
      });
    }
    if (state.notesTab === "mock") {
      if (document.getElementById("startMockBtn")) document.getElementById("startMockBtn").onclick = () => { const combined = [notes, ...Object.values(data.notebooks)].filter(Boolean).join("\n\n"); state.mockQuiz = smartMakeQuiz(combined, 10); state.mockDone = false; state.mockAnswers = {}; const mins = Number(document.getElementById("mockTime").value || 0); state.mockDeadline = mins ? Date.now() + mins * 60000 : null; render(); };
      root.querySelectorAll('input[name^="mq_"]').forEach((i) => { i.onchange = () => { state.mockAnswers[Number(i.name.slice(3))] = i.value; }; });
      if (document.getElementById("submitMockBtn")) document.getElementById("submitMockBtn").onclick = gradeMockExam;
    }
  }

  // ---------------- Page 5: Nova AI & Feynman Tutor ----------------
  function renderTutor(root) {
    const nbChoices = [["active", "Active Smart Notes"], ["all", "All Saved Notebooks"], ...Object.keys(data.notebooks).map((k) => [`nb:${k}`, `Notebook: ${k}`])];
    state.tutorCtx = state.tutorCtx || "active"; state.tutorMode = state.tutorMode || "qa";
    root.innerHTML = `
      <h2 style="margin-bottom:10px;">🤖 Ask ${TUTOR_NAME} (AI Tutor)</h2>
      <div class="glass-panel" id="tutorConfigTarget">
        <div class="grid-3">
          <select id="tProv" class="input-dark"><option value="offline" ${state.aiProvider === "offline" ? "selected" : ""}>${TUTOR_NAME} Offline (Built-in)</option><option value="gemini" ${state.aiProvider === "gemini" ? "selected" : ""}>${TUTOR_NAME} · Gemini (Free API)</option><option value="groq" ${state.aiProvider === "groq" ? "selected" : ""}>${TUTOR_NAME} · Groq Llama 3.3</option><option value="claude" ${state.aiProvider === "claude" ? "selected" : ""}>${TUTOR_NAME} · Claude</option></select>
          <select id="tStyle" class="input-dark"><option value="qa" ${state.tutorMode === "qa" ? "selected" : ""}>💬 Q&A with ${TUTOR_NAME}</option><option value="feynman" ${state.tutorMode === "feynman" ? "selected" : ""}>🧠 Feynman Mode (Teach ${TUTOR_NAME})</option></select>
          <select id="tCtx" class="input-dark">${nbChoices.map(([v, l]) => `<option value="${esc(v)}" ${state.tutorCtx === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>
        </div>
        ${state.aiProvider !== "offline" ? `<div style="margin-top:10px;"><input id="tApiKey" type="password" class="input-dark" value="${esc(state.apiKeys[state.aiProvider] || "")}" placeholder="Paste ${state.aiProvider.toUpperCase()} API key (${state.aiProvider === "gemini" ? "Free: aistudio.google.com/apikey" : state.aiProvider === "groq" ? "Free: console.groq.com/keys" : "Anthropic key"})"/></div>` : ""}
      </div>
      <div class="glass-panel" style="margin-top:12px;">
        <div id="chatLog" style="display:flex;flex-direction:column;gap:10px;max-height:360px;overflow-y:auto;margin-bottom:12px;">
          ${(state.tutorMode === "feynman" ? state.feynmanChat : state.chat).map((m) => `<div style="padding:10px 14px;border-radius:14px;background:${m.role === "user" ? "color-mix(in srgb, var(--p) 18%, var(--surface-soft))" : "var(--surface-soft)"};border:1px solid var(--border);white-space:pre-wrap;font-size:13.5px;line-height:1.5;"><b>${m.role === "user" ? "You" : `🤖 ${TUTOR_NAME}`}:</b>\n${esc(m.content)}</div>`).join("") || `<p style="color:var(--muted);font-size:13px;">${state.tutorMode === "feynman" ? `Explain a concept in plain English — ${TUTOR_NAME} will score coverage and spot gaps!` : `Ask ${TUTOR_NAME} anything about your notes, or say 'summarize'!`}</p>`}
        </div>
        <div style="display:flex;gap:8px;"><button class="btn-soft" id="micBtn" title="Speak">🎙️</button><input id="tutorInput" class="input-dark" placeholder="${state.tutorMode === "feynman" ? `Teach ${TUTOR_NAME} a concept…` : `Ask ${TUTOR_NAME} about your notes…`}"/> <button class="btn-primary-sm" id="tutorSendBtn">Send</button></div>
      </div>
    `;
    document.getElementById("tProv").onchange = (e) => { state.aiProvider = e.target.value; render(); };
    document.getElementById("tStyle").onchange = (e) => { state.tutorMode = e.target.value; render(); };
    document.getElementById("tCtx").onchange = (e) => { state.tutorCtx = e.target.value; };
    if (document.getElementById("tApiKey")) document.getElementById("tApiKey").oninput = (e) => { state.apiKeys[state.aiProvider] = e.target.value; };
    const inp = document.getElementById("tutorInput");
    if (state.pendingTutorQ) { inp.value = state.pendingTutorQ; state.pendingTutorQ = null; }
    document.getElementById("micBtn").onclick = () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return toast("Needs Chrome/Brave/Edge.");
      const rec = new SR(); rec.lang = "en-US"; document.getElementById("micBtn").textContent = "🔴";
      rec.onresult = (e) => { inp.value = e.results[0][0].transcript; };
      rec.onend = () => { if (document.getElementById("micBtn")) document.getElementById("micBtn").textContent = "🎙️"; };
      rec.start();
    };
    async function sendMsg() {
      const q = inp.value.trim(); if (!q) return;
      const notes = getActiveNotesContext(state.tutorCtx), list = state.tutorMode === "feynman" ? state.feynmanChat : state.chat;
      list.push({ role: "user", content: q }); inp.value = ""; render();
      let reply = ""; const key = state.apiKeys[state.aiProvider];
      if (state.aiProvider === "offline" || !key) { reply = state.tutorMode === "feynman" ? evaluateFeynmanOffline(q, notes) : smartOfflineAnswer(q, notes); }
      else {
        try {
          const sys = state.tutorMode === "feynman" ? `Grade this student's Feynman explanation against their notes (Clarity Score 0-100%, strengths, gaps):\n\n${notes.slice(0, 12000)}` : "";
          const out = await (await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ provider: state.aiProvider, apiKey: key, prompt: q, notes, history: list.slice(0, -1), systemOverride: sys }) })).json();
          reply = out.text || `⚠️ ${out.error || "AI failed"} — Offline fallback:\n\n${smartOfflineAnswer(q, notes)}`;
        } catch { reply = smartOfflineAnswer(q, notes); }
      }
      list.push({ role: "assistant", content: reply }); render();
      const log = document.getElementById("chatLog"); if (log) log.scrollTop = log.scrollHeight;
    }
    document.getElementById("tutorSendBtn").onclick = sendMsg; inp.onkeydown = (e) => { if (e.key === "Enter") sendMsg(); };
  }

  // ---------------- Page 6: Real-Time Co-Study Room ----------------
  let roomPollTimer = null;
  async function syncRoom(actionPayload = null) {
    const t = state.timer, xp = computeXP(data);
    const status = t.end ? `🔥 Studying ${t.subject}` : t.pausedLeft ? "⏸️ Paused" : "🟢 Online";
    const body = actionPayload || { action: "heartbeat", code: state.roomCode, memberId: state.memberId, name: state.memberName, status, xp: xp.total, level: xp.level };
    try {
      const r = await fetch("/api/room", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, code: state.roomCode, name: state.memberName }) });
      const res = await r.json();
      if (r.ok && res.room) { state.roomData = res.room; if (state.page === "costudy") drawCoStudyFeed(); }
    } catch {}
  }

  function drawCoStudyFeed() {
    const feedEl = document.getElementById("coStudyFeed"); if (!feedEl || !state.roomData) return;
    const rm = state.roomData, members = Object.values(rm.members || {}).sort((a, b) => b.xp - a.xp);
    let grpHtml = "";
    if (rm.timer && rm.timer.end > Date.now()) {
      const rem = Math.ceil((rm.timer.end - Date.now()) / 1000);
      grpHtml = `<div class="glass-panel" style="margin-bottom:12px;border-color:var(--s);">🔥 <b>Group Sprint (${esc(rm.timer.topic)})</b> by ${esc(rm.timer.host)} · <span class="mono">${String(Math.floor(rem / 60)).padStart(2, "0")}:${String(rem % 60).padStart(2, "0")}</span></div>`;
    }
    feedEl.innerHTML = `${grpHtml}<div class="grid-2" style="margin-top:0"><div class="glass-panel"><b>👥 Room ${esc(state.roomCode)} (${members.length} online)</b>${members.map((m, i) => `<div class="quest-row"><span><b>#${i + 1} ${esc(m.name)}</b> (Lvl ${m.level}) · ${esc(m.status)}</span><b style="color:var(--s)">${m.xp} XP</b></div>`).join("") || `<p style="color:var(--muted);font-size:13px;">Connecting…</p>`}</div><div class="glass-panel"><b>💬 Room Chat</b><div style="max-height:200px;overflow-y:auto;margin-top:8px;font-size:13px;line-height:1.5;">${(rm.cheers || []).slice(-10).reverse().map((c) => `<div>${esc(c)}</div>`).join("") || `<p style="color:var(--muted);">Say hi or start a group sprint!</p>`}</div></div></div>`;
  }

  function renderCoStudy(root) {
    const inviteUrl = `${window.location.origin}/?room=${encodeURIComponent(state.roomCode)}`;
    root.innerHTML = `
      <h2 style="margin-bottom:10px;">👥 Co-Study Room</h2>
      <div class="glass-panel" id="coStudyTarget">
        <div class="grid-3"><input id="rmName" class="input-dark" value="${esc(state.memberName)}" placeholder="Your name"/><input id="rmCode" class="input-dark" value="${esc(state.roomCode)}" placeholder="Room code"/><button class="btn-soft" id="copyInviteBtn">🔗 Copy Invite Link</button></div>
        <div class="grid-4" style="margin-top:10px;"><input id="grpTopic" class="input-dark" value="Deep Work Sprint"/><button class="btn-primary-sm" id="grp25Btn">▶ Group 25m</button><button class="btn-soft" id="grp50Btn">🔥 Group 50m</button><button class="btn-soft" id="grpStopBtn">⏹ End Timer</button></div>
      </div>
      <div id="coStudyFeed" style="margin-top:12px;"></div>
      <div class="glass-panel" style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;"><input id="rmChatInp" class="input-dark" style="flex:1;" placeholder="Send a message or cheer…"/><button class="btn-primary-sm" id="rmSendBtn">Send 💬</button><button class="btn-soft" id="ch1Btn">🔥 Cheer</button><button class="btn-soft" id="ch2Btn">⚡ Focus</button></div>
    `;
    document.getElementById("rmName").onchange = (e) => { state.memberName = e.target.value.trim() || "Scholar"; localStorage.setItem("sb_mname", state.memberName); syncRoom(); };
    document.getElementById("rmCode").onchange = (e) => { state.roomCode = e.target.value.trim().toUpperCase() || "NIGHT-OWLS"; syncRoom(); };
    document.getElementById("copyInviteBtn").onclick = () => { navigator.clipboard.writeText(inviteUrl); toast("🔗 Invite link copied!"); };
    document.getElementById("grp25Btn").onclick = () => syncRoom({ action: "start_timer", minutes: 25, topic: document.getElementById("grpTopic").value });
    document.getElementById("grp50Btn").onclick = () => syncRoom({ action: "start_timer", minutes: 50, topic: document.getElementById("grpTopic").value });
    document.getElementById("grpStopBtn").onclick = () => syncRoom({ action: "stop_timer" });
    document.getElementById("rmSendBtn").onclick = () => { const i = document.getElementById("rmChatInp"); if (!i.value.trim()) return; syncRoom({ action: "message", text: i.value.trim() }); i.value = ""; };
    document.getElementById("ch1Btn").onclick = () => syncRoom({ action: "message", prefix: "🔥", text: "Keep going!" });
    document.getElementById("ch2Btn").onclick = () => syncRoom({ action: "message", prefix: "⚡", text: "Pure focus mode!" });
    syncRoom();
    if (roomPollTimer) clearInterval(roomPollTimer);
    roomPollTimer = setInterval(() => { if (state.page === "costudy") syncRoom(); else { clearInterval(roomPollTimer); roomPollTimer = null; } }, 2500);
  }

  // ---------------- Silky-Smooth GPU-Accelerated Gen-Z Guide + Welcome Flow ----------------
  const ROAM_SPOTS = [
    { page: "dashboard", sel: "#heroTarget", title: "1/8 · Home Studio", text: "Yo! Your command hub—live XP, streaks & 1-tap sprints right here. ✨" },
    { page: "dashboard", sel: "#topSearchWrap", title: "2/8 · Top Search + Dock", text: "Search up top or tap any tool chip below—zero digging. 🔍" },
    { page: "dashboard", sel: "#heatmapTarget", title: "3/8 · Streak Heatmap", text: "Stack glowing squares daily. Don't let the streak flop! 🔥" },
    { page: "planner", sel: "#pageRoot", title: "4/8 · Planner & Timetable", text: "Deadlines auto-sorted + instant 7-day schedule. Zero overwhelm. 🗓️" },
    { page: "timer", sel: "#timerRingTarget", title: "5/8 · Focus Studio", text: "25m sprint or 50m flow + rain beats & box breathing. 🎧" },
    { page: "notes", sel: "#studioBar", title: "6/8 · Notes & 3D Cards", text: "Drop notes or YT links -> instant mind maps, mocks & 3D cards. 🃏" },
    { page: "tutor", sel: "#tutorConfigTarget", title: "7/8 · Nova AI & Feynman", text: "Stuck? Ask Nova—or teach it back in Feynman mode to slay exams. 🧠" },
    { page: "costudy", sel: "#coStudyTarget", title: "8/8 · Study Room", text: "Share 1 link to sprint with friends on a synced live timer! 👥" },
  ];

  let roamState = { idx: 0, auto: true, voice: false, timer: null, typeTimer: null, lastX: 200 };

  function buildSvgFallback() {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 230"><defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#6366f1"/><stop offset="100%" stop-color="#38bdf8"/></linearGradient></defs><ellipse cx="90" cy="216" rx="46" ry="9" fill="rgba(0,0,0,0.35)"/><rect x="60" y="182" width="22" height="30" rx="6" fill="#1e293b"/><rect x="98" y="182" width="22" height="30" rx="6" fill="#1e293b"/><ellipse cx="69" cy="213" rx="14" ry="6" fill="#0f172a"/><ellipse cx="111" cy="213" rx="14" ry="6" fill="#0f172a"/><path d="M40 124 C36 102,144 102,140 124 L146 184 C146 193,34 193,34 184 Z" fill="url(#g1)" stroke="#0f172a" stroke-width="2.5"/><path d="M76 122 L90 144 L104 122" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><ellipse cx="38" cy="158" rx="9" ry="12" fill="#f6cfb2"/><ellipse cx="142" cy="158" rx="9" ry="12" fill="#f6cfb2"/><ellipse cx="90" cy="68" rx="42" ry="42" fill="#f6cfb2"/><path d="M44 64 C44 26,64 14,90 14 C116 14,136 26,136 64" fill="none" stroke="#38bdf8" stroke-width="7" stroke-linecap="round"/><rect x="34" y="54" width="14" height="28" rx="7" fill="#6366f1"/><rect x="132" y="54" width="14" height="28" rx="7" fill="#6366f1"/><path d="M48 50 C48 20,66 16,90 16 C114 16,132 20,132 50 C122 36,108 32,90 32 C72 32,58 36,48 50 Z" fill="#1e1b4b"/><rect x="57" y="55" width="28" height="16" rx="6" fill="#0f172a" stroke="#38bdf8" stroke-width="2"/><rect x="95" y="55" width="28" height="16" rx="6" fill="#0f172a" stroke="#38bdf8" stroke-width="2"/><line x1="85" y1="62" x2="95" y2="62" stroke="#38bdf8" stroke-width="2.5"/><path d="M80 86 Q90 95 100 86" stroke="#be6b5c" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
    return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
  }

  function applyTransparentSticker(rawDataUrl, imgEl) {
    const tmp = new Image();
    tmp.onload = () => {
      try {
        const cw = 240, ch = Math.round((tmp.height / tmp.width) * 240) || 240;
        const cvs = document.createElement("canvas"); cvs.width = cw; cvs.height = ch;
        const ctx = cvs.getContext("2d"); ctx.drawImage(tmp, 0, 0, cw, ch);
        const im = ctx.getImageData(0, 0, cw, ch), d = im.data, vis = new Uint8Array(cw * ch), q = [];
        const isBg = (i) => d[i] >= 228 && d[i + 1] >= 228 && d[i + 2] >= 228;
        for (let x = 0; x < cw; x++) q.push(x, (ch - 1) * cw + x);
        for (let y = 0; y < ch; y++) q.push(y * cw, y * cw + cw - 1);
        while (q.length) {
          const p = q.pop(); if (vis[p]) continue; vis[p] = 1;
          const idx = p * 4; if (!isBg(idx)) continue; d[idx + 3] = 0;
          const x = p % cw, y = (p / cw) | 0;
          if (x > 0) q.push(p - 1); if (x < cw - 1) q.push(p + 1); if (y > 0) q.push(p - cw); if (y < ch - 1) q.push(p + cw);
        }
        ctx.putImageData(im, 0, 0); imgEl.src = cvs.toDataURL("image/png");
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

  function startRoamingGuide(autoVoice = false) {
    roamState.voice = Boolean(autoVoice);
    state.roamGuide = true; renderChrome();
    if (document.getElementById("sb-roam-root")) return;

    const root = document.createElement("div");
    root.id = "sb-roam-root";
    root.style.transform = `translate3d(${roamState.lastX}px, 160px, 0)`;
    root.innerHTML = `
      <div class="sb-bubble">
        <div class="sb-b-title"><span id="sbGTitle">🎙️ Focus Coach</span><button class="btn-icon" id="sbGClose">✕</button></div>
        <div class="sb-b-text" id="sbGText"></div>
        <div class="sb-dots" id="sbDots"></div>
        <div class="sb-b-ctrls">
          <button class="pill-btn" style="padding:4px 9px;font-size:11px" id="sbGPrev">◀</button>
          <button class="pill-accent" style="padding:4px 10px;font-size:11px" id="sbGAuto">⏸ Auto</button>
          <button class="pill-btn" style="padding:4px 9px;font-size:11px" id="sbGNext">Next ▶</button>
          <button class="pill-btn" style="padding:4px 9px;font-size:11px" id="sbGVoice">${roamState.voice ? "🔊" : "🔇"}</button>
          <label class="pill-btn" style="padding:4px 8px;font-size:11px;cursor:pointer;" title="Upload custom guide image">📸<input type="file" id="sbGPhoto" accept="image/*" style="display:none"/></label>
        </div>
      </div>
      <div class="sb-actor" id="sbActor"><img class="sb-kim-img" id="sbKimImg" alt="Guide"/><div class="sb-stick"></div></div>
    `;
    document.body.appendChild(root);

    const dotsBox = document.getElementById("sbDots");
    dotsBox.innerHTML = ROAM_SPOTS.map((_, i) => `<button class="sb-dot" data-dot="${i}" title="Step ${i + 1}"></button>`).join("");
    dotsBox.querySelectorAll(".sb-dot").forEach((d) => { d.onclick = () => goSpot(Number(d.dataset.dot)); });

    const imgEl = document.getElementById("sbKimImg");
    const savedImg = localStorage.getItem(GUIDE_IMG_KEY);
    if (savedImg) applyTransparentSticker(savedImg, imgEl); else imgEl.src = buildSvgFallback();

    document.getElementById("sbGPhoto").onchange = (e) => {
      const f = e.target.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => { try { localStorage.setItem(GUIDE_IMG_KEY, rd.result); } catch {} applyTransparentSticker(rd.result, imgEl); toast("📸 Custom guide photo set!"); };
      rd.readAsDataURL(f);
    };

    const speak = (txt) => {
      if (!roamState.voice || !("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(txt.replace(/[^\w\s.,!?'-]/g, ""));
      u.volume = 1; u.rate = 1.05; u.pitch = 1.0;
      window.speechSynthesis.speak(u);
    };

    function goSpot(n) {
      roamState.idx = (n + ROAM_SPOTS.length) % ROAM_SPOTS.length;
      const spot = ROAM_SPOTS[roamState.idx];
      if (state.page !== spot.page) { state.page = spot.page; render(); }
      document.querySelectorAll(".sb-spotlight").forEach((el) => el.classList.remove("sb-spotlight"));
      dotsBox.querySelectorAll(".sb-dot").forEach((d, i) => d.classList.toggle("active", i === roamState.idx));
      document.getElementById("sbGTitle").textContent = "🎙️ " + spot.title;
      if (roamState.typeTimer) clearInterval(roamState.typeTimer);
      const tBox = document.getElementById("sbGText"); let c = 0;
      roamState.typeTimer = setInterval(() => { c += 3; tBox.textContent = spot.text.slice(0, c); if (c >= spot.text.length) clearInterval(roamState.typeTimer); }, 15);
      speak(spot.text);

      requestAnimationFrame(() => {
        const target = document.querySelector(spot.sel);
        let dx = Math.min(window.innerWidth - 260, Math.max(80, window.innerWidth * 0.42));
        let dy = Math.min(window.innerHeight - 190, Math.max(210, window.innerHeight * 0.45));
        if (target) {
          const r0 = target.getBoundingClientRect();
          if (r0.top < 70 || r0.bottom > window.innerHeight - 40) target.scrollIntoView({ behavior: "smooth", block: "center" });
          setTimeout(() => {
            target.classList.add("sb-spotlight");
            const r = target.getBoundingClientRect();
            dx = r.left > 200 ? Math.min(window.innerWidth - 240, r.left - 135) : Math.min(window.innerWidth - 260, r.right + 18);
            dy = Math.max(210, Math.min(window.innerHeight - 170, r.top + Math.min(r.height * 0.45, 95)));
            walkTo(dx, dy, r.left + r.width / 2);
          }, 260);
        } else { walkTo(dx, dy, dx + 120); }
      });
    }

    function walkTo(x, y, faceX) {
      const actor = document.getElementById("sbActor"); if (!actor) return;
      actor.classList.add("walking"); actor.classList.toggle("flip", x < roamState.lastX);
      root.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
      roamState.lastX = x;
      setTimeout(() => { if (!actor) return; actor.classList.remove("walking"); actor.classList.toggle("flip", faceX < x); }, 1150);
    }

    document.getElementById("sbGClose").onclick = stopRoamingGuide;
    document.getElementById("sbGPrev").onclick = () => goSpot(roamState.idx - 1);
    document.getElementById("sbGNext").onclick = () => goSpot(roamState.idx + 1);
    document.getElementById("sbGAuto").onclick = function () { roamState.auto = !roamState.auto; this.textContent = roamState.auto ? "⏸ Auto" : "▶ Play"; };
    document.getElementById("sbGVoice").onclick = function () { roamState.voice = !roamState.voice; this.textContent = roamState.voice ? "🔊" : "🔇"; if (roamState.voice) speak(ROAM_SPOTS[roamState.idx].text); else window.speechSynthesis?.cancel(); };

    goSpot(0);
    roamState.timer = setInterval(() => { if (roamState.auto && state.roamGuide) goSpot(roamState.idx + 1); }, 5600);
  }

  function toggleRoamingGuide() {
    if (state.roamGuide) stopRoamingGuide(); else startRoamingGuide(true);
  }

  // Full-Screen ASTRIVO Intro Splash (Always plays on load; Welcome steps only when not signed in)
  function playAstrivoSplash(withGuide = false) {
    const overlay = document.getElementById("welcomeOverlay");
    if (!overlay) return;
    document.body.classList.add("splash-active");
    overlay.classList.remove("hidden", "warp-out", "launch-a");
    overlay.innerHTML = `
      <div class="astrivo-stage">
        <div class="astro-ring astro-ring-1"></div>
        <div class="astro-ring astro-ring-2"></div>
        <div class="astro-ring astro-ring-3"></div>
        <div class="splash-logo-wrap">
          <img src="/astrivo-logo.jpg" alt="${APP_NAME}" class="splash-logo-img" />
          <div class="splash-fly-a" aria-hidden="true">
            <svg viewBox="0 0 100 100">
              <defs>
                <linearGradient id="flyAGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stop-color="#38bdf8"/>
                  <stop offset="60%" stop-color="#6366f1"/>
                  <stop offset="100%" stop-color="#a855f7"/>
                </linearGradient>
              </defs>
              <polygon points="50,8 86,86 64,86 50,52 36,86 14,86" fill="url(#flyAGrad)" stroke="#e0f2fe" stroke-width="2"/>
              <polygon points="50,56 62,84 38,84" fill="#ffffff"/>
            </svg>
            <div class="splash-a-trail"></div>
          </div>
        </div>
        <div class="astrivo-hero-word">${APP_NAME.toUpperCase()}</div>
        <div class="astrivo-sub-word">YOUR STUDY UNIVERSE</div>
      </div>
    `;
    const delay = data.prefs.fx ? 1650 : 300;
    setTimeout(() => {
      overlay.classList.add("launch-a");
      setTimeout(() => {
        document.body.classList.remove("splash-active", "site-reveal");
        void document.body.offsetWidth;
        document.body.classList.add("site-reveal");
        overlay.classList.add("warp-out");
        setTimeout(() => {
          overlay.classList.add("hidden");
          overlay.classList.remove("warp-out", "launch-a");
          overlay.innerHTML = `<div class="welcome-card" id="welcomeCard"></div>`;
          setTimeout(() => {
            document.body.classList.remove("site-reveal");
            playBellChime();
            fireConfetti();
            if (withGuide) startRoamingGuide(true);
          }, 260);
        }, 620);
      }, data.prefs.fx ? 360 : 50);
    }, delay);
  }

  function showWelcomeOverlay(force = false) {
    const isSignedIn = Boolean(data.user && data.user.name && data.user.name.trim());
    if (!force && isSignedIn) { playAstrivoSplash(false); return; }
    const overlay = document.getElementById("welcomeOverlay");
    const card = document.getElementById("welcomeCard");
    if (!overlay || !card) return;
    document.body.classList.add("splash-active");
    overlay.classList.remove("hidden", "warp-out");

    const drawStep1 = () => {
      const uname = isSignedIn ? `, ${esc(data.user.name.trim())}` : "";
      card.innerHTML = `
        <div class="welcome-orb" style="padding:0;overflow:hidden;background:#070b1a;"><img src="/astrivo-logo.jpg" alt="${APP_NAME}" class="welcome-logo-img" /></div>
        <div class="welcome-pill">ASTRIVO OS</div>
        <h1 class="welcome-title">Yo${uname}, ready to cook?</h1>
        <p class="welcome-sub">Sprints, 3D flashcards & AI notes — zero clutter.</p>
        <div class="welcome-actions">
          <button class="btn-primary" id="welNextBtn" style="padding:11px 28px;font-size:14px;">Next →</button>
        </div>
        ${!isSignedIn ? `<button class="welcome-link" id="welSignBtn">Sign in so I skip this next time →</button>` : ""}
      `;
      document.getElementById("welNextBtn").onclick = drawStep2;
      if (document.getElementById("welSignBtn")) {
        document.getElementById("welSignBtn").onclick = () => { document.body.classList.remove("splash-active"); overlay.classList.add("hidden"); openAuthModal(); };
      }
    };

    const drawStep2 = () => {
      card.innerHTML = `
        <div class="welcome-pill">🚀 QUICK VIBE CHECK</div>
        <h1 class="welcome-title" style="font-size:28px;">All your study tools, 1 tap.</h1>
        <div class="welcome-tags">
          <span class="welcome-tag">⏱️ Focus & Beats</span>
          <span class="welcome-tag">🃏 3D Cards & Maps</span>
          <span class="welcome-tag">🧠 AI & Co-Study</span>
        </div>
        <p class="welcome-sub">Want the 15-sec tour guide or dive right in?</p>
        <div class="welcome-actions">
          <button class="btn-primary" id="welGuideBtn" style="padding:11px 22px;font-size:13.5px;">🎙️ Guide Me</button>
          <button class="btn-soft" id="welSkipBtn" style="padding:11px 20px;font-size:13.5px;background:rgba(255,255,255,0.08);color:#fff;">Skip →</button>
        </div>
      `;
      document.getElementById("welGuideBtn").onclick = () => playAstrivoSplash(true);
      document.getElementById("welSkipBtn").onclick = () => playAstrivoSplash(false);
    };

    drawStep1();
  }

  // ---------------- Global Listeners & Render ----------------
  document.getElementById("brandHomeBtn").onclick = () => { state.page = "dashboard"; render(); };
  document.getElementById("openCmdBtn").onclick = openCommandPalette;
  document.getElementById("openCustomizeBtn").onclick = openCustomizeDrawer;
  document.getElementById("openAuthBtn").onclick = openAuthModal;
  document.getElementById("toggleGuideBtn").onclick = toggleRoamingGuide;
  initTopSearch();

  const scratchModal = document.getElementById("scratchModal"), scratchTa = document.getElementById("scratchTextarea");
  scratchTa.value = data.scratchpad;
  document.getElementById("scratchBtn").onclick = () => scratchModal.classList.toggle("hidden");
  document.getElementById("closeScratchBtn").onclick = () => scratchModal.classList.add("hidden");
  scratchTa.oninput = () => { data.scratchpad = scratchTa.value; persist(); };

  document.addEventListener("click", (e) => {
    if (e.target.closest("button")) playUiTap();
  });

  document.addEventListener("mousemove", (e) => {
    if (!data?.prefs?.cardTilt) return;
    const card = e.target.closest(".glass-panel, .metric-card");
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - r.left}px`);
    card.style.setProperty("--my", `${e.clientY - r.top}px`);
  });

  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      const topInp = document.getElementById("topSearchInput");
      if (topInp) { window.scrollTo({ top: 0, behavior: "smooth" }); topInp.focus(); }
      else openCommandPalette();
    } else if (e.key === "Escape") {
      document.getElementById("zenOverlay")?.classList.add("hidden");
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
  showWelcomeOverlay(false);
})();
