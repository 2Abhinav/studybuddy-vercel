import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  ArrowRight,
  AudioLines,
  BookOpen,
  Calculator,
  FileText,
  Layers,
  Play,
  Plus,
  Sparkles,
} from "lucide-react";
import { useStudy } from "../context/StudyContext";
import { useGuide } from "../context/GuideContext";
import {
  computeReadiness,
  computeStreak,
  minutesPerDay,
  priorityMeta,
  priorityScore,
  todayISO,
} from "../utils/study";
import { computeVtuSubjectStats, computeWholeYearAndOverallCgpa, deriveSemestersFromSubjects } from "../utils/vtuGrade";
import { Badge, Button, Card, EmptyState, Modal, inputClass } from "../components/common/UI";
import { DeveloperAboutSection } from "../components/dashboard/DeveloperAboutSection";
import { WelcomeOnboarding } from "../components/onboarding/WelcomeOnboarding";
import { useAndroidShell } from "../utils/platform";
import { AndroidDashboard } from "./android/AndroidDashboard";

const WebDashboard: React.FC = () => {
  const {
    data,
    updateData,
    toast,
    startTimer,
    openTaskModal,
    setExamModalOpen,
    setActiveNotebook,
    setNotesText,
    authUser,
  } = useStudy();
  const navigate = useNavigate();
  const { welcomeOpen, tourActive } = useGuide();

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [goalInput, setGoalInput] = useState(String(data.daily_goal || 120));
  const [ledgerTab, setLedgerTab] = useState<"notebooks" | "sessions">("notebooks");

  const onboardStorageKey = `astrivo_onboard_dismissed_${authUser?.id || "guest"}`;
  const [onboardDismissed, setOnboardDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(onboardStorageKey) === "1";
    } catch {
      return false;
    }
  });

  const uname = (data.user.name || authUser?.name || "").trim();
  const firstName = uname ? uname.split(/\s+/)[0] : "";
  const hr = new Date().getHours();
  const greet = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
  const dateStr = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const todayMins = useMemo(
    () => data.sessions.filter((s) => s.date === todayISO(0)).reduce((a, s) => a + Number(s.minutes || 0), 0),
    [data.sessions]
  );
  const goalMins = Math.max(15, Number(data.daily_goal || 120));
  const goalPct = Math.min(100, Math.round((todayMins / goalMins) * 100));
  const totalHours = (data.sessions.reduce((a, s) => a + Number(s.minutes || 0), 0) / 60).toFixed(1);
  const streak = computeStreak(data.sessions);
  const readiness = computeReadiness(data);

  const pendingTasks = useMemo(
    () => data.tasks.filter((t) => !t.done).sort((a, b) => priorityScore(b) - priorityScore(a)),
    [data.tasks]
  );

  const weekChart = useMemo(
    () =>
      minutesPerDay(data.sessions, 7).map((d) => ({
        name: new Date(d.iso + "T00:00:00").toLocaleDateString(undefined, { weekday: "short" }),
        minutes: d.minutes,
        iso: d.iso,
      })),
    [data.sessions]
  );
  const weekTotalMins = useMemo(() => weekChart.reduce((a, b) => a + b.minutes, 0), [weekChart]);

  const sortedExams = useMemo(
    () =>
      [...data.exams]
        .map((ex) => ({
          ...ex,
          diffDays: Math.ceil((new Date(ex.date).getTime() - Date.now()) / 86400000),
        }))
        .filter((ex) => ex.diffDays >= -1)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        .slice(0, 3),
    [data.exams]
  );

  const notebooks = Object.keys(data.notebooks);
  const recentSessions = [...data.sessions].slice(-5).reverse();

  const vtuCgpa = useMemo(() => {
    const derived = deriveSemestersFromSubjects(data.vtu_subjects || []);
    const merged = (data.vtu_semesters || []).length ? data.vtu_semesters : derived;
    const deg = computeWholeYearAndOverallCgpa(merged);
    if (deg.overallCgpa > 0) return deg.overallCgpa.toFixed(2);
    const subjStats = computeVtuSubjectStats(data.vtu_subjects || []);
    return subjStats.sgpa > 0 ? subjStats.sgpa.toFixed(2) : "—";
  }, [data.vtu_semesters, data.vtu_subjects]);

  const isBrandNewWorkspace =
    data.sessions.length === 0 && data.tasks.length === 0 && notebooks.length === 0;

  const dismissOnboarding = () => {
    setOnboardDismissed(true);
    try {
      localStorage.setItem(onboardStorageKey, "1");
    } catch {}
  };

  // SVG Ring math
  const ringR = 42;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc - (goalPct / 100) * ringCirc;

  const statusLine =
    todayMins >= goalMins
      ? `Daily goal reached (${todayMins}m logged today). Maintain your momentum or review flashcards.`
      : pendingTasks.length > 0
        ? `You have ${pendingTasks.length} pending priority task${pendingTasks.length > 1 ? "s" : ""} and ${Math.max(0, goalMins - todayMins)} minutes left to reach today's focus target.`
        : "Your schedule is clear. Open a notebook or start a quiet 25-minute deep study block.";

  return (
    <div>
      {isBrandNewWorkspace && !onboardDismissed && !welcomeOpen && !tourActive && (
        <WelcomeOnboarding onDismiss={dismissOnboarding} />
      )}

      {/* Signature Asymmetric Hero Row */}
      <section data-tour="dashboard-overview" className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-5 mb-6">
        {/* Signature Electric Sapphire Editorial Welcome Stage */}
        <div className="interactive-hero rounded-[16px] bg-[var(--ink-band)] text-[var(--ink-band-text)] p-6 sm:p-7 flex flex-col justify-between shadow-sm border border-white/10">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5 pb-3 border-b border-white/10">
              <div className="inline-flex items-center gap-2.5">
                <span
                  className="w-2 h-2 rounded-full bg-[color-mix(in_srgb,var(--accent)_45%,#FFFFFF)] astrivo-beacon-dot shrink-0"
                  aria-hidden="true"
                />
                <span className="font-editorial text-[23px] sm:text-[26px] leading-none tracking-[-0.01em] astrivo-shimmer-word select-none">
                  {"Astrivo".split("").map((ch, idx) => (
                    <span
                      key={idx}
                      className="astrivo-dash-letter"
                      style={{ animationDelay: `${idx * 110}ms` }}
                    >
                      {ch}
                    </span>
                  ))}
                </span>
                <span className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] px-2 py-0.5 rounded-full bg-white/10 text-[var(--ink-band-sub)] border border-white/10">
                  Studio
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono-tabular text-[11px] uppercase tracking-[0.09em] text-[var(--ink-band-sub)]">
                  {dateStr}
                </span>
                {isBrandNewWorkspace && onboardDismissed && (
                  <button
                    type="button"
                    onClick={() => setOnboardDismissed(false)}
                    className="text-[11.5px] font-medium text-[color-mix(in_srgb,var(--accent)_52%,#FFFFFF)] hover:underline cursor-pointer"
                  >
                    Open Setup Guide
                  </button>
                )}
              </div>
            </div>

            <h1 className="font-editorial text-[38px] sm:text-[46px] font-normal leading-[1.04] text-white">
              {greet}
              {firstName ? `, ${firstName}` : ""}
            </h1>
            <p className="mt-2.5 text-[13.5px] leading-relaxed text-[var(--ink-band-sub)] max-w-xl">
              {statusLine}
            </p>

            <div className="flex flex-wrap gap-2.5 mt-5">
              <button
                type="button"
                onClick={() => navigate("/focus")}
                className="inline-flex items-center gap-2 h-[38px] px-4 rounded-[9px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[13px] font-medium transition cursor-pointer shadow-xs"
              >
                <Play className="w-3.5 h-3.5" /> Start Focus Session
              </button>
              <button
                type="button"
                onClick={() => openTaskModal(null)}
                className="inline-flex items-center gap-1.5 h-[38px] px-3.5 rounded-[9px] bg-white/10 hover:bg-white/18 border border-white/12 text-white text-[13px] font-medium transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Task
              </button>
              <button
                type="button"
                onClick={() => navigate("/jarvis")}
                className="inline-flex items-center gap-1.5 h-[38px] px-3.5 rounded-[9px] bg-cyan-400/15 hover:bg-cyan-400/25 border border-cyan-300/35 text-cyan-200 text-[13px] font-medium transition cursor-pointer"
              >
                <AudioLines className="w-3.5 h-3.5" /> Talk to JARVIS
              </button>
              <button
                type="button"
                onClick={() => navigate("/about")}
                className="inline-flex items-center gap-1.5 h-[38px] px-3.5 rounded-[9px] text-[var(--ink-band-sub)] hover:text-white hover:bg-white/8 text-[13px] font-medium transition cursor-pointer"
              >
                About Team
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-7 pt-4 border-t border-white/12">
            <div>
              <div className="text-[11px] text-[var(--ink-band-sub)]">Today's Focus</div>
              <div className="font-mono-tabular text-[20px] font-semibold text-white mt-0.5">{todayMins}m</div>
            </div>
            <div>
              <div className="text-[11px] text-[var(--ink-band-sub)]">Study Streak</div>
              <div className="font-mono-tabular text-[20px] font-semibold text-white mt-0.5">{streak}d</div>
            </div>
            <div>
              <div className="text-[11px] text-[var(--ink-band-sub)]">Total Logged</div>
              <div className="font-mono-tabular text-[20px] font-semibold text-white mt-0.5">{totalHours}h</div>
            </div>
            <div>
              <div className="text-[11px] text-[var(--ink-band-sub)]">Exam Readiness</div>
              <div className="font-mono-tabular text-[20px] font-semibold text-[color-mix(in_srgb,var(--accent)_48%,#FFFFFF)] mt-0.5">{readiness}%</div>
            </div>
          </div>
        </div>

        {/* Daily Goal Ring + Quick Studio Launcher */}
        <Card className="!p-5 sm:!p-6 flex flex-col justify-between">
          <div className="flex items-center gap-4 sm:gap-5 pb-5 border-b border-[var(--border)]">
            <div className="relative w-[88px] h-[88px] sm:w-[104px] sm:h-[104px] shrink-0">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle
                  cx="50"
                  cy="50"
                  r={ringR}
                  fill="none"
                  stroke="var(--muted-bg)"
                  strokeWidth="8"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={ringR}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono-tabular text-[19px] font-semibold leading-none">{goalPct}%</span>
                <span className="text-[10px] text-[var(--text-secondary)] mt-0.5">Daily</span>
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <div className="font-mono-tabular text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                Daily Study Target
              </div>
              <div className="font-mono-tabular text-[20px] font-semibold text-[var(--text)] mt-0.5">
                {todayMins} <span className="text-[13px] font-normal text-[var(--text-secondary)]">/ {goalMins} min</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setGoalInput(String(goalMins));
                  setGoalModalOpen(true);
                }}
                className="mt-2 inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
              >
                Adjust Daily Goal <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="pt-4">
            <div className="font-mono-tabular text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-2.5">
              Quick Workspace Tools
            </div>
            <div className="grid grid-cols-1 min-[350px]:grid-cols-2 gap-2.5">
              {[
                { to: "/notes", label: "My Notes", meta: `${notebooks.length} saved`, icon: BookOpen },
                { to: "/nova", label: "NOVA", meta: "AI study agent", icon: Sparkles },
                { to: "/cgpa", label: "SGPA & CGPA", meta: `CGPA ${vtuCgpa}`, icon: Calculator },
                { to: "/flashcards", label: "Flashcards", meta: "Leitner recall", icon: Layers },
              ].map((tool) => {
                const IconComp = tool.icon;
                return (
                  <button
                    key={tool.to}
                    type="button"
                    onClick={() => navigate(tool.to)}
                    className="glow-hover group flex items-center gap-2.5 p-2.5 rounded-[10px] border border-[var(--border)] bg-[var(--muted-bg)]/55 hover:bg-[var(--surface-elevated)] hover:border-[var(--accent)] text-left transition cursor-pointer"
                  >
                    <span className="w-8 h-8 rounded-[8px] bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center text-[var(--accent)] shrink-0">
                      <IconComp className="w-4 h-4" />
                    </span>
                    <span className="min-w-0">
                      <div className="text-[12.5px] font-semibold truncate group-hover:text-[var(--accent-ink)]">
                        {tool.label}
                      </div>
                      <div className="font-mono-tabular text-[11px] text-[var(--text-secondary)] truncate">
                        {tool.meta}
                      </div>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </Card>
      </section>

      {/* Primary Asymmetric Workspace Split */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-5 items-start">
        <div className="flex flex-col gap-5">
          {/* Priority Agenda */}
          <Card>
            <div className="flex items-center justify-between gap-3 mb-3.5">
              <div>
                <h2 className="text-[15.5px] font-semibold tracking-tight">Today's Priority Agenda</h2>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  Ranked by deadline urgency and course difficulty
                </p>
              </div>
              <Button size="sm" onClick={() => navigate("/planner")}>
                Open Planner
              </Button>
            </div>
            <div>
              {pendingTasks.slice(0, 6).length ? (
                pendingTasks.slice(0, 6).map((t) => {
                  const pm = priorityMeta(t);
                  return (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-3 py-2.5 px-2.5 -mx-2.5 rounded-[9px] border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--muted-bg)]/60 transition-colors"
                    >
                      <label className="flex items-center gap-3 cursor-pointer min-w-0 flex-1">
                        <input
                          type="checkbox"
                          checked={t.done}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            updateData((prev) => ({
                              ...prev,
                              tasks: prev.tasks.map((x) => (x.id === t.id ? { ...x, done: checked } : x)),
                            }));
                            if (checked) toast(`Completed "${t.title}" (+50 XP).`);
                          }}
                          className="accent-[var(--accent)]"
                        />
                        <span className="min-w-0">
                          <div className="font-medium text-[13.5px] truncate">{t.title}</div>
                          <div className="text-[12px] text-[var(--text-secondary)]">
                            {t.subject} · Due <span className="font-mono-tabular">{t.due}</span> · {t.hours}h
                          </div>
                        </span>
                      </label>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Badge tone={pm.tone}>{pm.label}</Badge>
                        <Button
                          size="xs"
                          onClick={() => {
                            startTimer(t.subject, 25);
                            navigate("/focus");
                          }}
                          title="Start 25m focus session on this subject"
                        >
                          <Play className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <EmptyState
                  title="No pending tasks"
                  description="Schedule an assignment, lab deadline, or revision block to build today's priority queue."
                  action={
                    <Button size="sm" variant="primary" onClick={() => openTaskModal(null)}>
                      <Plus className="w-3.5 h-3.5" /> Add First Task
                    </Button>
                  }
                />
              )}
            </div>
          </Card>

          {/* Weekly Study Rhythm Chart */}
          <Card>
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-[15.5px] font-semibold tracking-tight">Weekly Study Rhythm</h2>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  Focus minutes across the past 7 days ·{" "}
                  <span className="font-mono-tabular font-medium text-[var(--text)]">{weekTotalMins}m total</span>
                </p>
              </div>
              <Button size="sm" onClick={() => navigate("/analytics")}>
                Full Analytics
              </Button>
            </div>
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekChart} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "var(--text-secondary)" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "var(--text-secondary)" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: "var(--muted-bg)", opacity: 0.45 }}
                    contentStyle={{
                      backgroundColor: "var(--surface)",
                      borderColor: "var(--border)",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "var(--text)",
                    }}
                  />
                  <Bar dataKey="minutes" fill="var(--accent)" radius={[6, 6, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        {/* Right Contextual Rail */}
        <div className="flex flex-col gap-5">
          <Card>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-[14.5px] font-semibold">Upcoming Deadlines & Exams</h2>
              <Button size="xs" onClick={() => setExamModalOpen(true)}>
                <Plus className="w-3 h-3" /> Exam
              </Button>
            </div>
            {sortedExams.length ? (
              sortedExams.map((ex) => (
                <div
                  key={ex.id}
                  className="flex items-center justify-between gap-2 py-2.5 border-b border-[var(--border)] last:border-b-0 last:pb-0"
                >
                  <div>
                    <div className="font-medium text-[13.5px]">{ex.title}</div>
                    <div className="text-[12px] text-[var(--text-secondary)]">
                      {ex.subject} · <span className="font-mono-tabular">{ex.date.replace("T", " ")}</span>
                    </div>
                  </div>
                  <Badge tone={ex.diffDays <= 3 ? "danger" : "accent"} className="font-mono-tabular">
                    {ex.diffDays <= 0 ? "Today" : `${ex.diffDays}d`}
                  </Badge>
                </div>
              ))
            ) : (
              <div className="text-[12.5px] text-[var(--text-secondary)]">
                No upcoming exams scheduled yet. Click <strong>+ Exam</strong> to track finals or midterms.
              </div>
            )}
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-[14.5px] font-semibold">Daily Habits</h2>
              <Button size="xs" onClick={() => navigate("/goals")}>
                Manage
              </Button>
            </div>
            {data.habits.map((h) => {
              const checked = Boolean(h.history?.[todayISO(0)]);
              return (
                <label
                  key={h.id}
                  className="flex items-center justify-between gap-2 py-2 px-2 -mx-2 rounded-[8px] border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--muted-bg)]/60 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 text-[13px]">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        const val = e.target.checked;
                        const today = todayISO(0);
                        updateData((prev) => ({
                          ...prev,
                          habits: prev.habits.map((it) =>
                            it.id === h.id ? { ...it, history: { ...(it.history || {}), [today]: val } } : it
                          ),
                        }));
                      }}
                      className="accent-[var(--accent)]"
                    />
                    <span className={checked ? "line-through text-[var(--text-secondary)]" : ""}>{h.label}</span>
                  </span>
                  <Badge tone={checked ? "accent" : "neutral"}>{checked ? "Done" : "Pending"}</Badge>
                </label>
              );
            })}
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="inline-flex rounded-[8px] border border-[var(--border)] bg-[var(--muted-bg)] p-0.5">
                <button
                  type="button"
                  onClick={() => setLedgerTab("notebooks")}
                  className={`px-2.5 py-1 rounded-[6px] text-[12px] font-medium cursor-pointer ${
                    ledgerTab === "notebooks" ? "bg-[var(--surface)] text-[var(--text)] shadow-xs" : "text-[var(--text-secondary)]"
                  }`}
                >
                  Notebooks ({notebooks.length})
                </button>
                <button
                  type="button"
                  onClick={() => setLedgerTab("sessions")}
                  className={`px-2.5 py-1 rounded-[6px] text-[12px] font-medium cursor-pointer ${
                    ledgerTab === "sessions" ? "bg-[var(--surface)] text-[var(--text)] shadow-xs" : "text-[var(--text-secondary)]"
                  }`}
                >
                  Sessions ({data.sessions.length})
                </button>
              </div>
              <Button size="xs" onClick={() => navigate(ledgerTab === "notebooks" ? "/notes" : "/focus")}>
                Open
              </Button>
            </div>

            {ledgerTab === "notebooks" ? (
              notebooks.slice(0, 5).length ? (
                notebooks.slice(0, 5).map((name) => {
                  const wc = (data.notebooks[name] || "").trim().split(/\s+/).filter(Boolean).length;
                  return (
                    <div
                      key={name}
                      className="flex items-center justify-between py-2 border-b border-[var(--border)] last:border-b-0 last:pb-0"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveNotebook(name);
                          setNotesText(data.notebooks[name] || "");
                          navigate("/notes");
                        }}
                        className="inline-flex items-center gap-1.5 text-[13px] font-medium hover:text-[var(--accent)] cursor-pointer truncate"
                      >
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{name}</span>
                      </button>
                      <span className="font-mono-tabular text-[11.5px] text-[var(--text-secondary)] shrink-0">
                        {wc}w
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="text-[12.5px] text-[var(--text-secondary)]">
                  No saved notebooks yet. Open Notes to draft your first sheet.
                </div>
              )
            ) : recentSessions.length ? (
              recentSessions.map((s, idx) => (
                <div
                  key={`${s.date}-${s.subject}-${idx}`}
                  className="flex items-center justify-between py-2 border-b border-[var(--border)] last:border-b-0 last:pb-0"
                >
                  <div>
                    <div className="font-medium text-[13px]">{s.subject}</div>
                    <div className="font-mono-tabular text-[11.5px] text-[var(--text-secondary)]">{s.date}</div>
                  </div>
                  <Badge className="font-mono-tabular">{s.minutes}m</Badge>
                </div>
              ))
            ) : (
              <div className="text-[12.5px] text-[var(--text-secondary)]">No focus blocks logged yet.</div>
            )}
          </Card>
        </div>
      </div>

      {/* About & Development Team Section */}
      <DeveloperAboutSection />

      {/* Adjust Daily Goal Modal */}
      <Modal open={goalModalOpen} onClose={() => setGoalModalOpen(false)} title="Set Daily Study Goal">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const val = Math.max(15, Number(goalInput || 120));
            updateData((prev) => ({ ...prev, daily_goal: val }));
            toast(`Daily goal updated to ${val}m.`);
            setGoalModalOpen(false);
          }}
        >
          <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
            Daily target (minutes)
          </label>
          <input
            type="number"
            min={15}
            max={720}
            step={15}
            value={goalInput}
            onChange={(e) => setGoalInput(e.target.value)}
            className={inputClass}
          />
          <div className="flex justify-end gap-2 mt-4">
            <Button type="button" onClick={() => setGoalModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Goal</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const Dashboard: React.FC = () => {
  const { isAndroidApp } = useAndroidShell();
  return isAndroidApp ? <AndroidDashboard /> : <WebDashboard />;
};
