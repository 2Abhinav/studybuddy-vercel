import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Download, Edit3, Play, Plus, Trash2, X } from "lucide-react";
import { useStudy } from "../context/StudyContext";
import { downloadIcsCalendar } from "../services/syncService";
import {
  allSubjects,
  computeGpa,
  priorityMeta,
  priorityScore,
  todayISO,
} from "../utils/study";
import {
  Badge,
  Button,
  Card,
  PageHeader,
  ProgressBar,
  inputClass,
  selectClass,
} from "../components/common/UI";

export const Planner: React.FC = () => {
  const { data, updateData, toast, startTimer, openTaskModal } = useStudy();
  const navigate = useNavigate();

  const [tab, setTab] = useState<"schedule" | "academic">("schedule");
  const [view, setView] = useState<"day" | "week" | "month">("week");
  const [query, setQuery] = useState("");
  const [filterSubj, setFilterSubj] = useState("all");
  const [filterStatus, setFilterStatus] = useState<"pending" | "done" | "all">("pending");
  const [monthDate, setMonthDate] = useState(() => new Date());

  // Syllabus & GPA inputs
  const [sylSubj, setSylSubj] = useState("");
  const [sylTop, setSylTop] = useState("");
  const [gpaSubj, setGpaSubj] = useState("");
  const [gpaCr, setGpaCr] = useState("4");
  const [gpaGr, setGpaGr] = useState("A");

  const subjects = useMemo(() => allSubjects(data), [data]);

  const filteredTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.tasks
      .filter((t) => {
        if (filterStatus === "pending" && t.done) return false;
        if (filterStatus === "done" && !t.done) return false;
        if (filterSubj !== "all" && t.subject !== filterSubj) return false;
        if (q && !t.title.toLowerCase().includes(q) && !t.subject.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => Number(a.done) - Number(b.done) || priorityScore(b) - priorityScore(a));
  }, [data.tasks, filterStatus, filterSubj, query]);

  const pendingOnly = useMemo(
    () => data.tasks.filter((t) => !t.done).sort((a, b) => priorityScore(b) - priorityScore(a)),
    [data.tasks]
  );

  const completedCount = data.tasks.filter((t) => t.done).length;
  const taskPct = data.tasks.length ? Math.round((completedCount / data.tasks.length) * 100) : 0;

  const sylBySubj = useMemo(() => {
    const map: Record<string, typeof data.syllabus> = {};
    for (const s of data.syllabus) {
      if (!map[s.subject]) map[s.subject] = [];
      map[s.subject].push(s);
    }
    return map;
  }, [data.syllabus]);

  const toggleDone = (id: string, checked: boolean, title: string) => {
    updateData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((x) => (x.id === id ? { ...x, done: checked } : x)),
    }));
    if (checked) toast(`Completed "${title}" (+50 XP).`);
  };

  // Month cells calculation
  const monthStart = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
  const startOffset = monthStart.getDay();
  const firstCell = new Date(monthStart.getFullYear(), monthStart.getMonth(), 1 - startOffset);
  const monthLabel = monthStart.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const monthCells = Array.from({ length: 35 }, (_, c) => {
    const cd = new Date(firstCell.getFullYear(), firstCell.getMonth(), firstCell.getDate() + c);
    const iso = `${cd.getFullYear()}-${String(cd.getMonth() + 1).padStart(2, "0")}-${String(cd.getDate()).padStart(2, "0")}`;
    return {
      iso,
      dayNum: cd.getDate(),
      inMonth: cd.getMonth() === monthStart.getMonth(),
      isToday: iso === todayISO(0),
      items: data.tasks.filter((t) => t.due === iso),
      exams: data.exams.filter((ex) => ex.date.startsWith(iso)),
    };
  });

  return (
    <div>
      <PageHeader
        eyebrow="Academic Calendar"
        title="Planner & Schedule"
        subtitle="Tasks, deadlines, exam calendar, syllabus coverage, and weighted GPA tracking"
        actions={
          <>
            <div className="inline-flex rounded-[8px] border border-[var(--border)] bg-[var(--muted-bg)] p-0.5">
              {(["schedule", "academic"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`px-3 py-1 rounded-[6px] text-[12.5px] font-medium cursor-pointer transition ${
                    tab === t ? "bg-[var(--surface)] text-[var(--text)] shadow-xs" : "text-[var(--text-secondary)]"
                  }`}
                >
                  {t === "schedule" ? "Schedule & Tasks" : "Syllabus & GPA"}
                </button>
              ))}
            </div>
            {pendingOnly.length > 0 && (
              <Button
                onClick={() => {
                  downloadIcsCalendar(pendingOnly);
                  toast("Exported calendar (.ics).");
                }}
              >
                <Download className="w-3.5 h-3.5" /> Export .ics
              </Button>
            )}
            <Button variant="primary" onClick={() => openTaskModal(null)}>
              <Plus className="w-4 h-4" /> New Task
            </Button>
          </>
        }
      />

      <div data-tour="planner-workspace">
      {tab === "schedule" ? (
        <>
          <Card className="mb-4">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
              <span className="text-[12px] text-[var(--text-secondary)]">
                Task completion: {completedCount}/{data.tasks.length} ({taskPct}%)
              </span>
              <div className="inline-flex rounded-[8px] border border-[var(--border)] bg-[var(--muted-bg)] p-0.5">
                {(["day", "week", "month"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setView(v)}
                    className={`px-2.5 py-1 rounded-[6px] text-[12px] font-medium capitalize cursor-pointer ${
                      view === v ? "bg-[var(--surface)] text-[var(--text)] shadow-xs" : "text-[var(--text-secondary)]"
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
            <ProgressBar value={taskPct} />
          </Card>

          {view === "day" && (
            <Card>
              <h2 className="text-[14.5px] font-semibold mb-1">Today's Agenda ({todayISO(0)})</h2>
              <p className="text-[12px] text-[var(--text-secondary)] mb-3">Due today and active priority items</p>
              {filteredTasks.filter((t) => t.due === todayISO(0) || !t.done).map((t) => {
                const pm = priorityMeta(t);
                return (
                  <div key={t.id} className="flex items-center justify-between gap-3 py-2.5 border-b border-[var(--border)] last:border-b-0">
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input type="checkbox" checked={t.done} onChange={(e) => toggleDone(t.id, e.target.checked, t.title)} className="accent-[var(--accent)]" />
                      <div>
                        <div className={`text-[13.5px] font-medium ${t.done ? "line-through text-[var(--text-secondary)]" : ""}`}>{t.title}</div>
                        <div className="text-[12px] text-[var(--text-secondary)]">{t.subject} · Due {t.due} · {t.hours}h</div>
                      </div>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <Badge tone={pm.tone}>{pm.label}</Badge>
                      <Button size="xs" onClick={() => { startTimer(t.subject, 25); navigate("/focus"); }}>
                        Focus
                      </Button>
                    </div>
                  </div>
                );
              })}
            </Card>
          )}

          {view === "week" && (
            <Card>
              <h2 className="text-[14.5px] font-semibold mb-3">7-Day Schedule</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5">
                {Array.from({ length: 7 }, (_, i) => {
                  const iso = todayISO(i);
                  const d = new Date(iso + "T00:00:00");
                  const dueHere = pendingOnly.filter((t) => t.due === iso);
                  const overdueHere = i === 0 ? pendingOnly.filter((t) => t.due < iso) : [];
                  const suggested = [...overdueHere, ...dueHere];
                  const examsHere = data.exams.filter((ex) => ex.date.startsWith(iso));
                  return (
                    <div
                      key={iso}
                      className={`min-h-[138px] rounded-[10px] border p-2.5 flex flex-col gap-1.5 transition ${
                        i === 0
                          ? "bg-[var(--ink-band)] text-[var(--ink-band-text)] border-[var(--ink-band)] shadow-xs"
                          : "bg-[var(--muted-bg)]/70 border-[var(--border)]"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[12px] font-semibold">
                        <span>{d.toLocaleDateString(undefined, { weekday: "short", day: "numeric" })}</span>
                        {i === 0 && (
                          <span className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#8BC4A2]">
                            Today
                          </span>
                        )}
                      </div>
                      {examsHere.map((ex) => (
                        <div key={ex.id} className="text-[11px] px-1.5 py-1 rounded-[6px] bg-[var(--danger-soft)] text-[var(--danger)] border border-[color-mix(in_srgb,var(--danger)_25%,transparent)]">
                          Exam: {ex.subject}
                        </div>
                      ))}
                      {suggested.slice(0, 3).map((t) => (
                        <div
                          key={t.id}
                          className={`text-[11.5px] px-2 py-1.5 rounded-[7px] border leading-snug break-words ${
                            i === 0
                              ? "bg-white/10 border-white/15 text-white"
                              : "bg-[var(--surface)] border-[var(--border)] text-[var(--text)]"
                          }`}
                        >
                          <strong>{t.subject}</strong>
                          <div className={`${i === 0 ? "text-[var(--ink-band-sub)]" : "text-[var(--text-secondary)]"} truncate`}>
                            {t.title}
                          </div>
                        </div>
                      ))}
                      {!suggested.length && !examsHere.length && (
                        <div className={`text-[11.5px] ${i === 0 ? "text-[var(--ink-band-sub)]" : "text-[var(--text-secondary)]"}`}>
                          Open review
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

          {view === "month" && (
            <Card>
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-[14.5px] font-semibold">{monthLabel}</h2>
                <div className="flex gap-1.5">
                  <Button size="xs" onClick={() => setMonthDate(new Date(monthDate.getFullYear(), monthDate.getMonth() - 1, 1))}>
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </Button>
                  <Button size="xs" onClick={() => setMonthDate(new Date())}>Today</Button>
                  <Button size="xs" onClick={() => setMonthDate(new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1))}>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
                <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
              </div>
              <div className="grid grid-cols-7 border-t border-l border-[var(--border)] rounded-[8px] overflow-hidden">
                {monthCells.map((cell) => (
                  <div
                    key={cell.iso}
                    className={`min-w-0 min-h-[76px] p-1.5 border-r border-b border-[var(--border)] flex flex-col gap-1 overflow-hidden ${
                      cell.isToday ? "bg-[var(--accent-soft)]" : cell.inMonth ? "bg-[var(--surface)]" : "bg-[var(--muted-bg)] text-[var(--text-secondary)]"
                    }`}
                  >
                    <span className="font-mono-tabular text-[11px] font-semibold">{cell.dayNum}</span>
                    {cell.exams.map((ex) => (
                      <span key={ex.id} className="text-[10px] px-1 rounded bg-[var(--danger-soft)] text-[var(--danger)] truncate">
                        {ex.subject} Exam
                      </span>
                    ))}
                    {cell.items.slice(0, 2).map((t) => (
                      <span key={t.id} className="text-[10px] px-1 rounded bg-[var(--muted-bg)] border border-[var(--border)] truncate">
                        {t.title}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Task Table */}
          <Card className="mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-[14.5px] font-semibold">Task List ({filteredTasks.length})</h2>
              <div className="flex flex-wrap gap-2">
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter tasks..."
                  className={`${inputClass} !w-[180px] !h-[31px]`}
                />
                <select
                  value={filterSubj}
                  onChange={(e) => setFilterSubj(e.target.value)}
                  className={`${selectClass} !w-[140px] !h-[31px]`}
                >
                  <option value="all">All Subjects</option>
                  {subjects.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as "pending" | "done" | "all")}
                  className={`${selectClass} !w-[125px] !h-[31px]`}
                >
                  <option value="pending">Pending</option>
                  <option value="done">Completed</option>
                  <option value="all">All</option>
                </select>
              </div>
            </div>

            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[560px] text-[13px] border-collapse">
                <thead>
                  <tr className="bg-[var(--muted-bg)] text-left text-[11.5px] font-semibold text-[var(--text-secondary)]">
                    <th className="py-2 px-2.5 border-b border-[var(--border)]">Task</th>
                    <th className="py-2 px-2.5 border-b border-[var(--border)]">Subject</th>
                    <th className="py-2 px-2.5 border-b border-[var(--border)]">Due Date</th>
                    <th className="py-2 px-2.5 border-b border-[var(--border)]">Priority</th>
                    <th className="py-2 px-2.5 border-b border-[var(--border)]">Est.</th>
                    <th className="py-2 px-2.5 border-b border-[var(--border)]">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTasks.length ? (
                    filteredTasks.map((t) => {
                      const pm = priorityMeta(t);
                      return (
                        <tr key={t.id} className="border-b border-[var(--border)] last:border-b-0">
                          <td className="py-2.5 px-2.5">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={t.done}
                                onChange={(e) => toggleDone(t.id, e.target.checked, t.title)}
                                className="accent-[var(--accent)]"
                              />
                              <span className={t.done ? "line-through text-[var(--text-secondary)]" : "font-medium"}>
                                {t.title}
                              </span>
                            </label>
                          </td>
                          <td className="py-2.5 px-2.5"><Badge>{t.subject}</Badge></td>
                          <td className="py-2.5 px-2.5 font-mono-tabular">{t.due}</td>
                          <td className="py-2.5 px-2.5"><Badge tone={pm.tone}>{pm.label}</Badge></td>
                          <td className="py-2.5 px-2.5 font-mono-tabular">{t.hours}h</td>
                          <td className="py-2.5 px-2.5">
                            <div className="flex gap-1">
                              <Button size="xs" onClick={() => { startTimer(t.subject, 25); navigate("/focus"); }} title="Focus">
                                <Play className="w-3 h-3" />
                              </Button>
                              <Button size="xs" onClick={() => openTaskModal(t)} title="Edit">
                                <Edit3 className="w-3 h-3" />
                              </Button>
                              <Button
                                size="xs"
                                onClick={() => {
                                  updateData((prev) => ({ ...prev, tasks: prev.tasks.filter((x) => x.id !== t.id) }));
                                  toast("Task deleted.");
                                }}
                                title="Delete"
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-4 px-2.5 text-[var(--text-secondary)]">
                        No tasks match the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <h2 className="text-[14.5px] font-semibold mb-3">Syllabus Progress Tracker</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!sylTop.trim()) return toast("Enter chapter name.");
                updateData((prev) => ({
                  ...prev,
                  syllabus: [
                    ...prev.syllabus,
                    { id: `sy_${Date.now()}`, subject: sylSubj.trim() || "General", topic: sylTop.trim(), done: false },
                  ],
                }));
                setSylTop("");
              }}
              className="flex flex-wrap gap-2 mb-4"
            >
              <input value={sylSubj} onChange={(e) => setSylSubj(e.target.value)} placeholder="Subject" className={`${inputClass} flex-1 min-w-[100px]`} />
              <input value={sylTop} onChange={(e) => setSylTop(e.target.value)} placeholder="Chapter or unit name" className={`${inputClass} flex-2 min-w-[140px]`} />
              <Button type="submit" variant="primary">Add</Button>
            </form>
            {Object.entries(sylBySubj).length ? (
              Object.entries(sylBySubj).map(([sub, items]) => {
                const pct = Math.round((100 * items.filter((i) => i.done).length) / items.length);
                return (
                  <div key={sub} className="mb-4">
                    <div className="flex justify-between text-[12.5px] mb-1">
                      <strong>{sub}</strong>
                      <span className="font-mono-tabular">{pct}%</span>
                    </div>
                    <ProgressBar value={pct} />
                    <div className="mt-2 flex flex-col gap-1">
                      {items.map((it) => (
                        <div key={it.id} className="flex items-center justify-between text-[13px]">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={it.done}
                              onChange={(e) => {
                                const val = e.target.checked;
                                updateData((prev) => ({
                                  ...prev,
                                  syllabus: prev.syllabus.map((x) => (x.id === it.id ? { ...x, done: val } : x)),
                                }));
                              }}
                              className="accent-[var(--accent)]"
                            />
                            <span className={it.done ? "line-through text-[var(--text-secondary)]" : ""}>{it.topic}</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => updateData((prev) => ({ ...prev, syllabus: prev.syllabus.filter((x) => x.id !== it.id) }))}
                            className="p-1 text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-[12.5px] text-[var(--text-secondary)]">Add chapters or units to track subject coverage.</p>
            )}
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="text-[14.5px] font-semibold">GPA Calculator</h2>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  Weighted GPA:{" "}
                  <span className="font-mono-tabular font-semibold text-[var(--accent)]">
                    {computeGpa(data)} / {data.gpaScale}
                  </span>
                </p>
              </div>
              <Button
                size="sm"
                onClick={() =>
                  updateData((prev) => ({ ...prev, gpaScale: prev.gpaScale === 10 ? 4 : 10 }))
                }
              >
                {data.gpaScale}-pt Scale
              </Button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!gpaSubj.trim()) return toast("Enter course name.");
                updateData((prev) => ({
                  ...prev,
                  courses: [
                    ...prev.courses,
                    { id: `c_${Date.now()}`, name: gpaSubj.trim(), credits: Number(gpaCr || 4), grade: gpaGr },
                  ],
                }));
                setGpaSubj("");
              }}
              className="flex flex-wrap gap-2 mb-4"
            >
              <input value={gpaSubj} onChange={(e) => setGpaSubj(e.target.value)} placeholder="Course name" className={`${inputClass} flex-2 min-w-[120px]`} />
              <input type="number" min={1} max={10} value={gpaCr} onChange={(e) => setGpaCr(e.target.value)} className={`${inputClass} !w-[70px]`} title="Credits" />
              <select value={gpaGr} onChange={(e) => setGpaGr(e.target.value)} className={`${selectClass} !w-[76px]`}>
                {["O", "A+", "A", "B+", "B", "C", "D"].map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
              <Button type="submit" variant="primary">Add</Button>
            </form>
            {data.courses.length ? (
              data.courses.map((c) => (
                <div key={c.id} className="flex items-center justify-between py-2 border-b border-[var(--border)] last:border-b-0">
                  <span className="text-[13.5px]">
                    <strong>{c.name}</strong> <span className="text-[12px] text-[var(--text-secondary)]">({c.credits} cr)</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge tone="accent" className="font-mono-tabular">{c.grade}</Badge>
                    <button
                      type="button"
                      onClick={() => updateData((prev) => ({ ...prev, courses: prev.courses.filter((x) => x.id !== c.id) }))}
                      className="p-1 text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-[12.5px] text-[var(--text-secondary)]">Add semester courses to compute weighted GPA.</p>
            )}
          </Card>
        </div>
      )}
      </div>
    </div>
  );
};
