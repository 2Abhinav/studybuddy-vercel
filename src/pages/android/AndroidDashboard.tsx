import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import {
  AlertCircle,
  ArrowRight,
  AudioLines,
  BookOpen,
  Calculator,
  Check,
  Flame,
  Layers,
  ListChecks,
  Pause,
  Play,
  Plus,
  Send,
  Sparkles,
  Target,
  Users,
  Zap,
} from "lucide-react";
import { useStudy } from "../../context/StudyContext";
import {
  allSubjects,
  computeReadiness,
  computeStreak,
  computeXP,
  minutesPerDay,
  priorityMeta,
  priorityScore,
  todayISO,
} from "../../utils/study";
import { computeVtuSubjectStats, computeWholeYearAndOverallCgpa, deriveSemestersFromSubjects } from "../../utils/vtuGrade";
import { triggerHaptic } from "../../utils/platform";
import { Button, Modal, inputClass } from "../../components/common/UI";

export const AndroidDashboard: React.FC = () => {
  const {
    data,
    updateData,
    toast,
    timer,
    timerRemSec,
    startTimer,
    togglePauseTimer,
    openTaskModal,
    setExamModalOpen,
    setActiveNotebook,
    setNotesText,
    setPendingTutorQ,
    authUser,
  } = useStudy();
  const navigate = useNavigate();

  const [quickPrompt, setQuickPrompt] = useState("");
  const [goalOpen, setGoalOpen] = useState(false);
  const [goalInput, setGoalInput] = useState(String(data.daily_goal || 120));

  const uname = (data.user.name || authUser?.name || "").trim();
  const firstName = uname ? uname.split(/\s+/)[0] : "Scholar";
  const hr = new Date().getHours();
  const greet = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";

  const todayMins = useMemo(
    () => data.sessions.filter((s) => s.date === todayISO(0)).reduce((a, s) => a + Number(s.minutes || 0), 0),
    [data.sessions]
  );
  const goalMins = Math.max(15, Number(data.daily_goal || 120));
  const goalPct = Math.min(100, Math.round((todayMins / goalMins) * 100));
  const streak = computeStreak(data.sessions);
  const readiness = computeReadiness(data);
  const xp = useMemo(() => computeXP(data), [data]);

  const pendingTasks = useMemo(
    () => data.tasks.filter((t) => !t.done).sort((a, b) => priorityScore(b) - priorityScore(a)),
    [data.tasks]
  );

  const weekChart = useMemo(
    () =>
      minutesPerDay(data.sessions, 7).map((d) => ({
        name: new Date(d.iso + "T00:00:00").toLocaleDateString(undefined, { weekday: "narrow" }),
        minutes: d.minutes,
      })),
    [data.sessions]
  );
  const weekTotal = useMemo(() => weekChart.reduce((a, b) => a + b.minutes, 0), [weekChart]);

  const sortedExams = useMemo(
    () =>
      [...data.exams]
        .map((ex) => ({
          ...ex,
          diffDays: Math.ceil((new Date(ex.date).getTime() - Date.now()) / 86400000),
        }))
        .filter((ex) => ex.diffDays >= -1)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        .slice(0, 4),
    [data.exams]
  );

  const notebooks = Object.keys(data.notebooks);

  const vtuCgpa = useMemo(() => {
    const derived = deriveSemestersFromSubjects(data.vtu_subjects || []);
    const merged = (data.vtu_semesters || []).length ? data.vtu_semesters : derived;
    const deg = computeWholeYearAndOverallCgpa(merged);
    if (deg.overallCgpa > 0) return deg.overallCgpa.toFixed(2);
    const subjStats = computeVtuSubjectStats(data.vtu_subjects || []);
    return subjStats.sgpa > 0 ? subjStats.sgpa.toFixed(2) : "--";
  }, [data.vtu_semesters, data.vtu_subjects]);

  const timerRunningOrPaused = Boolean(timer.end || timer.pausedLeft);
  const timerDisplay = `${String(Math.floor(timerRemSec / 60)).padStart(2, "0")}:${String(timerRemSec % 60).padStart(2, "0")}`;

  // SVG Ring
  const r = 46;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ - (goalPct / 100) * circ;

  const handleQuickAsk = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickPrompt.trim();
    if (!q) return;
    triggerHaptic("medium");
    setPendingTutorQ(q);
    setQuickPrompt("");
    navigate("/nova");
  };

  return (
    <div className="space-y-4">
      {/* Greeting Strip */}
      <div className="flex items-end justify-between gap-2 px-0.5 pt-1">
        <div>
          <div className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-[#38BDF8] flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Live Academic Telemetry
          </div>
          <h1 className="text-[26px] font-bold tracking-tight text-white leading-tight mt-0.5">
            {greet}, {firstName}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            triggerHaptic("light");
            setGoalInput(String(goalMins));
            setGoalOpen(true);
          }}
          className="px-3 py-1.5 rounded-full bg-[#0D1528] border border-white/12 text-[11.5px] font-mono-tabular text-[#BAE6FD] active:scale-95 transition cursor-pointer shrink-0"
        >
          Goal · {goalMins}m
        </button>
      </div>

      {/* Hero Spatial Focus Ring Card */}
      <section className="android-glass-card p-4.5 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute -right-10 -top-10 w-36 h-36 rounded-full bg-[#38BDF8]/15 blur-2xl pointer-events-none"
        />
        <div className="flex items-center gap-4">
          {/* Glowing Ring Gauge */}
          <div className="relative w-[112px] h-[112px] shrink-0">
            <svg viewBox="0 0 112 112" className="w-full h-full -rotate-90">
              <defs>
                <linearGradient id="androidRingGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="55%" stopColor="#818CF8" />
                  <stop offset="100%" stopColor="#34D399" />
                </linearGradient>
              </defs>
              <circle
                cx="56"
                cy="56"
                r={r}
                fill="none"
                stroke="rgba(148,176,255,0.14)"
                strokeWidth="9"
              />
              <circle
                cx="56"
                cy="56"
                r={r}
                fill="none"
                stroke="url(#androidRingGrad)"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={dashOffset}
                style={{ transition: "stroke-dashoffset 0.7s cubic-bezier(0.22,1,0.36,1)" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono-tabular text-[22px] font-bold text-white leading-none">{goalPct}%</span>
              <span className="text-[10px] font-mono-tabular text-[#8DA2C8] mt-1">{todayMins}m today</span>
            </div>
          </div>

          {/* Telemetry & Quick Sprint CTA */}
          <div className="flex-1 min-w-0 space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-[11px] font-mono-tabular text-amber-300">
                <Flame className="w-3 h-3" /> {streak}d streak
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[11px] font-mono-tabular text-emerald-300">
                <Zap className="w-3 h-3" /> {readiness}% ready
              </span>
            </div>

            <div className="text-[12.5px] text-[#9CB4DC] leading-snug">
              {todayMins >= goalMins
                ? `Daily target smashed! Keep the momentum alive.`
                : `${Math.max(0, goalMins - todayMins)}m left to hit today's target · Lvl ${xp.level}`}
            </div>

            <div className="flex items-center gap-2">
              {timerRunningOrPaused ? (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("medium");
                    togglePauseTimer();
                  }}
                  className="flex-1 h-[38px] rounded-full bg-emerald-400 text-[#041410] font-semibold text-[12.5px] inline-flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer"
                >
                  {timer.end ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {timer.end ? `Pause · ${timerDisplay}` : `Resume · ${timerDisplay}`}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("medium");
                    startTimer(allSubjects(data)[0], 25);
                    navigate("/focus");
                  }}
                  className="flex-1 h-[38px] rounded-full bg-gradient-to-r from-[#38BDF8] to-[#6366F1] text-white font-semibold text-[12.5px] inline-flex items-center justify-center gap-1.5 shadow-[0_8px_20px_rgba(56,189,248,0.30)] active:scale-95 transition cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" /> Start 25m Sprint
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Dual AI Command Tiles (JARVIS Live Voice + NOVA Study Agent) */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => {
            triggerHaptic("medium");
            navigate("/jarvis");
          }}
          className="android-glass-card android-glass-card-interactive p-3.5 text-left relative overflow-hidden cursor-pointer border-[rgba(56,189,248,0.28)]"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="w-9 h-9 rounded-[14px] bg-[#38BDF8]/18 border border-[#38BDF8]/40 text-[#38BDF8] flex items-center justify-center">
              <AudioLines className="w-4.5 h-4.5" />
            </span>
            <span className="flex items-center gap-0.5 h-4">
              <span className="w-0.5 h-2 rounded-full bg-[#38BDF8]" />
              <span className="w-0.5 h-3.5 rounded-full bg-[#38BDF8]" />
              <span className="w-0.5 h-2.5 rounded-full bg-[#38BDF8]" />
              <span className="w-0.5 h-4 rounded-full bg-[#7DD3FC]" />
            </span>
          </div>
          <div className="text-[14px] font-semibold text-white">JARVIS Live</div>
          <div className="text-[11px] text-[#8DA2C8] mt-0.5">Speak hands-free</div>
        </button>

        <button
          type="button"
          onClick={() => {
            triggerHaptic("light");
            navigate("/nova");
          }}
          className="android-glass-card android-glass-card-interactive p-3.5 text-left relative overflow-hidden cursor-pointer border-[rgba(167,139,250,0.28)]"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="w-9 h-9 rounded-[14px] bg-[#818CF8]/18 border border-[#818CF8]/40 text-[#A78BFA] flex items-center justify-center">
              <Sparkles className="w-4.5 h-4.5" />
            </span>
            <ArrowRight className="w-4 h-4 text-[#8DA2C8]" />
          </div>
          <div className="text-[14px] font-semibold text-white">NOVA Agent</div>
          <div className="text-[11px] text-[#8DA2C8] mt-0.5">PDFs, code & exams</div>
        </button>
      </div>

      {/* Quick Ask NOVA Bar */}
      <form onSubmit={handleQuickAsk} className="relative flex items-center">
        <Sparkles className="w-4 h-4 text-[#A78BFA] absolute left-4 pointer-events-none" />
        <input
          value={quickPrompt}
          onChange={(e) => setQuickPrompt(e.target.value)}
          placeholder="Ask NOVA anything or build a study plan..."
          className="w-full h-[46px] rounded-full bg-[#0A1020] border border-white/14 pl-10 pr-12 text-[13.5px] text-white placeholder:text-[#6E84AD] outline-none focus:border-[#38BDF8]"
        />
        <button
          type="submit"
          aria-label="Send to NOVA"
          className="absolute right-1.5 w-9 h-9 rounded-full bg-[#38BDF8] text-[#031221] flex items-center justify-center active:scale-90 transition cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>

      {/* Horizontal Swipeable Widget Deck */}
      <div>
        <div className="flex items-center justify-between px-0.5 mb-2">
          <span className="font-mono-tabular text-[10.5px] uppercase tracking-[0.12em] text-[#7B92BA]">
            Swipeable Decks
          </span>
          <span className="text-[11px] text-[#7B92BA]">Swipe left →</span>
        </div>

        <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1">
          {/* Card 1: Priority Tasks */}
          <div className="android-glass-card shrink-0 w-[86%] sm:w-[340px] snap-start p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="text-[14px] font-semibold text-white">Mission Queue</div>
                <div className="text-[11px] text-[#8DA2C8]">{pendingTasks.length} pending</div>
              </div>
              <button
                type="button"
                onClick={() => openTaskModal(null)}
                className="w-8 h-8 rounded-full bg-[#38BDF8]/18 border border-[#38BDF8]/35 text-[#38BDF8] flex items-center justify-center cursor-pointer"
                aria-label="Add task"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 flex-1">
              {pendingTasks.length ? (
                pendingTasks.slice(0, 3).map((t) => {
                  const meta = priorityMeta(t);
                  return (
                    <div
                      key={t.id}
                      className="flex items-center gap-2.5 p-2.5 rounded-[14px] bg-[#060B16]/85 border border-white/8"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic("success");
                          updateData((prev) => ({
                            ...prev,
                            tasks: prev.tasks.map((x) => (x.id === t.id ? { ...x, done: true } : x)),
                          }));
                          toast(`Completed "${t.title}" (+50 XP).`);
                        }}
                        aria-label={`Complete ${t.title}`}
                        className="w-5 h-5 rounded-full border border-[#38BDF8]/50 flex items-center justify-center shrink-0 hover:bg-[#38BDF8]/20 cursor-pointer"
                      >
                        <Check className="w-3 h-3 text-transparent" />
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="text-[12.5px] font-medium text-white truncate">{t.title}</div>
                        <div className="text-[10.5px] text-[#7D93BC] truncate">
                          {t.subject} · {meta.label}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic("light");
                          startTimer(t.subject, 25);
                          navigate("/focus");
                        }}
                        aria-label="Focus on task"
                        className="w-7 h-7 rounded-full bg-white/8 text-[#BAE6FD] flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })
              ) : (
                <div className="py-6 text-center text-[12px] text-[#7D93BC]">
                  No pending missions. Tap + to schedule study work.
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate("/planner")}
              className="mt-3 text-[11.5px] font-medium text-[#38BDF8] inline-flex items-center gap-1 cursor-pointer"
            >
              Open full planner <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {/* Card 2: Weekly Focus Telemetry */}
          <div className="android-glass-card shrink-0 w-[86%] sm:w-[340px] snap-start p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <div>
                <div className="text-[14px] font-semibold text-white">7-Day Focus Pulse</div>
                <div className="text-[11px] font-mono-tabular text-[#38BDF8]">{weekTotal} mins logged</div>
              </div>
              <button
                type="button"
                onClick={() => navigate("/analytics")}
                className="text-[11px] px-2.5 py-1 rounded-full bg-white/8 text-[#9CB4DC] cursor-pointer"
              >
                Analytics
              </button>
            </div>
            <div className="h-[148px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekChart} margin={{ top: 8, right: 2, left: 2, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#8DA2C8" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: "rgba(56,189,248,0.1)" }}
                    contentStyle={{
                      background: "#0A1020",
                      border: "1px solid rgba(56,189,248,0.3)",
                      borderRadius: 12,
                      fontSize: 12,
                      color: "#fff",
                    }}
                  />
                  <Bar dataKey="minutes" fill="#38BDF8" radius={[8, 8, 4, 4]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Card 3: Exam Countdown Radar */}
          <div className="android-glass-card shrink-0 w-[86%] sm:w-[320px] snap-start p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="text-[14px] font-semibold text-white">Exam Radar</div>
                <div className="text-[11px] text-[#8DA2C8]">{sortedExams.length} upcoming</div>
              </div>
              <button
                type="button"
                onClick={() => setExamModalOpen(true)}
                className="w-8 h-8 rounded-full bg-amber-500/18 border border-amber-400/35 text-amber-300 flex items-center justify-center cursor-pointer"
                aria-label="Add exam"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 flex-1">
              {sortedExams.length ? (
                sortedExams.slice(0, 3).map((ex) => (
                  <div
                    key={ex.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-[14px] bg-[#060B16]/85 border border-white/8"
                  >
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-medium text-white truncate">{ex.title}</div>
                      <div className="text-[10.5px] text-[#7D93BC] truncate">{ex.subject}</div>
                    </div>
                    <span className="font-mono-tabular text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 shrink-0">
                      {ex.diffDays <= 0 ? "Today" : `${ex.diffDays}d`}
                    </span>
                  </div>
                ))
              ) : (
                <div className="py-6 text-center text-[12px] text-[#7D93BC]">
                  No exams scheduled yet. Tap + to track a countdown.
                </div>
              )}
            </div>
          </div>

          {/* Card 4: Notebooks Quick Access */}
          <div className="android-glass-card shrink-0 w-[86%] sm:w-[320px] snap-start p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="text-[14px] font-semibold text-white">Notebooks Vault</div>
                <div className="text-[11px] text-[#8DA2C8]">{notebooks.length} notebooks</div>
              </div>
              <button
                type="button"
                onClick={() => navigate("/notes")}
                className="text-[11px] px-2.5 py-1 rounded-full bg-white/8 text-[#A78BFA] cursor-pointer"
              >
                Open
              </button>
            </div>
            <div className="space-y-2 flex-1">
              {notebooks.length ? (
                notebooks.slice(0, 3).map((nb) => (
                  <button
                    key={nb}
                    type="button"
                    onClick={() => {
                      triggerHaptic("light");
                      setActiveNotebook(nb);
                      setNotesText(data.notebooks[nb]);
                      navigate("/notes");
                    }}
                    className="w-full flex items-center gap-2.5 p-2.5 rounded-[14px] bg-[#060B16]/85 border border-white/8 text-left cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4 text-[#A78BFA] shrink-0" />
                    <span className="text-[12.5px] font-medium text-white truncate flex-1">{nb}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#7D93BC]" />
                  </button>
                ))
              ) : (
                <div className="py-6 text-center text-[12px] text-[#7D93BC]">
                  Tap Open to create your first Markdown notebook.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bento Quick Modules Grid */}
      <div>
        <div className="px-0.5 mb-2 font-mono-tabular text-[10.5px] uppercase tracking-[0.12em] text-[#7B92BA]">
          Quick Launchpad
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              triggerHaptic("light");
              navigate("/cgpa");
            }}
            className="android-glass-card android-glass-card-interactive p-3.5 text-left cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2">
              <Calculator className="w-4.5 h-4.5 text-emerald-400" />
              <span className="font-mono-tabular text-[13px] font-bold text-emerald-300">{vtuCgpa}</span>
            </div>
            <div className="text-[13.5px] font-semibold text-white">VTU SGPA & CGPA</div>
            <div className="text-[11px] text-[#8DA2C8]">Credit calculator & OCR</div>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic("light");
              navigate("/flashcards");
            }}
            className="android-glass-card android-glass-card-interactive p-3.5 text-left cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2">
              <Layers className="w-4.5 h-4.5 text-pink-400" />
              <span className="font-mono-tabular text-[11px] text-pink-300">Swipe UI</span>
            </div>
            <div className="text-[13.5px] font-semibold text-white">Flashcards</div>
            <div className="text-[11px] text-[#8DA2C8]">Touch gesture recall</div>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic("light");
              navigate("/quizzes");
            }}
            className="android-glass-card android-glass-card-interactive p-3.5 text-left cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2">
              <ListChecks className="w-4.5 h-4.5 text-amber-400" />
              <span className="font-mono-tabular text-[11px] text-[#8DA2C8]">{data.quizzes.length} done</span>
            </div>
            <div className="text-[13.5px] font-semibold text-white">Quizzes</div>
            <div className="text-[11px] text-[#8DA2C8]">Timed drills & mocks</div>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic("light");
              navigate("/vault");
            }}
            className="android-glass-card android-glass-card-interactive p-3.5 text-left cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2">
              <AlertCircle className="w-4.5 h-4.5 text-rose-400" />
              <span className="font-mono-tabular text-[11px] text-rose-300">{data.mistake_vault.length} items</span>
            </div>
            <div className="text-[13.5px] font-semibold text-white">Mistake Vault</div>
            <div className="text-[11px] text-[#8DA2C8]">Fix weak concepts</div>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic("light");
              navigate("/goals");
            }}
            className="android-glass-card android-glass-card-interactive p-3.5 text-left cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2">
              <Target className="w-4.5 h-4.5 text-green-400" />
              <span className="font-mono-tabular text-[11px] text-[#8DA2C8]">{data.habits.length} habits</span>
            </div>
            <div className="text-[13.5px] font-semibold text-white">Goals & Habits</div>
            <div className="text-[11px] text-[#8DA2C8]">Daily check-ins</div>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic("light");
              navigate("/study-rooms");
            }}
            className="android-glass-card android-glass-card-interactive p-3.5 text-left cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2">
              <Users className="w-4.5 h-4.5 text-teal-400" />
              <span className="font-mono-tabular text-[11px] text-teal-300">Live</span>
            </div>
            <div className="text-[13.5px] font-semibold text-white">Study Rooms</div>
            <div className="text-[11px] text-[#8DA2C8]">Focus together</div>
          </button>
        </div>
      </div>

      {/* Edit Daily Goal Modal */}
      <Modal open={goalOpen} onClose={() => setGoalOpen(false)} title="Daily Focus Target">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const mins = Math.max(15, Math.min(720, Number(goalInput || 120)));
            updateData((prev) => ({ ...prev, daily_goal: mins }));
            toast(`Daily goal updated to ${mins} minutes.`);
            setGoalOpen(false);
          }}
          className="space-y-3"
        >
          <input
            type="number"
            min={15}
            max={720}
            value={goalInput}
            onChange={(e) => setGoalInput(e.target.value)}
            className={inputClass}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" onClick={() => setGoalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Goal
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
