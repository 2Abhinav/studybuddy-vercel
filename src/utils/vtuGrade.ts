import type { VtuGradeLetter, VtuSchemeMode, VtuSemesterSummary, VtuSubjectEntry } from "../types/study";

export interface VtuGradeRule {
  grade: VtuGradeLetter;
  points: number;
  minMarks: number;
  maxMarks: number;
  meaning: string;
}

/**
 * Official Dr. AIT (Autonomous under VTU) 10-point CBCS grading scale.
 * CIE + SEE combined marks (out of 100) map directly to letter grades & grade points.
 */
export const DRAIT_VTU_GRADE_TABLE: VtuGradeRule[] = [
  { grade: "O", points: 10, minMarks: 90, maxMarks: 100, meaning: "Outstanding" },
  { grade: "A+", points: 9, minMarks: 80, maxMarks: 89, meaning: "Excellent" },
  { grade: "A", points: 8, minMarks: 70, maxMarks: 79, meaning: "Very Good" },
  { grade: "B+", points: 7, minMarks: 60, maxMarks: 69, meaning: "Good" },
  { grade: "B", points: 6, minMarks: 55, maxMarks: 59, meaning: "Above Average" },
  { grade: "C", points: 5, minMarks: 50, maxMarks: 54, meaning: "Average / Pass" },
  { grade: "P", points: 4, minMarks: 40, maxMarks: 49, meaning: "Pass" },
  { grade: "F", points: 0, minMarks: 0, maxMarks: 39, meaning: "Fail / ABS / NE" },
];

const GRADE_POINT_MAP: Record<VtuGradeLetter, number> = {
  O: 10,
  "A+": 9,
  A: 8,
  "B+": 7,
  B: 6,
  C: 5,
  P: 4,
  F: 0,
};

/** Maps combined CIE + SEE marks (0-100) to a Dr. AIT / VTU letter grade. */
export function marksToVtuGrade(marks: number): VtuGradeLetter {
  const m = Math.max(0, Math.min(100, Math.round(Number(marks) || 0)));
  if (m >= 90) return "O";
  if (m >= 80) return "A+";
  if (m >= 70) return "A";
  if (m >= 60) return "B+";
  if (m >= 55) return "B";
  if (m >= 50) return "C";
  if (m >= 40) return "P";
  return "F";
}

/** Returns numeric Grade Points (0-10) for a Dr. AIT / VTU letter grade. */
export function vtuGradeToPoints(grade: string): number {
  const normalized = String(grade || "").trim().toUpperCase() as VtuGradeLetter;
  return GRADE_POINT_MAP[normalized] ?? 0;
}

export interface VtuAggregateStats {
  sgpa: number;
  totalCredits: number;
  earnedCredits: number;
  creditPoints: number;
  failedCount: number;
  subjectCount: number;
}

/**
 * Computes SGPA or Subject-Wise Cumulative CGPA using:
 *   sum(Course Credits * Grade Points) / sum(Course Credits)
 * Attempted/registered credits include failed courses (`F` = 0 GP) in the denominator per VTU rules.
 */
export function computeVtuSubjectStats(subjects: VtuSubjectEntry[]): VtuAggregateStats {
  let totalCredits = 0;
  let earnedCredits = 0;
  let creditPoints = 0;
  let failedCount = 0;

  for (const subj of subjects) {
    const cr = Math.max(0, Number(subj.credits) || 0);
    if (cr <= 0) continue;
    const gp = vtuGradeToPoints(subj.grade);
    totalCredits += cr;
    creditPoints += cr * gp;
    if (gp > 0) earnedCredits += cr;
    else failedCount += 1;
  }

  const sgpa = totalCredits > 0 ? Number((creditPoints / totalCredits).toFixed(2)) : 0;
  return {
    sgpa,
    totalCredits: Number(totalCredits.toFixed(2)),
    earnedCredits: Number(earnedCredits.toFixed(2)),
    creditPoints: Number(creditPoints.toFixed(2)),
    failedCount,
    subjectCount: subjects.length,
  };
}

/**
 * Computes equivalent VTU percentage:
 * - 2021 / 2022 Scheme (Dr. AIT current): CGPA * 10
 * - 2018 Legacy Scheme: (CGPA - 0.75) * 10
 */
export function computeVtuPercentage(score: number, scheme: VtuSchemeMode = "2022"): number {
  const s = Number(score) || 0;
  if (s <= 0) return 0;
  if (scheme === "2018") {
    return Number(Math.max(0, Math.min(100, (s - 0.75) * 10)).toFixed(2));
  }
  return Number(Math.max(0, Math.min(100, s * 10)).toFixed(2));
}

export function computeVtuAwardClass(cgpa: number, failedCount = 0): string {
  if (cgpa <= 0) return "Add grades to calculate";
  if (failedCount > 0) return `Pending ${failedCount} backlog${failedCount > 1 ? "s" : ""}`;
  if (cgpa >= 7.0) return "First Class with Distinction";
  if (cgpa >= 6.0) return "First Class";
  if (cgpa >= 5.0) return "Second Class";
  return "Pass Class";
}

export interface VtuYearRollup {
  year: number;
  label: string;
  semA: number;
  semB: number;
  credits: number;
  cgpa: number;
}

/**
 * Computes Year-by-Year (Whole Year = Odd + Even Semesters) and Overall Degree CGPA from semester records:
 *   CGPA = sum(SemCredits_i * SGPA_i) / sum(SemCredits_i)
 */
export function computeWholeYearAndOverallCgpa(semesters: VtuSemesterSummary[]): {
  overallCgpa: number;
  totalCredits: number;
  completedSemesters: number;
  years: VtuYearRollup[];
} {
  const bySem = new Map<number, VtuSemesterSummary>();
  for (const row of semesters) {
    const sem = Number(row.semester);
    if (sem >= 1 && sem <= 8) {
      bySem.set(sem, {
        semester: sem,
        credits: Math.max(0, Number(row.credits) || 0),
        sgpa: Math.max(0, Math.min(10, Number(row.sgpa) || 0)),
      });
    }
  }

  let totalCredits = 0;
  let totalCreditPoints = 0;
  let completedSemesters = 0;

  for (const row of bySem.values()) {
    if (row.credits > 0) {
      totalCredits += row.credits;
      totalCreditPoints += row.credits * row.sgpa;
      completedSemesters += 1;
    }
  }

  const years: VtuYearRollup[] = [1, 2, 3, 4].map((year) => {
    const semA = year * 2 - 1;
    const semB = year * 2;
    const rA = bySem.get(semA);
    const rB = bySem.get(semB);
    const crA = rA && rA.credits > 0 ? rA.credits : 0;
    const crB = rB && rB.credits > 0 ? rB.credits : 0;
    const crYear = crA + crB;
    const ptsYear = crA * (rA?.sgpa || 0) + crB * (rB?.sgpa || 0);
    return {
      year,
      label: `Year ${year} (Sem ${semA} & ${semB})`,
      semA,
      semB,
      credits: Number(crYear.toFixed(2)),
      cgpa: crYear > 0 ? Number((ptsYear / crYear).toFixed(2)) : 0,
    };
  });

  return {
    overallCgpa: totalCredits > 0 ? Number((totalCreditPoints / totalCredits).toFixed(2)) : 0,
    totalCredits: Number(totalCredits.toFixed(2)),
    completedSemesters,
    years,
  };
}

/** Derives semester summaries automatically from subject entries for any populated semester (1-8). */
export function deriveSemestersFromSubjects(subjects: VtuSubjectEntry[]): VtuSemesterSummary[] {
  const out: VtuSemesterSummary[] = [];
  for (let sem = 1; sem <= 8; sem++) {
    const list = subjects.filter((s) => s.semester === sem);
    if (!list.length) continue;
    const stats = computeVtuSubjectStats(list);
    if (stats.totalCredits > 0) {
      out.push({ semester: sem, credits: stats.totalCredits, sgpa: stats.sgpa });
    }
  }
  return out;
}

export function createSampleVtuSemester(semester: number): VtuSubjectEntry[] {
  const p = String(semester);
  const stamp = Date.now();
  return [
    { id: `vtu_${stamp}_1`, semester, code: `22MAT${p}1`, name: `Engineering Mathematics ${semester}`, credits: 4, marks: 88, grade: "A+" },
    { id: `vtu_${stamp}_2`, semester, code: `22CS${p}2`, name: "Core Engineering Course I", credits: 4, marks: 91, grade: "O" },
    { id: `vtu_${stamp}_3`, semester, code: `22CS${p}3`, name: "Core Engineering Course II", credits: 3, marks: 76, grade: "A" },
    { id: `vtu_${stamp}_4`, semester, code: `22CS${p}4`, name: "Systems & Applied Engineering", credits: 3, marks: 68, grade: "B+" },
    { id: `vtu_${stamp}_5`, semester, code: `22CSL${p}5`, name: "Integrated Programming Lab", credits: 2, marks: 94, grade: "O" },
    { id: `vtu_${stamp}_6`, semester, code: `22AEC${p}6`, name: "Ability Enhancement / Skill Course", credits: 1, marks: 82, grade: "A+" },
    { id: `vtu_${stamp}_7`, semester, code: `22ESC${p}7`, name: "Engineering Science / Elective", credits: 3, marks: 73, grade: "A" },
  ];
}
