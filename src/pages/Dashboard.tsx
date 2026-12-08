import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BookOpen, Clock, FileText, Flame, Play, Plus, Target } from "lucide-react";
import { useStudy } from "../context/StudyContext";
import {
  computeReadiness,
  computeStreak,
  minutesPerDay,
  priorityMeta,
  priorityScore,
  todayISO,
} from "../utils/study";
import { Badge, Button, Card, Modal, PageHeader, ProgressBar, StatCard, inputClass } from "../components/common/UI";
import { DeveloperAboutSection } from "../components/dashboard/DeveloperAboutSection";

export const Dashboard: React.FC = () => {
  const {
    data,
    updateData,
    toast,
    startTimer,
    openTaskModal,
    setExamModalOpen,
    setActiveNotebook,
    setNotesText,
  } = useStudy();
  const navigate = useNavigate();

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [goalInput, setGoalInput] = useState(String(data.daily_goal || 120));

  const uname = (data.user.name || "").trim();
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
  const recentSessions = [...data.sessions].slice(-4).reverse();

  return (
    <div>
      <PageHeader
        title={`${greet}${uname ? `, ${uname}` : ""}`}
        subtitle={dateStr}
        actions={
          <>
            <Button onClick={() => navigate("/about")}>About Us</Button>
            <Button onClick={() => openTaskModal(null)}>
              <Plus className="w-4 h-4" /> Add Task
            </Button>
            <Button variant="primary" onClick={() => navigate("/focus")}>
              <Play className="w-4 h-4" /> Start Focus Session
            </Button>
          </>
        }
      />

      {/* Daily Progress Bar */}
      <Card className="mb-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
          <div>
            <div className="text-[14.5px] font-semibold">Today's Study Progress</div>
            <div className="text-[12px] text-[var(--text-secondary)]">
              {todayMins} of {goalMins} minutes completed ({goalPct}%)
            </div>
          </div>
          <Button
            size="sm"
            onClick={() => {
              setGoalInput(String(goalMins));
              setGoalModalOpen(true);
            }}
          >
            Adjust Daily Goal
          </Button>
        </div>
        <ProgressBar value={goalPct} />
      </Card>

      {/* Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        <StatCard
          label="Today's Focus"
          value={`${todayMins}m`}
          meta={`Target ${goalMins}m/day`}
          actionLabel="Open Focus Studio →"
          onClick={() => navigate("/focus")}
          icon={<Clock className="w-4 h-4 text-[var(--text-secondary)]" />}
        />
        <StatCard
          label="Study Streak"
          value={`${streak}d`}
          meta={streak > 0 ? "Active daily rhythm" : "Log a session today"}
          actionLabel="View 7-Day Habits →"
          onClick={() => navigate("/goals")}
          icon={<Flame className="w-4 h-4 text-[var(--text-secondary)]" />}
        />
        <StatCard
          label="Total Study Hours"
          value={`${totalHours}h`}
          meta={`${data.sessions.length} logged sessions`}
          actionLabel="Open Full Analytics →"
          onClick={() => navigate("/analytics")}
          icon={<BookOpen className="w-4 h-4 text-[var(--text-secondary)]" />}
        />
        <StatCard
          label="Exam Readiness"
          value={`${readiness}%`}
          meta={`${pendingTasks.length} pending tasks`}
          actionLabel="Review Planner →"
          onClick={() => navigate("/planner")}
          icon={<Target className="w-4 h-4 text-[var(--text-secondary)]" />}
        />
      </div>

      {/* Primary Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-4 items-start">
        <div className="flex flex-col gap-4">
          <Card>
            <div className="flex items-center justify-between gap-3 mb-3.5">
              <div>
                <h2 className="text-[14.5px] font-semibold">Today's Tasks & Priorities</h2>
                <p className="text-[12px] text-[var(--text-secondary)]">Ordered by deadline proximity and difficulty</p>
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
                      className="flex items-center justify-between gap-3 py-2.5 px-2 -mx-2 rounded-[8px] border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--muted-bg)]/70 transition-colors"
                    >
                      <label className="flex items-center gap-2.5 cursor-pointer min-w-0 flex-1">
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
                            {t.subject} · Due {t.due} · {t.hours}h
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
                          title="Start Focus"
                        >
                          <Play className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="py-3 text-[13px] text-[var(--text-secondary)]">
                  All scheduled tasks are completed. Add a task or load sample data in Settings.
                </div>
              )}
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-3 mb-3">
              <div>
                <h2 className="text-[14.5px] font-semibold">Weekly Activity</h2>
                <p className="text-[12px] text-[var(--text-secondary)]">Minutes focused across the last 7 days</p>
              </div>
              <Button size="sm" onClick={() => navigate("/analytics")}>
                Full Analytics
              </Button>
            </div>
            <div className="h-[190px] w-full">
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
                  <Bar dataKey="minutes" fill="var(--accent)" radius={[5, 5, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        {/* Right Contextual Rail */}
        <div className="flex flex-col gap-4">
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
                      {ex.subject} · {ex.date.replace("T", " ")}
                    </div>
                  </div>
                  <Badge tone={ex.diffDays <= 3 ? "danger" : "accent"} className="font-mono-tabular">
                    {ex.diffDays <= 0 ? "Today" : `${ex.diffDays}d`}
                  </Badge>
                </div>
              ))
            ) : (
              <div className="text-[12.5px] text-[var(--text-secondary)]">No upcoming exams scheduled.</div>
            )}
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-[14.5px] font-semibold">Habit Progress</h2>
              <Button size="xs" onClick={() => navigate("/goals")}>
                Manage
              </Button>
            </div>
            {data.habits.map((h) => {
              const checked = Boolean(h.history?.[todayISO(0)]);
              return (
                <label
                  key={h.id}
                  className="flex items-center justify-between gap-2 py-2 px-2 -mx-2 rounded-[8px] border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--muted-bg)]/70 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-[13.5px]">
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
              <h2 className="text-[14.5px] font-semibold">Recent Notebooks</h2>
              <Button size="xs" onClick={() => navigate("/notes")}>
                All Notes
              </Button>
            </div>
            {notebooks.slice(0, 4).length ? (
              notebooks.slice(0, 4).map((name) => {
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
                      className="inline-flex items-center gap-1.5 text-[13px] font-medium hover:text-[var(--accent)] cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" /> {name}
                    </button>
                    <span className="font-mono-tabular text-[12px] text-[var(--text-secondary)]">{wc} words</span>
                  </div>
                );
              })
            ) : (
              <div className="text-[12.5px] text-[var(--text-secondary)]">
                No saved notebooks yet. Open Notes to create one.
              </div>
            )}
          </Card>

          <Card>
            <h2 className="text-[14.5px] font-semibold mb-3">Recent Study Sessions</h2>
            {recentSessions.length ? (
              recentSessions.map((s, idx) => (
                <div
                  key={`${s.date}-${s.subject}-${idx}`}
                  className="flex items-center justify-between py-2 border-b border-[var(--border)] last:border-b-0 last:pb-0"
                >
                  <div>
                    <div className="font-medium text-[13px]">{s.subject}</div>
                    <div className="text-[11.5px] text-[var(--text-secondary)]">{s.date}</div>
                  </div>
                  <Badge className="font-mono-tabular">{s.minutes}m</Badge>
                </div>
              ))
            ) : (
              <div className="text-[12.5px] text-[var(--text-secondary)]">No focus sessions recorded yet.</div>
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
