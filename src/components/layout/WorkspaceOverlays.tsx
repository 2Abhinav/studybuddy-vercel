import React, { useEffect, useMemo, useState } from "react";
import { Pause, Play, StickyNote, Volume2, X } from "lucide-react";
import { useStudy } from "../../context/StudyContext";
import { isMixerActive, setMixerChannel } from "../../utils/audio";
import { allSubjects, todayISO } from "../../utils/study";
import { Button, Modal, inputClass } from "../common/UI";
import { WelcomeModal } from "../guide/WelcomeModal";
import { SpotlightTour } from "../guide/SpotlightTour";
import { AstrivoGuideWidget } from "../guide/AstrivoGuideWidget";
import { FloatingJarvisWidget } from "../jarvis/FloatingJarvisWidget";

export interface WorkspaceCommandItem {
  label: string;
  meta: string;
  run: () => void;
}

interface WorkspaceOverlaysProps {
  commands: WorkspaceCommandItem[];
  androidShell?: boolean;
}

export const WorkspaceOverlays: React.FC<WorkspaceOverlaysProps> = ({ commands, androidShell = false }) => {
  const {
    data,
    updateData,
    toasts,
    toast,
    timer,
    timerRemSec,
    startTimer,
    togglePauseTimer,
    zenOpen,
    setZenOpen,
    cmdOpen,
    setCmdOpen,
    scratchOpen,
    setScratchOpen,
    taskModalOpen,
    editingTask,
    closeTaskModal,
    examModalOpen,
    setExamModalOpen,
  } = useStudy();

  const [cmdQuery, setCmdQuery] = useState("");
  const [rainActive, setRainActive] = useState(() => isMixerActive());

  // Task Modal Form State
  const [tSubj, setTSubj] = useState("");
  const [tTitle, setTTitle] = useState("");
  const [tDue, setTDue] = useState(todayISO(2));
  const [tHours, setTHours] = useState("2");
  const [tDiff, setTDiff] = useState("3");

  useEffect(() => {
    if (taskModalOpen) {
      setTSubj(editingTask?.subject || "");
      setTTitle(editingTask?.title || "");
      setTDue(editingTask?.due || todayISO(2));
      setTHours(String(editingTask?.hours || 2));
      setTDiff(String(editingTask?.difficulty || 3));
    }
  }, [taskModalOpen, editingTask]);

  // Exam Modal Form State
  const [exSubj, setExSubj] = useState("");
  const [exTitle, setExTitle] = useState("");
  const [exDate, setExDate] = useState(`${todayISO(7)}T09:00`);

  const cmdHits = useMemo(() => {
    const ql = cmdQuery.trim().toLowerCase();
    return commands
      .filter((c) => !ql || c.label.toLowerCase().includes(ql) || c.meta.toLowerCase().includes(ql))
      .slice(0, 14);
  }, [commands, cmdQuery]);

  const timerDisplay = `${String(Math.floor(timerRemSec / 60)).padStart(2, "0")}:${String(timerRemSec % 60).padStart(2, "0")}`;
  const timerRunningOrPaused = Boolean(timer.end || timer.pausedLeft);

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tTitle.trim()) return toast("Please enter a task title.");
    const payload = {
      id: editingTask?.id || `t_${Date.now()}`,
      subject: tSubj.trim() || "General",
      title: tTitle.trim(),
      due: tDue || todayISO(2),
      hours: Number(tHours || 2),
      difficulty: Number(tDiff || 3),
      done: Boolean(editingTask?.done),
    };
    updateData((prev) => ({
      ...prev,
      tasks: editingTask ? prev.tasks.map((t) => (t.id === editingTask.id ? payload : t)) : [...prev.tasks, payload],
    }));
    toast(editingTask ? "Task updated." : "Task added.");
    closeTaskModal();
  };

  const handleSaveExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exTitle.trim()) return toast("Please enter an exam name.");
    updateData((prev) => ({
      ...prev,
      exams: [
        ...prev.exams,
        {
          id: `ex_${Date.now()}`,
          subject: exSubj.trim() || "Exam",
          title: exTitle.trim(),
          date: exDate || `${todayISO(7)}T09:00`,
        },
      ],
    }));
    toast("Exam added to calendar.");
    setExTitle("");
    setExSubj("");
    setExamModalOpen(false);
  };

  return (
    <>
      {/* Quick Scratchpad Drawer */}
      {scratchOpen && (
        <aside
          aria-label="Quick Scratchpad"
          className={`fixed z-70 w-[min(360px,calc(100vw-24px))] border border-[var(--border)] bg-[var(--surface)] shadow-xl overflow-hidden ${
            androidShell
              ? "top-[74px] right-3 left-3 mx-auto rounded-[22px] border-[rgba(56,189,248,0.28)]"
              : "top-[68px] right-4 rounded-[12px]"
          }`}
        >
          <div className="px-3.5 py-2.5 border-b border-[var(--border)] bg-[var(--muted-bg)] flex items-center justify-between">
            <div className="flex items-center gap-2 text-[13px] font-semibold">
              <StickyNote className="w-4 h-4 text-[var(--accent)]" />
              <span>Quick Scratchpad</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11.5px] text-[var(--text-secondary)]">Auto-saved</span>
              <button
                type="button"
                aria-label="Close scratchpad"
                onClick={() => setScratchOpen(false)}
                className="w-7 h-7 inline-flex items-center justify-center rounded-[8px] hover:bg-[var(--border)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <textarea
            value={data.scratchpad}
            onChange={(e) =>
              updateData((prev) => ({
                ...prev,
                scratchpad: e.target.value,
              }))
            }
            placeholder="Capture formulas, rough notes, or reminders..."
            className="w-full h-[220px] p-3.5 bg-[var(--surface)] text-[13.5px] leading-relaxed outline-none resize-none"
          />
        </aside>
      )}

      {/* Fullscreen Zen Focus Overlay */}
      {zenOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Fullscreen Focus Mode"
          className="fixed inset-0 z-90 bg-[var(--bg)] flex flex-col items-center justify-center gap-4 p-6 text-center"
        >
          <span className="px-3 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent-ink)] text-[12px] font-medium">
            Distraction-Free Focus
          </span>
          <div className="font-mono-tabular text-[clamp(56px,13vw,96px)] font-semibold tracking-tight leading-none">
            {timerRunningOrPaused ? timerDisplay : "25:00"}
          </div>
          <div className="text-[15px] text-[var(--text-secondary)]">
            {timerRunningOrPaused ? (timer.isBreak ? "Break interval" : timer.subject) : "25-minute Pomodoro ready"}
          </div>
          <div className="flex flex-wrap gap-2.5 justify-center mt-2">
            {!timerRunningOrPaused ? (
              <Button variant="primary" onClick={() => startTimer(allSubjects(data)[0], 25)}>
                <Play className="w-4 h-4" /> Start 25m Session
              </Button>
            ) : (
              <Button variant="primary" onClick={togglePauseTimer}>
                {timer.end ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {timer.end ? "Pause" : "Resume"}
              </Button>
            )}
            <Button
              onClick={() => {
                setMixerChannel("rain", rainActive ? 0 : 60);
                setRainActive(!rainActive);
              }}
            >
              <Volume2 className="w-4 h-4" /> {rainActive ? "Mute Rain" : "Ambient Rain"}
            </Button>
            <Button onClick={() => setZenOpen(false)}>
              <X className="w-4 h-4" /> Exit Fullscreen
            </Button>
          </div>
        </div>
      )}

      {/* Command Palette Modal */}
      <Modal
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        title="Command Palette"
        subtitle="Jump to any page, notebook, task, or quick action"
      >
        <input
          autoFocus
          value={cmdQuery}
          onChange={(e) => setCmdQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && cmdHits[0]) {
              setCmdOpen(false);
              cmdHits[0].run();
            }
          }}
          placeholder="Type a command, route, or notebook..."
          className={inputClass}
        />
        <div className="mt-3 max-h-[320px] overflow-y-auto flex flex-col gap-1">
          {cmdHits.length ? (
            cmdHits.map((c, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setCmdOpen(false);
                  c.run();
                }}
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-[12px] text-[13px] hover:bg-[var(--muted-bg)] text-left cursor-pointer"
              >
                <span>{c.label}</span>
                <span className="text-[11px] px-2 py-0.5 rounded-[6px] bg-[var(--muted-bg)] border border-[var(--border)] text-[var(--text-secondary)]">
                  {c.meta}
                </span>
              </button>
            ))
          ) : (
            <div className="p-3 text-[13px] text-[var(--text-secondary)]">No matching commands found.</div>
          )}
        </div>
      </Modal>

      {/* Add / Edit Task Modal */}
      <Modal open={taskModalOpen} onClose={closeTaskModal} title={editingTask ? "Edit Task" : "New Study Task"}>
        <form onSubmit={handleSaveTask} className="flex flex-col gap-3">
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Subject</label>
            <input
              value={tSubj}
              onChange={(e) => setTSubj(e.target.value)}
              placeholder="e.g. Operating Systems"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Task Title</label>
            <input
              value={tTitle}
              onChange={(e) => setTTitle(e.target.value)}
              placeholder="e.g. Complete Virtual Memory worksheet"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Due Date</label>
              <input type="date" value={tDue} onChange={(e) => setTDue(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Estimated Hours</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={tHours}
                onChange={(e) => setTHours(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
              Difficulty (1–5): {tDiff}
            </label>
            <input
              type="range"
              min="1"
              max="5"
              value={tDiff}
              onChange={(e) => setTDiff(e.target.value)}
              className="w-full accent-[var(--accent)]"
            />
          </div>
          <div className="flex justify-end gap-2 mt-2">
            <Button type="button" onClick={closeTaskModal}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingTask ? "Save Changes" : "Add Task"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Exam Modal */}
      <Modal open={examModalOpen} onClose={() => setExamModalOpen(false)} title="Add Exam Countdown">
        <form onSubmit={handleSaveExam} className="flex flex-col gap-3">
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Subject</label>
            <input
              value={exSubj}
              onChange={(e) => setExSubj(e.target.value)}
              placeholder="e.g. DBMS"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Assessment Name</label>
            <input
              value={exTitle}
              onChange={(e) => setExTitle(e.target.value)}
              placeholder="e.g. Midterm Examination"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Date & Time</label>
            <input
              type="datetime-local"
              value={exDate}
              onChange={(e) => setExDate(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2 mt-2">
            <Button type="button" onClick={() => setExamModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Add Exam
            </Button>
          </div>
        </form>
      </Modal>

      {/* Toast Stack */}
      <div
        className={`fixed flex flex-col gap-2 z-95 pointer-events-none ${
          androidShell ? "left-4 right-4 items-center bottom-[104px]" : "right-4 bottom-20 lg:bottom-5"
        }`}
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto max-w-[360px] text-[13px] font-medium shadow-xl ${
              androidShell
                ? "rounded-full border border-[rgba(56,189,248,0.35)] bg-[#0A1020]/95 backdrop-blur-xl px-4 py-2 text-[#F2F6FF]"
                : "rounded-[8px] border border-[var(--border)] border-l-[3px] border-l-[var(--accent)] bg-[var(--surface)] px-3.5 py-2.5"
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>

      <WelcomeModal />
      <SpotlightTour />
      {!androidShell && <FloatingJarvisWidget />}
      {!androidShell && <AstrivoGuideWidget />}
    </>
  );
};
