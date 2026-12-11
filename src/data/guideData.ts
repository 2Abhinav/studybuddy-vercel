export interface TourStepDef {
  id: string;
  route: string;
  title: string;
  eyebrow: string;
  description: string;
  bullets: string[];
  selectors: string[];
  preferredPlacement?: "bottom" | "top" | "right" | "left";
}

export interface PageHighlightDef {
  label: string;
  detail: string;
  selector?: string;
}

export interface PageGuideDef {
  routePrefix: string;
  title: string;
  eyebrow: string;
  summary: string;
  targetSelector: string;
  highlights: PageHighlightDef[];
  tip: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const TOUR_STEPS: TourStepDef[] = [
  {
    id: "dashboard-overview",
    route: "/dashboard",
    title: "Dashboard Overview",
    eyebrow: "Home Command Center",
    description:
      "Your academic home summarizes today's focus target ring, active study streak, exam readiness score, priority tasks, and upcoming deadlines.",
    bullets: [
      "Track daily minutes logged against your daily goal",
      "Launch a 25-minute focus sprint or add tasks directly",
      "Jump into Recent Notebooks, Exams, and Habits from one view",
    ],
    selectors: ['[data-tour="dashboard-overview"]'],
    preferredPlacement: "bottom",
  },
  {
    id: "navigation-sidebar",
    route: "/dashboard",
    title: "Navigation Sidebar",
    eyebrow: "Workspace & Account",
    description:
      "Navigate across every Astrivo study module cleanly. Workspace tools sit on top, personal insights in the middle, and account preferences below.",
    bullets: [
      "Shows live pending task and Mistake Vault badges",
      "Collapse the sidebar on desktop or use the bottom bar on mobile",
      "Includes a one-click Start 25m Sprint shortcut at the top",
    ],
    selectors: ['[data-tour="sidebar-nav"]', '[data-tour="mobile-nav"]'],
    preferredPlacement: "right",
  },
  {
    id: "notes-workspace",
    route: "/notes",
    title: "Notes & Concept Studio",
    eyebrow: "Structured Writing",
    description:
      "Organize subject notebooks, draft freely in Focus Writer mode, import PDF/DOCX/image OCR or YouTube transcripts, and generate summaries or concept maps.",
    bullets: [
      "Auto-saves changes directly to your notebooks or scratchpad",
      "Convert Term: Definition lines automatically into flashcards",
      "Toggle Focus Writer for distraction-free writing",
    ],
    selectors: ['[data-tour="notes-workspace"]'],
    preferredPlacement: "top",
  },
  {
    id: "nova-studio",
    route: "/nova",
    title: "NOVA AI Companion",
    eyebrow: "Multi-Purpose Study Agent",
    description:
      "Chat naturally with NOVA, summarize full PDFs with page citations, solve code or math, prepare exam questions, and save notes, flashcards, or tasks directly to Astrivo.",
    bullets: [
      "Switch between General, Exam Prep, Feynman, Coding, and Planner modes",
      "Attach multi-page PDFs, DOCX, TXT, or images cleanly per conversation",
      "Confirm one-click actions to save flashcards, notes, timers, or quizzes",
    ],
    selectors: ['[data-tour="nova-studio"]'],
    preferredPlacement: "top",
  },
  {
    id: "flashcards-studio",
    route: "/flashcards",
    title: "Leitner Flashcards",
    eyebrow: "Spaced Repetition",
    description:
      "Revise active concepts using a 5-box Leitner spaced-repetition deck generated from your notes or custom Term: Definition cards.",
    bullets: [
      "Use Space to flip cards and Left/Right arrows to move through cards",
      "Filter to cards due today to prioritize what is slipping",
      "Rate cards to promote them across 1, 2, 4, 8, and 16-day intervals",
    ],
    selectors: ['[data-tour="flashcards-studio"]'],
    preferredPlacement: "top",
  },
  {
    id: "focus-chronometer",
    route: "/focus",
    title: "Focus Timer",
    eyebrow: "Deep Work Chronometer",
    description:
      "Run 25-minute Pomodoro sprints, 50-minute deep sessions, or break timers with ambient rain/cafe/hearth/brown-noise acoustics and fullscreen Zen mode.",
    bullets: [
      "Bind each session to a subject and log custom lengths",
      "Continue watching or pausing from the persistent mini-timer anywhere",
      "Logs completed minutes automatically into your streak and analytics",
    ],
    selectors: ['[data-tour="focus-chronometer"]'],
    preferredPlacement: "bottom",
  },
  {
    id: "tasks-planner",
    route: "/planner",
    title: "Tasks & Planner",
    eyebrow: "Schedule & Syllabus",
    description:
      "Manage coursework across Day, Week, and Month calendars with automatic urgency-and-difficulty priority scoring, exam countdowns, and .ics export.",
    bullets: [
      "Filter by subject or completion status and search tasks fast",
      "Highlight today's column and add or edit tasks in place",
      "Switch to the Academic tab to track syllabus topics checklist",
    ],
    selectors: ['[data-tour="planner-workspace"]'],
    preferredPlacement: "top",
  },
  {
    id: "analytics-telemetry",
    route: "/analytics",
    title: "Study Analytics",
    eyebrow: "Performance Telemetry",
    description:
      "Inspect your recorded study minutes over the last 14 days, 84-day consistency heatmap, subject balance, quiz accuracy, and readiness score.",
    bullets: [
      "Monitor consecutive study streaks and total focused hours",
      "Spot under-studied subjects in the time-distribution breakdown",
      "Export a clean PNG study summary report anytime",
    ],
    selectors: ['[data-tour="analytics-overview"]'],
    preferredPlacement: "bottom",
  },
  {
    id: "vtu-calculator",
    route: "/cgpa",
    title: "VTU SGPA & CGPA Calculator",
    eyebrow: "Dr. AIT Grade Sheet",
    description:
      "Compute semester SGPA and cumulative CGPA under both VTU 2021/22 and 2018 schemes with automatic marks-to-grade lookup (O through F).",
    bullets: [
      "Calculate subject-wise SGPA or manage Semesters 1 to 8 directly",
      "Sync subject entries into the Whole-Year & Overall CGPA sheet",
      "View equivalent percentage and official VTU award class live",
    ],
    selectors: ['[data-tour="cgpa-calculator"]'],
    preferredPlacement: "bottom",
  },
  {
    id: "profile-settings",
    route: "/profile",
    title: "Profile & Settings",
    eyebrow: "Identity & Preferences",
    description:
      "Update your student profile, password, notification alerts, and verify cloud persistence — or visit Settings for Warm Linen/Dark themes and layout density.",
    bullets: [
      "Account data and guide preferences persist in your SQLite profile",
      "Test desktop and email alert delivery from Profile",
      "Open Settings in the left navigation to switch light/dark themes",
    ],
    selectors: ['[data-tour="profile-account"]'],
    preferredPlacement: "top",
  },
];

export const PAGE_GUIDES: PageGuideDef[] = [
  {
    routePrefix: "/dashboard",
    title: "Overview Dashboard",
    eyebrow: "Daily Command Center",
    summary:
      "Review your focus progress toward today's minute goal, active streak, readiness score, top-priority tasks, upcoming exams, and weekly rhythm.",
    targetSelector: '[data-tour="dashboard-overview"]',
    highlights: [
      { label: "Daily Progress Ring", detail: "Shows percentage of today's focus target completed and lets you adjust the minute goal." },
      { label: "Priority Agenda", detail: "Tasks sorted automatically by urgency and difficulty score so the highest-impact work stays first." },
      { label: "Quick Workspace Tools", detail: "One-click jump cards to My Notes, NOVA, SGPA & CGPA, and Flashcards." },
    ],
    tip: "Press Ctrl/Cmd+K or use the top search bar to jump to any page, task, or notebook in two keystrokes.",
  },
  {
    routePrefix: "/notes",
    title: "Notes & Concept Studio",
    eyebrow: "Active Knowledge Base",
    summary:
      "Create structured study notebooks, write in distraction-free Focus Writer mode, import files or YouTube captions, and auto-generate summaries and concept maps.",
    targetSelector: '[data-tour="notes-workspace"]',
    highlights: [
      { label: "Notebook Sidebar", detail: "Switch between the Draft Scratchpad and saved notebooks or filter notes by keyword." },
      { label: "Import & Voice", detail: "Extract text from PDF, DOCX, TXT, or images via OCR, fetch YouTube captions, or dictate by voice." },
      { label: "Summary & Concept Map", detail: "Generates key bullet takeaways, keywords, and an interactive concept graph once you write 30+ words." },
    ],
    tip: "Write definitions as 'Term: explanation' so Flashcards can extract them automatically.",
  },
  {
    routePrefix: "/nova",
    title: "NOVA AI Companion",
    eyebrow: "Multi-Purpose Study Agent",
    summary:
      "Chat with NOVA across general study topics, full-document PDF Q&A, exam prep, coding help, Feynman grading, and direct Flashcards/Notes/Planner actions.",
    targetSelector: '[data-tour="nova-studio"]',
    highlights: [
      { label: "Conversations & Documents", detail: "Save chat threads, search past sessions, and attach multi-page PDFs/DOCX/TXT per chat." },
      { label: "5 Specialist Modes", detail: "Toggle General, Exam Prep, Feynman recall grading, Coding, and Planner modes anytime." },
      { label: "One-Click Astrivo Actions", detail: "Confirm action cards inside NOVA replies to save flashcards, notes, tasks, quizzes, or timers." },
    ],
    tip: "Upload a full unit PDF and ask NOVA to summarize it or create 2/5/10-mark exam questions with page citations.",
  },
  {
    routePrefix: "/flashcards",
    title: "Leitner Flashcards",
    eyebrow: "Spaced Repetition Studio",
    summary:
      "Master terminology using a 5-box Leitner schedule that spaces reviews from 1 to 16 days based on what you recall.",
    targetSelector: '[data-tour="flashcards-studio"]',
    highlights: [
      { label: "Leitner Box Strip", detail: "Visual breakdown of New cards and Boxes 1–5 mastery across your active source." },
      { label: "Flip & Keyboard Controls", detail: "Press Space to flip cards and Left/Right arrow keys to move through the deck." },
      { label: "Due Today Filter", detail: "Limit the deck to cards scheduled for review today or earlier." },
    ],
    tip: "Use 'Add Custom Card' to append formatted Term: Definition pairs straight into your active draft.",
  },
  {
    routePrefix: "/focus",
    title: "Focus Chronometer",
    eyebrow: "Deep Work & Acoustics",
    summary:
      "Time Pomodoro and custom study sessions with animated circular progress, ambient audio mixing, fullscreen Zen mode, and manual session logging.",
    targetSelector: '[data-tour="focus-chronometer"]',
    highlights: [
      { label: "Presets & Custom Intervals", detail: "Switch between 25m Pomodoro, 50m Deep, 5m Short Break, 15m Long Break, or custom minutes." },
      { label: "Ambient Soundscape", detail: "Mix Soft Rain, Library / Cafe, Warm Hearth, and Brown Noise directly in the browser." },
      { label: "Floating Mini-Timer", detail: "Once started, the active countdown stays accessible while browsing other Astrivo pages." },
    ],
    tip: "Forgot to start the timer? Use Log Past Session to credit completed minutes to your streak.",
  },
  {
    routePrefix: "/planner",
    title: "Tasks & Planner",
    eyebrow: "Time & Syllabus Planning",
    summary:
      "Organize tasks across Day, Week, and Month calendars with priority scoring, exam countdowns, .ics export, and syllabus topic tracking.",
    targetSelector: '[data-tour="planner-workspace"]',
    highlights: [
      { label: "Schedule Views", detail: "Toggle between Day, Week (highlighting today), and Month calendar grids." },
      { label: "Priority Filters", detail: "Filter by subject or pending/completed status and export deadlines as .ics calendar events." },
      { label: "Academic Syllabus Tab", detail: "Track completed syllabus topics alongside subject progress bars." },
    ],
    tip: "Checking off a task awards +50 XP toward your level rank on the sidebar badge.",
  },
  {
    routePrefix: "/analytics",
    title: "Study Analytics",
    eyebrow: "Progress & Telemetry",
    summary:
      "Analyze total study time, active streaks, 14-day AreaChart trends, 84-day consistency heatmap, subject share, and quiz accuracy.",
    targetSelector: '[data-tour="analytics-overview"]',
    highlights: [
      { label: "14-Day Study Chart", detail: "Inspect daily focused minutes logged across the past two weeks." },
      { label: "Subject Breakdown", detail: "Compare total hours spent per subject against one another." },
      { label: "Export Summary PNG", detail: "Download a formatted visual report card with your current metrics." },
    ],
    tip: "Every completed focus sprint updates your streak and 84-day heatmap immediately.",
  },
  {
    routePrefix: "/cgpa",
    title: "Dr. AIT (VTU) SGPA & CGPA",
    eyebrow: "Academic Calculator",
    summary:
      "Calculate semester SGPA and cumulative CGPA across VTU 2021/22 and 2018 schemes with marks-to-grade auto-mapping and award classification.",
    targetSelector: '[data-tour="cgpa-calculator"]',
    highlights: [
      { label: "Subject-Wise Sheet", detail: "Enter marks (0–100) to auto-select grade (O to F) or pick a letter grade directly." },
      { label: "Whole-Year & Sem 1–8", detail: "Track overall degree CGPA, first/second/third/fourth year rollups, and equivalent percentage." },
      { label: "Sync from Subjects", detail: "Push calculated semester SGPAs directly into the Whole-Year summary tab." },
    ],
    tip: "Load a Sample Semester to verify how credit weights and grade points roll up before adding your marks.",
  },
  {
    routePrefix: "/jarvis",
    title: "JARVIS Voice Intelligence",
    eyebrow: "Real-Time Voice Co-Pilot",
    summary:
      "Speak hands-free with JARVIS to study complex topics, control Astrivo timers, notes, tasks, or calming rain ambience, and receive compassionate support whenever stress feels heavy.",
    targetSelector: '[data-tour="jarvis-cockpit"]',
    highlights: [
      { label: "Spatial Neural Subsystems", detail: "Click Memory Cortex, Planner Ops, Focus Engine, Recall Lab, Mind Wellness, or Academic Core to trigger specialized workflows." },
      { label: "Bidirectional Voice Loop", detail: "Tap the cyan Mic button to speak, interrupt mid-sentence anytime, or toggle Hands-Free Loop for continuous voice conversation." },
      { label: "Autonomous Workspace Control", detail: "Ask JARVIS to start/pause timers, enable ambient rain, create/complete tasks, save notes, or jump directly to any page." },
    ],
    tip: "Press '/' to type a quick command, or press 'C' to toggle pure neural constellation Zen mode.",
  },
  {
    routePrefix: "/quizzes",
    title: "Practice Quizzes & Mock Exams",
    eyebrow: "Active Recall Testing",
    summary:
      "Generate timed multiple-choice quizzes from your notes; missed questions automatically populate your Mistake Vault.",
    targetSelector: "main",
    highlights: [
      { label: "Note-Grounded Questions", detail: "Generates options directly from your active draft or notebooks." },
      { label: "Timed Assessment", detail: "Track remaining time and review graded answers with Mistake Vault shortcuts." },
    ],
    tip: "Any missed question gets logged in Mistake Vault so you can drill weak areas repeatedly.",
  },
  {
    routePrefix: "/study-rooms",
    title: "Co-Study Rooms",
    eyebrow: "Shared Focus Sessions",
    summary:
      "Create or join room codes with a synchronized group timer, live member roster, and encouragement cheers.",
    targetSelector: "main",
    highlights: [
      { label: "Room Sync & Timer", detail: "Share a room link or code to keep a coordinated Pomodoro countdown together." },
    ],
    tip: "Copy the room invite link directly to send to classmates.",
  },
  {
    routePrefix: "/goals",
    title: "Goals, Habits & Study Garden",
    eyebrow: "Daily Consistency",
    summary:
      "Check off daily habits, grow your virtual Study Garden plant, and unlock optional scholarly titles and chime sounds with earned XP.",
    targetSelector: "main",
    highlights: [
      { label: "Daily Habit Tracker", detail: "Toggle custom daily habits and monitor 7-day completion streaks." },
      { label: "XP Milestones", detail: "Spend earned focus XP on non-intrusive chimes and titles." },
    ],
    tip: "Pair daily habits with your Focus Chronometer goal to build long unbroken study weeks.",
  },
  {
    routePrefix: "/vault",
    title: "Mistake Vault",
    eyebrow: "Targeted Remediation",
    summary:
      "Review quiz questions you previously missed and build a recovery streak until weak topics are resolved.",
    targetSelector: "main",
    highlights: [
      { label: "Error Log", detail: "Automatically records missed quiz questions along with their source and correct answer." },
    ],
    tip: "Re-test items here after revising notes before returning to full mock quizzes.",
  },
  {
    routePrefix: "/achievements",
    title: "Achievements",
    eyebrow: "Study Milestones",
    summary:
      "Track progression milestones earned across study minutes, streak length, task completion, and quiz scores.",
    targetSelector: "main",
    highlights: [
      { label: "Milestone Badges", detail: "Updates dynamically as your logged sessions and quizzes grow." },
    ],
    tip: "Consistency across shorter daily blocks unlocks milestones faster than one cram session.",
  },
  {
    routePrefix: "/profile",
    title: "Profile & Account Security",
    eyebrow: "Identity & Persistence",
    summary:
      "Manage your account name, change password, test desktop/email notifications, check database persistence, or permanently delete your account.",
    targetSelector: '[data-tour="profile-account"]',
    highlights: [
      { label: "Student Details", detail: "Update display name and password securely for your authenticated session." },
      { label: "Storage Status & Danger Zone", detail: "Confirms whether state persists in remote SQLite or local browser storage." },
    ],
    tip: "Guide preferences and study data sync automatically to your account.",
  },
  {
    routePrefix: "/settings",
    title: "Workspace Settings",
    eyebrow: "Appearance & Density",
    summary:
      "Switch between Warm Linen Light, Dark Charcoal, or Day/Night Auto themes, set Comfortable or Compact density, load demo data, or replay the launch animation.",
    targetSelector: "main",
    highlights: [
      { label: "Color Mode & Density", detail: "Tailor contrast and spacing to long reading or dense planning sessions." },
      { label: "Demo Workspace", detail: "Load sample Operating Systems & DBMS materials anytime to explore." },
    ],
    tip: "Your appearance choices stay saved across logins.",
  },
  {
    routePrefix: "/backup",
    title: "Backup & Import",
    eyebrow: "Data Portability",
    summary:
      "Export your full workspace state as portable JSON, restore from a saved JSON snapshot, or configure legacy Cloud Sync ID.",
    targetSelector: "main",
    highlights: [
      { label: "JSON Export / Import", detail: "Download a complete snapshot of notes, tasks, VTU grades, and focus history anytime." },
    ],
    tip: "Keep a periodic JSON export before major browser clears.",
  },
  {
    routePrefix: "/about",
    title: "About Astrivo",
    eyebrow: "Engineering Team",
    summary:
      "Learn about the architecture and developers behind Astrivo, including Abhinav, Mrityunjay, Aman, and Agrima.",
    targetSelector: "main",
    highlights: [
      { label: "Team Showcase", detail: "Links directly to the developers' public profiles when available." },
    ],
    tip: "You can also view the developer showcase at the bottom of the Overview dashboard.",
  },
];

export const GUIDE_FAQS: FaqItem[] = [
  {
    id: "persistence",
    question: "How does Astrivo save my notes, tasks, and tour preferences?",
    answer:
      "When signed in to a student account, Astrivo syncs your study state—including notes, tasks, VTU SGPA/CGPA sheets, and guide preferences—to your authenticated SQLite/Turso account alongside a local browser cache. Guest sessions store everything locally in browser localStorage until you sign up or export a backup.",
  },
  {
    id: "ai-providers",
    question: "How does NOVA AI work?",
    answer:
      "NOVA is Astrivo's built-in intelligent study companion. Just sign in to ask questions, upload PDFs or lecture notes, switch tutoring modes (General, Exam Prep, Feynman, Coding, Planner), and save outputs directly into your Notes, Flashcards, Quizzes, or Tasks.",
  },
  {
    id: "vtu-grading",
    question: "Which grading rules does the SGPA & CGPA calculator follow?",
    answer:
      "The calculator supports Dr. AIT / VTU 2021-22 and 2018 schemes. Entering marks between 0 and 100 maps automatically to letter grades (O: 10 pts down to F: 0 pts), calculates credit-weighted SGPA/CGPA, and computes the scheme-appropriate percentage.",
  },
  {
    id: "flashcard-schedule",
    question: "How do Leitner Flashcards decide when a card is due?",
    answer:
      "New cards enter Box 0. Marking 'Know It' promotes a card up to Box 5 across 1, 2, 4, 8, and 16-day intervals; marking 'Don\\'t Know' resets it to Box 1 so tricky concepts return tomorrow.",
  },
  {
    id: "backup-export",
    question: "Can I export my planner deadlines or full workspace data?",
    answer:
      "Yes. You can export Planner deadlines as an .ics calendar file, export notes as Markdown (.md), export an Analytics PNG report card, or download your complete workspace as JSON in Backup & Import.",
  },
];

export function resolvePageGuide(pathname: string): PageGuideDef {
  const hit = PAGE_GUIDES.find((g) => pathname === g.routePrefix || pathname.startsWith(`${g.routePrefix}/`));
  return hit || PAGE_GUIDES[0];
}
