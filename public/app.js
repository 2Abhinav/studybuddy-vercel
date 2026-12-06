/* Astrivo — Academic Productivity Workspace */
(() => {
  const APP_NAME = "Astrivo";
  const TUTOR_NAME = "Nova";
  const STORAGE_KEY = "studybuddy_data_v1";
  const PROFILE_KEY = "studybuddy_profile_v1";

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

  const NAV_GROUPS = [
    {
      label: "Workspace",
      items: [
        { id: "overview", label: "Overview", icon: "layout-dashboard" },
        { id: "planner", label: "Planner", icon: "calendar" },
        { id: "focus", label: "Focus", icon: "timer" },
        { id: "notes", label: "My Notes", icon: "file-text" },
        { id: "flashcards", label: "Flashcards", icon: "layers" },
        { id: "tutor", label: "AI Tutor", icon: "sparkles" },
        { id: "rooms", label: "Study Rooms", icon: "users" },
      ],
    },
    {
      label: "Personal",
      items: [
        { id: "habits", label: "Goals & Habits", icon: "target" },
        { id: "analytics", label: "Analytics", icon: "bar-chart-2" },
        { id: "vault", label: "Mistake Vault", icon: "alert-circle" },
        { id: "achievements", label: "Achievements", icon: "award" },
      ],
    },
    {
      label: "Account",
      items: [
        { id: "profile", label: "Profile", icon: "user" },
        { id: "settings", label: "Settings", icon: "settings" },
        { id: "backup", label: "Backup & Import", icon: "database" },
      ],
    },
  ];

  const MOBILE_NAV_IDS = ["overview", "planner", "focus", "notes", "tutor"];

  const SHOP_ITEMS = [
    { id: "title:Focused Scholar", kind: "title", label: "Title: Focused Scholar", cost: 150 },
    { id: "title:Deep Work Fellow", kind: "title", label: "Title: Deep Work Fellow", cost: 250 },
    { id: "title:Research Lead", kind: "title", label: "Title: Research Lead", cost: 450 },
    { id: "snd:crystal", kind: "sound", label: "Chime: Harmonic Triad", cost: 150 },
    { id: "snd:retro", kind: "sound", label: "Chime: Soft Pulse", cost: 250 },
  ];

  const ICONS = {
    "layout-dashboard": '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    timer: '<line x1="10" y1="2" x2="14" y2="2"/><line x1="12" y1="14" x2="15" y2="11"/><circle cx="12" cy="14" r="8"/>',
    "file-text": '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    "bar-chart-2": '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
    "alert-circle": '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>',
    search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    menu: '<line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="18" x2="20" y2="18"/>',
    "panel-left": '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>',
    pause: '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>',
    square: '<rect x="4" y="4" width="16" height="16" rx="2"/>',
    "maximize-2": '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>',
    "volume-2": '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    "trash-2": '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    "chevron-left": '<polyline points="15 18 9 12 15 6"/>',
    "chevron-right": '<polyline points="9 18 15 12 9 6"/>',
    "book-open": '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    sticky: '<path d="M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8Z"/><path d="M15 3v4a2 2 0 0 0 2 2h4"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="2" y1="14" x2="6" y2="14"/><line x1="10" y1="8" x2="14" y2="8"/><line x1="18" y1="16" x2="22" y2="16"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
    github: '<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>',
    instagram: '<rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>',
    linkedin: '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/>',
    facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
  };

  const DEFAULT_TEAM = [
    {
      id: "abhinav",
      role: "Lead Developer",
      name: "Abhinav",
      initials: "AB",
      photo: "",
      about: "Lead architect behind Astrivo — designing the AI study engine, full-stack sync APIs, and core learning workflows.",
      socials: { github: "", instagram: "", linkedin: "", facebook: "" },
    },
    {
      id: "mrityunjay",
      role: "Co-Developer",
      name: "Mrityunjay",
      initials: "MJ",
      photo: "",
      about: "Co-developer contributing to frontend engineering, planner tools, and collaborative study workflows.",
      socials: { github: "", instagram: "", linkedin: "", facebook: "" },
    },
    {
      id: "aman",
      role: "Co-Developer",
      name: "Aman",
      initials: "AM",
      photo: "",
      about: "Co-developer focused on product experience, testing, UI refinement, and responsive reliability.",
      socials: { github: "", instagram: "", linkedin: "", facebook: "" },
    },
    {
      id: "agrima",
      role: "Co-Developer",
      name: "Agrima",
      initials: "AG",
      photo: "",
      about: "Co-developer supporting study tools, analytics workflows, and documentation quality.",
      socials: { github: "", instagram: "", linkedin: "", facebook: "" },
    },
  ];

  function icon(name, size = 16) {
    const path = ICONS[name] || ICONS.sparkles;
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  }

  // ---------------- Data Normalization & Persistence ----------------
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
      { id: "h1", label: "Hydrate 2L", history: {} },
      { id: "h2", label: "20m Spaced Revision", history: {} },
      { id: "h3", label: "Problem Solving Practice", history: {} },
      { id: "h4", label: "Sleep 7+ Hours", history: {} },
    ];
    out.garden = out.garden && typeof out.garden === "object"
      ? { stage: Number(out.garden.stage || 0), wilted: Boolean(out.garden.wilted), harvested: Number(out.garden.harvested || 0), petName: String(out.garden.petName || "Sage") }
      : { stage: 0, wilted: false, harvested: 0, petName: "Sage" };
    out.shop = out.shop && typeof out.shop === "object"
      ? { spentXp: Number(out.shop.spentXp || 0), unlocked: Array.isArray(out.shop.unlocked) ? out.shop.unlocked : [], equippedFrame: String(out.shop.equippedFrame || ""), equippedTitle: String(out.shop.equippedTitle || ""), equippedSound: String(out.shop.equippedSound || "bell") }
      : { spentXp: 0, unlocked: [], equippedFrame: "", equippedTitle: "", equippedSound: "bell" };
    out.daily_goal = Number(out.daily_goal || 120);
    out.scratchpad = String(out.scratchpad || "");
    out.notes_draft = String(out.notes_draft || "");
    out.theme = String(out.theme || "Warm Academic Light");
    out.prefs = out.prefs && typeof out.prefs === "object"
      ? {
          colorMode: out.prefs.colorMode === "dark" ? "dark" : "light",
          autoTheme: Boolean(out.prefs.autoTheme),
          font: out.prefs.font || "modern",
          density: out.prefs.density || "cozy",
          uiSounds: Boolean(out.prefs.uiSounds),
          sidebarCollapsed: Boolean(out.prefs.sidebarCollapsed),
        }
      : { colorMode: "light", autoTheme: false, font: "modern", density: "cozy", uiSounds: false, sidebarCollapsed: false };
    out.user = out.user && typeof out.user === "object"
      ? {
          name: String(out.user.name || ""),
          email: String(out.user.email || ""),
          notifyDesktop: out.user.notifyDesktop !== false,
          notifyEmail: out.user.notifyEmail !== false,
        }
      : { name: "", email: "", notifyDesktop: true, notifyEmail: true };
    out.team_profiles = out.team_profiles && typeof out.team_profiles === "object" ? out.team_profiles : {};
    return out;
  }

  let data = ensureDefaults(JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"));

  const state = {
    page: "overview",
    mobileSidebarOpen: false,
    plannerView: "week",
    plannerTab: "schedule",
    plannerFilterStatus: "pending",
    plannerFilterSubject: "all",
    plannerQuery: "",
    plannerMonthDate: new Date(),
    editingTaskId: null,
    notesText: data.notes_draft || Object.values(data.notebooks || {})[0] || "",
    activeNotebook: !data.notes_draft && Object.keys(data.notebooks || {}).length ? Object.keys(data.notebooks)[0] : "(Scratchpad)",
    notesSearch: "",
    notesPanelTab: "summary",
    autosaveStatus: "Saved",
    flashTab: "cards",
    flashSource: "active",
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
    tutorMode: "qa",
    tutorCtx: "active",
    tutorLoading: false,
    aiProvider: "offline",
    apiKeys: { gemini: "", groq: "", claude: "" },
    chat: [],
    feynmanChat: [],
    pendingTutorQ: null,
    timer: { end: null, pausedLeft: null, total: 0, minutes: 0, subject: "General", isBreak: false },
    timerMsg: "",
    memberId: localStorage.getItem("sb_mid") || ("m_" + Math.random().toString(36).slice(2, 10)),
    memberName: localStorage.getItem("sb_mname") || "Scholar-" + Math.random().toString(36).slice(2, 6).toUpperCase(),
    roomCode: "NIGHT-OWLS",
    roomData: null,
    roomConnected: null,
    cloudSyncId: localStorage.getItem(PROFILE_KEY) || "",
  };
  localStorage.setItem("sb_mid", state.memberId);

  const qp = new URLSearchParams(window.location.search);
  if (qp.get("room")) {
    state.roomCode = qp.get("room").trim().toUpperCase();
    state.page = "rooms";
  }

  function todayISO(offset = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function esc(str) {
    return String(str ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
  }

  function toast(msg) {
    const root = document.getElementById("toastRoot");
    if (!root) return;
    const el = document.createElement("div");
    el.className = "toast-item";
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  function playBellChime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const eq = data.shop?.equippedSound || "bell";
      const notes = eq === "snd:crystal" ? [659.25, 830.61, 987.77] : eq === "snd:retro" ? [440, 554.37, 659.25] : [523.25, 659.25, 783.99];
      notes.forEach((f, i) => {
        const osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = f;
        g.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.14);
        g.gain.exponentialRampToValueAtTime(0.11, ctx.currentTime + i * 0.14 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.14 + 0.65);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.14);
        osc.stop(ctx.currentTime + i * 0.14 + 0.7);
      });
    } catch {}
  }

  function notifyUser(subject, body) {
    try {
      if (data.user?.notifyDesktop !== false && "Notification" in window && Notification.permission === "granted") {
        new Notification(subject, { body });
      }
      if (data.user?.notifyEmail !== false && data.user?.email) {
        fetch("/api/notify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: data.user.email, name: data.user.name || "Scholar", subject, message: body }),
        }).catch(() => {});
      }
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

  function applyPreferences() {
    let mode = data.prefs.colorMode || "light";
    if (data.prefs.autoTheme) {
      const hr = new Date().getHours();
      mode = hr >= 6 && hr < 19 ? "light" : "dark";
    }
    document.documentElement.setAttribute("data-theme", mode);
    document.body.dataset.font = data.prefs.font || "modern";
    document.body.dataset.density = data.prefs.density || "cozy";
    const shell = document.getElementById("appShell");
    if (shell) shell.classList.toggle("sidebar-collapsed", Boolean(data.prefs.sidebarCollapsed));
  }

  // ---------------- Core Study Algorithms (Preserved) ----------------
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

  function priorityMeta(t) {
    const s = priorityScore(t);
    if (s >= 2.2) return { label: "High", cls: "badge-danger" };
    if (s >= 1.0) return { label: "Medium", cls: "badge-warning" };
    return { label: "Normal", cls: "badge" };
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
    for (const w of (text.toLowerCase().match(/\b[a-z][a-z0-9\-]{3,}\b/g) || [])) {
      if (!STOPWORDS.has(w)) freq[w] = (freq[w] || 0) + 1;
    }
    return Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, limit).map((x) => x[0]);
  }

  function summarizeText(text, n = 4) {
    const sents = text.replace(/\r/g, "").split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.split(" ").length >= 5);
    if (sents.length <= n) return sents;
    const freq = {};
    for (const w of (text.toLowerCase().match(/\b[a-z][a-z0-9\-]{2,}\b/g) || [])) if (!STOPWORDS.has(w)) freq[w] = (freq[w] || 0) + 1;
    return sents.map((s, idx) => ({ s, idx, sc: (s.toLowerCase().match(/\b[a-z][a-z0-9\-]{2,}\b/g) || []).reduce((a, w) => a + (freq[w] || 0), 0) / Math.max(4, s.split(" ").length) }))
      .sort((a, b) => b.sc - a.sc).slice(0, n).sort((a, b) => a.idx - b.idx).map((x) => x.s);
  }

  function cardId(card) {
    return String(card.front).slice(0, 60) + "::" + String(card.back).slice(0, 40);
  }

  function makeFlashcards(text) {
    const cards = [], seen = new Set();
    const sents = text.replace(/\r/g, "").split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.length >= 20);
    for (const s of sents) {
      let front = "", back = "";
      if (/^[^:]{2,55}:\s+.{8,}/.test(s)) {
        const i = s.indexOf(":");
        front = `Define: ${s.slice(0, i).trim()}`;
        back = s.slice(i + 1).trim();
      } else {
        const m = s.match(/^([A-Za-z0-9 \-()]{3,55}?)\s+(is|are|refers to|means|occurs when|uses|determines|maps)\s+(.{10,})$/i);
        if (m) {
          front = `What ${m[2].toLowerCase().startsWith("a") ? "are" : "is"} ${m[1].trim()}?`;
          back = s;
        }
      }
      if (front && !seen.has(front)) {
        seen.add(front);
        cards.push({ front, back });
        if (cards.length >= 16) return cards;
      }
    }
    for (const kw of extractKeywords(text, 8)) {
      const hit = sents.find((s) => s.toLowerCase().includes(kw));
      if (hit && !seen.has(kw)) {
        seen.add(kw);
        cards.push({ front: `Key Concept: ${kw}`, back: hit });
      }
    }
    return cards.slice(0, 16);
  }

  function smartMakeQuiz(notes, nQuestions = 5) {
    const sents = notes.replace(/\r/g, "").split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.split(" ").length >= 6);
    const allWords = notes.match(/\b[A-Za-z][A-Za-z0-9\-]{3,}\b/g) || [];
    const seen = new Set(), vocab = [];
    for (const w of allWords) {
      const wl = w.toLowerCase();
      if (!STOPWORDS.has(wl) && !seen.has(wl)) { seen.add(wl); vocab.push(w); }
    }
    if (vocab.length < 4) return [];
    const candidates = [];
    for (const s of sents) {
      const ws = (s.match(/\b[A-Za-z][A-Za-z0-9\-]{3,}\b/g) || []).filter((w) => !STOPWORDS.has(w.toLowerCase()));
      if (ws.length) {
        ws.sort((a, b) => b.length - a.length);
        candidates.push({ s, target: ws[0] });
      }
    }
    candidates.sort((a, b) => b.s.split(" ").length - a.s.split(" ").length);
    const quiz = [], used = new Set();
    for (const c of candidates) {
      if (quiz.length >= nQuestions) break;
      const tl = c.target.toLowerCase();
      if (used.has(tl)) continue;
      const pool = vocab.filter((w) => {
        const wl = w.toLowerCase();
        return wl !== tl && !tl.includes(wl) && !wl.includes(tl);
      }).sort((a, b) => Math.abs(a.length - c.target.length) - Math.abs(b.length - c.target.length)).slice(0, 12);
      if (pool.length < 3) continue;
      const options = [...pool.sort(() => Math.random() - 0.5).slice(0, 3), c.target].sort(() => Math.random() - 0.5);
      quiz.push({ question: c.s.replace(new RegExp(`\\b${c.target.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`), "_____"), options, answer: c.target, source: c.s });
      used.add(tl);
    }
    return quiz;
  }

  function smartOfflineAnswer(question, notes) {
    if (!notes.trim()) return "No notes are currently loaded. Add or select a notebook in My Notes, or load the sample Operating Systems notes.";
    const ql = question.toLowerCase();
    if (/(summarize|summary|overview|tl;dr|main points|key points)/.test(ql)) {
      const b = summarizeText(notes, 5), k = extractKeywords(notes, 8).map((x) => `\`${x}\``).join(", ");
      return `**Summary of your notes**\n${b.map((x) => `- ${x}`).join("\n")}\n\n**Key terms:** ${k}`;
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
      return `No direct match found in your loaded notes.\n\n**Topics present:** ${extractKeywords(notes, 8).join(", ")}\nSwitch to Gemini, Groq, or Claude above for broader reasoning.`;
    }
    return "**Relevant excerpts from your notes:**\n" + scored.slice(0, 3).map((x) => `- ${x.s}`).join("\n");
  }

  function evaluateFeynmanOffline(exp, notes) {
    const keys = extractKeywords(notes, 12);
    if (!keys.length) return "Add notes in My Notes first so Nova can check concept coverage against them.";
    const low = exp.toLowerCase();
    const covered = keys.filter((k) => low.includes(k.toLowerCase()));
    const missed = keys.filter((k) => !low.includes(k.toLowerCase()));
    const pct = Math.round((100 * covered.length) / keys.length);
    const verdict = pct >= 65 ? "Strong explanation" : pct >= 35 ? "Solid foundation — a few gaps remain" : "Incomplete coverage — review key concepts";
    return `**${verdict} (${pct}% Concept Coverage)**\n\n**Covered:** ${covered.join(", ") || "None yet"}\n**Missed:** ${missed.slice(0, 6).join(", ") || "None"}\n\n${missed[0] ? smartOfflineAnswer(missed[0], notes) : ""}`;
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
        { date: todayISO(-5), subject: "OS", minutes: 45 },
        { date: todayISO(-4), subject: "DBMS", minutes: 60 },
        { date: todayISO(-3), subject: "Algorithms", minutes: 40 },
        { date: todayISO(-2), subject: "OS", minutes: 55 },
        { date: todayISO(-1), subject: "Algorithms", minutes: 70 },
        { date: todayISO(0), subject: "DBMS", minutes: 35 },
      ],
      tasks: [
        { id: "t1", subject: "DBMS", title: "SQL Joins & B+ Trees", due: todayISO(2), hours: 2.5, difficulty: 4, done: false },
        { id: "t2", subject: "OS", title: "Deadlocks & Paging Review", due: todayISO(4), hours: 2.0, difficulty: 3, done: false },
        { id: "t3", subject: "Algorithms", title: "Dynamic Programming Problem Set", due: todayISO(0), hours: 3.0, difficulty: 5, done: false },
        { id: "t4", subject: "Networks", title: "TCP Congestion Control Notes", due: todayISO(1), hours: 1.5, difficulty: 2, done: true },
      ],
      quizzes: [
        { date: todayISO(-2), score: 4, total: 5 },
        { date: todayISO(0), score: 5, total: 5 },
      ],
      exams: data.exams.length ? data.exams : [
        { id: "ex_demo1", subject: "OS", title: "Operating Systems Midsem", date: `${todayISO(12)}T09:30` },
        { id: "ex_demo2", subject: "DBMS", title: "Database Systems Quiz 2", date: `${todayISO(5)}T14:00` },
      ],
      notebooks: { ...data.notebooks, "Operating Systems": SAMPLE_NOTES },
    });
  }

  function computeGpa() {
    if (!data.courses.length) return "0.00";
    const scale10 = data.gpaScale === 10;
    const pts10 = { O: 10, "A+": 9.5, A: 9, "B+": 8, B: 7, C: 6, D: 5, F: 0 };
    const pts4 = { O: 4.0, "A+": 4.0, A: 3.7, "B+": 3.3, B: 3.0, C: 2.3, D: 1.5, F: 0 };
    let totC = 0, totP = 0;
    for (const c of data.courses) {
      const cr = Number(c.credits || 3);
      totC += cr;
      totP += cr * ((scale10 ? pts10 : pts4)[c.grade] ?? (scale10 ? 8 : 3.0));
    }
    return totC ? (totP / totC).toFixed(2) : "0.00";
  }

  function formatMarkdown(raw) {
    const safe = esc(raw);
    const codeBlocks = [];
    let out = safe.replace(/```([\s\S]*?)```/g, (_, code) => {
      const idx = codeBlocks.length;
      codeBlocks.push(`<pre><code>${code.trim()}</code></pre>`);
      return `@@CODEBLOCK_${idx}@@`;
    });
    out = out
      .replace(/`([^`\n]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/^###\s+(.+)$/gm, "<h4 style='margin:8px 0 4px;font-size:13.5px;'>$1</h4>")
      .replace(/^##\s+(.+)$/gm, "<h3 style='margin:10px 0 4px;font-size:14.5px;'>$1</h3>")
      .replace(/^- (.+)$/gm, "<div style='padding-left:12px;margin:2px 0;'>• $1</div>")
      .replace(/\n/g, "<br/>");
    codeBlocks.forEach((html, i) => { out = out.replace(`@@CODEBLOCK_${i}@@`, html); });
    return out;
  }

  // ---------------- Web Audio Multi-Channel Mixer ----------------
  const mixerState = { ctx: null, vols: { rain: 0, cafe: 0, fire: 0, brown: 0 }, gains: {}, srcs: [] };
  function isMixerActive() { return Object.values(mixerState.vols).some((v) => v > 0); }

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
  }

  // ---------------- File Extraction, PDF/DOCX & OCR (Preserved) ----------------
  const _extCache = {};
  function loadExtScript(src) {
    if (_extCache[src]) return _extCache[src];
    _extCache[src] = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src; s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("Failed to load library: " + src));
      document.head.appendChild(s);
    });
    return _extCache[src];
  }

  function cleanExtractedText(raw) {
    return String(raw || "")
      .replace(/\r/g, "")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .split("\n")
      .map((l) => l.replace(/[ \t]{2,}/g, " ").trim())
      .join("\n")
      .trim();
  }

  async function tryAiCall(payload) {
    const activeProv = state.aiProvider !== "offline" && state.apiKeys[state.aiProvider] ? state.aiProvider : null;
    const prov = activeProv || (state.apiKeys.gemini ? "gemini" : state.apiKeys.groq ? "groq" : state.apiKeys.claude ? "claude" : null);
    if (!prov || !state.apiKeys[prov]) return null;
    try {
      const r = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: prov, apiKey: state.apiKeys[prov], ...payload }),
      });
      const out = await r.json();
      return r.ok && out.text ? out.text : null;
    } catch { return null; }
  }

  async function polishWithAiIfAvailable(rawText, setStatus) {
    const cleaned = cleanExtractedText(rawText);
    if (!cleaned || cleaned.length < 40) return cleaned;
    const sys = "Clean up raw extracted study notes into crisp, well-punctuated StudyBuddy sentences. Format definitions as 'Term: concise definition.' on separate lines. Fix spacing errors and preserve every fact.";
    const polished = await tryAiCall({ prompt: cleaned.slice(0, 14000), notes: "", systemOverride: sys });
    if (polished) {
      if (setStatus) setStatus("AI structured notes ready");
      return cleanExtractedText(polished);
    }
    return cleaned;
  }

  function compressDataUrl(dataUrl, maxDim = 1800) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const sc = Math.min(1, maxDim / Math.max(img.width, img.height));
        const cvs = document.createElement("canvas");
        cvs.width = Math.round(img.width * sc); cvs.height = Math.round(img.height * sc);
        cvs.getContext("2d").drawImage(img, 0, 0, cvs.width, cvs.height);
        resolve(cvs.toDataURL("image/jpeg", 0.86));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  async function ocrOffline(source, setStatus) {
    if (setStatus) setStatus("Loading local OCR engine...");
    await loadExtScript("https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js");
    const res = await window.Tesseract.recognize(source, "eng", {
      logger: (m) => { if (m.status === "recognizing text" && setStatus) setStatus(`Scanning image text (${Math.round((m.progress || 0) * 100)}%)...`); },
    });
    return cleanExtractedText(res?.data?.text || "");
  }

  async function readImageSmart(fileOrDataUrl, setStatus) {
    const rawUrl = typeof fileOrDataUrl === "string"
      ? fileOrDataUrl
      : await new Promise((res) => { const rd = new FileReader(); rd.onload = () => res(rd.result); rd.readAsDataURL(fileOrDataUrl); });
    const compressed = await compressDataUrl(rawUrl, 1600);
    const b64 = compressed.split(",")[1];
    if (setStatus) setStatus("Reading image with Vision AI...");
    const aiText = await tryAiCall({ imageBase64: b64, imageMime: "image/jpeg" });
    if (aiText) return cleanExtractedText(aiText);
    return await ocrOffline(compressed, setStatus);
  }

  async function extractPdfSmart(file, setStatus) {
    if (setStatus) setStatus("Loading PDF reader...");
    await loadExtScript("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js");
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    const buf = await file.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
    const total = Math.min(pdf.numPages, 35);
    const pageTexts = [];
    let scannedPages = 0;

    for (let p = 1; p <= total; p++) {
      if (setStatus) setStatus(`Reading PDF page ${p}/${total}...`);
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

      if (txt.replace(/\s+/g, "").length >= 25) pageTexts.push(txt);
      else {
        scannedPages++;
        if (scannedPages <= 8) {
          if (setStatus) setStatus(`OCR scanning page ${p}/${total}...`);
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
      if (setStatus) setStatus("Extracting scanned PDF with AI...");
      const b64 = await new Promise((res) => { const rd = new FileReader(); rd.onload = () => res(rd.result.split(",")[1]); rd.readAsDataURL(file); });
      const aiPdf = await tryAiCall({ imageBase64: b64, imageMime: "application/pdf" });
      if (aiPdf) combined = aiPdf;
    }
    return await polishWithAiIfAvailable(combined, setStatus);
  }

  async function extractAnyFile(file, setStatus) {
    const name = file.name.toLowerCase();
    const type = (file.type || "").toLowerCase();
    if (type.startsWith("image/") || /\.(png|jpe?g|webp|bmp|gif|tiff?)$/.test(name)) return cleanExtractedText(await readImageSmart(file, setStatus));
    if (type === "application/pdf" || /\.pdf$/.test(name)) return await extractPdfSmart(file, setStatus);
    if (/\.docx$/.test(name) || type.includes("wordprocessingml")) {
      if (setStatus) setStatus("Reading Word document...");
      await loadExtScript("https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.8.0/mammoth.browser.min.js");
      const res = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
      return await polishWithAiIfAvailable(res.value || "", setStatus);
    }
    if (/\.doc$/.test(name) || type === "application/msword") {
      if (setStatus) setStatus("Reading legacy .doc file...");
      const raw = new TextDecoder("utf-8", { fatal: false }).decode(await file.arrayBuffer());
      const runs = raw.match(/[A-Za-z0-9][A-Za-z0-9 ,.;:()'"\-/\n]{12,}/g) || [];
      return await polishWithAiIfAvailable(runs.join("\n"), setStatus);
    }
    if (/\.rtf$/.test(name)) {
      const rtf = await file.text();
      return await polishWithAiIfAvailable(rtf.replace(/\\par[d]?/g, "\n").replace(/\{\*?\\[^}]+\}|\\[a-z]+\d*\s?|[{}]/g, ""), setStatus);
    }
    if (/\.html?$/.test(name)) {
      const doc = new DOMParser().parseFromString(await file.text(), "text/html");
      return cleanExtractedText(doc.body?.innerText || doc.body?.textContent || "");
    }
    if (setStatus) setStatus("Reading text document...");
    return cleanExtractedText(await file.text());
  }

  // ---------------- Shell, Chrome, Modals & Search ----------------
  function findNavMeta(pageId) {
    for (const g of NAV_GROUPS) {
      const item = g.items.find((x) => x.id === pageId);
      if (item) return { section: g.label, item };
    }
    return { section: "Workspace", item: { id: "overview", label: "Overview", icon: "layout-dashboard" } };
  }

  function renderChrome() {
    applyPreferences();
    const { section, item } = findNavMeta(state.page);

    // Sidebar navigation
    const navEl = document.getElementById("sidebarNav");
    navEl.innerHTML = NAV_GROUPS.map((g) => `
      <div class="nav-group">
        <div class="nav-section-label">${esc(g.label)}</div>
        ${g.items.map((it) => {
          let badge = "";
          if (it.id === "vault" && data.mistake_vault.length) badge = `<span class="nav-badge">${data.mistake_vault.length}</span>`;
          else if (it.id === "planner") {
            const pendingCount = data.tasks.filter((t) => !t.done).length;
            if (pendingCount) badge = `<span class="nav-badge">${pendingCount}</span>`;
          }
          return `<button class="nav-item ${state.page === it.id ? "active" : ""}" data-nav="${it.id}" title="${esc(it.label)}">
            ${icon(it.icon, 16)}
            <span class="nav-item-label">${esc(it.label)}</span>
            ${badge}
          </button>`;
        }).join("")}
      </div>
    `).join("");

    navEl.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.onclick = () => {
        state.page = btn.dataset.nav;
        closeMobileSidebar();
        render();
      };
    });

    // Sidebar Footer (User + Team Credits)
    const xp = computeXP(data);
    const uname = (data.user?.name || "").trim() || state.memberName;
    const initials = uname.split(/\s+/).map((w) => w[0] || "").join("").slice(0, 2).toUpperCase() || "AS";
    document.getElementById("sidebarFooter").innerHTML = `
      <div class="sidebar-user-box" id="sidebarUserBtn">
        <div class="avatar-circle">${esc(initials)}</div>
        <div class="sidebar-footer-meta" style="min-width:0;">
          <div style="font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(uname)}</div>
          <div style="font-size:11px;color:var(--text-secondary);">Lvl ${xp.level} · ${xp.rank}</div>
        </div>
      </div>
      <div class="credits-line sidebar-footer-meta">Lead Dev: Abhinav · Co-Devs: Mrityunjay, Agrima, Aman</div>
    `;
    document.getElementById("sidebarUserBtn").onclick = () => { state.page = "profile"; closeMobileSidebar(); render(); };

    // Topbar icons & labels
    document.getElementById("sidebarCollapseBtn").innerHTML = icon("panel-left", 16);
    document.getElementById("mobileMenuBtn").innerHTML = icon("menu", 18);
    document.getElementById("topSearchIcon").innerHTML = icon("search", 15);
    document.getElementById("scratchBtn").innerHTML = icon("sticky", 16);
    document.getElementById("closeScratchBtn").innerHTML = icon("x", 15);
    document.getElementById("scratchIcon").innerHTML = icon("sticky", 15);
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    document.getElementById("themeToggleBtn").innerHTML = icon(isDark ? "sun" : "moon", 16);
    document.getElementById("openCustomizeBtn").innerHTML = icon("sliders", 16);

    document.getElementById("topbarBreadcrumb").innerHTML = `
      <span class="crumb-section">${esc(section)}</span>
      <span class="crumb-sep">/</span>
      <span class="crumb-current">${esc(item.label)}</span>
    `;
    document.getElementById("openAuthBtn").innerHTML = `
      <span class="avatar-circle" style="width:22px;height:22px;font-size:10.5px;border-radius:6px;">${esc(initials)}</span>
      <span class="profile-chip-name">${esc(uname)}</span>
    `;

    // Mobile Bottom Nav
    const mNav = document.getElementById("mobileBottomNav");
    mNav.innerHTML = MOBILE_NAV_IDS.map((id) => {
      const m = findNavMeta(id).item;
      return `<button class="mobile-nav-btn ${state.page === id ? "active" : ""}" data-mnav="${id}">
        ${icon(m.icon, 17)}
        <span>${esc(m.label)}</span>
      </button>`;
    }).join("");
    mNav.querySelectorAll("[data-mnav]").forEach((b) => {
      b.onclick = () => { state.page = b.dataset.mnav; render(); };
    });
  }

  function closeMobileSidebar() {
    state.mobileSidebarOpen = false;
    document.getElementById("sidebar")?.classList.remove("mobile-open");
    document.getElementById("sidebarBackdrop")?.classList.add("hidden");
  }

  function openModal(html) {
    document.getElementById("modalCard").innerHTML = html;
    document.getElementById("modalBackdrop").classList.remove("hidden");
  }

  function closeModal() {
    document.getElementById("modalBackdrop").classList.add("hidden");
  }

  function getSearchableCommands() {
    const cmds = [];
    for (const g of NAV_GROUPS) {
      for (const it of g.items) {
        cmds.push({ label: `Go to ${it.label}`, meta: g.label, run: () => { state.page = it.id; render(); } });
      }
    }
    cmds.push({ label: "Start 25m Focus Session", meta: "Action", run: () => { startTimer(allSubjects()[0], 25); state.page = "focus"; render(); } });
    cmds.push({ label: "New Task", meta: "Action", run: openQuickTaskModal });
    cmds.push({ label: "Add Exam Countdown", meta: "Action", run: openExamModal });
    cmds.push({ label: "Toggle Light / Dark Theme", meta: "Appearance", run: () => { data.prefs.colorMode = data.prefs.colorMode === "dark" ? "light" : "dark"; data.prefs.autoTheme = false; persist(); renderChrome(); } });
    for (const nb of Object.keys(data.notebooks)) {
      cmds.push({ label: `Open Notebook: ${nb}`, meta: "My Notes", run: () => { state.activeNotebook = nb; state.notesText = data.notebooks[nb]; state.page = "notes"; render(); } });
    }
    for (const t of data.tasks.filter((x) => !x.done)) {
      cmds.push({ label: `Task: ${t.title} (${t.subject})`, meta: `Due ${t.due}`, run: () => { state.page = "planner"; render(); } });
    }
    return cmds;
  }

  function openCommandPalette() {
    const cmds = getSearchableCommands();
    openModal(`
      <div class="modal-head">
        <div class="card-title">Command Palette</div>
        <button class="icon-btn" id="cmdClose">${icon("x", 16)}</button>
      </div>
      <input id="cmdInp" class="input" placeholder="Type a view, notebook, task, or command..." autofocus />
      <div id="cmdList" style="margin-top:10px;max-height:320px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;"></div>
    `);
    const inp = document.getElementById("cmdInp"), listEl = document.getElementById("cmdList");
    const draw = (q = "") => {
      const ql = q.trim().toLowerCase();
      const hits = cmds.filter((c) => !ql || c.label.toLowerCase().includes(ql) || c.meta.toLowerCase().includes(ql)).slice(0, 14);
      listEl.innerHTML = hits.map((c, i) => `
        <button class="search-item" data-cidx="${i}">
          <span>${esc(c.label)}</span>
          <span class="badge">${esc(c.meta)}</span>
        </button>
      `).join("") || `<div class="muted-text" style="padding:12px;">No matching commands found.</div>`;
      listEl.querySelectorAll("[data-cidx]").forEach((btn) => {
        btn.onclick = () => { const chosen = hits[Number(btn.dataset.cidx)]; closeModal(); chosen.run(); };
      });
    };
    draw();
    inp.oninput = (e) => draw(e.target.value);
    inp.onkeydown = (e) => { if (e.key === "Enter") { listEl.querySelector("[data-cidx]")?.click(); } };
    document.getElementById("cmdClose").onclick = closeModal;
    setTimeout(() => inp.focus(), 20);
  }

  function initTopSearch() {
    const inp = document.getElementById("topSearchInput"), dd = document.getElementById("topSearchDropdown");
    const runSearch = (q) => {
      const cmds = getSearchableCommands();
      const ql = q.trim().toLowerCase();
      const hits = cmds.filter((c) => !ql || c.label.toLowerCase().includes(ql) || c.meta.toLowerCase().includes(ql)).slice(0, 8);
      dd.innerHTML = hits.map((c, i) => `
        <button class="search-item" data-sidx="${i}">
          <span>${esc(c.label)}</span>
          <span class="badge">${esc(c.meta)}</span>
        </button>
      `).join("") || `<div class="muted-text" style="padding:8px 10px;">No matches</div>`;
      dd.classList.remove("hidden");
      dd.querySelectorAll("[data-sidx]").forEach((btn) => {
        btn.onclick = () => { const chosen = hits[Number(btn.dataset.sidx)]; dd.classList.add("hidden"); inp.value = ""; chosen.run(); };
      });
    };
    inp.onfocus = () => runSearch(inp.value);
    inp.oninput = () => runSearch(inp.value);
    document.addEventListener("click", (e) => { if (!e.target.closest("#topSearchWrap")) dd.classList.add("hidden"); });
  }

  function openQuickTaskModal(existing = null) {
    openModal(`
      <div class="modal-head">
        <div class="card-title">${existing ? "Edit Task" : "New Study Task"}</div>
        <button class="icon-btn" id="qtClose">${icon("x", 16)}</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:12px;">
        <div><label class="field-label">Subject</label><input id="qtSubj" class="input" value="${esc(existing?.subject || "")}" placeholder="e.g. Operating Systems"/></div>
        <div><label class="field-label">Task Title</label><input id="qtTitle" class="input" value="${esc(existing?.title || "")}" placeholder="e.g. Complete Virtual Memory worksheet"/></div>
        <div class="grid-2">
          <div><label class="field-label">Due Date</label><input id="qtDue" type="date" class="input" value="${esc(existing?.due || todayISO(2))}"/></div>
          <div><label class="field-label">Estimated Hours</label><input id="qtHours" type="number" step="0.5" min="0.5" class="input" value="${existing?.hours || 2}"/></div>
        </div>
        <div>
          <label class="field-label">Difficulty (1–5): <span id="qtDiffLbl">${existing?.difficulty || 3}</span></label>
          <input id="qtDiff" type="range" min="1" max="5" value="${existing?.difficulty || 3}" style="width:100%;" />
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px;">
          <button class="btn" id="qtCancel">Cancel</button>
          <button class="btn btn-primary" id="qtSave">${existing ? "Save Changes" : "Add Task"}</button>
        </div>
      </div>
    `);
    document.getElementById("qtClose").onclick = closeModal;
    document.getElementById("qtCancel").onclick = closeModal;
    document.getElementById("qtDiff").oninput = (e) => { document.getElementById("qtDiffLbl").textContent = e.target.value; };
    document.getElementById("qtSave").onclick = () => {
      const title = document.getElementById("qtTitle").value.trim();
      if (!title) return toast("Please enter a task title.");
      const payload = {
        id: existing?.id || ("t_" + Date.now()),
        subject: document.getElementById("qtSubj").value.trim() || "General",
        title,
        due: document.getElementById("qtDue").value || todayISO(2),
        hours: Number(document.getElementById("qtHours").value || 2),
        difficulty: Number(document.getElementById("qtDiff").value || 3),
        done: Boolean(existing?.done),
      };
      if (existing) {
        const idx = data.tasks.findIndex((x) => x.id === existing.id);
        if (idx >= 0) data.tasks[idx] = payload;
      } else {
        data.tasks.push(payload);
      }
      persist(); closeModal(); toast(existing ? "Task updated." : "Task added."); render();
    };
  }

  function openExamModal() {
    openModal(`
      <div class="modal-head">
        <div class="card-title">Add Exam Countdown</div>
        <button class="icon-btn" id="exClose">${icon("x", 16)}</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:12px;">
        <div><label class="field-label">Subject</label><input id="exSubj" class="input" placeholder="e.g. DBMS"/></div>
        <div><label class="field-label">Assessment Name</label><input id="exTitle" class="input" placeholder="e.g. Midterm Examination"/></div>
        <div><label class="field-label">Date & Time</label><input id="exDate" type="datetime-local" class="input" value="${todayISO(7)}T09:00"/></div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px;">
          <button class="btn" id="exCancel">Cancel</button>
          <button class="btn btn-primary" id="exSave">Add Exam</button>
        </div>
      </div>
    `);
    document.getElementById("exClose").onclick = closeModal;
    document.getElementById("exCancel").onclick = closeModal;
    document.getElementById("exSave").onclick = () => {
      const title = document.getElementById("exTitle").value.trim();
      if (!title) return toast("Please enter an exam name.");
      data.exams.push({ id: "ex_" + Date.now(), subject: document.getElementById("exSubj").value.trim() || "Exam", title, date: document.getElementById("exDate").value || (todayISO(7) + "T09:00") });
      persist(); closeModal(); toast("Exam added to calendar."); render();
    };
  }

  // ---------------- Focus Timer & Zen Mode ----------------
  function updateTimerPill() {
    const pill = document.getElementById("globalTimerPill");
    if (!pill) return;
    const t = state.timer;
    if (!t.end && !t.pausedLeft) { pill.classList.add("hidden"); return; }
    pill.classList.remove("hidden");
    const rem = t.end ? Math.max(0, Math.ceil((t.end - Date.now()) / 1000)) : Math.ceil(t.pausedLeft);
    const m = String(Math.floor(rem / 60)).padStart(2, "0"), s = String(rem % 60).padStart(2, "0");
    pill.innerHTML = `
      <span>${esc(t.isBreak ? "Break" : t.subject)}</span>
      <span class="mono" style="font-weight:600;">${m}:${s}</span>
      <button class="btn btn-xs" id="pillPauseBtn">${t.end ? "Pause" : "Resume"}</button>
      <button class="btn btn-xs" id="pillZenBtn">Fullscreen</button>
      <button class="btn btn-xs" id="pillStopBtn">Stop</button>
    `;
    document.getElementById("pillPauseBtn").onclick = () => {
      if (t.end) { t.pausedLeft = Math.max(1, (t.end - Date.now()) / 1000); t.end = null; }
      else { t.end = Date.now() + t.pausedLeft * 1000; t.pausedLeft = null; }
      updateTimerPill();
      if (state.page === "focus") render();
    };
    document.getElementById("pillZenBtn").onclick = openZenMode;
    document.getElementById("pillStopBtn").onclick = () => {
      if (!t.isBreak) { data.garden.wilted = true; persist(); }
      t.end = null; t.pausedLeft = null; updateTimerPill();
      toast("Focus timer stopped.");
      if (state.page === "focus" || state.page === "overview") render();
    };
  }

  function startTimer(subject, minutes, isBreak = false) {
    const secs = Math.max(1, Number(minutes)) * 60;
    state.timer = { end: Date.now() + secs * 1000, pausedLeft: null, total: secs, minutes: Number(minutes), subject: isBreak ? "Break" : (subject || "General"), isBreak };
    state.timerMsg = "";
    data.garden.wilted = false;
    updateTimerPill();
  }

  function completeTimer(loggedMins = null) {
    const t = state.timer;
    if (t.isBreak) {
      state.timerMsg = "Break complete. Ready for the next study block.";
      toast("Break complete.");
    } else {
      const mins = Math.max(1, Math.round(loggedMins ?? t.minutes));
      data.sessions.push({ date: todayISO(0), subject: t.subject, minutes: mins });
      data.garden.wilted = false;
      data.garden.stage = (data.garden.stage || 0) + 1;
      if (data.garden.stage >= 4) {
        data.garden.stage = 0;
        data.garden.harvested = (data.garden.harvested || 0) + 1;
      }
      persist();
      state.timerMsg = `Completed ${mins}m of ${t.subject} (+${mins * 10} XP).`;
      toast(state.timerMsg);
      notifyUser("Focus Session Complete", state.timerMsg);
    }
    state.timer = { end: null, pausedLeft: null, total: 0, minutes: 0, subject: "General", isBreak: false };
    playBellChime();
    render();
  }

  function openZenMode() {
    const ov = document.getElementById("zenOverlay");
    if (!ov) return;
    const t = state.timer;
    const rem = t.end ? Math.max(0, (t.end - Date.now()) / 1000) : (t.pausedLeft || 1500);
    const fmt = `${String(Math.floor(rem / 60)).padStart(2, "0")}:${String(Math.floor(rem % 60)).padStart(2, "0")}`;
    ov.classList.remove("hidden");
    ov.innerHTML = `
      <span class="badge badge-accent">Distraction-Free Focus</span>
      <div class="zen-clock" id="zenClock">${fmt}</div>
      <div class="muted-text" style="font-size:15px;">${t.end || t.pausedLeft ? esc(t.subject) : "25-minute Pomodoro ready"}</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:10px;">
        ${!(t.end || t.pausedLeft)
          ? `<button class="btn btn-primary" id="zenStart25">${icon("play", 15)} Start 25m Session</button>`
          : `<button class="btn btn-primary" id="zenPauseBtn">${icon(t.end ? "pause" : "play", 15)} ${t.end ? "Pause" : "Resume"}</button>`}
        <button class="btn" id="zenRainBtn">${icon("volume-2", 15)} ${mixerState.vols.rain > 0 ? "Mute Rain" : "Ambient Rain"}</button>
        <button class="btn" id="zenExitBtn">${icon("x", 15)} Exit Fullscreen</button>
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

  // Live 500ms tick for timers, Zen mode, Quizzes, Mock exams
  setInterval(() => {
    const t = state.timer;
    if (t.end && Date.now() >= t.end) { completeTimer(); return; }
    updateTimerPill();

    const rem = t.end ? Math.max(0, (t.end - Date.now()) / 1000) : (t.pausedLeft || 0);
    const zenClock = document.getElementById("zenClock");
    if (zenClock && (t.end || t.pausedLeft)) {
      zenClock.textContent = `${String(Math.floor(rem / 60)).padStart(2, "0")}:${String(Math.floor(rem % 60)).padStart(2, "0")}`;
    }
    if (state.page === "focus" && (t.end || t.pausedLeft)) {
      const ringTime = document.getElementById("ringTime"), ringOuter = document.getElementById("ringOuter");
      if (ringTime && ringOuter) {
        const pct = Math.min(100, Math.max(0, (1 - rem / Math.max(1, t.total)) * 100));
        ringTime.textContent = `${String(Math.floor(rem / 60)).padStart(2, "0")}:${String(Math.floor(rem % 60)).padStart(2, "0")}`;
        ringOuter.style.background = `conic-gradient(var(--accent) ${pct}%, var(--muted-bg) 0)`;
      }
    }
    if (state.quizDeadline && !state.quizDone && Date.now() >= state.quizDeadline) {
      gradeActiveQuiz(); toast("Quiz time expired — automatically graded.");
    } else if (state.quizDeadline && !state.quizDone) {
      const qEl = document.getElementById("quizTimerBox");
      if (qEl) { const l = Math.max(0, Math.ceil((state.quizDeadline - Date.now()) / 1000)); qEl.textContent = `${String(Math.floor(l / 60)).padStart(2, "0")}:${String(l % 60).padStart(2, "0")}`; }
    }
    if (state.mockDeadline && !state.mockDone && Date.now() >= state.mockDeadline) {
      gradeMockExam(); toast("Mock exam time expired — automatically graded.");
    } else if (state.mockDeadline && !state.mockDone) {
      const mEl = document.getElementById("mockTimerBox");
      if (mEl) { const l = Math.max(0, Math.ceil((state.mockDeadline - Date.now()) / 1000)); mEl.textContent = `${String(Math.floor(l / 60)).padStart(2, "0")}:${String(l % 60).padStart(2, "0")}`; }
    }
  }, 500);

  // ---------------- Concept Map Canvas ----------------
  function drawConceptMapCanvas(terms) {
    const cvs = document.getElementById("conceptCanvas");
    if (!cvs) return;
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const accent = isDark ? "#6E9D7F" : "#527B61";
    const nodeBg = isDark ? "#222624" : "#FFFFFF";
    const borderCol = isDark ? "#3A413D" : "#D5D8D0";
    const ink = isDark ? "#ECEEEB" : "#202321";

    const ctx = cvs.getContext("2d"), dpr = window.devicePixelRatio || 1;
    const W = cvs.offsetWidth || 640, H = 300;
    cvs.width = W * dpr; cvs.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const nodes = [{ label: state.activeNotebook === "(Scratchpad)" ? "Notes Core" : state.activeNotebook, x: W / 2, y: H / 2, r: 24, core: true }];
    terms.slice(0, 10).forEach((t, i) => {
      const a = (i / Math.max(1, Math.min(10, terms.length))) * Math.PI * 2;
      nodes.push({ label: t, x: W / 2 + Math.cos(a) * (92 + (i % 2) * 32), y: H / 2 + Math.sin(a) * (76 + (i % 2) * 28), r: 14, core: false });
    });

    const paint = () => {
      ctx.clearRect(0, 0, W, H);
      for (let i = 1; i < nodes.length; i++) {
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(nodes[0].x, nodes[0].y);
        ctx.lineTo(nodes[i].x, nodes[i].y);
        ctx.stroke();
      }
      for (const n of nodes) {
        ctx.fillStyle = n.core ? accent : nodeBg;
        ctx.strokeStyle = n.core ? accent : borderCol;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = ink;
        ctx.font = "500 11.5px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(n.label.slice(0, 18), n.x, n.y + n.r + 14);
      }
    };

    let drag = null;
    cvs.onmousedown = (e) => {
      const r = cvs.getBoundingClientRect();
      drag = nodes.find((n) => Math.hypot(n.x - (e.clientX - r.left), n.y - (e.clientY - r.top)) < n.r + 12) || null;
    };
    cvs.onmousemove = (e) => {
      if (!drag) return;
      const r = cvs.getBoundingClientRect();
      drag.x = Math.max(36, Math.min(W - 36, e.clientX - r.left));
      drag.y = Math.max(28, Math.min(H - 30, e.clientY - r.top));
      paint();
    };
    window.addEventListener("mouseup", () => { drag = null; });
    paint();
  }

  // ---------------- Page 1: Overview Dashboard ----------------
  function renderOverview(root) {
    const uname = (data.user?.name || "").trim();
    const hr = new Date().getHours();
    const greet = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
    const dateStr = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });

    const todayMins = data.sessions.filter((s) => s.date === todayISO(0)).reduce((a, s) => a + Number(s.minutes || 0), 0);
    const goalMins = Math.max(15, Number(data.daily_goal || 120));
    const goalPct = Math.min(100, Math.round((todayMins / goalMins) * 100));
    const totalHours = (data.sessions.reduce((a, s) => a + Number(s.minutes || 0), 0) / 60).toFixed(1);
    const streak = computeStreak(data.sessions);
    const readiness = computeReadiness(data);

    const pendingTasks = data.tasks.filter((t) => !t.done).sort((a, b) => priorityScore(b) - priorityScore(a));
    const weekDays = minutesPerDay(data.sessions, 7);
    const maxW = Math.max(30, ...weekDays.map((d) => d.minutes));
    const notebooks = Object.keys(data.notebooks);
    const recentSessions = [...data.sessions].slice(-4).reverse();

    const sortedExams = [...data.exams]
      .map((ex) => ({ ...ex, diffDays: Math.ceil((new Date(ex.date) - Date.now()) / 86400000) }))
      .filter((ex) => ex.diffDays >= -1)
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(0, 3);

    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">${greet}${uname ? `, ${esc(uname)}` : ""}</h1>
          <p class="page-subtitle">${esc(dateStr)}</p>
        </div>
        <div class="page-actions">
          <button class="btn" id="ovAddTaskBtn">${icon("plus", 15)} Add Task</button>
          <button class="btn btn-primary" id="ovStartFocusBtn">${icon("play", 15)} Start Focus Session</button>
        </div>
      </div>

      <!-- Daily Goal Banner -->
      <div class="card" style="margin-bottom:18px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:10px;flex-wrap:wrap;">
          <div>
            <div class="card-title">Today's Study Progress</div>
            <div class="muted-label">${todayMins} of ${goalMins} minutes completed (${goalPct}%)</div>
          </div>
          <button class="btn btn-sm" id="ovEditGoalBtn">Adjust Daily Goal</button>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${goalPct}%"></div></div>
      </div>

      <!-- Focused Metric Strip -->
      <div class="grid-4" style="margin-bottom:20px;">
        <div class="stat-card">
          <div class="stat-label"><span>Today's Focus</span>${icon("clock", 15)}</div>
          <div class="stat-value">${todayMins}m</div>
          <div class="stat-meta">Target ${goalMins}m/day</div>
        </div>
        <div class="stat-card">
          <div class="stat-label"><span>Study Streak</span>${icon("flame", 15)}</div>
          <div class="stat-value">${streak}d</div>
          <div class="stat-meta">${streak > 0 ? "Active daily rhythm" : "Log a session today"}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label"><span>Total Study Hours</span>${icon("book-open", 15)}</div>
          <div class="stat-value">${totalHours}h</div>
          <div class="stat-meta">${data.sessions.length} logged sessions</div>
        </div>
        <div class="stat-card">
          <div class="stat-label"><span>Exam Readiness</span>${icon("target", 15)}</div>
          <div class="stat-value">${readiness}%</div>
          <div class="stat-meta">${pendingTasks.length} pending tasks</div>
        </div>
      </div>

      <div class="layout-split">
        <!-- Primary Left Column -->
        <div style="display:flex;flex-direction:column;gap:18px;">
          <section class="card">
            <div class="card-header">
              <div>
                <div class="card-title">Today's Tasks & Priorities</div>
                <div class="muted-label">Ordered by deadline proximity and difficulty</div>
              </div>
              <button class="btn btn-sm" id="ovViewPlannerBtn">Open Planner</button>
            </div>
            <div>
              ${pendingTasks.slice(0, 6).map((t) => {
                const pm = priorityMeta(t);
                return `<div class="list-row">
                  <label style="display:flex;align-items:center;gap:10px;cursor:pointer;min-width:0;flex:1;">
                    <input type="checkbox" data-ovdone="${esc(t.id)}" />
                    <span style="min-width:0;">
                      <div style="font-weight:500;">${esc(t.title)}</div>
                      <div class="muted-label">${esc(t.subject)} · Due ${esc(t.due)} · ${t.hours}h</div>
                    </span>
                  </label>
                  <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
                    <span class="badge ${pm.cls}">${pm.label}</span>
                    <button class="btn btn-xs" data-ovfoc="${esc(t.subject)}" title="Start Focus">${icon("play", 12)}</button>
                  </div>
                </div>`;
              }).join("") || `<div class="muted-text" style="padding:12px 0;">All scheduled tasks are completed. Add a new task or load sample workspace data in Settings.</div>`}
            </div>
          </section>

          <section class="card">
            <div class="card-header">
              <div>
                <div class="card-title">Weekly Activity</div>
                <div class="muted-label">Minutes focused across the last 7 days</div>
              </div>
              <button class="btn btn-sm" id="ovViewAnalyticsBtn">Full Analytics</button>
            </div>
            <div class="bar-chart">
              ${weekDays.map((d) => {
                const hPct = Math.round((d.minutes / maxW) * 100);
                const lbl = new Date(d.iso + "T00:00:00").toLocaleDateString(undefined, { weekday: "short" });
                return `<div class="bar-col" title="${d.iso}: ${d.minutes} mins">
                  <span class="muted-label mono" style="font-size:10.5px;">${d.minutes || ""}</span>
                  <div class="bar-track"><div class="bar-fill" style="height:${d.minutes ? Math.max(6, hPct) : 0}%"></div></div>
                  <span class="bar-lbl">${esc(lbl)}</span>
                </div>`;
              }).join("")}
            </div>
          </section>
        </div>

        <!-- Contextual Right Column -->
        <div style="display:flex;flex-direction:column;gap:18px;">
          <section class="card">
            <div class="card-header">
              <div class="card-title">Upcoming Deadlines & Exams</div>
              <button class="btn btn-xs" id="ovAddExamBtn">${icon("plus", 12)} Exam</button>
            </div>
            ${sortedExams.map((ex) => `
              <div class="list-row">
                <div>
                  <div style="font-weight:500;">${esc(ex.title)}</div>
                  <div class="muted-label">${esc(ex.subject)} · ${esc(ex.date.replace("T", " "))}</div>
                </div>
                <span class="badge ${ex.diffDays <= 3 ? "badge-danger" : "badge-accent"} mono">${ex.diffDays <= 0 ? "Today" : `${ex.diffDays}d`}</span>
              </div>
            `).join("") || `<div class="muted-label">No upcoming exams scheduled.</div>`}
          </section>

          <section class="card">
            <div class="card-header">
              <div class="card-title">Habit Progress</div>
              <button class="btn btn-xs" id="ovHabitsBtn">Manage</button>
            </div>
            ${data.habits.map((h) => {
              const checked = Boolean(h.history?.[todayISO(0)]);
              return `<label class="list-row" style="cursor:pointer;">
                <span style="display:flex;align-items:center;gap:9px;">
                  <input type="checkbox" data-ovhab="${esc(h.id)}" ${checked ? "checked" : ""}/>
                  <span style="${checked ? "text-decoration:line-through;color:var(--text-secondary);" : ""}">${esc(h.label)}</span>
                </span>
                <span class="badge ${checked ? "badge-accent" : ""}">${checked ? "Done" : "Pending"}</span>
              </label>`;
            }).join("")}
          </section>

          <section class="card">
            <div class="card-header">
              <div class="card-title">Recent Notebooks</div>
              <button class="btn btn-xs" id="ovNotesBtn">All Notes</button>
            </div>
            ${notebooks.slice(0, 4).map((name) => {
              const wc = (data.notebooks[name] || "").trim().split(/\s+/).filter(Boolean).length;
              return `<div class="list-row">
                <button class="btn btn-xs" style="border:0;background:transparent;padding:0;font-weight:500;" data-ovnb="${esc(name)}">${icon("file-text", 13)} ${esc(name)}</button>
                <span class="muted-label mono">${wc} words</span>
              </div>`;
            }).join("") || `<div class="muted-label">No saved notebooks yet. Open My Notes to create one.</div>`}
          </section>

          <section class="card">
            <div class="card-header">
              <div class="card-title">Recent Study Sessions</div>
            </div>
            ${recentSessions.map((s) => `
              <div class="list-row">
                <div>
                  <div style="font-weight:500;">${esc(s.subject)}</div>
                  <div class="muted-label">${esc(s.date)}</div>
                </div>
                <span class="mono badge">${s.minutes}m</span>
              </div>
            `).join("") || `<div class="muted-label">No focus sessions recorded yet.</div>`}
          </section>
        </div>
      </div>

      ${renderTeamSectionHtml()}
    `;

    document.getElementById("ovAddTaskBtn").onclick = () => openQuickTaskModal(null);
    document.getElementById("ovStartFocusBtn").onclick = () => { state.page = "focus"; render(); };
    document.getElementById("ovViewPlannerBtn").onclick = () => { state.page = "planner"; render(); };
    document.getElementById("ovViewAnalyticsBtn").onclick = () => { state.page = "analytics"; render(); };
    document.getElementById("ovAddExamBtn").onclick = openExamModal;
    document.getElementById("ovHabitsBtn").onclick = () => { state.page = "habits"; render(); };
    document.getElementById("ovNotesBtn").onclick = () => { state.page = "notes"; render(); };
    document.getElementById("ovEditGoalBtn").onclick = () => {
      openModal(`
        <div class="modal-head"><div class="card-title">Set Daily Study Goal</div><button class="icon-btn" id="glClose">${icon("x", 16)}</button></div>
        <label class="field-label">Daily target (minutes)</label>
        <input id="glInput" type="number" min="15" max="720" step="15" class="input" value="${goalMins}" />
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
          <button class="btn" id="glCancel">Cancel</button>
          <button class="btn btn-primary" id="glSave">Save Goal</button>
        </div>
      `);
      document.getElementById("glClose").onclick = closeModal;
      document.getElementById("glCancel").onclick = closeModal;
      document.getElementById("glSave").onclick = () => {
        data.daily_goal = Math.max(15, Number(document.getElementById("glInput").value || 120));
        persist(); closeModal(); toast(`Daily goal updated to ${data.daily_goal}m.`); render();
      };
    };

    root.querySelectorAll("[data-ovdone]").forEach((cb) => {
      cb.onchange = () => {
        const t = data.tasks.find((x) => x.id === cb.dataset.ovdone);
        if (t) { t.done = cb.checked; persist(); toast(`Completed "${t.title}" (+50 XP).`); render(); }
      };
    });
    root.querySelectorAll("[data-ovfoc]").forEach((btn) => {
      btn.onclick = () => { startTimer(btn.dataset.ovfoc, 25); state.page = "focus"; render(); };
    });
    root.querySelectorAll("[data-ovhab]").forEach((cb) => {
      cb.onchange = () => {
        const h = data.habits.find((x) => x.id === cb.dataset.ovhab);
        if (h) { h.history = h.history || {}; h.history[todayISO(0)] = cb.checked; persist(); render(); }
      };
    });
    root.querySelectorAll("[data-ovnb]").forEach((btn) => {
      btn.onclick = () => { state.activeNotebook = btn.dataset.ovnb; state.notesText = data.notebooks[state.activeNotebook] || ""; state.page = "notes"; render(); };
    });
    root.querySelectorAll("[data-teamedit]").forEach((btn) => {
      btn.onclick = () => openTeamEditModal(btn.dataset.teamedit);
    });
  }

  function getTeamProfiles() {
    return DEFAULT_TEAM.map((base) => {
      const ov = data.team_profiles?.[base.id] || {};
      return {
        ...base,
        photo: typeof ov.photo === "string" ? ov.photo : base.photo,
        about: typeof ov.about === "string" && ov.about.trim() ? ov.about : base.about,
        socials: { ...base.socials, ...(ov.socials || {}) },
      };
    });
  }

  function safeHref(url) {
    const u = String(url || "").trim();
    if (!u) return "";
    if (/^https?:\/\//i.test(u)) return u;
    return "https://" + u;
  }

  function renderSocialRow(member) {
    const platforms = [
      ["github", "GitHub"],
      ["instagram", "Instagram"],
      ["linkedin", "LinkedIn"],
      ["facebook", "Facebook"],
    ];
    return `<div class="social-row">
      ${platforms.map(([k, lbl]) => {
        const href = safeHref(member.socials?.[k]);
        if (href) {
          return `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer" class="social-pill linked" title="${esc(member.name)} on ${lbl}">${icon(k, 13)} ${lbl}</a>`;
        }
        return `<button type="button" class="social-pill" data-teamedit="${esc(member.id)}" title="Add ${lbl} link for ${esc(member.name)}">${icon(k, 13)} ${lbl}</button>`;
      }).join("")}
    </div>`;
  }

  function renderPhotoSlot(member, small = false) {
    const has = Boolean(member.photo);
    return `<div class="team-photo-slot ${small ? "sm" : ""} ${has ? "has-photo" : ""}">
      ${has
        ? `<img src="${esc(member.photo)}" alt="${esc(member.name)}" />`
        : `${icon("camera", small ? 14 : 17)}<span class="team-photo-initials">${esc(member.initials)}</span>${small ? "" : `<span class="team-photo-hint">Photo</span>`}`}
    </div>`;
  }

  function renderTeamSectionHtml() {
    const team = getTeamProfiles();
    const lead = team[0];
    const coDevs = team.slice(1);
    return `
      <section class="team-section" aria-label="About the Development Team">
        <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;">
          <div>
            <h2 style="font-size:18px;font-weight:600;letter-spacing:-0.015em;">About the Developers</h2>
            <p class="muted-label">Built and maintained by the Astrivo engineering team</p>
          </div>
        </div>

        <!-- Lead Developer Featured Card -->
        <div class="card">
          <div class="team-lead-card">
            ${renderPhotoSlot(lead, false)}
            <div style="flex:1;min-width:0;">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
                <div>
                  <span class="badge badge-accent" style="margin-bottom:6px;">${esc(lead.role)}</span>
                  <h3 style="font-size:18px;font-weight:600;letter-spacing:-0.01em;">${esc(lead.name)}</h3>
                </div>
                <button class="btn btn-sm" data-teamedit="${esc(lead.id)}">${icon("edit", 13)} Edit Photo & Links</button>
              </div>
              <div style="margin-top:8px;">
                <div class="muted-label" style="font-weight:600;margin-bottom:3px;">About Me</div>
                <p style="font-size:13.5px;color:var(--text-secondary);line-height:1.6;">${esc(lead.about)}</p>
              </div>
              ${renderSocialRow(lead)}
            </div>
          </div>
        </div>

        <!-- Co-Developers Grid -->
        <div>
          <div class="section-heading" style="margin-bottom:10px;color:var(--text-secondary);">Co-Developers</div>
          <div class="grid-3">
            ${coDevs.map((m) => `
              <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;">
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
                    <div style="display:flex;align-items:center;gap:12px;">
                      ${renderPhotoSlot(m, true)}
                      <div>
                        <span class="badge" style="margin-bottom:4px;">${esc(m.role)}</span>
                        <h3 class="card-title">${esc(m.name)}</h3>
                      </div>
                    </div>
                    <button class="icon-btn" data-teamedit="${esc(m.id)}" title="Edit ${esc(m.name)}">${icon("edit", 14)}</button>
                  </div>
                  <div style="margin-top:12px;">
                    <div class="muted-label" style="font-weight:600;margin-bottom:3px;">About Me</div>
                    <p style="font-size:13px;color:var(--text-secondary);line-height:1.55;">${esc(m.about)}</p>
                  </div>
                </div>
                ${renderSocialRow(m)}
              </div>
            `).join("")}
          </div>
        </div>
      </section>
    `;
  }

  function openTeamEditModal(memberId) {
    const member = getTeamProfiles().find((m) => m.id === memberId);
    if (!member) return;
    openModal(`
      <div class="modal-head">
        <div>
          <div class="card-title">${esc(member.name)} — ${esc(member.role)}</div>
          <div class="muted-label">Update photo, About Me bio, and social account URLs</div>
        </div>
        <button class="icon-btn" id="tmClose">${icon("x", 16)}</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:11px;">
        <div>
          <label class="field-label">Upload Photo (optional) or paste Image URL</label>
          <div style="display:flex;gap:8px;align-items:center;">
            <input id="tmPhotoUrl" class="input" value="${esc(member.photo || "")}" placeholder="/images/${esc(member.id)}.jpg or https://..." />
            <label class="btn" style="flex-shrink:0;">Upload<input type="file" id="tmPhotoFile" accept="image/*" style="display:none;" /></label>
          </div>
        </div>
        <div>
          <label class="field-label">About Me</label>
          <textarea id="tmAbout" class="textarea" rows="3">${esc(member.about)}</textarea>
        </div>
        <div class="grid-2">
          <div><label class="field-label">GitHub URL</label><input id="tmGit" class="input" value="${esc(member.socials.github || "")}" placeholder="https://github.com/..." /></div>
          <div><label class="field-label">Instagram URL</label><input id="tmInsta" class="input" value="${esc(member.socials.instagram || "")}" placeholder="https://instagram.com/..." /></div>
          <div><label class="field-label">LinkedIn URL</label><input id="tmLinked" class="input" value="${esc(member.socials.linkedin || "")}" placeholder="https://linkedin.com/in/..." /></div>
          <div><label class="field-label">Facebook URL</label><input id="tmFb" class="input" value="${esc(member.socials.facebook || "")}" placeholder="https://facebook.com/..." /></div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px;">
          <button class="btn" id="tmCancel">Cancel</button>
          <button class="btn btn-primary" id="tmSave">Save Profile</button>
        </div>
      </div>
    `);
    document.getElementById("tmClose").onclick = closeModal;
    document.getElementById("tmCancel").onclick = closeModal;
    document.getElementById("tmPhotoFile").onchange = (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        compressDataUrl(rd.result, 480).then((compressed) => {
          document.getElementById("tmPhotoUrl").value = compressed;
          toast("Photo ready — click Save Profile.");
        });
      };
      rd.readAsDataURL(f);
    };
    document.getElementById("tmSave").onclick = () => {
      data.team_profiles = data.team_profiles || {};
      data.team_profiles[member.id] = {
        photo: document.getElementById("tmPhotoUrl").value.trim(),
        about: document.getElementById("tmAbout").value.trim() || member.about,
        socials: {
          github: document.getElementById("tmGit").value.trim(),
          instagram: document.getElementById("tmInsta").value.trim(),
          linkedin: document.getElementById("tmLinked").value.trim(),
          facebook: document.getElementById("tmFb").value.trim(),
        },
      };
      persist(); closeModal(); toast(`Updated ${member.name}'s profile.`); render();
    };
  }

  // ---------------- Page 2: Planner (Day / Week / Month + Syllabus & GPA) ----------------
  function renderPlanner(root) {
    const subjects = allSubjects();
    const q = state.plannerQuery.trim().toLowerCase();
    const filtered = data.tasks
      .filter((t) => {
        if (state.plannerFilterStatus === "pending" && t.done) return false;
        if (state.plannerFilterStatus === "done" && !t.done) return false;
        if (state.plannerFilterSubject !== "all" && t.subject !== state.plannerFilterSubject) return false;
        if (q && !t.title.toLowerCase().includes(q) && !t.subject.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => Number(a.done) - Number(b.done) || priorityScore(b) - priorityScore(a));

    const pendingOnly = data.tasks.filter((t) => !t.done).sort((a, b) => priorityScore(b) - priorityScore(a));
    const completedCount = data.tasks.filter((t) => t.done).length;
    const taskPct = data.tasks.length ? Math.round((completedCount / data.tasks.length) * 100) : 0;

    let calendarHtml = "";
    if (state.plannerView === "day") {
      const iso = todayISO(0);
      const dayTasks = filtered.filter((t) => t.due === iso || !t.done);
      calendarHtml = `
        <div class="card">
          <div class="card-header">
            <div><div class="card-title">Today's Agenda (${iso})</div><div class="muted-label">Due today and active priority items</div></div>
          </div>
          ${dayTasks.map((t) => {
            const pm = priorityMeta(t);
            return `<div class="list-row">
              <div style="display:flex;align-items:center;gap:10px;">
                <input type="checkbox" data-pdone="${esc(t.id)}" ${t.done ? "checked" : ""}/>
                <div>
                  <div style="${t.done ? "text-decoration:line-through;color:var(--text-secondary);" : "font-weight:500;"}">${esc(t.title)}</div>
                  <div class="muted-label">${esc(t.subject)} · Due ${esc(t.due)} · ${t.hours}h</div>
                </div>
              </div>
              <div style="display:flex;gap:6px;align-items:center;">
                <span class="badge ${pm.cls}">${pm.label}</span>
                <button class="btn btn-xs" data-pfoc="${esc(t.subject)}">Focus</button>
              </div>
            </div>`;
          }).join("") || `<div class="muted-label">No tasks scheduled for today.</div>`}
        </div>
      `;
    } else if (state.plannerView === "week") {
      let cols = "";
      for (let i = 0; i < 7; i++) {
        const iso = todayISO(i), d = new Date(iso + "T00:00:00");
        const dueHere = pendingOnly.filter((t) => t.due === iso);
        const suggested = dueHere.length ? dueHere : (pendingOnly[i % Math.max(1, pendingOnly.length)] ? [pendingOnly[i % pendingOnly.length]] : []);
        const examsHere = data.exams.filter((ex) => ex.date.startsWith(iso));
        cols += `<div class="week-day-col ${i === 0 ? "is-today" : ""}">
          <div style="font-size:12px;font-weight:600;">${d.toLocaleDateString(undefined, { weekday: "short", day: "numeric" })}</div>
          ${examsHere.map((ex) => `<div class="cal-chip" style="border-color:var(--danger);color:var(--danger);">Exam: ${esc(ex.subject)}</div>`).join("")}
          ${suggested.slice(0, 3).map((t) => `<div class="cal-chip"><strong>${esc(t.subject)}</strong><br/>${esc(t.title.slice(0, 26))}</div>`).join("") || `<div class="muted-label">Open review</div>`}
        </div>`;
      }
      calendarHtml = `<div class="card"><div class="card-header"><div class="card-title">7-Day Schedule</div></div><div class="week-grid">${cols}</div></div>`;
    } else {
      const mDate = new Date(state.plannerMonthDate.getFullYear(), state.plannerMonthDate.getMonth(), 1);
      const yr = mDate.getFullYear(), mo = mDate.getMonth();
      const startOffset = mDate.getDay();
      const firstCell = new Date(yr, mo, 1 - startOffset);
      const monthTitle = mDate.toLocaleDateString(undefined, { month: "long", year: "numeric" });
      let cells = "";
      for (let c = 0; c < 35; c++) {
        const cd = new Date(firstCell.getFullYear(), firstCell.getMonth(), firstCell.getDate() + c);
        const iso = `${cd.getFullYear()}-${String(cd.getMonth() + 1).padStart(2, "0")}-${String(cd.getDate()).padStart(2, "0")}`;
        const items = data.tasks.filter((t) => t.due === iso);
        const exs = data.exams.filter((ex) => ex.date.startsWith(iso));
        cells += `<div class="month-cell ${cd.getMonth() !== mo ? "other-month" : ""} ${iso === todayISO(0) ? "is-today" : ""}">
          <span class="mono" style="font-size:11px;font-weight:600;">${cd.getDate()}</span>
          ${exs.map((ex) => `<div class="badge badge-danger" style="font-size:10px;padding:1px 4px;">${esc(ex.subject)} Exam</div>`).join("")}
          ${items.slice(0, 2).map((t) => `<div class="badge" style="font-size:10px;padding:1px 4px;max-width:100%;overflow:hidden;text-overflow:ellipsis;">${esc(t.title.slice(0, 14))}</div>`).join("")}
        </div>`;
      }
      calendarHtml = `
        <div class="card">
          <div class="card-header">
            <div class="card-title">${esc(monthTitle)}</div>
            <div style="display:flex;gap:6px;">
              <button class="btn btn-xs" id="moPrev">${icon("chevron-left", 14)}</button>
              <button class="btn btn-xs" id="moToday">Today</button>
              <button class="btn btn-xs" id="moNext">${icon("chevron-right", 14)}</button>
            </div>
          </div>
          <div class="month-weekdays"><span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span></div>
          <div class="month-grid">${cells}</div>
        </div>
      `;
    }

    const sylBySubj = {};
    for (const s of data.syllabus) {
      if (!sylBySubj[s.subject]) sylBySubj[s.subject] = [];
      sylBySubj[s.subject].push(s);
    }

    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Planner & Academic Schedule</h1>
          <p class="page-subtitle">Tasks, deadlines, exam calendar, syllabus coverage, and GPA tracking</p>
        </div>
        <div class="page-actions">
          <div class="segmented">
            <button class="seg-btn ${state.plannerTab === "schedule" ? "active" : ""}" data-ptab="schedule">Schedule & Tasks</button>
            <button class="seg-btn ${state.plannerTab === "academic" ? "active" : ""}" data-ptab="academic">Syllabus & GPA</button>
          </div>
          ${pendingOnly.length ? `<button class="btn" id="exportIcsBtn">${icon("download", 14)} Export .ics</button>` : ""}
          <button class="btn btn-primary" id="pNewTaskBtn">${icon("plus", 15)} New Task</button>
        </div>
      </div>

      ${state.plannerTab === "schedule" ? `
        <div class="card" style="margin-bottom:18px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px;">
            <span class="muted-label">Task completion: ${completedCount}/${data.tasks.length} (${taskPct}%)</span>
            <div class="segmented">
              <button class="seg-btn ${state.plannerView === "day" ? "active" : ""}" data-pview="day">Day</button>
              <button class="seg-btn ${state.plannerView === "week" ? "active" : ""}" data-pview="week">Week</button>
              <button class="seg-btn ${state.plannerView === "month" ? "active" : ""}" data-pview="month">Month</button>
            </div>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${taskPct}%"></div></div>
        </div>

        ${calendarHtml}

        <div class="card" style="margin-top:18px;">
          <div class="card-header" style="flex-wrap:wrap;">
            <div class="card-title">Task List (${filtered.length})</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <input id="pFilterQ" class="input" style="width:190px;height:31px;" value="${esc(state.plannerQuery)}" placeholder="Filter tasks..." />
              <select id="pFilterSubj" class="select" style="width:140px;height:31px;">
                <option value="all">All Subjects</option>
                ${subjects.map((s) => `<option value="${esc(s)}" ${state.plannerFilterSubject === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
              </select>
              <select id="pFilterStatus" class="select" style="width:125px;height:31px;">
                <option value="pending" ${state.plannerFilterStatus === "pending" ? "selected" : ""}>Pending</option>
                <option value="done" ${state.plannerFilterStatus === "done" ? "selected" : ""}>Completed</option>
                <option value="all" ${state.plannerFilterStatus === "all" ? "selected" : ""}>All</option>
              </select>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Task</th><th>Subject</th><th>Due Date</th><th>Priority</th><th>Est.</th><th>Actions</th></tr></thead>
              <tbody>
                ${filtered.map((t) => {
                  const pm = priorityMeta(t);
                  return `<tr>
                    <td>
                      <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
                        <input type="checkbox" data-pdone="${esc(t.id)}" ${t.done ? "checked" : ""}/>
                        <span style="${t.done ? "text-decoration:line-through;color:var(--text-secondary);" : "font-weight:500;"}">${esc(t.title)}</span>
                      </label>
                    </td>
                    <td><span class="badge">${esc(t.subject)}</span></td>
                    <td class="mono">${esc(t.due)}</td>
                    <td><span class="badge ${pm.cls}">${pm.label}</span></td>
                    <td class="mono">${t.hours}h</td>
                    <td>
                      <div style="display:flex;gap:4px;">
                        <button class="btn btn-xs" data-pfoc="${esc(t.subject)}" title="Focus">${icon("play", 12)}</button>
                        <button class="btn btn-xs" data-pedit="${esc(t.id)}" title="Edit">${icon("edit", 12)}</button>
                        <button class="btn btn-xs" data-pdel="${esc(t.id)}" title="Delete">${icon("trash-2", 12)}</button>
                      </div>
                    </td>
                  </tr>`;
                }).join("") || `<tr><td colspan="6" class="muted-text">No tasks match the selected filters.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      ` : `
        <div class="grid-2">
          <section class="card">
            <div class="card-header"><div class="card-title">Syllabus Progress Tracker</div></div>
            <div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap;">
              <input id="sylSubj" class="input" style="flex:1;min-width:110px;" placeholder="Subject"/>
              <input id="sylTop" class="input" style="flex:2;min-width:140px;" placeholder="Chapter or unit name"/>
              <button class="btn btn-primary" id="sylAddBtn">Add</button>
            </div>
            ${Object.entries(sylBySubj).map(([sub, items]) => {
              const pct = Math.round((100 * items.filter((i) => i.done).length) / items.length);
              return `<div style="margin-bottom:14px;">
                <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;"><strong>${esc(sub)}</strong><span class="mono">${pct}%</span></div>
                <div class="progress-track" style="margin-bottom:6px;"><div class="progress-fill" style="width:${pct}%"></div></div>
                ${items.map((it) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:3px 0;">
                  <label style="cursor:pointer;display:flex;align-items:center;gap:7px;"><input type="checkbox" data-syltog="${esc(it.id)}" ${it.done ? "checked" : ""}/> <span style="${it.done ? "text-decoration:line-through;color:var(--text-secondary);" : ""}">${esc(it.topic)}</span></label>
                  <button class="icon-btn" data-syldel="${esc(it.id)}">${icon("x", 13)}</button>
                </div>`).join("")}
              </div>`;
            }).join("") || `<div class="muted-label">Add units or chapters to monitor syllabus completion by subject.</div>`}
          </section>

          <section class="card">
            <div class="card-header">
              <div><div class="card-title">GPA Calculator</div><div class="muted-label">Weighted GPA: <span class="mono" style="font-weight:600;color:var(--accent);">${computeGpa()} / ${data.gpaScale}</span></div></div>
              <button class="btn btn-sm" id="toggleScaleBtn">${data.gpaScale}-pt Scale</button>
            </div>
            <div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap;">
              <input id="gpaSubj" class="input" style="flex:2;min-width:120px;" placeholder="Course name"/>
              <input id="gpaCr" type="number" min="1" max="10" value="4" class="input" style="width:70px;" title="Credits"/>
              <select id="gpaGr" class="select" style="width:78px;"><option>O</option><option>A+</option><option selected>A</option><option>B+</option><option>B</option><option>C</option><option>D</option></select>
              <button class="btn btn-primary" id="gpaAddBtn">Add</button>
            </div>
            ${data.courses.map((c) => `
              <div class="list-row">
                <span><strong>${esc(c.name)}</strong> <span class="muted-label">(${c.credits} cr)</span></span>
                <span style="display:flex;align-items:center;gap:8px;"><span class="badge badge-accent mono">${esc(c.grade)}</span><button class="icon-btn" data-gpdel="${esc(c.id)}">${icon("x", 13)}</button></span>
              </div>
            `).join("") || `<div class="muted-label">Add semester courses to calculate GPA.</div>`}
          </section>
        </div>
      `}
    `;

    root.querySelectorAll("[data-ptab]").forEach((b) => { b.onclick = () => { state.plannerTab = b.dataset.ptab; render(); }; });
    root.querySelectorAll("[data-pview]").forEach((b) => { b.onclick = () => { state.plannerView = b.dataset.pview; render(); }; });
    document.getElementById("pNewTaskBtn").onclick = () => openQuickTaskModal(null);

    if (document.getElementById("moPrev")) document.getElementById("moPrev").onclick = () => { state.plannerMonthDate = new Date(state.plannerMonthDate.getFullYear(), state.plannerMonthDate.getMonth() - 1, 1); render(); };
    if (document.getElementById("moNext")) document.getElementById("moNext").onclick = () => { state.plannerMonthDate = new Date(state.plannerMonthDate.getFullYear(), state.plannerMonthDate.getMonth() + 1, 1); render(); };
    if (document.getElementById("moToday")) document.getElementById("moToday").onclick = () => { state.plannerMonthDate = new Date(); render(); };

    if (document.getElementById("pFilterQ")) {
      document.getElementById("pFilterQ").oninput = (e) => {
        const pos = e.target.selectionStart ?? e.target.value.length;
        state.plannerQuery = e.target.value;
        render();
        const inp = document.getElementById("pFilterQ");
        if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch {} }
      };
    }
    if (document.getElementById("pFilterSubj")) document.getElementById("pFilterSubj").onchange = (e) => { state.plannerFilterSubject = e.target.value; render(); };
    if (document.getElementById("pFilterStatus")) document.getElementById("pFilterStatus").onchange = (e) => { state.plannerFilterStatus = e.target.value; render(); };

    root.querySelectorAll("[data-pdone]").forEach((cb) => {
      cb.onchange = () => {
        const t = data.tasks.find((x) => x.id === cb.dataset.pdone);
        if (t) {
          t.done = cb.checked; persist();
          if (t.done) { toast(`Completed "${t.title}" (+50 XP).`); playBellChime(); }
          render();
        }
      };
    });
    root.querySelectorAll("[data-pfoc]").forEach((b) => { b.onclick = () => { startTimer(b.dataset.pfoc, 25); state.page = "focus"; render(); }; });
    root.querySelectorAll("[data-pedit]").forEach((b) => { b.onclick = () => { const t = data.tasks.find((x) => x.id === b.dataset.pedit); if (t) openQuickTaskModal(t); }; });
    root.querySelectorAll("[data-pdel]").forEach((b) => { b.onclick = () => { data.tasks = data.tasks.filter((x) => x.id !== b.dataset.pdel); persist(); toast("Task deleted."); render(); }; });

    if (document.getElementById("sylAddBtn")) {
      document.getElementById("sylAddBtn").onclick = () => {
        const topic = document.getElementById("sylTop").value.trim(); if (!topic) return toast("Enter chapter name.");
        data.syllabus.push({ id: "sy_" + Date.now(), subject: document.getElementById("sylSubj").value.trim() || "General", topic, done: false });
        persist(); render();
      };
      root.querySelectorAll("[data-syltog]").forEach((c) => { c.onchange = () => { const it = data.syllabus.find((x) => x.id === c.dataset.syltog); if (it) it.done = c.checked; persist(); render(); }; });
      root.querySelectorAll("[data-syldel]").forEach((b) => { b.onclick = () => { data.syllabus = data.syllabus.filter((x) => x.id !== b.dataset.syldel); persist(); render(); }; });
      document.getElementById("toggleScaleBtn").onclick = () => { data.gpaScale = data.gpaScale === 10 ? 4 : 10; persist(); render(); };
      document.getElementById("gpaAddBtn").onclick = () => {
        const name = document.getElementById("gpaSubj").value.trim(); if (!name) return toast("Enter course name.");
        data.courses.push({ id: "c_" + Date.now(), name, credits: Number(document.getElementById("gpaCr").value || 4), grade: document.getElementById("gpaGr").value });
        persist(); render();
      };
      root.querySelectorAll("[data-gpdel]").forEach((b) => { b.onclick = () => { data.courses = data.courses.filter((x) => x.id !== b.dataset.gpdel); persist(); render(); }; });
    }
    if (document.getElementById("exportIcsBtn")) {
      document.getElementById("exportIcsBtn").onclick = () => {
        const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Astrivo//EN"];
        for (const t of pendingOnly) { const d = t.due.replace(/-/g, ""); lines.push("BEGIN:VEVENT", `UID:${t.id}@astrivo`, `DTSTART:${d}T180000`, `DTEND:${d}T190000`, `SUMMARY:[${t.subject}] ${t.title}`, "END:VEVENT"); }
        lines.push("END:VCALENDAR");
        const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" })); a.download = "astrivo_roadmap.ics"; a.click();
        toast("Exported calendar (.ics).");
      };
    }
  }

  // ---------------- Page 3: Distraction-Free Focus Timer ----------------
  function renderFocus(root) {
    const subs = allSubjects(), t = state.timer;
    const rem = t.end ? Math.max(0, (t.end - Date.now()) / 1000) : (t.pausedLeft || 0);
    const pct = t.total ? Math.min(100, Math.max(0, (1 - rem / t.total) * 100)) : 0;
    const m = String(Math.floor(rem / 60)).padStart(2, "0"), s = String(Math.floor(rem % 60)).padStart(2, "0");
    const todayMins = data.sessions.filter((x) => x.date === todayISO(0)).reduce((a, x) => a + Number(x.minutes || 0), 0);
    const todaySessions = data.sessions.filter((x) => x.date === todayISO(0)).length;

    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Focus Studio</h1>
          <p class="page-subtitle">Structured Pomodoro sprints, custom intervals, and ambient acoustics</p>
        </div>
        <div class="page-actions">
          <button class="btn" id="zenModeBtn">${icon("maximize-2", 15)} Fullscreen Mode</button>
        </div>
      </div>

      <div class="layout-split">
        <div class="card focus-center">
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;width:100%;max-width:440px;">
            <select id="tSubj" class="select" style="flex:1;min-width:140px;">${subs.map((x) => `<option ${x === t.subject ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>
            <input id="tMins" type="number" min="1" max="180" value="25" class="input" style="width:90px;" aria-label="Custom minutes"/>
            <button class="btn btn-primary" id="tStartCustom">Start</button>
          </div>

          <div class="ring-outer" id="ringOuter" style="background:conic-gradient(var(--accent) ${pct}%, var(--muted-bg) 0)">
            <div class="ring-inner">
              <div class="ring-time" id="ringTime">${m}:${s}</div>
              <div class="ring-sub">${t.end ? (t.isBreak ? "Break interval" : esc(t.subject)) : t.pausedLeft ? "Paused" : "Ready"}</div>
            </div>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:14px;">
            ${t.end || t.pausedLeft
              ? `<button class="btn btn-primary" id="tPause">${icon(t.end ? "pause" : "play", 15)} ${t.end ? "Pause" : "Resume"}</button>
                 <button class="btn" id="tResetBtn">Reset</button>`
              : ""}
            ${(t.end || t.pausedLeft) && !t.isBreak ? `<button class="btn btn-soft" id="tLogEarly">${icon("check", 15)} Log Elapsed</button>` : ""}
          </div>

          <div class="segmented" style="flex-wrap:wrap;">
            <button class="seg-btn" id="pre25">Pomodoro 25m</button>
            <button class="seg-btn" id="pre50">Deep 50m</button>
            <button class="seg-btn" id="preSBrk">Short Break 5m</button>
            <button class="seg-btn" id="preLBrk">Long Break 15m</button>
          </div>
          ${state.timerMsg ? `<div class="badge badge-accent" style="margin-top:12px;">${esc(state.timerMsg)}</div>` : ""}
        </div>

        <div style="display:flex;flex-direction:column;gap:16px;">
          <div class="grid-2">
            <div class="stat-card">
              <div class="stat-label"><span>Today's Focus</span></div>
              <div class="stat-value">${todayMins}m</div>
              <div class="stat-meta">${todaySessions} sessions today</div>
            </div>
            <div class="stat-card">
              <div class="stat-label"><span>Daily Goal</span></div>
              <div class="stat-value">${data.daily_goal}m</div>
              <div class="stat-meta">${Math.max(0, data.daily_goal - todayMins)}m remaining</div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div class="card-title">Ambient Soundscape</div>
              <div style="display:flex;gap:6px;">
                <button class="btn btn-xs" id="sndMuteAll">Mute</button>
                <button class="btn btn-xs" id="sndBell">Test Chime</button>
              </div>
            </div>
            <div class="mixer-grid">
              ${[["rain", "Rain"], ["cafe", "Library / Cafe"], ["fire", "Warm Hearth"], ["brown", "Brown Noise"]].map(([k, lbl]) => `
                <div class="mixer-channel">
                  <div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:12.5px;"><span>${lbl}</span><span class="mono" id="mxv_${k}">${mixerState.vols[k]}%</span></div>
                  <input type="range" min="0" max="100" value="${mixerState.vols[k]}" data-mx="${k}" style="width:100%;" />
                </div>`).join("")}
            </div>
          </div>

          <div class="card">
            <div class="card-header"><div class="card-title">Log Past Study Block</div></div>
            <div style="display:flex;gap:8px;">
              <input id="manSubj" class="input" value="${esc(subs[0])}" placeholder="Subject"/>
              <input id="manMin" type="number" class="input" value="30" min="5" max="300" style="width:86px;"/>
              <button class="btn btn-primary" id="manLogBtn">Log</button>
            </div>
          </div>

          <div class="card">
            <div class="card-header"><div class="card-title">Recent Session History</div></div>
            ${[...data.sessions].slice(-5).reverse().map((x) => `
              <div class="list-row">
                <span><strong>${esc(x.subject)}</strong> <span class="muted-label">${esc(x.date)}</span></span>
                <span class="mono badge">${x.minutes}m</span>
              </div>
            `).join("") || `<div class="muted-label">No sessions logged yet.</div>`}
          </div>
        </div>
      </div>
    `;

    const subj = () => document.getElementById("tSubj").value;
    document.getElementById("tSubj").onchange = (e) => {
      if (!t.end && !t.pausedLeft) state.timer.subject = e.target.value;
    };
    document.getElementById("zenModeBtn").onclick = openZenMode;
    document.getElementById("tStartCustom").onclick = () => { startTimer(subj(), document.getElementById("tMins").value); render(); };
    document.getElementById("pre25").onclick = () => { startTimer(subj(), 25); render(); };
    document.getElementById("pre50").onclick = () => { startTimer(subj(), 50); render(); };
    document.getElementById("preSBrk").onclick = () => { startTimer(subj(), 5, true); render(); };
    document.getElementById("preLBrk").onclick = () => { startTimer(subj(), 15, true); render(); };

    if (document.getElementById("tPause")) {
      document.getElementById("tPause").onclick = () => {
        if (t.end) { t.pausedLeft = Math.max(1, (t.end - Date.now()) / 1000); t.end = null; }
        else { t.end = Date.now() + t.pausedLeft * 1000; t.pausedLeft = null; }
        render();
      };
      document.getElementById("tResetBtn").onclick = () => {
        if (!t.isBreak) { data.garden.wilted = true; persist(); }
        t.end = null; t.pausedLeft = null; updateTimerPill(); render();
      };
    }
    if (document.getElementById("tLogEarly")) document.getElementById("tLogEarly").onclick = () => completeTimer(Math.max(1, Math.round((t.total - rem) / 60)));

    document.getElementById("sndBell").onclick = playBellChime;
    document.getElementById("sndMuteAll").onclick = () => { ["rain", "cafe", "fire", "brown"].forEach((k) => setMixerChannel(k, 0)); render(); };
    root.querySelectorAll("[data-mx]").forEach((sl) => {
      sl.oninput = () => {
        setMixerChannel(sl.dataset.mx, sl.value);
        const l = document.getElementById("mxv_" + sl.dataset.mx);
        if (l) l.textContent = sl.value + "%";
      };
    });
    document.getElementById("manLogBtn").onclick = () => {
      const mins = Math.max(1, Number(document.getElementById("manMin").value || 30));
      const s = document.getElementById("manSubj").value.trim() || "General";
      data.sessions.push({ date: todayISO(0), subject: s, minutes: mins });
      persist(); toast(`Logged ${mins}m for ${s}.`); render();
    };
  }

  // ---------------- Page 4: My Notes & Notebooks Workspace ----------------
  function renderNotes(root) {
    const nbKeys = Object.keys(data.notebooks).sort();
    const nq = state.notesSearch.trim().toLowerCase();
    const filteredKeys = nbKeys.filter((k) => !nq || k.toLowerCase().includes(nq) || (data.notebooks[k] || "").toLowerCase().includes(nq));
    const notes = state.notesText;
    const words = notes.trim() ? notes.trim().split(/\s+/).length : 0;
    const flashcardsCount = makeFlashcards(notes).length;

    let insightHtml = "";
    if (words < 30) {
      insightHtml = `<p class="muted-label">Write or import at least 30 words to enable automated summary, concept map, flashcards, and quizzes.</p>`;
    } else if (state.notesPanelTab === "summary") {
      const sents = summarizeText(notes, 4), kws = extractKeywords(notes, 10);
      insightHtml = `
        <ul style="margin:6px 0 12px 18px;line-height:1.65;">${sents.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">${kws.map((k) => `<span class="badge">${esc(k)}</span>`).join("")}</div>
      `;
    } else {
      insightHtml = `<canvas id="conceptCanvas" style="width:100%;height:300px;display:block;border:1px solid var(--border);border-radius:var(--radius-sm);cursor:grab;"></canvas>`;
    }

    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Notes & Notebooks</h1>
          <p class="page-subtitle">Organize study material, import documents or YouTube transcripts, and generate study tools</p>
        </div>
        <div class="page-actions">
          <button class="btn" id="loadSampleBtn">Load Sample OS Notes</button>
          <button class="btn" id="exportMdBtn">${icon("download", 14)} Export .md</button>
          <button class="btn btn-primary" id="goCardsBtn">${icon("layers", 14)} Study Flashcards (${flashcardsCount})</button>
        </div>
      </div>

      <div class="notes-layout">
        <!-- Notebook Sidebar -->
        <aside class="nb-sidebar">
          <div style="display:flex;gap:6px;">
            <input id="nbSearchInp" class="input" style="height:31px;" value="${esc(state.notesSearch)}" placeholder="Search notebooks..." />
          </div>
          <button class="nb-item ${state.activeNotebook === "(Scratchpad)" ? "active" : ""}" data-nb="(Scratchpad)">
            <span>Draft Scratchpad</span>
            <span class="muted-label mono">${state.activeNotebook === "(Scratchpad)" ? words : (data.notes_draft || "").trim().split(/\s+/).filter(Boolean).length}w</span>
          </button>
          <div style="border-top:1px solid var(--border);margin:2px 0;"></div>
          <div style="display:flex;flex-direction:column;gap:2px;max-height:380px;overflow-y:auto;">
            ${filteredKeys.map((k) => `
              <div style="display:flex;align-items:center;gap:4px;">
                <button class="nb-item ${state.activeNotebook === k ? "active" : ""}" data-nb="${esc(k)}">
                  <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(k)}</span>
                  <span class="muted-label mono">${(data.notebooks[k] || "").trim().split(/\s+/).filter(Boolean).length}w</span>
                </button>
                <button class="icon-btn" style="width:26px;height:26px;" data-nbdel="${esc(k)}" title="Delete">${icon("trash-2", 13)}</button>
              </div>
            `).join("") || `<div class="muted-label" style="padding:6px;">No matching notebooks.</div>`}
          </div>
        </aside>

        <!-- Main Editor & Study Actions -->
        <div style="display:flex;flex-direction:column;gap:16px;">
          <section class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
              <div style="display:flex;gap:8px;flex:1;min-width:220px;">
                <input id="nbSaveName" class="input" value="${state.activeNotebook === "(Scratchpad)" ? "" : esc(state.activeNotebook)}" placeholder="Notebook title (e.g. Operating Systems)"/>
                <button class="btn btn-primary" id="nbSaveBtn">Save</button>
              </div>
              <div style="display:flex;align-items:center;gap:10px;">
                <span class="badge" id="autosaveBadge">${esc(state.autosaveStatus)}</span>
                <span class="muted-label mono" id="notesStatsBadge">${words} words · ${Math.max(1, Math.round(words / 200))}m read</span>
              </div>
            </div>

            <div class="grid-2" style="margin-bottom:12px;">
              <label class="dropzone" id="noteDropZone">
                <span id="noteReadStatus" class="muted-label">Drop PDF, DOCX, TXT, or Image (OCR)</span>
                <span class="btn btn-xs">${icon("upload", 12)} Browse</span>
                <input type="file" id="noteFileUp" accept=".pdf,.doc,.docx,.txt,.md,.rtf,.csv,.tsv,.json,.html,.htm,.log,.png,.jpg,.jpeg,.webp,.bmp,.gif,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/*,text/*" style="display:none;"/>
              </label>
              <div style="display:flex;gap:6px;align-items:center;">
                <input id="ytUrlInp" class="input" placeholder="Paste YouTube URL to import transcript..."/>
                <button class="btn" id="ytFetchBtn">Import</button>
              </div>
            </div>

            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
              <button class="btn btn-sm" id="voiceNotesBtn">${icon("mic", 14)} Voice Dictation</button>
              <button class="btn btn-sm" id="aiPolishBtn">${icon("sparkles", 14)} AI Structure & Clean</button>
              <button class="btn btn-sm" id="goVaultFromNotesBtn">${icon("alert-circle", 14)} Mistake Vault (${data.mistake_vault.length})</button>
            </div>

            <textarea id="notesTextarea" class="editor-textarea" placeholder="Write, paste, or import lecture notes here...">${esc(notes)}</textarea>
          </section>

          <section class="card">
            <div class="card-header">
              <div class="segmented">
                <button class="seg-btn ${state.notesPanelTab === "summary" ? "active" : ""}" data-nptab="summary">Key Summary & Terms</button>
                <button class="seg-btn ${state.notesPanelTab === "map" ? "active" : ""}" data-nptab="map">Concept Map</button>
              </div>
              <div style="display:flex;gap:6px;">
                <button class="btn btn-xs" id="quickQuizFromNotesBtn">Generate Quiz</button>
              </div>
            </div>
            ${insightHtml}
          </section>
        </div>
      </div>
    `;

    document.getElementById("nbSearchInp").oninput = (e) => {
      const pos = e.target.selectionStart ?? e.target.value.length;
      state.notesSearch = e.target.value;
      render();
      const inp = document.getElementById("nbSearchInp");
      if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch {} }
    };
    root.querySelectorAll("[data-nb]").forEach((b) => {
      b.onclick = () => {
        state.activeNotebook = b.dataset.nb;
        state.notesText = b.dataset.nb === "(Scratchpad)" ? (data.notes_draft || "") : (data.notebooks[b.dataset.nb] || "");
        state.autosaveStatus = "Saved";
        render();
      };
    });
    root.querySelectorAll("[data-nbdel]").forEach((b) => {
      b.onclick = () => {
        delete data.notebooks[b.dataset.nbdel];
        if (state.activeNotebook === b.dataset.nbdel) { state.activeNotebook = "(Scratchpad)"; state.notesText = data.notes_draft || ""; }
        persist(); toast("Notebook removed."); render();
      };
    });

    document.getElementById("nbSaveBtn").onclick = () => {
      const name = document.getElementById("nbSaveName").value.trim();
      if (!name) return toast("Enter a notebook title first.");
      data.notebooks[name] = state.notesText;
      state.activeNotebook = name;
      state.autosaveStatus = "Saved";
      persist(); toast(`Saved notebook "${name}".`); render();
    };

    const ta = document.getElementById("notesTextarea");
    let saveTimer = null;
    ta.oninput = (e) => {
      state.notesText = e.target.value;
      state.autosaveStatus = "Saving...";
      const badge = document.getElementById("autosaveBadge");
      if (badge) badge.textContent = "Saving...";
      const wc = state.notesText.trim() ? state.notesText.trim().split(/\s+/).length : 0;
      const statsEl = document.getElementById("notesStatsBadge");
      if (statsEl) statsEl.textContent = `${wc} words · ${Math.max(1, Math.round(wc / 200))}m read`;
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        if (state.activeNotebook !== "(Scratchpad)") data.notebooks[state.activeNotebook] = state.notesText;
        else data.notes_draft = state.notesText;
        persist();
        state.autosaveStatus = "Saved";
        const b = document.getElementById("autosaveBadge");
        if (b) b.textContent = "Saved";
      }, 450);
    };

    document.getElementById("loadSampleBtn").onclick = () => { state.notesText = SAMPLE_NOTES; state.quiz = null; state.fcIdx = 0; state.fcFlip = false; render(); };
    document.getElementById("exportMdBtn").onclick = () => {
      const title = state.activeNotebook === "(Scratchpad)" ? "notes" : state.activeNotebook.toLowerCase().replace(/\s+/g, "_");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([state.notesText], { type: "text/markdown" }));
      a.download = `${title}.md`; a.click();
    };
    document.getElementById("goCardsBtn").onclick = () => { state.flashTab = "cards"; state.page = "flashcards"; render(); };
    document.getElementById("quickQuizFromNotesBtn").onclick = () => { state.flashTab = "quiz"; state.page = "flashcards"; render(); };
    document.getElementById("goVaultFromNotesBtn").onclick = () => { state.page = "vault"; render(); };

    document.getElementById("voiceNotesBtn").onclick = () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) return toast("Voice dictation requires a browser with SpeechRecognition support.");
      if (state._sr) { state._sr.stop(); state._sr = null; document.getElementById("voiceNotesBtn").textContent = "Voice Dictation"; return; }
      const rec = new SR(); rec.continuous = true; rec.interimResults = true; rec.lang = "en-US";
      const base = state.notesText ? state.notesText.trim() + "\n" : "";
      rec.onresult = (ev) => { let txt = ""; for (let i = 0; i < ev.results.length; i++) txt += ev.results[i][0].transcript; state.notesText = base + txt.trim(); ta.value = state.notesText; };
      rec.onend = () => { state._sr = null; const vb = document.getElementById("voiceNotesBtn"); if (vb) vb.textContent = "Voice Dictation"; };
      rec.start(); state._sr = rec; document.getElementById("voiceNotesBtn").textContent = "Stop Recording";
      toast("Listening for dictation...");
    };

    document.getElementById("aiPolishBtn").onclick = async () => {
      if (!state.notesText.trim()) return toast("Add notes first.");
      const btn = document.getElementById("aiPolishBtn"); btn.disabled = true; btn.textContent = "Structuring...";
      state.notesText = await polishWithAiIfAvailable(state.notesText, (msg) => { btn.textContent = msg; });
      if (state.activeNotebook !== "(Scratchpad)") { data.notebooks[state.activeNotebook] = state.notesText; persist(); }
      toast("Notes structured."); render();
    };

    document.getElementById("ytFetchBtn").onclick = async () => {
      const url = document.getElementById("ytUrlInp").value.trim(); if (!url) return toast("Paste a YouTube URL.");
      toast("Fetching transcript...");
      try {
        const r = await fetch(`/api/youtube?url=${encodeURIComponent(url)}`);
        const res = await r.json();
        if (!r.ok) return toast(res.error || "Unable to fetch captions.");
        state.notesText = res.transcript; state.quiz = null; toast("Transcript imported."); render();
      } catch { toast("Network error while fetching YouTube captions."); }
    };

    const handleFileUpload = async (f) => {
      if (!f) return;
      const stEl = document.getElementById("noteReadStatus");
      const setStatus = (msg) => { if (stEl) stEl.textContent = msg; };
      try {
        const text = await extractAnyFile(f, setStatus);
        if (!text || !text.trim()) return toast("No readable text found in file.");
        state.notesText = text; state.quiz = null; state.fcIdx = 0; state.fcFlip = false;
        toast(`Imported ${f.name}.`); render();
      } catch (err) {
        setStatus("Import failed");
        toast(err?.message || "Could not read file.");
      }
    };
    const fileInput = document.getElementById("noteFileUp"), dropZone = document.getElementById("noteDropZone");
    fileInput.onchange = (e) => handleFileUpload(e.target.files[0]);
    dropZone.ondragover = (e) => { e.preventDefault(); dropZone.classList.add("dragover"); };
    dropZone.ondragleave = () => dropZone.classList.remove("dragover");
    dropZone.ondrop = (e) => { e.preventDefault(); dropZone.classList.remove("dragover"); if (e.dataTransfer?.files?.[0]) handleFileUpload(e.dataTransfer.files[0]); };

    root.querySelectorAll("[data-nptab]").forEach((b) => { b.onclick = () => { state.notesPanelTab = b.dataset.nptab; render(); }; });
    if (state.notesPanelTab === "map" && words >= 30) drawConceptMapCanvas(extractKeywords(notes, 10));
  }

  // ---------------- Page 5: Flashcards & Assessments ----------------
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
        existing.add(q.question); added++;
      }
    });
    persist(); state.quizDone = true; state.quizDeadline = null;
    toast(`Quiz scored ${score}/${state.quiz.length}.${added ? ` ${added} question(s) added to Mistake Vault.` : ""}`);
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
    persist(); state.mockDone = true; state.mockDeadline = null;
    toast(`Mock exam scored ${score}/${state.mockQuiz.length}.`);
    render();
  }

  function renderFlashcards(root) {
    const notesCtx = getActiveNotesContext(state.flashSource);
    const allCards = makeFlashcards(notesCtx);
    const dueCards = state.fcDueOnly ? allCards.filter((c) => !data.cards[cardId(c)] || data.cards[cardId(c)].due <= todayISO(0)) : allCards;
    const masteredCount = allCards.filter((c) => (data.cards[cardId(c)]?.box || 0) >= 3).length;

    let tabBody = "";
    if (state.flashTab === "cards") {
      if (!dueCards.length) {
        tabBody = `<div class="card">
          <div class="card-title">No flashcards available</div>
          <p class="muted-text" style="margin-top:6px;">Load notes in My Notes (or click Sample Notes below) or uncheck "Due only" to review all cards.</p>
          <div style="margin-top:12px;"><button class="btn" id="fcLoadSampleBtn">Load Sample OS Notes</button></div>
        </div>`;
      } else {
        state.fcIdx = Math.min(state.fcIdx, dueCards.length - 1);
        const card = dueCards[state.fcIdx], box = data.cards[cardId(card)]?.box || 0;
        tabBody = `<div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <span class="muted-label mono">Card ${state.fcIdx + 1} / ${dueCards.length} · Leitner Box ${box}/5 · ${masteredCount} mastered</span>
            <label style="font-size:12.5px;display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="fcDueChk" ${state.fcDueOnly ? "checked" : ""}/> Due only</label>
          </div>
          <div class="fc-scene">
            <div class="fc-flipper ${state.fcFlip ? "flipped" : ""}" id="fcBox">
              <div class="fc-face">
                <span class="badge" style="margin-bottom:10px;">Prompt</span>
                <h3 style="font-size:18px;font-weight:600;">${esc(card.front)}</h3>
                <span class="muted-label" style="margin-top:12px;">Click card to reveal answer</span>
              </div>
              <div class="fc-face fc-back">
                <span class="badge badge-accent" style="margin-bottom:10px;">Answer</span>
                <p style="font-size:15px;line-height:1.6;max-width:540px;">${esc(card.back)}</p>
              </div>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <div style="display:flex;gap:8px;">
              <button class="btn" id="fcPrev">${icon("chevron-left", 15)} Previous</button>
              <button class="btn" id="fcFlipBtn">Flip Card</button>
              <button class="btn" id="fcNext">Next ${icon("chevron-right", 15)}</button>
            </div>
            <div style="display:flex;gap:8px;">
              <button class="btn btn-danger" id="fcSoon">Needs Review</button>
              <button class="btn btn-primary" id="fcKnow">Know It</button>
            </div>
          </div>
        </div>`;
      }
    } else if (state.flashTab === "quiz") {
      tabBody = `<div class="card">
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:14px;">
          <select id="qSpeed" class="select" style="width:165px;"><option value="0">Untimed</option><option value="60">60 Seconds</option><option value="120">2 Minutes</option></select>
          <button class="btn btn-primary" id="genQuizBtn">Generate Practice Quiz</button>
          <span id="quizTimerBox" class="mono badge badge-warning"></span>
        </div>
        ${state.quiz ? state.quiz.map((q, i) => `
          <div class="list-row" style="flex-direction:column;align-items:flex-start;">
            <div style="font-weight:500;">Q${i + 1}. ${esc(q.question)}</div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">
              ${q.options.map((o) => `<label class="mcq-option"><input type="radio" name="qz_${i}" value="${esc(o)}" ${state.quizAnswers[i] === o ? "checked" : ""} ${state.quizDone ? "disabled" : ""}/> ${esc(o)}</label>`).join("")}
            </div>
            ${state.quizDone && state.quizAnswers[i] !== q.answer ? `<div style="margin-top:6px;display:flex;align-items:center;gap:8px;"><span class="badge badge-danger">Correct answer: ${esc(q.answer)}</span><button class="btn btn-xs" data-askmiss="${i}">Ask AI Tutor</button></div>` : ""}
          </div>
        `).join("") + (!state.quizDone ? `<button class="btn btn-primary" id="submitQuizBtn" style="margin-top:14px;">Submit & Grade</button>` : `<div class="badge badge-accent" style="margin-top:12px;">Score: ${state.quiz.filter((q, i) => state.quizAnswers[i] === q.answer).length} / ${state.quiz.length}</div>`)
        : `<p class="muted-text">Generates multiple-choice questions using distractors drawn directly from your selected notes.</p>`}
      </div>`;
    } else {
      tabBody = `<div class="card">
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:14px;">
          <select id="mockTime" class="select" style="width:165px;"><option value="0">Untimed</option><option value="5">5 Minutes</option><option value="10">10 Minutes</option><option value="15">15 Minutes</option></select>
          <button class="btn btn-primary" id="startMockBtn">Start 10-Question Mock Exam</button>
          <span id="mockTimerBox" class="mono badge badge-warning"></span>
        </div>
        ${state.mockQuiz ? state.mockQuiz.map((q, i) => `
          <div class="list-row" style="flex-direction:column;align-items:flex-start;">
            <div style="font-weight:500;">Exam Q${i + 1}. ${esc(q.question)}</div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">
              ${q.options.map((o) => `<label class="mcq-option"><input type="radio" name="mq_${i}" value="${esc(o)}" ${state.mockAnswers[i] === o ? "checked" : ""} ${state.mockDone ? "disabled" : ""}/> ${esc(o)}</label>`).join("")}
            </div>
          </div>
        `).join("") + (!state.mockDone ? `<button class="btn btn-primary" id="submitMockBtn" style="margin-top:14px;">Finish Mock Exam</button>` : `<div class="badge badge-accent" style="margin-top:12px;">Exam Score: ${state.mockQuiz.filter((q, i) => state.mockAnswers[i] === q.answer).length} / ${state.mockQuiz.length}</div>`)
        : `<p class="muted-text">Combines your active scratchpad and saved notebooks into a comprehensive assessment.</p>`}
      </div>`;
    }

    const srcOpts = [["active", "Active Notes"], ["all", "All Notebooks"], ...Object.keys(data.notebooks).map((k) => [`nb:${k}`, `Notebook: ${k}`])];
    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Flashcards & Assessments</h1>
          <p class="page-subtitle">Spaced-repetition review, quick knowledge checks, and timed mock exams</p>
        </div>
        <div class="page-actions">
          <select id="fcSrcSel" class="select" style="width:200px;">${srcOpts.map(([v, l]) => `<option value="${esc(v)}" ${state.flashSource === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>
          <div class="segmented">
            <button class="seg-btn ${state.flashTab === "cards" ? "active" : ""}" data-ftab="cards">Flashcards</button>
            <button class="seg-btn ${state.flashTab === "quiz" ? "active" : ""}" data-ftab="quiz">Quiz</button>
            <button class="seg-btn ${state.flashTab === "mock" ? "active" : ""}" data-ftab="mock">Mock Exam</button>
          </div>
        </div>
      </div>
      ${tabBody}
    `;

    document.getElementById("fcSrcSel").onchange = (e) => { state.flashSource = e.target.value; state.fcIdx = 0; state.fcFlip = false; render(); };
    root.querySelectorAll("[data-ftab]").forEach((b) => { b.onclick = () => { state.flashTab = b.dataset.ftab; render(); }; });
    if (document.getElementById("fcLoadSampleBtn")) document.getElementById("fcLoadSampleBtn").onclick = () => { state.notesText = SAMPLE_NOTES; state.flashSource = "active"; render(); };

    if (state.flashTab === "cards" && dueCards.length) {
      document.getElementById("fcDueChk").onchange = (e) => { state.fcDueOnly = e.target.checked; render(); };
      const toggleFlip = () => { state.fcFlip = !state.fcFlip; document.getElementById("fcBox")?.classList.toggle("flipped", state.fcFlip); };
      document.getElementById("fcBox").onclick = toggleFlip;
      document.getElementById("fcFlipBtn").onclick = toggleFlip;
      document.getElementById("fcPrev").onclick = () => { state.fcIdx = Math.max(0, state.fcIdx - 1); state.fcFlip = false; render(); };
      document.getElementById("fcNext").onclick = () => { state.fcIdx = (state.fcIdx + 1) % dueCards.length; state.fcFlip = false; render(); };
      const rate = (knew) => {
        const cid = cardId(dueCards[state.fcIdx]), cur = data.cards[cid]?.box || 0, nextBox = knew ? Math.min(5, cur + 1) : 1;
        data.cards[cid] = { box: nextBox, due: todayISO([1, 2, 4, 8, 16][nextBox - 1]) };
        persist(); state.fcIdx++; state.fcFlip = false; render();
      };
      document.getElementById("fcKnow").onclick = () => rate(true);
      document.getElementById("fcSoon").onclick = () => rate(false);
    }
    if (state.flashTab === "quiz") {
      document.getElementById("genQuizBtn").onclick = () => {
        const qz = smartMakeQuiz(notesCtx, 5);
        if (!qz.length) return toast("Add more detailed notes (~40+ words) first.");
        state.quiz = qz; state.quizDone = false; state.quizAnswers = {};
        const sec = Number(document.getElementById("qSpeed").value || 0);
        state.quizDeadline = sec ? Date.now() + sec * 1000 : null;
        render();
      };
      root.querySelectorAll('input[name^="qz_"]').forEach((i) => { i.onchange = () => { state.quizAnswers[Number(i.name.slice(3))] = i.value; }; });
      if (document.getElementById("submitQuizBtn")) document.getElementById("submitQuizBtn").onclick = gradeActiveQuiz;
      root.querySelectorAll("[data-askmiss]").forEach((b) => { b.onclick = () => { const q = state.quiz[Number(b.dataset.askmiss)]; state.pendingTutorQ = `Explain why "${q.answer}" is correct in: ${q.source}`; state.page = "tutor"; render(); }; });
    }
    if (state.flashTab === "mock") {
      document.getElementById("startMockBtn").onclick = () => {
        const combined = [state.notesText, ...Object.values(data.notebooks)].filter(Boolean).join("\n\n");
        const mq = smartMakeQuiz(combined, 10);
        if (!mq.length) return toast("Add notes to build a mock exam.");
        state.mockQuiz = mq; state.mockDone = false; state.mockAnswers = {};
        const mins = Number(document.getElementById("mockTime").value || 0);
        state.mockDeadline = mins ? Date.now() + mins * 60000 : null;
        render();
      };
      root.querySelectorAll('input[name^="mq_"]').forEach((i) => { i.onchange = () => { state.mockAnswers[Number(i.name.slice(3))] = i.value; }; });
      if (document.getElementById("submitMockBtn")) document.getElementById("submitMockBtn").onclick = gradeMockExam;
    }
  }

  // ---------------- Page 6: AI Tutor (Q&A + Feynman Mode) ----------------
  function renderTutor(root) {
    const nbChoices = [["active", "Active Notes"], ["all", "All Notebooks"], ...Object.keys(data.notebooks).map((k) => [`nb:${k}`, `Notebook: ${k}`])];
    const msgs = state.tutorMode === "feynman" ? state.feynmanChat : state.chat;
    const suggestions = state.tutorMode === "feynman"
      ? ["Deadlock occurs when processes wait cyclically on held resources...", "Virtual memory separates logical addresses from physical RAM frames via paging..."]
      : ["Summarize the key points from my notes", "Create a structured exam checklist", "Explain deadlock conditions simply", "What are the top key terms to memorize?"];

    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">${TUTOR_NAME} AI Study Tutor</h1>
          <p class="page-subtitle">Contextual Q&A, Feynman active recall grading, OCR upload, and note synthesis</p>
        </div>
        <div class="page-actions">
          <div class="segmented">
            <button class="seg-btn ${state.tutorMode === "qa" ? "active" : ""}" data-tmode="qa">Q&A Assistant</button>
            <button class="seg-btn ${state.tutorMode === "feynman" ? "active" : ""}" data-tmode="feynman">Feynman Mode</button>
          </div>
          <button class="btn" id="tClearBtn">${icon("trash-2", 14)} Clear</button>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px;">
        <div class="grid-3">
          <div>
            <label class="field-label">Model Provider</label>
            <select id="tProv" class="select">
              <option value="offline" ${state.aiProvider === "offline" ? "selected" : ""}>Built-in Offline Tutor</option>
              <option value="gemini" ${state.aiProvider === "gemini" ? "selected" : ""}>Google Gemini</option>
              <option value="groq" ${state.aiProvider === "groq" ? "selected" : ""}>Groq Llama 3.3</option>
              <option value="claude" ${state.aiProvider === "claude" ? "selected" : ""}>Anthropic Claude</option>
            </select>
          </div>
          <div>
            <label class="field-label">Reference Context</label>
            <select id="tCtx" class="select">${nbChoices.map(([v, l]) => `<option value="${esc(v)}" ${state.tutorCtx === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>
          </div>
          <div>
            <label class="field-label">Attach Document / Image (OCR)</label>
            <label class="btn" style="width:100%;justify-content:center;">${icon("upload", 14)} <span id="tFileLbl">Upload PDF / Image / TXT</span>
              <input type="file" id="tFileUp" accept=".pdf,.doc,.docx,.txt,.md,.png,.jpg,.jpeg,.webp" style="display:none;" />
            </label>
          </div>
        </div>
        ${state.aiProvider !== "offline" ? `<div style="margin-top:12px;"><label class="field-label">${state.aiProvider.toUpperCase()} API Key (session only)</label><input id="tApiKey" type="password" class="input" value="${esc(state.apiKeys[state.aiProvider] || "")}" placeholder="Enter your API key..."/></div>` : ""}
      </div>

      <div class="card">
        <div class="chat-thread" id="chatLog">
          ${msgs.length ? msgs.map((m, i) => `
            <div class="chat-msg ${m.role}">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <span style="font-size:12px;font-weight:600;color:var(--text-secondary);">${m.role === "user" ? "You" : TUTOR_NAME}</span>
                ${m.role === "assistant" ? `<button class="btn btn-xs" data-tcopy="${i}">${icon("copy", 12)} Copy</button>` : ""}
              </div>
              <div>${formatMarkdown(m.content)}</div>
            </div>
          `).join("") : `
            <div style="padding:24px 8px;text-align:center;">
              <div class="card-title" style="margin-bottom:6px;">${state.tutorMode === "feynman" ? "Explain a concept in plain language" : "Ask a question grounded in your notes"}</div>
              <p class="muted-label" style="max-width:480px;margin:0 auto 14px;">${state.tutorMode === "feynman" ? "Write your explanation below. Nova will score concept coverage and highlight missing details." : "Responses reference your active notebook or uploaded materials automatically."}</p>
              <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;">
                ${suggestions.map((s) => `<button class="btn btn-sm" data-tsug="${esc(s)}">${esc(s)}</button>`).join("")}
              </div>
            </div>
          `}
          ${state.tutorLoading ? `<div class="chat-msg assistant muted-label">Generating response...</div>` : ""}
        </div>

        <div style="display:flex;gap:8px;margin-top:14px;padding-top:14px;border-top:1px solid var(--border);">
          <button class="btn" id="micBtn" title="Voice Input">${icon("mic", 15)}</button>
          <input id="tutorInput" class="input" placeholder="${state.tutorMode === "feynman" ? "Explain a topic as if teaching someone..." : "Ask a question about your notes..."}" />
          <button class="btn btn-primary" id="tutorSendBtn">${icon("send", 15)} Send</button>
        </div>
      </div>
    `;

    root.querySelectorAll("[data-tmode]").forEach((b) => { b.onclick = () => { state.tutorMode = b.dataset.tmode; render(); }; });
    document.getElementById("tProv").onchange = (e) => { state.aiProvider = e.target.value; render(); };
    document.getElementById("tCtx").onchange = (e) => { state.tutorCtx = e.target.value; };
    if (document.getElementById("tApiKey")) document.getElementById("tApiKey").oninput = (e) => { state.apiKeys[state.aiProvider] = e.target.value; };
    document.getElementById("tClearBtn").onclick = () => {
      if (state.tutorMode === "feynman") state.feynmanChat = [];
      else state.chat = [];
      render();
    };

    document.getElementById("tFileUp").onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      const lbl = document.getElementById("tFileLbl");
      try {
        const text = await extractAnyFile(f, (msg) => { if (lbl) lbl.textContent = msg; });
        if (!text.trim()) return toast("No text extracted from file.");
        state.notesText = (state.notesText ? state.notesText + "\n\n" : "") + text;
        state.tutorCtx = "active";
        toast(`Loaded text from ${f.name} into Active Notes context.`);
        render();
      } catch (err) {
        toast(err?.message || "Failed to process file.");
        if (lbl) lbl.textContent = "Upload PDF / Image / TXT";
      }
    };

    const inp = document.getElementById("tutorInput");
    if (state.pendingTutorQ) { inp.value = state.pendingTutorQ; state.pendingTutorQ = null; }
    root.querySelectorAll("[data-tsug]").forEach((b) => { b.onclick = () => { inp.value = b.dataset.tsug; inp.focus(); }; });
    root.querySelectorAll("[data-tcopy]").forEach((b) => {
      b.onclick = () => {
        const item = msgs[Number(b.dataset.tcopy)];
        if (item) { navigator.clipboard.writeText(item.content); toast("Copied response to clipboard."); }
      };
    });

    document.getElementById("micBtn").onclick = () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) return toast("Speech recognition requires Chrome or Edge.");
      const rec = new SR(); rec.lang = "en-US";
      rec.onresult = (e) => { inp.value = e.results[0][0].transcript; };
      rec.start(); toast("Listening...");
    };

    async function sendMsg() {
      const q = inp.value.trim(); if (!q || state.tutorLoading) return;
      const notes = getActiveNotesContext(state.tutorCtx);
      const list = state.tutorMode === "feynman" ? state.feynmanChat : state.chat;
      list.push({ role: "user", content: q });
      inp.value = "";
      state.tutorLoading = true;
      render();

      let reply = "";
      const key = state.apiKeys[state.aiProvider];
      if (state.aiProvider === "offline" || !key) {
        reply = state.tutorMode === "feynman" ? evaluateFeynmanOffline(q, notes) : smartOfflineAnswer(q, notes);
      } else {
        try {
          const sys = state.tutorMode === "feynman" ? `Grade this student's Feynman explanation against their notes (Clarity Score 0-100%, strengths, gaps):\n\n${notes.slice(0, 12000)}` : "";
          const r = await fetch("/api/ai", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ provider: state.aiProvider, apiKey: key, prompt: q, notes, history: list.slice(0, -1), systemOverride: sys }),
          });
          const out = await r.json();
          reply = out.text || `Provider notice: ${out.error || "Request failed"}\n\n${smartOfflineAnswer(q, notes)}`;
        } catch {
          reply = smartOfflineAnswer(q, notes);
        }
      }
      state.tutorLoading = false;
      list.push({ role: "assistant", content: reply });
      render();
      const log = document.getElementById("chatLog");
      if (log) log.scrollTop = log.scrollHeight;
    }
    document.getElementById("tutorSendBtn").onclick = sendMsg;
    inp.onkeydown = (e) => { if (e.key === "Enter") sendMsg(); };
  }

  // ---------------- Page 7: Co-Study Rooms ----------------
  let roomPollTimer = null;
  async function syncRoom(actionPayload = null) {
    const t = state.timer, xp = computeXP(data);
    const status = t.end ? `Focusing: ${t.subject}` : t.pausedLeft ? "Paused" : "Online";
    const body = actionPayload || { action: "heartbeat", code: state.roomCode, memberId: state.memberId, name: state.memberName, status, xp: xp.total, level: xp.level };
    try {
      const r = await fetch("/api/room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, code: state.roomCode, name: state.memberName }),
      });
      const res = await r.json();
      if (r.ok && res.room) {
        state.roomData = res.room;
        state.roomConnected = true;
        if (state.page === "rooms") drawCoStudyFeed();
      } else { state.roomConnected = false; }
    } catch { state.roomConnected = false; if (state.page === "rooms") drawCoStudyFeed(); }
  }

  function drawCoStudyFeed() {
    const feedEl = document.getElementById("coStudyFeed");
    const statusEl = document.getElementById("roomStatusBadge");
    if (statusEl) {
      statusEl.textContent = state.roomConnected === true ? "Connected" : state.roomConnected === false ? "Offline" : "Connecting...";
      statusEl.className = `badge ${state.roomConnected === true ? "badge-accent" : state.roomConnected === false ? "badge-danger" : ""}`;
    }
    if (!feedEl) return;
    if (!state.roomData) {
      feedEl.innerHTML = `<div class="card"><span class="muted-label">Waiting for room state from /api/room...</span></div>`;
      return;
    }
    const rm = state.roomData;
    const members = Object.values(rm.members || {}).sort((a, b) => b.xp - a.xp);
    let grpHtml = "";
    if (rm.timer && rm.timer.end > Date.now()) {
      const rem = Math.ceil((rm.timer.end - Date.now()) / 1000);
      grpHtml = `<div class="card" style="margin-bottom:16px;border-color:var(--accent);background:var(--accent-soft);">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span><strong>Shared Sprint:</strong> ${esc(rm.timer.topic)} <span class="muted-label">hosted by ${esc(rm.timer.host)}</span></span>
          <span class="mono" style="font-size:18px;font-weight:600;">${String(Math.floor(rem / 60)).padStart(2, "0")}:${String(rem % 60).padStart(2, "0")}</span>
        </div>
      </div>`;
    }
    feedEl.innerHTML = `${grpHtml}
      <div class="grid-2">
        <section class="card">
          <div class="card-header"><div class="card-title">Room Members (${members.length})</div><span class="badge mono">${esc(state.roomCode)}</span></div>
          ${members.map((m, i) => `
            <div class="list-row">
              <span><strong>#${i + 1} ${esc(m.name)}</strong> <span class="muted-label">Lvl ${m.level} · ${esc(m.status)}</span></span>
              <span class="mono badge badge-accent">${m.xp} XP</span>
            </div>
          `).join("") || `<div class="muted-label">No active members yet.</div>`}
        </section>
        <section class="card">
          <div class="card-header"><div class="card-title">Room Activity & Chat</div></div>
          <div style="max-height:240px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;">
            ${(rm.cheers || []).slice(-12).reverse().map((c) => `<div style="font-size:13px;padding:6px 8px;background:var(--muted-bg);border-radius:6px;">${esc(c)}</div>`).join("") || `<div class="muted-label">Send a check-in or start a group focus timer.</div>`}
          </div>
        </section>
      </div>
    `;
  }

  function renderRooms(root) {
    const inviteUrl = `${window.location.origin}/?room=${encodeURIComponent(state.roomCode)}`;
    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Co-Study Rooms</h1>
          <p class="page-subtitle">Real-time synchronized study sprint timer, member status, and live discussion</p>
        </div>
        <div class="page-actions">
          <span id="roomStatusBadge" class="badge">Connecting...</span>
          <button class="btn" id="newRoomBtn">New Room Code</button>
          <button class="btn btn-primary" id="copyInviteBtn">${icon("copy", 14)} Copy Invite Link</button>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px;">
        <div class="grid-3" style="margin-bottom:12px;">
          <div><label class="field-label">Your Display Name</label><input id="rmName" class="input" value="${esc(state.memberName)}" /></div>
          <div><label class="field-label">Room Code</label><input id="rmCode" class="input mono" value="${esc(state.roomCode)}" /></div>
          <div><label class="field-label">Shared Sprint Topic</label><input id="grpTopic" class="input" value="Deep Work Session" /></div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-primary" id="grp25Btn">${icon("play", 14)} Start 25m Sprint</button>
          <button class="btn" id="grp50Btn">${icon("play", 14)} Start 50m Sprint</button>
          <button class="btn" id="grpStopBtn">${icon("square", 14)} Stop Room Timer</button>
        </div>
      </div>

      <div id="coStudyFeed"></div>

      <div class="card" style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap;">
        <input id="rmChatInp" class="input" style="flex:1;min-width:200px;" placeholder="Share a status update or question with the room..." />
        <button class="btn btn-primary" id="rmSendBtn">Send</button>
        <button class="btn" id="ch1Btn">Check-in</button>
        <button class="btn" id="ch2Btn">Deep Focus</button>
      </div>
    `;

    document.getElementById("rmName").onchange = (e) => { state.memberName = e.target.value.trim() || "Scholar"; localStorage.setItem("sb_mname", state.memberName); syncRoom(); };
    document.getElementById("rmCode").onchange = (e) => { state.roomCode = e.target.value.trim().toUpperCase() || "NIGHT-OWLS"; syncRoom(); };
    document.getElementById("newRoomBtn").onclick = () => { state.roomCode = "STUDY-" + Math.random().toString(36).slice(2, 6).toUpperCase(); syncRoom(); render(); };
    document.getElementById("copyInviteBtn").onclick = () => { navigator.clipboard.writeText(inviteUrl); toast("Invite link copied."); };
    document.getElementById("grp25Btn").onclick = () => syncRoom({ action: "start_timer", minutes: 25, topic: document.getElementById("grpTopic").value });
    document.getElementById("grp50Btn").onclick = () => syncRoom({ action: "start_timer", minutes: 50, topic: document.getElementById("grpTopic").value });
    document.getElementById("grpStopBtn").onclick = () => syncRoom({ action: "stop_timer" });
    document.getElementById("rmSendBtn").onclick = () => { const i = document.getElementById("rmChatInp"); if (!i.value.trim()) return; syncRoom({ action: "message", text: i.value.trim() }); i.value = ""; };
    document.getElementById("ch1Btn").onclick = () => syncRoom({ action: "message", prefix: "[Check-in]", text: "Starting next block." });
    document.getElementById("ch2Btn").onclick = () => syncRoom({ action: "message", prefix: "[Focus]", text: "Heads down for 25 minutes." });
    syncRoom();
    if (roomPollTimer) clearInterval(roomPollTimer);
    roomPollTimer = setInterval(() => { if (state.page === "rooms") syncRoom(); else { clearInterval(roomPollTimer); roomPollTimer = null; } }, 2500);
  }

  // ---------------- Page 8: Goals & Habits ----------------
  function renderHabits(root) {
    const days7 = Array.from({ length: 7 }, (_, i) => todayISO(i - 6));
    const gardenStages = ["Seedling", "Sprout", "Sapling", "Mature Bloom"];
    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Goals & Habits</h1>
          <p class="page-subtitle">Daily study time targets, consistency tracking, and focus milestone growth</p>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:18px;">
        <div class="card">
          <div class="card-header"><div class="card-title">Daily Study Goal</div></div>
          <div style="display:flex;gap:10px;align-items:center;">
            <input id="hbGoalInp" type="number" min="15" max="720" step="15" class="input" style="max-width:140px;" value="${data.daily_goal}"/>
            <button class="btn btn-primary" id="hbGoalSave">Update Minutes/Day</button>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><div class="card-title">Focus Streak Progression</div><span class="badge badge-accent">${data.garden.harvested} Completed Cycles</span></div>
          <div class="muted-label">4 uninterrupted study sprints complete one cycle (${esc(gardenStages[Math.min(3, data.garden.stage || 0)])} · Stage ${data.garden.stage || 0}/4)</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header" style="flex-wrap:wrap;">
          <div class="card-title">7-Day Habit Matrix</div>
          <div style="display:flex;gap:8px;">
            <input id="newHabInp" class="input" style="width:200px;height:31px;" placeholder="Add a daily habit..." />
            <button class="btn btn-primary btn-sm" id="newHabBtn">Add Habit</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Habit</th>
                ${days7.map((d) => `<th class="mono" style="text-align:center;">${d.slice(5)}</th>`).join("")}
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${data.habits.map((h) => `<tr>
                <td style="font-weight:500;">${esc(h.label)}</td>
                ${days7.map((d) => `<td style="text-align:center;"><input type="checkbox" data-hmat="${esc(h.id)}::${d}" ${h.history?.[d] ? "checked" : ""}/></td>`).join("")}
                <td style="text-align:right;"><button class="icon-btn" data-hdel="${esc(h.id)}">${icon("trash-2", 14)}</button></td>
              </tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("hbGoalSave").onclick = () => {
      data.daily_goal = Math.max(15, Number(document.getElementById("hbGoalInp").value || 120));
      persist(); toast("Daily goal saved."); render();
    };
    document.getElementById("newHabBtn").onclick = () => {
      const label = document.getElementById("newHabInp").value.trim(); if (!label) return toast("Enter habit name.");
      data.habits.push({ id: "h_" + Date.now(), label, history: {} });
      persist(); render();
    };
    root.querySelectorAll("[data-hmat]").forEach((cb) => {
      cb.onchange = () => {
        const [hid, day] = cb.dataset.hmat.split("::");
        const h = data.habits.find((x) => x.id === hid);
        if (h) { h.history = h.history || {}; h.history[day] = cb.checked; persist(); }
      };
    });
    root.querySelectorAll("[data-hdel]").forEach((b) => {
      b.onclick = () => { data.habits = data.habits.filter((x) => x.id !== b.dataset.hdel); persist(); render(); };
    });
  }

  // ---------------- Page 9: Analytics ----------------
  function renderAnalytics(root) {
    const days14 = minutesPerDay(data.sessions, 14);
    const max14 = Math.max(30, ...days14.map((d) => d.minutes));
    const heatDays = minutesPerDay(data.sessions, 84);

    const subjTotals = {};
    for (const s of data.sessions) subjTotals[s.subject || "General"] = (subjTotals[s.subject || "General"] || 0) + Number(s.minutes || 0);
    const subjEntries = Object.entries(subjTotals).sort((a, b) => b[1] - a[1]);
    const totalMins = data.sessions.reduce((a, s) => a + Number(s.minutes || 0), 0);
    const quizTotalQ = data.quizzes.reduce((a, q) => a + Number(q.total || 0), 0);
    const quizRight = data.quizzes.reduce((a, q) => a + Number(q.score || 0), 0);
    const quizPct = quizTotalQ ? Math.round((quizRight / quizTotalQ) * 100) : 0;

    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Study Analytics</h1>
          <p class="page-subtitle">Recorded study volume, subject distribution, consistency heatmap, and session logs</p>
        </div>
        <div class="page-actions">
          <button class="btn" id="exportWrappedBtn">${icon("download", 14)} Export Summary Card (PNG)</button>
        </div>
      </div>

      <div class="grid-4" style="margin-bottom:18px;">
        <div class="stat-card"><div class="stat-label">Total Study Time</div><div class="stat-value">${(totalMins / 60).toFixed(1)}h</div><div class="stat-meta">${totalMins} minutes total</div></div>
        <div class="stat-card"><div class="stat-label">Current Streak</div><div class="stat-value">${computeStreak(data.sessions)}d</div><div class="stat-meta">Consecutive active days</div></div>
        <div class="stat-card"><div class="stat-label">Quiz Accuracy</div><div class="stat-value">${quizPct}%</div><div class="stat-meta">${data.quizzes.length} assessments taken</div></div>
        <div class="stat-card"><div class="stat-label">Tasks Completed</div><div class="stat-value">${data.tasks.filter((t) => t.done).length}/${data.tasks.length}</div><div class="stat-meta">Readiness ${computeReadiness(data)}%</div></div>
      </div>

      <div class="grid-2" style="margin-bottom:18px;">
        <section class="card">
          <div class="card-header"><div class="card-title">14-Day Daily Study Minutes</div></div>
          <div class="bar-chart">
            ${days14.map((d) => `<div class="bar-col" title="${d.iso}: ${d.minutes}m">
              <div class="bar-track"><div class="bar-fill" style="height:${d.minutes ? Math.max(5, Math.round((d.minutes / max14) * 100)) : 0}%"></div></div>
              <span class="bar-lbl mono" style="font-size:10px;">${d.day.slice(3)}</span>
            </div>`).join("")}
          </div>
        </section>

        <section class="card">
          <div class="card-header"><div class="card-title">Subject Distribution</div></div>
          ${subjEntries.map(([sub, mins]) => {
            const p = totalMins ? Math.round((mins / totalMins) * 100) : 0;
            return `<div style="margin-bottom:10px;">
              <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;"><strong>${esc(sub)}</strong><span class="mono muted-label">${mins}m (${p}%)</span></div>
              <div class="progress-track"><div class="progress-fill" style="width:${p}%"></div></div>
            </div>`;
          }).join("") || `<div class="muted-label">Record study sessions to populate subject distribution.</div>`}
        </section>
      </div>

      <div class="grid-2">
        <section class="card">
          <div class="card-header"><div class="card-title">12-Week Activity Heatmap</div></div>
          <div class="heatmap-grid">
            ${heatDays.map((d) => {
              const lvl = d.minutes >= 90 ? "l4" : d.minutes >= 45 ? "l3" : d.minutes >= 20 ? "l2" : d.minutes > 0 ? "l1" : "";
              return `<div class="hm-cell ${lvl}" title="${d.iso}: ${d.minutes}m"></div>`;
            }).join("")}
          </div>
        </section>

        <section class="card">
          <div class="card-header"><div class="card-title">Study History</div></div>
          <div class="table-wrap" style="max-height:240px;overflow-y:auto;">
            <table class="data-table">
              <thead><tr><th>Date</th><th>Subject</th><th>Duration</th></tr></thead>
              <tbody>
                ${[...data.sessions].reverse().slice(0, 20).map((s) => `<tr><td class="mono">${esc(s.date)}</td><td>${esc(s.subject)}</td><td class="mono">${s.minutes}m</td></tr>`).join("") || `<tr><td colspan="3" class="muted-text">No sessions recorded.</td></tr>`}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    `;

    document.getElementById("exportWrappedBtn").onclick = () => {
      const cvs = document.createElement("canvas"); cvs.width = 900; cvs.height = 500;
      const ctx = cvs.getContext("2d");
      ctx.fillStyle = "#F7F6F2"; ctx.fillRect(0, 0, 900, 500);
      ctx.strokeStyle = "#E8E9E4"; ctx.lineWidth = 2; ctx.strokeRect(24, 24, 852, 452);
      ctx.fillStyle = "#527B61"; ctx.font = "600 18px sans-serif"; ctx.fillText("ASTRIVO · STUDY REPORT", 60, 80);
      ctx.fillStyle = "#202321"; ctx.font = "600 54px sans-serif"; ctx.fillText(`${(totalMins / 60).toFixed(1)} Hours Studied`, 60, 165);
      ctx.fillStyle = "#747A74"; ctx.font = "400 24px sans-serif";
      ctx.fillText(`Top Subject: ${subjEntries[0]?.[0] || "None"} (${subjEntries[0]?.[1] || 0} min)`, 60, 240);
      ctx.fillText(`Active Streak: ${computeStreak(data.sessions)} days  ·  Readiness: ${computeReadiness(data)}%`, 60, 290);
      ctx.fillText(`Quiz Accuracy: ${quizPct}%  ·  XP Level: ${computeXP(data).level}`, 60, 340);
      const a = document.createElement("a"); a.href = cvs.toDataURL("image/png"); a.download = "astrivo_study_summary.png"; a.click();
      toast("Downloaded Study Summary PNG.");
    };
  }

  // ---------------- Page 10: Mistake Vault ----------------
  function renderVault(root) {
    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Mistake Vault</h1>
          <p class="page-subtitle">Answer each previously missed question correctly twice in a row to clear it</p>
        </div>
        <div class="page-actions">
          <span class="badge badge-accent mono">${data.mistake_vault.length} active item(s)</span>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:14px;">
        ${data.mistake_vault.length ? data.mistake_vault.map((item, idx) => `
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px;">
              <div style="font-weight:600;">Q${idx + 1}. ${esc(item.question)}</div>
              <span class="badge mono">Streak ${item.streak || 0}/2</span>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
              ${item.options.map((opt) => `<label class="mcq-option"><input type="radio" name="mv_${idx}" value="${esc(opt)}" /> ${esc(opt)}</label>`).join("")}
            </div>
            <div style="display:flex;gap:8px;">
              <button class="btn btn-primary btn-sm" data-mvchk="${idx}">Verify Answer</button>
              <button class="btn btn-sm" data-mvask="${idx}">Explain with AI Tutor</button>
            </div>
          </div>
        `).join("") : `
          <div class="card">
            <div class="card-title">Mistake Vault is clear</div>
            <p class="muted-text" style="margin-top:6px;">Missed questions from Quizzes and Mock Exams will appear here for targeted mastery.</p>
          </div>
        `}
      </div>
    `;

    root.querySelectorAll("[data-mvchk]").forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.mvchk), sel = root.querySelector(`input[name="mv_${i}"]:checked`)?.value, item = data.mistake_vault[i];
        if (!sel) return toast("Select an answer first.");
        if (sel === item.answer) {
          item.streak = (item.streak || 0) + 1;
          if (item.streak >= 2) { data.mistake_vault.splice(i, 1); toast("Mastered and cleared from vault."); }
          else toast("Correct. Answer correctly one more time to clear.");
        } else { item.streak = 0; toast(`Incorrect. Expected: ${item.answer}`); }
        persist(); render();
      };
    });
    root.querySelectorAll("[data-mvask]").forEach((b) => {
      b.onclick = () => {
        const item = data.mistake_vault[Number(b.dataset.mvask)];
        state.pendingTutorQ = `Explain why "${item.answer}" is the right answer for: ${item.source || item.question}`;
        state.page = "tutor"; render();
      };
    });
  }

  // ---------------- Page 11: Achievements & Customization Rewards ----------------
  function renderAchievements(root) {
    const xp = computeXP(data);
    const balance = Math.max(0, xp.total - (data.shop.spentXp || 0));
    const totalMins = data.sessions.reduce((a, s) => a + Number(s.minutes || 0), 0);
    const streak = computeStreak(data.sessions);
    const doneTasks = data.tasks.filter((t) => t.done).length;

    const milestones = [
      { title: "First Focus Block", desc: "Complete your first recorded study session", ok: data.sessions.length >= 1 },
      { title: "Task Execution", desc: "Complete 5 scheduled tasks", ok: doneTasks >= 5 },
      { title: "Consistent Rhythm", desc: "Maintain a 3-day study streak", ok: streak >= 3 },
      { title: "Ten Hours Logged", desc: "Accumulate 600 focus minutes", ok: totalMins >= 600 },
      { title: "Assessment Readiness", desc: "Score 80%+ on any practice quiz", ok: data.quizzes.some((q) => (q.score / Math.max(1, q.total)) >= 0.8) },
      { title: "Knowledge Builder", desc: "Save 2 or more notebooks", ok: Object.keys(data.notebooks).length >= 2 },
    ];

    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Achievements & XP</h1>
          <p class="page-subtitle">Rank progression, study milestones, and unlockable profile customizations</p>
        </div>
        <div class="page-actions">
          <span class="badge badge-accent mono">${xp.total} Total XP · ${balance} Available</span>
        </div>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <div>
            <div class="card-title">Level ${xp.level} · ${esc(xp.rank)}</div>
            <div class="muted-label">${data.shop.equippedTitle ? `Equipped: ${esc(data.shop.equippedTitle.replace("title:", ""))}` : "No title equipped"}</div>
          </div>
          <span class="mono muted-label">${xp.inLvl} / 500 XP to Level ${xp.level + 1}</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${Math.round(xp.pct * 100)}%"></div></div>
      </div>

      <div class="grid-2">
        <section class="card">
          <div class="card-header"><div class="card-title">Milestones</div></div>
          ${milestones.map((m) => `
            <div class="list-row">
              <div>
                <div style="font-weight:500;">${esc(m.title)}</div>
                <div class="muted-label">${esc(m.desc)}</div>
              </div>
              <span class="badge ${m.ok ? "badge-accent" : ""}">${m.ok ? "Unlocked" : "Locked"}</span>
            </div>
          `).join("")}
        </section>

        <section class="card">
          <div class="card-header"><div class="card-title">XP Customization Rewards</div><span class="mono badge">${balance} XP</span></div>
          ${SHOP_ITEMS.map((item) => {
            const owned = data.shop.unlocked.includes(item.id);
            const equipped = data.shop.equippedTitle === item.id || data.shop.equippedSound === item.id;
            return `<div class="list-row">
              <span style="font-weight:500;">${esc(item.label)}</span>
              ${owned
                ? `<button class="btn btn-sm ${equipped ? "btn-primary" : ""}" data-eq="${esc(item.id)}">${equipped ? "Equipped" : "Equip"}</button>`
                : `<button class="btn btn-sm" data-buy="${esc(item.id)}">Unlock (${item.cost} XP)</button>`}
            </div>`;
          }).join("")}
        </section>
      </div>
    `;

    root.querySelectorAll("[data-buy]").forEach((b) => {
      b.onclick = () => {
        const item = SHOP_ITEMS.find((x) => x.id === b.dataset.buy);
        if (!item || balance < item.cost) return toast("Insufficient available XP.");
        data.shop.spentXp += item.cost;
        data.shop.unlocked.push(item.id);
        if (item.kind === "title") data.shop.equippedTitle = item.id;
        if (item.kind === "sound") data.shop.equippedSound = item.id;
        persist(); toast(`Unlocked ${item.label}.`); render();
      };
    });
    root.querySelectorAll("[data-eq]").forEach((b) => {
      b.onclick = () => {
        const item = SHOP_ITEMS.find((x) => x.id === b.dataset.eq);
        if (!item) return;
        if (item.kind === "title") data.shop.equippedTitle = data.shop.equippedTitle === item.id ? "" : item.id;
        if (item.kind === "sound") data.shop.equippedSound = item.id;
        persist(); render();
      };
    });
  }

  // ---------------- Page 12: Profile ----------------
  function renderProfile(root) {
    const u = data.user || {};
    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Profile & Notifications</h1>
          <p class="page-subtitle">Personal identity and study reminder alerts</p>
        </div>
      </div>

      <div class="grid-2">
        <section class="card">
          <div class="card-header"><div class="card-title">Student Details</div></div>
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div><label class="field-label">Full Name</label><input id="authName" class="input" value="${esc(u.name || "")}" placeholder="e.g. Abhinav"/></div>
            <div><label class="field-label">Email Address</label><input id="authEmail" type="email" class="input" value="${esc(u.email || "")}" placeholder="For session alerts (/api/notify)"/></div>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;"><input type="checkbox" id="authDesk" ${u.notifyDesktop !== false ? "checked" : ""}/> Enable Desktop Push Notifications</label>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;"><input type="checkbox" id="authMail" ${u.notifyEmail !== false ? "checked" : ""}/> Enable Email Notifications</label>
            <div style="display:flex;gap:8px;margin-top:4px;flex-wrap:wrap;">
              <button class="btn btn-primary" id="authSaveBtn">Save Profile</button>
              <button class="btn" id="authTestBtn">Test Notification</button>
              ${u.name || u.email ? `<button class="btn btn-danger" id="authSignOut">Clear Profile</button>` : ""}
            </div>
          </div>
        </section>

        <section class="card">
          <div class="card-header"><div class="card-title">About Astrivo</div></div>
          <p class="muted-text" style="margin-bottom:14px;">Academic productivity workspace built for focused revision, intelligent note structuring, spaced repetition, and collaborative study blocks.</p>
          <div class="card-muted">
            <div style="font-size:12px;font-weight:600;margin-bottom:4px;">Engineering Credits</div>
            <div class="muted-label">Main Lead Dev: Abhinav</div>
            <div class="muted-label">Co-Devs: Mrityunjay, Agrima, Aman</div>
          </div>
        </section>
      </div>
    `;

    document.getElementById("authSaveBtn").onclick = async () => {
      const name = document.getElementById("authName").value.trim(), email = document.getElementById("authEmail").value.trim();
      if (!name) return toast("Enter your name first.");
      data.user = { name, email, notifyDesktop: document.getElementById("authDesk").checked, notifyEmail: document.getElementById("authMail").checked };
      state.memberName = name; localStorage.setItem("sb_mname", name);
      if (data.user.notifyDesktop && "Notification" in window && Notification.permission === "default") await Notification.requestPermission().catch(() => {});
      persist(); toast("Profile saved."); render();
    };
    document.getElementById("authTestBtn").onclick = async () => {
      const email = document.getElementById("authEmail").value.trim(), name = document.getElementById("authName").value.trim() || "Scholar";
      if ("Notification" in window && Notification.permission !== "granted") await Notification.requestPermission().catch(() => {});
      if ("Notification" in window && Notification.permission === "granted") new Notification(APP_NAME, { body: `Alerts active for ${name}.` });
      toast("Notification test dispatched.");
      if (email) {
        try {
          const r = await fetch("/api/notify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, name, subject: `${APP_NAME} Alert Test`, message: `Your ${APP_NAME} study alerts are configured.` }) });
          const res = await r.json();
          toast(res.sent ? `Test email sent to ${email}.` : res.message || "Alert test complete.");
        } catch { toast("Could not reach /api/notify."); }
      }
    };
    if (document.getElementById("authSignOut")) {
      document.getElementById("authSignOut").onclick = () => { data.user = { name: "", email: "", notifyDesktop: true, notifyEmail: true }; persist(); toast("Profile cleared."); render(); };
    }
  }

  // ---------------- Page 13: Settings ----------------
  function renderSettings(root) {
    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Settings</h1>
          <p class="page-subtitle">Appearance, interface density, audio feedback, and sample data</p>
        </div>
      </div>

      <div class="grid-2">
        <section class="card">
          <div class="card-header"><div class="card-title">Appearance & Theme</div></div>
          <div style="display:flex;flex-direction:column;gap:14px;">
            <div>
              <label class="field-label">Color Theme</label>
              <div class="segmented">
                <button class="seg-btn ${data.prefs.colorMode === "light" && !data.prefs.autoTheme ? "active" : ""}" id="setLightBtn">Light (#F7F6F2)</button>
                <button class="seg-btn ${data.prefs.colorMode === "dark" && !data.prefs.autoTheme ? "active" : ""}" id="setDarkBtn">Dark Charcoal</button>
                <button class="seg-btn ${data.prefs.autoTheme ? "active" : ""}" id="setAutoBtn">Day / Night Auto</button>
              </div>
            </div>
            <div>
              <label class="field-label">Interface Density</label>
              <select id="setDensity" class="select">
                <option value="cozy" ${data.prefs.density === "cozy" ? "selected" : ""}>Comfortable</option>
                <option value="compact" ${data.prefs.density === "compact" ? "selected" : ""}>Compact</option>
              </select>
            </div>
          </div>
        </section>

        <section class="card">
          <div class="card-header"><div class="card-title">Workspace Data & Helpers</div></div>
          <p class="muted-label" style="margin-bottom:12px;">Populate sample Operating Systems & DBMS notes, tasks, and exams to preview every feature, or replay the Astrivo startup animation.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn" id="loadDemoBtn">Load Demo Study Workspace</button>
            <button class="btn" id="replaySplashBtn">${icon("play", 14)} Replay Intro Animation</button>
          </div>
        </section>
      </div>
    `;

    document.getElementById("setLightBtn").onclick = () => { data.prefs.colorMode = "light"; data.prefs.autoTheme = false; persist(); render(); };
    document.getElementById("setDarkBtn").onclick = () => { data.prefs.colorMode = "dark"; data.prefs.autoTheme = false; persist(); render(); };
    document.getElementById("setAutoBtn").onclick = () => { data.prefs.autoTheme = true; persist(); render(); };
    document.getElementById("setDensity").onchange = (e) => { data.prefs.density = e.target.value; persist(); applyPreferences(); };
    document.getElementById("loadDemoBtn").onclick = () => { data = demoData(); persist(); toast("Sample study dataset loaded."); state.page = "overview"; render(); };
    document.getElementById("replaySplashBtn").onclick = playAstrivoSplash;
  }

  // ---------------- Page 14: Backup & Import ----------------
  function renderBackup(root) {
    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Backup & Import</h1>
          <p class="page-subtitle">Export local JSON backups, restore saved study data, or sync via Supabase ID</p>
        </div>
      </div>

      <div class="grid-2">
        <section class="card">
          <div class="card-header"><div class="card-title">Local JSON Backup</div></div>
          <p class="muted-label" style="margin-bottom:12px;">Compatible with existing <code>study_data.json</code> exports containing all sessions, tasks, quizzes, notebooks, and flashcards.</p>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <button class="btn btn-primary" id="exportJsonBtn">${icon("download", 15)} Export study_data.json</button>
            <div>
              <label class="field-label">Import Backup (.json)</label>
              <input type="file" id="importJsonFile" accept=".json" class="input" style="padding-top:5px;" />
            </div>
          </div>
        </section>

        <section class="card">
          <div class="card-header"><div class="card-title">Cloud Sync & Reset</div></div>
          <p class="muted-label" style="margin-bottom:12px;">Optional remote synchronization via <code>/api/sync</code> when Supabase is configured.</p>
          <div style="display:flex;gap:8px;margin-bottom:16px;">
            <input type="text" id="syncIdInput" class="input" value="${esc(state.cloudSyncId)}" placeholder="Sync Profile ID"/>
            <button class="btn" id="pullCloudBtn">Pull</button>
            <button class="btn" id="pushCloudBtn">Push</button>
          </div>
          <button class="btn btn-danger" id="resetAllBtn">Reset All Local Data</button>
        </section>
      </div>
    `;

    document.getElementById("exportJsonBtn").onclick = () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      a.download = "study_data.json"; a.click(); toast("Exported study_data.json.");
    };
    document.getElementById("importJsonFile").onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { data = ensureDefaults(JSON.parse(await f.text())); persist(); toast("Imported study_data.json."); render(); }
      catch { toast("Invalid JSON backup file."); }
    };
    document.getElementById("pullCloudBtn").onclick = async () => {
      const id = document.getElementById("syncIdInput").value.trim(); if (!id) return toast("Enter a Sync ID.");
      state.cloudSyncId = id; localStorage.setItem(PROFILE_KEY, id);
      try {
        const res = await (await fetch(`/api/sync?userId=${encodeURIComponent(id)}`)).json();
        if (!res.cloud) return toast("Cloud sync unavailable (Supabase env vars not set).");
        if (res.data) { data = ensureDefaults(res.data); persist(false); toast("Restored profile from cloud."); render(); }
        else toast("No cloud data found for this ID.");
      } catch { toast("Could not reach /api/sync."); }
    };
    document.getElementById("pushCloudBtn").onclick = async () => {
      const id = document.getElementById("syncIdInput").value.trim(); if (!id) return toast("Enter a Sync ID.");
      state.cloudSyncId = id; localStorage.setItem(PROFILE_KEY, id);
      try {
        const res = await (await fetch("/api/sync", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: id, data }) })).json();
        toast(res.cloud ? "Synced to cloud." : "Saved locally.");
      } catch { toast("Saved locally."); }
    };
    document.getElementById("resetAllBtn").onclick = () => {
      if (!confirm("Reset all locally stored sessions, tasks, and notebooks?")) return;
      data = ensureDefaults({}); state.notesText = ""; state.activeNotebook = "(Scratchpad)"; persist(); toast("Workspace reset."); render();
    };
  }

  // ---------------- Global Event Wiring & Main Render ----------------
  document.getElementById("brandHomeBtn").onclick = () => { state.page = "overview"; render(); };
  document.getElementById("sidebarCollapseBtn").onclick = () => { data.prefs.sidebarCollapsed = !data.prefs.sidebarCollapsed; persist(); applyPreferences(); };
  document.getElementById("mobileMenuBtn").onclick = () => {
    state.mobileSidebarOpen = true;
    document.getElementById("sidebar")?.classList.add("mobile-open");
    document.getElementById("sidebarBackdrop")?.classList.remove("hidden");
  };
  document.getElementById("sidebarBackdrop").onclick = closeMobileSidebar;
  document.getElementById("openCmdBtn").onclick = openCommandPalette;
  document.getElementById("themeToggleBtn").onclick = () => {
    const curDark = document.documentElement.getAttribute("data-theme") === "dark";
    data.prefs.colorMode = curDark ? "light" : "dark";
    data.prefs.autoTheme = false;
    persist(); renderChrome();
  };
  document.getElementById("openCustomizeBtn").onclick = () => { state.page = "settings"; render(); };
  document.getElementById("openAuthBtn").onclick = () => { state.page = "profile"; render(); };
  document.getElementById("modalBackdrop").onclick = (e) => { if (e.target.id === "modalBackdrop") closeModal(); };

  const scratchModal = document.getElementById("scratchModal"), scratchTa = document.getElementById("scratchTextarea");
  scratchTa.value = data.scratchpad;
  document.getElementById("scratchBtn").onclick = () => scratchModal.classList.toggle("hidden");
  document.getElementById("closeScratchBtn").onclick = () => scratchModal.classList.add("hidden");
  scratchTa.oninput = () => { data.scratchpad = scratchTa.value; persist(); };

  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openCommandPalette();
    } else if (e.key === "Escape") {
      closeModal();
      closeMobileSidebar();
      document.getElementById("zenOverlay")?.classList.add("hidden");
    }
  });

  function playAstrivoSplash() {
    const overlay = document.getElementById("welcomeOverlay");
    if (!overlay) return;
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
                  <stop offset="0%" stop-color="#6E9D7F"/>
                  <stop offset="55%" stop-color="#527B61"/>
                  <stop offset="100%" stop-color="#274231"/>
                </linearGradient>
              </defs>
              <polygon points="50,8 86,86 64,86 50,52 36,86 14,86" fill="url(#flyAGrad)" stroke="#DCE8DF" stroke-width="2"/>
              <polygon points="50,56 62,84 38,84" fill="#F7F6F2"/>
            </svg>
            <div class="splash-a-trail"></div>
          </div>
        </div>
        <div class="astrivo-hero-word">${APP_NAME.toUpperCase()}</div>
        <div class="astrivo-sub-word">ACADEMIC WORKSPACE</div>
      </div>
    `;
    const delay = reduced ? 120 : 1250;
    setTimeout(() => {
      overlay.classList.add("launch-a");
      setTimeout(() => {
        document.body.classList.remove("splash-active");
        overlay.classList.add("warp-out");
        setTimeout(() => {
          overlay.classList.add("hidden");
          overlay.classList.remove("warp-out", "launch-a");
          overlay.innerHTML = "";
        }, reduced ? 80 : 460);
      }, reduced ? 60 : 340);
    }, delay);
  }

  initTopSearch();

  function render() {
    if (state.page !== "rooms" && roomPollTimer) { clearInterval(roomPollTimer); roomPollTimer = null; }
    renderChrome();
    updateTimerPill();
    const root = document.getElementById("pageRoot");
    if (!root) return;
    if (state.page === "overview") renderOverview(root);
    else if (state.page === "planner") renderPlanner(root);
    else if (state.page === "focus") renderFocus(root);
    else if (state.page === "notes") renderNotes(root);
    else if (state.page === "flashcards") renderFlashcards(root);
    else if (state.page === "tutor") renderTutor(root);
    else if (state.page === "rooms") renderRooms(root);
    else if (state.page === "habits") renderHabits(root);
    else if (state.page === "analytics") renderAnalytics(root);
    else if (state.page === "vault") renderVault(root);
    else if (state.page === "achievements") renderAchievements(root);
    else if (state.page === "profile") renderProfile(root);
    else if (state.page === "settings") renderSettings(root);
    else if (state.page === "backup") renderBackup(root);
  }

  render();
  playAstrivoSplash();
})();
