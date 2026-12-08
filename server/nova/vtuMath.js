// Deterministic Dr. AIT (VTU) SGPA & CGPA Computation Engine for NOVA Backend Actions
const GRADE_POINT_MAP = {
  O: 10,
  "A+": 9,
  A: 8,
  "B+": 7,
  B: 6,
  C: 5,
  P: 4,
  F: 0,
};

function marksToVtuGrade(marks) {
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

function vtuGradeToPoints(grade) {
  const g = String(grade || "").trim().toUpperCase();
  return GRADE_POINT_MAP[g] ?? 0;
}

function computeVtuSubjectStats(subjects = []) {
  let totalCredits = 0;
  let earnedCredits = 0;
  let creditPoints = 0;
  let failedCount = 0;

  for (const s of Array.isArray(subjects) ? subjects : []) {
    const cr = Math.max(0, Number(s?.credits) || 0);
    if (cr <= 0) continue;
    const grade = s.grade ? String(s.grade) : s.marks !== null && s.marks !== undefined ? marksToVtuGrade(s.marks) : "F";
    const gp = vtuGradeToPoints(grade);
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
    subjectCount: Array.isArray(subjects) ? subjects.length : 0,
  };
}

function deriveSemestersFromSubjects(subjects = []) {
  const map = new Map();
  for (const s of Array.isArray(subjects) ? subjects : []) {
    const sem = Number(s?.semester || 1);
    if (!map.has(sem)) map.set(sem, []);
    map.get(sem).push(s);
  }
  const out = [];
  for (const [semester, list] of [...map.entries()].sort((a, b) => a[0] - b[0])) {
    const st = computeVtuSubjectStats(list);
    if (st.totalCredits > 0) {
      out.push({ semester, credits: st.totalCredits, sgpa: st.sgpa });
    }
  }
  return out;
}

function computeWholeDegreeCgpa(semesters = []) {
  let totalCredits = 0;
  let weightedPoints = 0;
  for (const s of Array.isArray(semesters) ? semesters : []) {
    const cr = Math.max(0, Number(s?.credits) || 0);
    const sgpa = Math.max(0, Math.min(10, Number(s?.sgpa) || 0));
    if (cr <= 0) continue;
    totalCredits += cr;
    weightedPoints += cr * sgpa;
  }
  return {
    overallCgpa: totalCredits > 0 ? Number((weightedPoints / totalCredits).toFixed(2)) : 0,
    totalCredits: Number(totalCredits.toFixed(2)),
    completedSemesters: (Array.isArray(semesters) ? semesters : []).filter((s) => Number(s?.credits) > 0).length,
  };
}

function computeVtuPercentage(score, scheme = "2022") {
  const s = Number(score) || 0;
  if (s <= 0) return 0;
  if (scheme === "2018") {
    return Number(Math.max(0, Math.min(100, (s - 0.75) * 10)).toFixed(2));
  }
  return Number(Math.max(0, Math.min(100, s * 10)).toFixed(2));
}

function computeStudentAcademicSnapshot(meta = {}) {
  const scheme = meta.vtu_scheme === "2018" ? "2018" : "2022";
  const subjects = Array.isArray(meta.vtu_subjects) ? meta.vtu_subjects : [];
  const savedSemesters = Array.isArray(meta.vtu_semesters) ? meta.vtu_semesters : [];
  const derived = deriveSemestersFromSubjects(subjects);
  const merged = savedSemesters.length ? savedSemesters : derived;
  const degree = computeWholeDegreeCgpa(merged);
  const subjStats = computeVtuSubjectStats(subjects);
  const headlineCgpa = degree.overallCgpa > 0 ? degree.overallCgpa : subjStats.sgpa;
  return {
    scheme,
    headlineCgpa,
    percentage: computeVtuPercentage(headlineCgpa, scheme),
    totalCredits: degree.totalCredits || subjStats.totalCredits,
    completedSemesters: degree.completedSemesters,
    failedCount: subjStats.failedCount,
    semesterBreakdown: merged,
  };
}

module.exports = {
  marksToVtuGrade,
  vtuGradeToPoints,
  computeVtuSubjectStats,
  deriveSemestersFromSubjects,
  computeWholeDegreeCgpa,
  computeVtuPercentage,
  computeStudentAcademicSnapshot,
};
