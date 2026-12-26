import React, { useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Calculator,
  CalendarRange,
  Camera,
  CheckCircle2,
  GraduationCap,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { useStudy } from "../context/StudyContext";
import { extractVtuMarksCardFromImage } from "../services/aiService";
import type { VtuGradeLetter, VtuSchemeMode, VtuSubjectEntry } from "../types/study";
import {
  DRAIT_VTU_GRADE_TABLE,
  computeVtuAwardClass,
  computeVtuPercentage,
  computeVtuSubjectStats,
  computeWholeYearAndOverallCgpa,
  createSampleVtuSemester,
  deriveSemestersFromSubjects,
  marksToVtuGrade,
  vtuGradeToPoints,
} from "../utils/vtuGrade";
import { Badge, Button, Card, PageHeader, StatCard, inputClass, selectClass } from "../components/common/UI";

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

export const CgpaCalculator: React.FC = () => {
  const { data, updateData, toast } = useStudy();
  const [tab, setTab] = useState<"subjects" | "overall">("subjects");
  const [activeSem, setActiveSem] = useState<number>(1); // 1..8 or 0 for All Semesters

  // Quick-add subject form state
  const [subjCode, setSubjCode] = useState("");
  const [subjName, setSubjName] = useState("");
  const [subjCredits, setSubjCredits] = useState("4");
  const [subjMarks, setSubjMarks] = useState("");
  const [subjGrade, setSubjGrade] = useState<VtuGradeLetter>("A+");
  const [scanningCard, setScanningCard] = useState(false);
  const ocrInputRef = useRef<HTMLInputElement | null>(null);

  const scheme: VtuSchemeMode = data.vtu_scheme || "2022";
  const subjects = data.vtu_subjects || [];
  const savedSemesters = data.vtu_semesters || [];

  // Subject-wise calculations
  const visibleSubjects = useMemo(
    () => (activeSem === 0 ? subjects : subjects.filter((s) => s.semester === activeSem)),
    [activeSem, subjects]
  );

  const activeSemStats = useMemo(() => computeVtuSubjectStats(visibleSubjects), [visibleSubjects]);
  const allSubjectStats = useMemo(() => computeVtuSubjectStats(subjects), [subjects]);

  // Subject-derived semesters (so Year cards show live subject-based rollups even before manual sync)
  const subjectDerivedSemesters = useMemo(() => deriveSemestersFromSubjects(subjects), [subjects]);
  const subjectYearRollup = useMemo(
    () => computeWholeYearAndOverallCgpa(subjectDerivedSemesters),
    [subjectDerivedSemesters]
  );

  // Overall multi-semester / whole-year sheet: uses manually saved semester entries, or falls back smoothly to subject-derived when none exist
  const effectiveSemesters = useMemo(() => {
    const map = new Map<number, { semester: number; credits: number; sgpa: number }>();
    for (const d of subjectDerivedSemesters) {
      map.set(d.semester, d);
    }
    for (const s of savedSemesters) {
      map.set(s.semester, s);
    }
    return [...map.values()];
  }, [savedSemesters, subjectDerivedSemesters]);

  const wholeDegreeStats = useMemo(
    () => computeWholeYearAndOverallCgpa(effectiveSemesters),
    [effectiveSemesters]
  );

  // Pick primary headline CGPA (prefer whole-degree overall if semesters populated, else subject-wise cumulative)
  const headlineCgpa = wholeDegreeStats.overallCgpa > 0 ? wholeDegreeStats.overallCgpa : allSubjectStats.sgpa;
  const headlinePercent = computeVtuPercentage(headlineCgpa, scheme);
  const awardClass = computeVtuAwardClass(headlineCgpa, allSubjectStats.failedCount);

  const handleMarksInputChange = (val: string) => {
    setSubjMarks(val);
    if (val.trim() !== "") {
      const n = Number(val);
      if (!Number.isNaN(n)) {
        setSubjGrade(marksToVtuGrade(n));
      }
    }
  };

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = subjName.trim();
    const cleanCode = subjCode.trim().toUpperCase();
    if (!cleanName && !cleanCode) {
      toast("Enter a subject name or subject code.");
      return;
    }
    const targetSem = activeSem === 0 ? 1 : activeSem;
    const creditsNum = Math.max(0.5, Math.min(12, Number(subjCredits) || 3));
    const hasMarks = subjMarks.trim() !== "" && !Number.isNaN(Number(subjMarks));
    const parsedMarks = hasMarks ? Math.max(0, Math.min(100, Math.round(Number(subjMarks)))) : null;
    const finalGrade: VtuGradeLetter = parsedMarks !== null ? marksToVtuGrade(parsedMarks) : subjGrade;

    const entry: VtuSubjectEntry = {
      id: `vtu_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      semester: targetSem,
      code: cleanCode || `SUB${targetSem}`,
      name: cleanName || cleanCode,
      credits: creditsNum,
      marks: parsedMarks,
      grade: finalGrade,
    };

    updateData((prev) => ({
      ...prev,
      vtu_subjects: [...(prev.vtu_subjects || []), entry],
    }));

    setSubjCode("");
    setSubjName("");
    setSubjMarks("");
    toast(`Added ${entry.name} (Sem ${targetSem})`);
  };

  const updateSubjectRow = (id: string, patch: Partial<VtuSubjectEntry>) => {
    updateData((prev) => ({
      ...prev,
      vtu_subjects: (prev.vtu_subjects || []).map((row) => (row.id === id ? { ...row, ...patch } : row)),
    }));
  };

  const removeSubjectRow = (id: string) => {
    updateData((prev) => ({
      ...prev,
      vtu_subjects: (prev.vtu_subjects || []).filter((row) => row.id !== id),
    }));
  };

  const handleLoadSample = () => {
    const targetSem = activeSem === 0 ? 1 : activeSem;
    const sample = createSampleVtuSemester(targetSem);
    updateData((prev) => ({
      ...prev,
      vtu_subjects: [...(prev.vtu_subjects || []).filter((s) => s.semester !== targetSem), ...sample],
    }));
    toast(`Loaded sample Dr. AIT Sem ${targetSem} courses.`);
  };

  const handleClearSemester = () => {
    if (activeSem === 0) {
      updateData((prev) => ({ ...prev, vtu_subjects: [] }));
      toast("Cleared all subject entries.");
    } else {
      updateData((prev) => ({
        ...prev,
        vtu_subjects: (prev.vtu_subjects || []).filter((s) => s.semester !== activeSem),
      }));
      toast(`Cleared Sem ${activeSem} subjects.`);
    }
  };

  const handleSemesterSummaryChange = (semester: number, field: "credits" | "sgpa", raw: string) => {
    const num = raw.trim() === "" ? 0 : Number(raw);
    if (Number.isNaN(num)) return;
    const clamped =
      field === "sgpa" ? Math.max(0, Math.min(10, num)) : Math.max(0, Math.min(60, num));

    updateData((prev) => {
      const existing = [...(prev.vtu_semesters || [])];
      const idx = existing.findIndex((x) => x.semester === semester);
      const fallback = effectiveSemesters.find((x) => x.semester === semester) || {
        semester,
        credits: 0,
        sgpa: 0,
      };
      const updated = { ...fallback, ...(idx >= 0 ? existing[idx] : {}), [field]: clamped };
      if (idx >= 0) existing[idx] = updated;
      else existing.push(updated);
      return {
        ...prev,
        vtu_semesters: existing.sort((a, b) => a.semester - b.semester),
      };
    });
  };

  const handleSyncSemestersFromSubjects = () => {
    if (!subjectDerivedSemesters.length) {
      toast("Add subjects in Tab 1 first to sync.");
      return;
    }
    updateData((prev) => {
      const bySem = new Map<number, { semester: number; credits: number; sgpa: number }>();
      for (const s of prev.vtu_semesters || []) bySem.set(s.semester, s);
      for (const d of subjectDerivedSemesters) bySem.set(d.semester, d);
      return {
        ...prev,
        vtu_semesters: [...bySem.values()].sort((a, b) => a.semester - b.semester),
      };
    });
    toast(`Synced ${subjectDerivedSemesters.length} semester(s) from subject grades.`);
  };

  const handleScanMarksCard = async (file: File | undefined) => {
    if (!file) return;
    const targetSem = activeSem === 0 ? 1 : activeSem;
    setScanningCard(true);
    try {
      const parsed = await extractVtuMarksCardFromImage(file);
      const stamp = Date.now();
      const validLetters = new Set(["O", "A+", "A", "B+", "B", "C", "P", "F"]);
      const entries: VtuSubjectEntry[] = parsed.map((row, idx) => {
        const letter =
          row.grade && validLetters.has(row.grade)
            ? (row.grade as VtuGradeLetter)
            : row.marks !== null
              ? marksToVtuGrade(row.marks)
              : "A";
        return {
          id: `vtu_ocr_${stamp}_${idx}`,
          semester: targetSem,
          code: row.code,
          name: row.name,
          credits: row.credits,
          marks: row.marks,
          grade: letter,
        };
      });
      updateData((prev) => ({
        ...prev,
        vtu_subjects: [...(prev.vtu_subjects || []), ...entries],
      }));
      toast(`Imported ${entries.length} subjects from marks card into Semester ${targetSem}.`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not read subjects from marks card.");
    } finally {
      setScanningCard(false);
      if (ocrInputRef.current) ocrInputRef.current.value = "";
    }
  };

  return (
    <div className="min-w-0 w-full">
      <PageHeader
        eyebrow="Dr. AIT · VTU CBCS"
        title="SGPA & CGPA Counter"
        subtitle="10-point CBCS grading system for Dr. Ambedkar Institute of Technology under VTU — subject-wise SGPA/CGPA and whole-year overall CGPA"
        actions={
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <select
              aria-label="VTU Percentage Conversion Scheme"
              value={scheme}
              onChange={(e) =>
                updateData((prev) => ({
                  ...prev,
                  vtu_scheme: e.target.value === "2018" ? "2018" : "2022",
                }))
              }
              className={`${selectClass} w-full sm:!w-auto sm:min-w-[210px]`}
            >
              <option value="2022">VTU 2021/2022 Scheme (CGPA × 10)</option>
              <option value="2018">VTU 2018 Scheme ((CGPA − 0.75) × 10)</option>
            </select>
          </div>
        }
      />

      {/* Forest Editorial Headline Score Band + KPI Cards */}
      <div data-tour="cgpa-calculator" className="grid grid-cols-1 lg:grid-cols-[1.2fr_2fr] gap-4 mb-6">
        <div className="rounded-[14px] bg-[var(--ink-band)] text-[var(--ink-band-text)] p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-tabular text-[11px] uppercase tracking-[0.1em] text-[#8BC4A2]">
              Cumulative Standing
            </span>
            <span className="font-mono-tabular text-[11px] px-2 py-0.5 rounded bg-white/10 text-white">
              {scheme === "2022" ? "VTU 2021/22" : "VTU 2018"}
            </span>
          </div>
          <div className="my-3 flex items-baseline gap-3">
            <span className="font-mono-tabular text-[44px] font-semibold leading-none text-white">
              {headlineCgpa.toFixed(2)}
            </span>
            <span className="font-mono-tabular text-[14px] text-[var(--ink-band-sub)]">/ 10.00</span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/12 text-[12.5px]">
            <span className="text-[var(--ink-band-sub)]">{awardClass}</span>
            <span className="font-mono-tabular font-semibold text-[#8BC4A2]">{headlinePercent.toFixed(2)}%</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            label={activeSem === 0 ? "All-Subjects SGPA" : `Sem ${activeSem} SGPA`}
            value={activeSemStats.sgpa.toFixed(2)}
            meta={`${activeSemStats.totalCredits} cr · ${activeSemStats.creditPoints} pts`}
            icon={<Calculator className="w-4 h-4" />}
          />
          <StatCard
            label="Subject-Wise CGPA"
            value={allSubjectStats.sgpa.toFixed(2)}
            meta={`${allSubjectStats.subjectCount} subjects · ${allSubjectStats.earnedCredits}/${allSubjectStats.totalCredits} cr`}
            icon={<BookOpen className="w-4 h-4" />}
          />
          <StatCard
            label="Whole-Degree CGPA"
            value={wholeDegreeStats.overallCgpa.toFixed(2)}
            meta={`${wholeDegreeStats.completedSemesters} sem · ${wholeDegreeStats.totalCredits} total cr`}
            icon={<GraduationCap className="w-4 h-4" />}
          />
        </div>
      </div>

      {/* Calculator Mode Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="inline-flex rounded-[9px] border border-[var(--border)] bg-[var(--muted-bg)] p-1 gap-1">
          <button
            type="button"
            onClick={() => setTab("subjects")}
            className={`h-[32px] px-3.5 rounded-[7px] text-[13px] font-medium cursor-pointer transition-colors ${
              tab === "subjects"
                ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
                : "text-[var(--text-secondary)] hover:text-[var(--text)]"
            }`}
          >
            Subject-Wise SGPA & CGPA
          </button>
          <button
            type="button"
            onClick={() => setTab("overall")}
            className={`h-[32px] px-3.5 rounded-[7px] text-[13px] font-medium cursor-pointer transition-colors ${
              tab === "overall"
                ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
                : "text-[var(--text-secondary)] hover:text-[var(--text)]"
            }`}
          >
            Whole-Year & Overall CGPA (Sem 1–8)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tab === "subjects" ? (
            <>
              <input
                ref={ocrInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => handleScanMarksCard(e.target.files?.[0])}
              />
              <Button
                size="sm"
                variant="primary"
                disabled={scanningCard}
                onClick={() => ocrInputRef.current?.click()}
                title="Scan a Dr. AIT / VTU marks card image or result screenshot"
              >
                <Camera className="w-3.5 h-3.5" />
                {scanningCard ? "Scanning..." : "Scan Marks Card"}
              </Button>
              <Button size="sm" onClick={handleLoadSample}>
                Load Sample Sem {activeSem === 0 ? 1 : activeSem}
              </Button>
              {visibleSubjects.length > 0 && (
                <Button size="sm" onClick={handleClearSemester}>
                  Clear {activeSem === 0 ? "All" : `Sem ${activeSem}`}
                </Button>
              )}
            </>
          ) : (
            <Button size="sm" variant="primary" onClick={handleSyncSemestersFromSubjects}>
              <RefreshCw className="w-3.5 h-3.5" /> Sync from Subject-Wise
            </Button>
          )}
        </div>
      </div>

      {tab === "subjects" ? (
        <div className="space-y-5">
          {/* Semester Filter Strip */}
          <Card interactive={false} className="!p-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveSem(0)}
                className={`h-[30px] px-3 rounded-[7px] text-[12.5px] font-medium cursor-pointer border transition-colors ${
                  activeSem === 0
                    ? "bg-[var(--accent)] text-white border-[var(--accent)]"
                    : "bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text)]"
                }`}
              >
                All Subjects ({subjects.length})
              </button>
              {SEMESTERS.map((sem) => {
                const list = subjects.filter((s) => s.semester === sem);
                const stats = computeVtuSubjectStats(list);
                const isActive = activeSem === sem;
                return (
                  <button
                    key={sem}
                    type="button"
                    onClick={() => setActiveSem(sem)}
                    className={`h-[30px] px-3 rounded-[7px] text-[12.5px] font-medium cursor-pointer border transition-colors inline-flex items-center gap-1.5 ${
                      isActive
                        ? "bg-[var(--accent)] text-white border-[var(--accent)]"
                        : "bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text)]"
                    }`}
                  >
                    <span>Sem {sem}</span>
                    {list.length > 0 && (
                      <span
                        className={`font-mono-tabular text-[11px] px-1.5 py-0.5 rounded ${
                          isActive ? "bg-white/20 text-white" : "bg-[var(--muted-bg)] text-[var(--text)]"
                        }`}
                      >
                        {stats.sgpa.toFixed(2)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Quick Add Subject Card */}
          <Card interactive={false}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="text-[14.5px] font-semibold">
                  Add Subject {activeSem > 0 ? `to Semester ${activeSem}` : "(Semester 1 default)"}
                </h2>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  Enter CIE + SEE Total Marks (0–100) to auto-detect Dr. AIT / VTU grade, or choose a letter grade directly.
                </p>
              </div>
              {activeSemStats.failedCount > 0 && (
                <Badge tone="danger">
                  {activeSemStats.failedCount} Fail / Backlog ({activeSemStats.earnedCredits}/{activeSemStats.totalCredits} cr earned)
                </Badge>
              )}
            </div>

            <form onSubmit={handleAddSubject} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-end">
              <div className="lg:col-span-2">
                <label className="block text-[11.5px] font-medium text-[var(--text-secondary)] mb-1">Subject Code</label>
                <input
                  value={subjCode}
                  onChange={(e) => setSubjCode(e.target.value)}
                  placeholder="e.g. 22CS31"
                  className={inputClass}
                />
              </div>
              <div className="lg:col-span-4">
                <label className="block text-[11.5px] font-medium text-[var(--text-secondary)] mb-1">Subject Name</label>
                <input
                  value={subjName}
                  onChange={(e) => setSubjName(e.target.value)}
                  placeholder="e.g. Data Structures & Algorithms"
                  className={inputClass}
                />
              </div>
              <div className="lg:col-span-1">
                <label className="block text-[11.5px] font-medium text-[var(--text-secondary)] mb-1">Credits</label>
                <input
                  type="number"
                  min={0.5}
                  max={12}
                  step={0.5}
                  value={subjCredits}
                  onChange={(e) => setSubjCredits(e.target.value)}
                  className={`${inputClass} font-mono-tabular`}
                />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-[11.5px] font-medium text-[var(--text-secondary)] mb-1">Marks (0–100)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={subjMarks}
                  onChange={(e) => handleMarksInputChange(e.target.value)}
                  placeholder="Optional"
                  className={`${inputClass} font-mono-tabular`}
                />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-[11.5px] font-medium text-[var(--text-secondary)] mb-1">VTU Grade</label>
                <select
                  value={subjGrade}
                  onChange={(e) => {
                    setSubjGrade(e.target.value as VtuGradeLetter);
                    setSubjMarks("");
                  }}
                  className={selectClass}
                >
                  {DRAIT_VTU_GRADE_TABLE.map((g) => (
                    <option key={g.grade} value={g.grade}>
                      {g.grade} ({g.points} GP · {g.minMarks}–{g.maxMarks}%)
                    </option>
                  ))}
                </select>
              </div>
              <div className="lg:col-span-1">
                <Button type="submit" variant="primary" className="w-full">
                  <Plus className="w-4 h-4" /> Add
                </Button>
              </div>
            </form>
          </Card>

          {/* Subject Table */}
          <Card interactive={false} className="!p-0 overflow-hidden min-w-0 w-full">
            <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
              <div className="text-[14px] font-semibold">
                {activeSem === 0 ? "All Semesters — Subject-Wise Breakdown" : `Semester ${activeSem} Subjects`}
              </div>
              <div className="text-[12.5px] text-[var(--text-secondary)] font-mono-tabular">
                {activeSem === 0 ? "Cumulative CGPA" : `Sem ${activeSem} SGPA`}:{" "}
                <strong className="text-[var(--accent-ink)]">{activeSemStats.sgpa.toFixed(2)}</strong>
                {" · "}
                {computeVtuPercentage(activeSemStats.sgpa, scheme).toFixed(2)}%
              </div>
            </div>

            {visibleSubjects.length ? (
              <div className="w-full max-w-full overflow-x-auto">
                <table className="w-full min-w-[600px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--muted-bg)]/60 text-[11.5px] uppercase tracking-wider text-[var(--text-secondary)]">
                      <th className="py-2.5 px-4 font-semibold">Sem</th>
                      <th className="py-2.5 px-4 font-semibold">Code</th>
                      <th className="py-2.5 px-4 font-semibold">Subject</th>
                      <th className="py-2.5 px-3 font-semibold">Credits</th>
                      <th className="py-2.5 px-3 font-semibold">Marks / 100</th>
                      <th className="py-2.5 px-3 font-semibold">Grade</th>
                      <th className="py-2.5 px-3 font-semibold text-right">GP</th>
                      <th className="py-2.5 px-4 font-semibold text-right">C × GP</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleSubjects.map((row) => {
                      const gp = vtuGradeToPoints(row.grade);
                      const cp = Number((Number(row.credits || 0) * gp).toFixed(2));
                      return (
                        <tr
                          key={row.id}
                          className="border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--muted-bg)]/35 text-[13px]"
                        >
                          <td className="py-2.5 px-4 font-mono-tabular text-[var(--text-secondary)]">
                            S{row.semester}
                          </td>
                          <td className="py-2.5 px-4 font-mono-tabular text-[12px] text-[var(--text-secondary)]">
                            {row.code}
                          </td>
                          <td className="py-2.5 px-4 font-medium text-[var(--text)]">{row.name}</td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              min={0.5}
                              max={12}
                              step={0.5}
                              value={row.credits}
                              onChange={(e) =>
                                updateSubjectRow(row.id, {
                                  credits: Math.max(0.5, Math.min(12, Number(e.target.value) || 0.5)),
                                })
                              }
                              className="w-[64px] h-[30px] px-2 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] font-mono-tabular text-[12.5px]"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={row.marks ?? ""}
                              placeholder="—"
                              onChange={(e) => {
                                const raw = e.target.value.trim();
                                if (!raw) {
                                  updateSubjectRow(row.id, { marks: null });
                                  return;
                                }
                                const m = Math.max(0, Math.min(100, Math.round(Number(raw) || 0)));
                                updateSubjectRow(row.id, { marks: m, grade: marksToVtuGrade(m) });
                              }}
                              className="w-[68px] h-[30px] px-2 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] font-mono-tabular text-[12.5px]"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <select
                              value={row.grade}
                              onChange={(e) =>
                                updateSubjectRow(row.id, {
                                  grade: e.target.value as VtuGradeLetter,
                                  marks: null,
                                })
                              }
                              className="h-[30px] px-2 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] font-mono-tabular text-[12.5px]"
                            >
                              {DRAIT_VTU_GRADE_TABLE.map((g) => (
                                <option key={g.grade} value={g.grade}>
                                  {g.grade}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular font-semibold">
                            <Badge tone={gp >= 8 ? "accent" : gp === 0 ? "danger" : "neutral"}>{gp}</Badge>
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono-tabular font-medium">
                            {cp}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              aria-label={`Remove ${row.name}`}
                              onClick={() => removeSubjectRow(row.id)}
                              className="p-1.5 rounded-[6px] text-[var(--text-secondary)] hover:text-red-600 hover:bg-red-500/10 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[var(--muted-bg)]/50 border-t border-[var(--border)] text-[12.5px] font-semibold">
                      <td colSpan={3} className="py-2.5 px-4">
                        Total ({visibleSubjects.length} courses)
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular">{activeSemStats.totalCredits} cr</td>
                      <td colSpan={2} className="py-2.5 px-3 text-[var(--text-secondary)]">
                        Earned: {activeSemStats.earnedCredits} cr
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular">Σ =</td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular">{activeSemStats.creditPoints}</td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-[var(--accent-ink)]">
                        {activeSemStats.sgpa.toFixed(2)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center">
                <p className="text-[13.5px] font-medium text-[var(--text)]">
                  No subjects added {activeSem > 0 ? `for Semester ${activeSem}` : "yet"}
                </p>
                <p className="text-[12.5px] text-[var(--text-secondary)] mt-1 mb-4">
                  Add your Dr. AIT / VTU subjects above or load a sample semester to test SGPA & CGPA calculations.
                </p>
                <Button size="sm" onClick={handleLoadSample}>
                  Load Sample Sem {activeSem === 0 ? 1 : activeSem}
                </Button>
              </div>
            )}
          </Card>

          {/* Subject-Wise Academic Year Rollup */}
          <Card interactive={false}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-[14px] font-semibold">Whole-Year Summary (Auto-Calculated from Subjects)</h3>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  Combines Odd + Even semesters per academic year across all subjects you added
                </p>
              </div>
              <Badge tone="accent" className="font-mono-tabular">
                Subject-Wise CGPA: {allSubjectStats.sgpa.toFixed(2)} ({computeVtuPercentage(allSubjectStats.sgpa, scheme).toFixed(2)}%)
              </Badge>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {subjectYearRollup.years.map((yr) => (
                <div
                  key={yr.year}
                  className="rounded-[8px] border border-[var(--border)] bg-[var(--muted-bg)]/45 p-3.5 flex flex-col gap-1"
                >
                  <div className="text-[12px] font-medium text-[var(--text-secondary)]">{yr.label}</div>
                  <div className="font-mono-tabular text-[20px] font-semibold text-[var(--text)]">
                    {yr.credits > 0 ? yr.cgpa.toFixed(2) : "—"}
                  </div>
                  <div className="text-[11.5px] text-[var(--text-secondary)] font-mono-tabular">
                    {yr.credits > 0
                      ? `${yr.credits} cr · ${computeVtuPercentage(yr.cgpa, scheme).toFixed(2)}%`
                      : "No subjects entered"}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Overall Banner */}
          <Card interactive={false} className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-[9px] bg-[var(--accent-soft)] text-[var(--accent-ink)] flex items-center justify-center shrink-0">
                <CalendarRange className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-[15.5px] font-semibold">Whole-Year & Multi-Semester Overall CGPA</h2>
                <p className="text-[12.5px] text-[var(--text-secondary)] mt-0.5">
                  Formula: CGPA = Σ (Semester Credits × Semester SGPA) ÷ Σ Semester Credits. Enter each semester directly or click{" "}
                  <strong>Sync from Subject-Wise</strong>.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-[11.5px] text-[var(--text-secondary)]">Overall Degree CGPA</div>
                <div className="font-mono-tabular text-[26px] font-semibold text-[var(--accent-ink)] leading-tight">
                  {wholeDegreeStats.overallCgpa.toFixed(2)}
                </div>
              </div>
              <div className="h-9 w-px bg-[var(--border)]" />
              <div className="text-right">
                <div className="text-[11.5px] text-[var(--text-secondary)]">VTU Percentage</div>
                <div className="font-mono-tabular text-[20px] font-semibold leading-tight">
                  {computeVtuPercentage(wholeDegreeStats.overallCgpa, scheme).toFixed(2)}%
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">{awardClass}</div>
              </div>
            </div>
          </Card>

          {/* 4 Academic Year Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {wholeDegreeStats.years.map((yr) => {
              const rowA = effectiveSemesters.find((s) => s.semester === yr.semA);
              const rowB = effectiveSemesters.find((s) => s.semester === yr.semB);
              return (
                <Card key={yr.year} interactive={false}>
                  <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[var(--border)]">
                    <div>
                      <h3 className="text-[14.5px] font-semibold">{yr.label}</h3>
                      <div className="text-[12px] text-[var(--text-secondary)]">
                        {yr.credits > 0
                          ? `Year Total: ${yr.credits} credits · ${computeVtuPercentage(yr.cgpa, scheme).toFixed(2)}%`
                          : "Enter Odd & Even semester credits and SGPA"}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">Year CGPA</div>
                      <div className="font-mono-tabular text-[20px] font-semibold text-[var(--accent-ink)]">
                        {yr.credits > 0 ? yr.cgpa.toFixed(2) : "—"}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {[
                      { sem: yr.semA, label: `Semester ${yr.semA} (Odd)`, row: rowA },
                      { sem: yr.semB, label: `Semester ${yr.semB} (Even)`, row: rowB },
                    ].map(({ sem, label, row }) => (
                      <div key={sem} className="grid grid-cols-12 gap-2.5 items-center">
                        <div className="col-span-5 text-[13px] font-medium flex items-center gap-1.5">
                          {row && row.credits > 0 && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                          )}
                          <span>{label}</span>
                        </div>
                        <div className="col-span-3">
                          <label className="block text-[10.5px] text-[var(--text-secondary)] mb-0.5">Credits</label>
                          <input
                            type="number"
                            min={0}
                            max={60}
                            step={0.5}
                            value={row?.credits || ""}
                            placeholder="20"
                            onChange={(e) => handleSemesterSummaryChange(sem, "credits", e.target.value)}
                            className={`${inputClass} !h-[32px] font-mono-tabular`}
                          />
                        </div>
                        <div className="col-span-4">
                          <label className="block text-[10.5px] text-[var(--text-secondary)] mb-0.5">SGPA (0–10)</label>
                          <input
                            type="number"
                            min={0}
                            max={10}
                            step={0.01}
                            value={row?.credits ? row.sgpa : ""}
                            placeholder="8.50"
                            onChange={(e) => handleSemesterSummaryChange(sem, "sgpa", e.target.value)}
                            className={`${inputClass} !h-[32px] font-mono-tabular`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Official Dr. AIT / VTU Reference Table */}
      <Card interactive={false} className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-[14px] font-semibold">Dr. AIT (Autonomous under VTU) Grading & Formulas Reference</h3>
            <p className="text-[12px] text-[var(--text-secondary)]">
              Evaluated on Combined Marks (CIE + SEE out of 100) using the 10-point CBCS absolute grading scale
            </p>
          </div>
          <Badge className="font-mono-tabular">
            {scheme === "2022" ? "Percentage = CGPA × 10" : "Percentage = (CGPA − 0.75) × 10"}
          </Badge>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          {DRAIT_VTU_GRADE_TABLE.map((g) => (
            <div
              key={g.grade}
              className="rounded-[8px] border border-[var(--border)] bg-[var(--muted-bg)]/40 px-3 py-2 text-center"
            >
              <div className="font-mono-tabular text-[15px] font-semibold text-[var(--text)]">
                {g.grade} · {g.points}
              </div>
              <div className="font-mono-tabular text-[11.5px] text-[var(--accent-ink)]">
                {g.minMarks}–{g.maxMarks}%
              </div>
              <div className="text-[11px] text-[var(--text-secondary)] truncate">{g.meaning}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
