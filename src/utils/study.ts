import type {
  Flashcard,
  QuizQuestion,
  StudyData,
  StudySession,
  StudyTask,
  TeamMember,
} from "../types/study";

export const APP_NAME = "Astrivo";
export const TUTOR_NAME = "Nova";
export const STORAGE_KEY = "studybuddy_data_v1";
export const PROFILE_KEY = "studybuddy_profile_v1";

export const STOPWORDS = new Set([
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

export const SAMPLE_NOTES = `Operating Systems manage computer hardware and software resources.
A process is a program in execution that requires memory, CPU time, and I/O devices.
A thread is the smallest unit of CPU utilization within a process and shares memory with sibling threads.
CPU scheduling determines which ready process runs next on the processor using algorithms like Round Robin and Shortest Job First.
Deadlock occurs when two or more processes wait forever for resources held by each other.
The four necessary conditions for deadlock are mutual exclusion, hold and wait, no preemption, and circular wait.
Virtual memory uses paging to map logical addresses to physical memory frames so programs larger than RAM can execute.
A page fault happens when a program accesses a memory page not currently loaded in physical RAM.
Thrashing occurs when a system spends more time swapping pages than executing actual instructions.`;

export const SHOP_ITEMS = [
  { id: "title:Focused Scholar", kind: "title" as const, label: "Title: Focused Scholar", cost: 150 },
  { id: "title:Deep Work Fellow", kind: "title" as const, label: "Title: Deep Work Fellow", cost: 250 },
  { id: "title:Research Lead", kind: "title" as const, label: "Title: Research Lead", cost: 450 },
  { id: "snd:crystal", kind: "sound" as const, label: "Chime: Harmonic Triad", cost: 150 },
  { id: "snd:retro", kind: "sound" as const, label: "Chime: Soft Pulse", cost: 250 },
];

export const DEFAULT_TEAM: TeamMember[] = [
  {
    id: "abhinav",
    role: "Lead Developer",
    name: "Abhinav",
    initials: "AB",
    photo: "/images/abhinav.jpg",
    about:
      "Creator and Lead Architect of Astrivo. Spearheaded the end-to-end UI/UX redesign, React + Tailwind frontend architecture, student and admin authentication, role-based access control, SQLite/Turso persistence, and core AI study workflows.",
    socials: {
      github: "https://github.com/2Abhinav",
      instagram: "https://www.instagram.com/abhinavn_97?lqvp=eG53MTBia3c2eGQw",
      linkedin: "https://www.linkedin.com/in/abhinav-nishalya-4bb236454?utm_source=share_via&utm_content=profile&utm_medium=member_android",
      facebook: "https://www.facebook.com/share/1CvhsjmdAa/",
    },
  },
  {
    id: "mrityunjay",
    role: "Co-Developer",
    name: "Mrityunjay",
    initials: "MJ",
    photo: "/images/mrityunjay.jpg",
    about:
      "Contributed to interactive study modules, planner and schedule workflows, collaborative co-study features, and component integration across the platform.",
    socials: {
      github: "https://github.com/mjeyy26",
      instagram: "https://www.instagram.com/mrityunjeyy?lqvp=MW4wdHA1azJxN3dwcA==",
      linkedin: "https://www.linkedin.com/in/mrityunjay-jha-125b8b453/",
      facebook: "https://www.facebook.com/share/1CmHdzFhpC/",
    },
  },
  {
    id: "aman",
    role: "Co-Developer",
    name: "Aman",
    initials: "AM",
    photo: "/images/aman.jpg",
    about:
      "Contributed to responsive layout refinement, cross-device UI polish, interactive state testing, and release quality assurance.",
    socials: {
      github: "https://github.com/Aman08-hub",
      instagram: "https://www.instagram.com/_amore_mi_o?fqnt=ZnNoMm4yMHY2Z2Mw",
      linkedin: "https://www.linkedin.com/in/aman-undefined-aa5255437?utm_source=share_via&utm_content=profile&utm_medium=member_android",
      facebook: "https://www.facebook.com/share/1A76Xwc5rD/",
    },
  },
  {
    id: "agrima",
    role: "Co-Developer",
    name: "Agrima",
    initials: "AG",
    photo: "",
    about:
      "Contributed to progress analytics workflows, revision and quiz experience feedback, feature validation, and project documentation.",
    socials: { github: "", instagram: "", linkedin: "", facebook: "" },
  },
];

export function todayISO(offset = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function safeHref(url?: string): string {
  const u = String(url || "").trim();
  if (!u) return "";
  if (/^https?:\/\//i.test(u)) return u;
  return "https://" + u;
}

export function ensureDefaults(raw: unknown): StudyData {
  const d = raw && typeof raw === "object" ? (raw as Partial<StudyData>) : {};
  const habits = Array.isArray(d.habits) && d.habits.length
    ? d.habits
    : [
        { id: "h1", label: "Hydrate 2L", history: {} },
        { id: "h2", label: "20m Spaced Revision", history: {} },
        { id: "h3", label: "Problem Solving Practice", history: {} },
        { id: "h4", label: "Sleep 7+ Hours", history: {} },
      ];

  return {
    sessions: Array.isArray(d.sessions) ? d.sessions : [],
    tasks: Array.isArray(d.tasks) ? d.tasks : [],
    quizzes: Array.isArray(d.quizzes) ? d.quizzes : [],
    weak: d.weak && typeof d.weak === "object" ? d.weak : {},
    cards: d.cards && typeof d.cards === "object" ? d.cards : {},
    notebooks: d.notebooks && typeof d.notebooks === "object" ? d.notebooks : {},
    mistake_vault: Array.isArray(d.mistake_vault) ? d.mistake_vault : [],
    exams: Array.isArray(d.exams) ? d.exams : [],
    courses: Array.isArray(d.courses) ? d.courses : [],
    gpaScale: Number(d.gpaScale || 10),
    vtu_scheme: d.vtu_scheme === "2018" ? "2018" : "2022",
    vtu_subjects: Array.isArray(d.vtu_subjects) ? d.vtu_subjects : [],
    vtu_semesters: Array.isArray(d.vtu_semesters) ? d.vtu_semesters : [],
    syllabus: Array.isArray(d.syllabus) ? d.syllabus : [],
    habits,
    garden: d.garden && typeof d.garden === "object"
      ? {
          stage: Number(d.garden.stage || 0),
          wilted: Boolean(d.garden.wilted),
          harvested: Number(d.garden.harvested || 0),
          petName: String(d.garden.petName || "Sage"),
        }
      : { stage: 0, wilted: false, harvested: 0, petName: "Sage" },
    shop: d.shop && typeof d.shop === "object"
      ? {
          spentXp: Number(d.shop.spentXp || 0),
          unlocked: Array.isArray(d.shop.unlocked) ? d.shop.unlocked : [],
          equippedFrame: String(d.shop.equippedFrame || ""),
          equippedTitle: String(d.shop.equippedTitle || ""),
          equippedSound: String(d.shop.equippedSound || "bell"),
        }
      : { spentXp: 0, unlocked: [], equippedFrame: "", equippedTitle: "", equippedSound: "bell" },
    daily_goal: Number(d.daily_goal || 120),
    scratchpad: String(d.scratchpad || ""),
    notes_draft: String(d.notes_draft || ""),
    theme: String(d.theme || "Warm Academic Light"),
    prefs: d.prefs && typeof d.prefs === "object"
      ? {
          colorMode: d.prefs.colorMode === "dark" ? "dark" : "light",
          autoTheme: Boolean(d.prefs.autoTheme),
          font: d.prefs.font || "modern",
          density: d.prefs.density === "compact" ? "compact" : "cozy",
          uiSounds: Boolean(d.prefs.uiSounds),
          sidebarCollapsed: Boolean(d.prefs.sidebarCollapsed),
        }
      : { colorMode: "light", autoTheme: false, font: "modern", density: "cozy", uiSounds: false, sidebarCollapsed: false },
    user: d.user && typeof d.user === "object"
      ? {
          name: String(d.user.name || ""),
          email: String(d.user.email || ""),
          notifyDesktop: d.user.notifyDesktop !== false,
          notifyEmail: d.user.notifyEmail !== false,
        }
      : { name: "", email: "", notifyDesktop: true, notifyEmail: true },
    team_profiles: d.team_profiles && typeof d.team_profiles === "object" ? d.team_profiles : {},
    guide: d.guide && typeof d.guide === "object"
      ? {
          welcomeDismissed: Boolean(d.guide.welcomeDismissed),
          tourCompleted: Boolean(d.guide.tourCompleted),
          dontShowAgain: Boolean(d.guide.dontShowAgain),
          lastStep: Math.max(0, Number(d.guide.lastStep || 0)),
          ...(d.guide.updatedAt ? { updatedAt: String(d.guide.updatedAt) } : {}),
        }
      : {
          welcomeDismissed: false,
          tourCompleted: false,
          dontShowAgain: false,
          lastStep: 0,
        },
  };
}

export function computeStreak(sessions: StudySession[]): number {
  const days = new Set(sessions.filter((s) => s.minutes > 0).map((s) => s.date));
  let count = 0;
  let offset = days.has(todayISO(0)) ? 0 : -1;
  while (days.has(todayISO(offset))) {
    count++;
    offset--;
  }
  return count;
}

export function minutesPerDay(sessions: StudySession[], n = 14) {
  const map: Record<string, number> = {};
  for (const s of sessions) map[s.date] = (map[s.date] || 0) + Number(s.minutes || 0);
  return Array.from({ length: n }, (_, k) => {
    const iso = todayISO(-(n - 1 - k));
    return { day: iso.slice(5), iso, minutes: map[iso] || 0 };
  });
}

export function priorityScore(t: StudyTask): number {
  const daysLeft = Math.max(0, Math.round((new Date(t.due).getTime() - new Date(todayISO(0)).getTime()) / 86400000));
  return (Number(t.difficulty || 3) * 2 + Number(t.hours || 1)) / Math.max(1, daysLeft + 1);
}

export function priorityMeta(t: StudyTask): { label: string; tone: "danger" | "warning" | "neutral" } {
  const s = priorityScore(t);
  if (s >= 2.2) return { label: "High", tone: "danger" };
  if (s >= 1.0) return { label: "Medium", tone: "warning" };
  return { label: "Normal", tone: "neutral" };
}

export function computeXP(d: StudyData) {
  const total =
    d.sessions.reduce((a, s) => a + Number(s.minutes || 0), 0) * 10 +
    d.tasks.filter((t) => t.done).length * 50 +
    d.quizzes.reduce((a, q) => a + Number(q.score || 0) * 20, 0);
  const level = 1 + Math.floor(total / 500);
  const inLvl = total % 500;
  const ranks = ["Novice", "Apprentice", "Scholar", "Deep Thinker", "Strategist", "Grandmaster"];
  return { total, level, inLvl, pct: inLvl / 500, rank: ranks[Math.min(level - 1, ranks.length - 1)] };
}

export function computeReadiness(d: StudyData): number {
  const mins = d.sessions.reduce((a, s) => a + Number(s.minutes || 0), 0);
  const timeScore = Math.min(35, mins / 6);
  const taskScore = d.tasks.length ? (35 * d.tasks.filter((t) => t.done).length) / d.tasks.length : 15;
  const totQ = d.quizzes.reduce((a, q) => a + Number(q.total || 0), 0);
  const quizScore = totQ ? (30 * d.quizzes.reduce((a, q) => a + Number(q.score || 0), 0)) / totQ : 10;
  return Math.min(100, Math.round(timeScore + taskScore + quizScore));
}

export function extractKeywords(text: string, limit = 12): string[] {
  const freq: Record<string, number> = {};
  for (const w of text.toLowerCase().match(/\b[a-z][a-z0-9\-]{3,}\b/g) || []) {
    if (!STOPWORDS.has(w)) freq[w] = (freq[w] || 0) + 1;
  }
  return Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, limit).map((x) => x[0]);
}

export function summarizeText(text: string, n = 4): string[] {
  const sents = text.replace(/\r/g, "").split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.split(" ").length >= 5);
  if (sents.length <= n) return sents;
  const freq: Record<string, number> = {};
  for (const w of text.toLowerCase().match(/\b[a-z][a-z0-9\-]{2,}\b/g) || []) {
    if (!STOPWORDS.has(w)) freq[w] = (freq[w] || 0) + 1;
  }
  return sents
    .map((s, idx) => ({
      s,
      idx,
      sc: (s.toLowerCase().match(/\b[a-z][a-z0-9\-]{2,}\b/g) || []).reduce((a, w) => a + (freq[w] || 0), 0) / Math.max(4, s.split(" ").length),
    }))
    .sort((a, b) => b.sc - a.sc)
    .slice(0, n)
    .sort((a, b) => a.idx - b.idx)
    .map((x) => x.s);
}

export function cardId(card: Flashcard): string {
  return String(card.front).slice(0, 60) + "::" + String(card.back).slice(0, 40);
}

export function makeFlashcards(text: string): Flashcard[] {
  const cards: Flashcard[] = [];
  const seen = new Set<string>();
  const sents = text.replace(/\r/g, "").split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.length >= 20);
  for (const s of sents) {
    let front = "";
    let back = "";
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

export function smartMakeQuiz(notes: string, nQuestions = 5): QuizQuestion[] {
  const sents = notes.replace(/\r/g, "").split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.split(" ").length >= 6);
  const allWords = notes.match(/\b[A-Za-z][A-Za-z0-9\-]{3,}\b/g) || [];
  const seen = new Set<string>();
  const vocab: string[] = [];
  for (const w of allWords) {
    const wl = w.toLowerCase();
    if (!STOPWORDS.has(wl) && !seen.has(wl)) {
      seen.add(wl);
      vocab.push(w);
    }
  }
  if (vocab.length < 4) return [];
  const candidates: Array<{ s: string; target: string }> = [];
  for (const s of sents) {
    const ws = (s.match(/\b[A-Za-z][A-Za-z0-9\-]{3,}\b/g) || []).filter((w) => !STOPWORDS.has(w.toLowerCase()));
    if (ws.length) {
      ws.sort((a, b) => b.length - a.length);
      candidates.push({ s, target: ws[0] });
    }
  }
  candidates.sort((a, b) => b.s.split(" ").length - a.s.split(" ").length);
  const quiz: QuizQuestion[] = [];
  const used = new Set<string>();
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
    const options = [...pool.sort(() => Math.random() - 0.5).slice(0, 3), c.target].sort(() => Math.random() - 0.5);
    quiz.push({
      question: c.s.replace(new RegExp(`\\b${c.target.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`), "_____"),
      options,
      answer: c.target,
      source: c.s,
    });
    used.add(tl);
  }
  return quiz;
}

export function smartOfflineAnswer(question: string, notes: string): string {
  if (!notes.trim()) return "No notes are currently loaded. Add or select a notebook in Notes, or load sample Operating Systems notes.";
  const ql = question.toLowerCase();
  if (/(summarize|summary|overview|tl;dr|main points|key points)/.test(ql)) {
    const b = summarizeText(notes, 5);
    const k = extractKeywords(notes, 8).map((x) => `\`${x}\``).join(", ");
    return `**Summary of your notes**\n${b.map((x) => `- ${x}`).join("\n")}\n\n**Key terms:** ${k}`;
  }
  const sents = notes.replace(/\r/g, "").split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.split(" ").length >= 4);
  const terms = (ql.match(/[a-z0-9\-]{2,}/g) || []).filter((t) => !STOPWORDS.has(t));
  const scored = sents
    .map((s) => {
      const sl = s.toLowerCase();
      let sc = 0;
      for (const t of terms) {
        if (sl.includes(t)) sc += 3;
        else if (t.length >= 5 && sl.includes(t.slice(0, 5))) sc += 1.4;
      }
      if (/ is | are | means | refers to |:/.test(sl)) sc += 0.3;
      return { s, sc };
    })
    .filter((x) => x.sc > 0)
    .sort((a, b) => b.sc - a.sc);
  if (!scored.length) {
    return `No direct match found in your loaded notes.\n\n**Topics present:** ${extractKeywords(notes, 8).join(", ")}\nSwitch to Gemini, Groq, or Claude above for broader reasoning.`;
  }
  return "**Relevant excerpts from your notes:**\n" + scored.slice(0, 3).map((x) => `- ${x.s}`).join("\n");
}

export function evaluateFeynmanOffline(exp: string, notes: string): string {
  const keys = extractKeywords(notes, 12);
  if (!keys.length) return "Add notes in My Notes first so Nova can evaluate concept coverage against them.";
  const low = exp.toLowerCase();
  const covered = keys.filter((k) => low.includes(k.toLowerCase()));
  const missed = keys.filter((k) => !low.includes(k.toLowerCase()));
  const pct = Math.round((100 * covered.length) / keys.length);
  const verdict = pct >= 65 ? "Strong explanation" : pct >= 35 ? "Solid foundation — a few gaps remain" : "Incomplete coverage — review key concepts";
  return `**${verdict} (${pct}% Concept Coverage)**\n\n**Covered:** ${covered.join(", ") || "None yet"}\n**Missed:** ${missed.slice(0, 6).join(", ") || "None"}\n\n${missed[0] ? smartOfflineAnswer(missed[0], notes) : ""}`;
}

export function allSubjects(d: StudyData): string[] {
  const s = new Set([...d.tasks.map((t) => t.subject), ...d.sessions.map((x) => x.subject), ...Object.keys(d.notebooks)].filter((v) => v && v.trim()));
  return s.size ? [...s].sort() : ["General"];
}

export function getActiveNotesContext(d: StudyData, notesText: string, choice = "active"): string {
  if (choice === "all") return [notesText, ...Object.values(d.notebooks)].filter(Boolean).join("\n\n");
  if (choice.startsWith("nb:")) return d.notebooks[choice.slice(3)] || "";
  return notesText || Object.values(d.notebooks).join("\n\n");
}

export function demoData(current: StudyData): StudyData {
  return ensureDefaults({
    ...current,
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
    exams: current.exams.length
      ? current.exams
      : [
          { id: "ex_demo1", subject: "OS", title: "Operating Systems Midsem", date: `${todayISO(12)}T09:30` },
          { id: "ex_demo2", subject: "DBMS", title: "Database Systems Quiz 2", date: `${todayISO(5)}T14:00` },
        ],
    notebooks: { ...current.notebooks, "Operating Systems": SAMPLE_NOTES },
  });
}

export function computeGpa(d: StudyData): string {
  if (!d.courses.length) return "0.00";
  const scale10 = d.gpaScale === 10;
  const pts10: Record<string, number> = { O: 10, "A+": 9.5, A: 9, "B+": 8, B: 7, C: 6, D: 5, F: 0 };
  const pts4: Record<string, number> = { O: 4.0, "A+": 4.0, A: 3.7, "B+": 3.3, B: 3.0, C: 2.3, D: 1.5, F: 0 };
  let totC = 0;
  let totP = 0;
  for (const c of d.courses) {
    const cr = Number(c.credits || 3);
    totC += cr;
    totP += cr * ((scale10 ? pts10 : pts4)[c.grade] ?? (scale10 ? 8 : 3.0));
  }
  return totC ? (totP / totC).toFixed(2) : "0.00";
}
