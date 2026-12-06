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
