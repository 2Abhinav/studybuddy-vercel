import test from "node:test";
import assert from "node:assert/strict";
import {
  SAMPLE_NOTES,
  computeGpa,
  computeReadiness,
  computeStreak,
  computeXP,
  demoData,
  ensureDefaults,
  evaluateFeynmanOffline,
  makeFlashcards,
  safeHref,
  smartMakeQuiz,
  smartOfflineAnswer,
  todayISO,
} from "../src/utils/study.ts";
import {
  computeVtuPercentage,
  computeVtuSubjectStats,
  computeWholeYearAndOverallCgpa,
  marksToVtuGrade,
  vtuGradeToPoints,
} from "../src/utils/vtuGrade.ts";
import { GUIDE_FAQS, PAGE_GUIDES, TOUR_STEPS, resolvePageGuide } from "../src/data/guideData.ts";
import { FONT_OPTIONS, THEME_PALETTES, resolveFontId, resolvePaletteId } from "../src/data/themes.ts";
import { inferFallbackJarvisActions } from "../src/utils/jarvisCommands.ts";

test("ensureDefaults preserves all legacy studybuddy_data_v1 fields safely", () => {
  const legacy = {
    sessions: [{ date: "2026-12-01", subject: "OS", minutes: 45 }],
    tasks: [{ id: "1", subject: "DBMS", title: "Trees", due: "2026-12-10", hours: 2, difficulty: 4, done: true }],
    quizzes: [{ date: "2026-12-01", score: 4, total: 5 }],
    weak: { Paging: 2 },
    cards: { "q::a": { box: 2, due: "2026-12-15" } },
    notebooks: { OS: "Virtual memory notes" },
    mistake_vault: [],
    exams: [{ id: "e1", subject: "OS", title: "Final", date: "2026-12-20T09:00" }],
    courses: [{ id: "c1", name: "OS", credits: 4, grade: "A" }],
    gpaScale: 10,
    syllabus: [{ id: "s1", subject: "OS", topic: "Paging", done: true }],
    habits: [{ id: "h1", label: "Custom Habit", history: { "2026-12-01": true } }],
    garden: { stage: 2, wilted: false, harvested: 3, petName: "Mochi" },
    shop: { spentXp: 150, unlocked: ["snd:crystal"], equippedFrame: "", equippedTitle: "", equippedSound: "snd:crystal" },
    daily_goal: 90,
    scratchpad: "Keep formulas",
    theme: "Midnight Bento",
    user: { name: "Abhinav", email: "abhinav@example.com", notifyDesktop: true, notifyEmail: false },
  };

  const out = ensureDefaults(legacy);
  assert.equal(out.sessions.length, 1);
  assert.equal(out.tasks[0].title, "Trees");
  assert.equal(out.notebooks.OS, "Virtual memory notes");
  assert.equal(out.garden.petName, "Mochi");
  assert.equal(out.shop.equippedSound, "snd:crystal");
  assert.equal(out.daily_goal, 90);
  assert.equal(out.scratchpad, "Keep formulas");
  assert.equal(out.user.name, "Abhinav");
  assert.equal(out.prefs.colorMode, "light");
  assert.equal(out.habits[0].label, "Custom Habit");
});

test("computeXP, computeStreak, computeReadiness, and computeGpa work accurately", () => {
  const d = demoData(ensureDefaults({}));
  const xp = computeXP(d);
  // 305 mins * 10 = 3050 + 1 done task * 50 + 9 quiz score * 20 = 3280
  assert.equal(xp.total, 3280);
  assert.equal(xp.level, 7);
  assert.equal(computeStreak(d.sessions), 6);
  assert.ok(computeReadiness(d) > 0 && computeReadiness(d) <= 100);

  const gpa = computeGpa(
    ensureDefaults({
      gpaScale: 10,
      courses: [
        { id: "1", name: "OS", credits: 4, grade: "O" },
        { id: "2", name: "DBMS", credits: 4, grade: "A" },
      ],
    })
  );
  assert.equal(gpa, "9.50");
});

test("makeFlashcards, smartMakeQuiz, offline tutor, and Feynman grading generate valid output", () => {
  const cards = makeFlashcards(SAMPLE_NOTES);
  assert.ok(cards.length >= 5);
  const quiz = smartMakeQuiz(SAMPLE_NOTES, 4);
  assert.equal(quiz.length, 4);
  for (const q of quiz) {
    assert.equal(q.options.length, 4);
    assert.ok(q.options.includes(q.answer));
  }
  const ans = smartOfflineAnswer("deadlock conditions", SAMPLE_NOTES);
  assert.ok(ans.toLowerCase().includes("deadlock"));
  const fey = evaluateFeynmanOffline("process thread deadlock virtual memory paging", SAMPLE_NOTES);
  assert.ok(fey.includes("Concept Coverage"));
});

test("safeHref normalizes URLs without scheme", () => {
  assert.equal(safeHref("github.com/2Abhinav"), "https://github.com/2Abhinav");
  assert.equal(safeHref("https://linkedin.com/in/test"), "https://linkedin.com/in/test");
  assert.equal(safeHref(""), "");
});

test("todayISO returns YYYY-MM-DD", () => {
  assert.match(todayISO(0), /^\d{4}-\d{2}-\d{2}$/);
});

test("Dr. AIT / VTU grading, subject-wise SGPA, whole-year CGPA & percentage compute accurately", () => {
  // Exact Dr. AIT / VTU marks-to-grade thresholds
  assert.equal(marksToVtuGrade(95), "O");
  assert.equal(marksToVtuGrade(90), "O");
  assert.equal(marksToVtuGrade(89), "A+");
  assert.equal(marksToVtuGrade(72), "A");
  assert.equal(marksToVtuGrade(60), "B+");
  assert.equal(marksToVtuGrade(55), "B");
  assert.equal(marksToVtuGrade(50), "C");
  assert.equal(marksToVtuGrade(40), "P");
  assert.equal(marksToVtuGrade(39), "F");
  assert.equal(vtuGradeToPoints("O"), 10);
  assert.equal(vtuGradeToPoints("A+"), 9);
  assert.equal(vtuGradeToPoints("P"), 4);
  assert.equal(vtuGradeToPoints("F"), 0);

  // Subject-wise SGPA including failed course credit in denominator
  // Sem 1: (4*10 + 3*8 + 3*0) / 10 = 64 / 10 = 6.40, earned = 7 / 10
  const stats = computeVtuSubjectStats([
    { id: "1", semester: 1, code: "22MAT11", name: "Math I", credits: 4, marks: 92, grade: "O" },
    { id: "2", semester: 1, code: "22PHY12", name: "Physics", credits: 3, marks: 75, grade: "A" },
    { id: "3", semester: 1, code: "22ESC13", name: "ECE", credits: 3, marks: 35, grade: "F" },
  ]);
  assert.equal(stats.sgpa, 6.4);
  assert.equal(stats.totalCredits, 10);
  assert.equal(stats.earnedCredits, 7);
  assert.equal(stats.failedCount, 1);

  // Whole-Year & Overall multi-semester CGPA weighted by semester credits
  // Year 1: (20*8.5 + 20*9.0) / 40 = 8.75; Year 2 Sem 3: 24*8.0 => Overall = (170 + 180 + 192) / 64 = 542 / 64 = 8.46875 -> 8.47
  const overall = computeWholeYearAndOverallCgpa([
    { semester: 1, credits: 20, sgpa: 8.5 },
    { semester: 2, credits: 20, sgpa: 9.0 },
    { semester: 3, credits: 24, sgpa: 8.0 },
  ]);
  assert.equal(overall.years[0].cgpa, 8.75);
  assert.equal(overall.years[0].credits, 40);
  assert.equal(overall.years[1].cgpa, 8.0);
  assert.equal(overall.overallCgpa, 8.47);
  assert.equal(overall.totalCredits, 64);

  // Percentage formulas
  assert.equal(computeVtuPercentage(8.47, "2022"), 84.7);
  assert.equal(computeVtuPercentage(8.47, "2018"), 77.2);
});

test("Astrivo Guide state persistence and tour/page-guide registry integrity", () => {
  const fresh = ensureDefaults({});
  assert.equal(fresh.guide.welcomeDismissed, false);
  assert.equal(fresh.guide.tourCompleted, false);
  assert.equal(fresh.guide.dontShowAgain, false);
  assert.equal(fresh.guide.lastStep, 0);

  const persisted = ensureDefaults({
    guide: {
      welcomeDismissed: true,
      tourCompleted: true,
      dontShowAgain: true,
      lastStep: 4,
      updatedAt: "2026-12-08T15:00:00.000Z",
    },
  });
  assert.equal(persisted.guide.welcomeDismissed, true);
  assert.equal(persisted.guide.tourCompleted, true);
  assert.equal(persisted.guide.dontShowAgain, true);
  assert.equal(persisted.guide.lastStep, 4);

  assert.equal(TOUR_STEPS.length, 10);
  const expectedRoutes = ["/dashboard", "/dashboard", "/notes", "/nova", "/flashcards", "/focus", "/planner", "/analytics", "/cgpa", "/profile"];
  assert.deepEqual(
    TOUR_STEPS.map((s) => s.route),
    expectedRoutes
  );
  for (const step of TOUR_STEPS) {
    assert.ok(step.title.length > 0);
    assert.ok(step.description.length > 10);
    assert.ok(step.selectors.length >= 1);
    assert.ok(step.bullets.length >= 2);
  }

  for (const route of ["/dashboard", "/notes", "/nova", "/flashcards", "/focus", "/planner", "/analytics", "/cgpa", "/profile"]) {
    const g = resolvePageGuide(route);
    assert.equal(g.routePrefix, route);
    assert.ok(g.highlights.length >= 1);
  }
  assert.ok(PAGE_GUIDES.length >= 10);
  assert.ok(GUIDE_FAQS.length >= 4);

  assert.ok(THEME_PALETTES.length >= 8);
  assert.ok(FONT_OPTIONS.length >= 6);
  assert.equal(resolvePaletteId("Warm Academic Light"), "celestial");
  assert.equal(resolvePaletteId("Warm Forest"), "forest");
  assert.equal(resolvePaletteId("Midnight Ocean"), "midnight-ocean");
  assert.equal(resolvePaletteId("nord-aurora"), "nord-aurora");
  assert.equal(resolveFontId("lexend"), "lexend");
  assert.equal(resolveFontId("unknown-font"), "modern");
});

test("JARVIS deterministic voice command parser reliably resolves navigation, timer, ambience, and theme intents", () => {
  const navDash = inferFallbackJarvisActions("Jarvis open dashboard");
  assert.equal(navDash.length, 1);
  assert.equal(navDash[0].type, "navigate_page");
  assert.equal(navDash[0].payload.route, "/dashboard");

  const navCgpa = inferFallbackJarvisActions("take me to my vtu cgpa calculator");
  assert.equal(navCgpa[0]?.type, "navigate_page");
  assert.equal(navCgpa[0]?.payload.route, "/cgpa");

  const startTimerCmd = inferFallbackJarvisActions("start a 45 minute focus timer and play rain");
  assert.ok(startTimerCmd.some((a) => a.type === "start_timer" && a.payload.minutes === 45));
  assert.ok(startTimerCmd.some((a) => a.type === "toggle_ambience" && a.payload.channel === "rain"));

  const themeCmd = inferFallbackJarvisActions("switch to dark mode");
  assert.ok(themeCmd.some((a) => a.type === "switch_theme" && a.payload.colorMode === "dark"));

  const alreadyHasNav = inferFallbackJarvisActions("open planner", [
    { id: "llm_nav", type: "navigate_page", label: "Open Planner", payload: { route: "/planner" } },
  ]);
  assert.equal(alreadyHasNav.length, 0);
});
