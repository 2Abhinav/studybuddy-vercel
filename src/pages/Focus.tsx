import React, { useMemo, useState } from "react";
import { Check, Maximize2, Pause, Play, RotateCcw, Volume2 } from "lucide-react";
import { useStudy } from "../context/StudyContext";
import { getMixerVolumes, playBellChime, setMixerChannel, type MixerChannel } from "../utils/audio";
import { allSubjects, todayISO } from "../utils/study";
import { Badge, Button, Card, PageHeader, ProgressBar, inputClass, selectClass } from "../components/common/UI";
import { useAndroidShell } from "../utils/platform";
import { AndroidFocus } from "./android/AndroidFocus";

const CHANNELS: Array<{ key: MixerChannel; label: string; desc: string }> = [
  { key: "rain", label: "Soft Rain", desc: "Steady rainfall" },
  { key: "cafe", label: "Library / Cafe", desc: "Quiet room ambience" },
  { key: "fire", label: "Warm Hearth", desc: "Crackling embers" },
  { key: "brown", label: "Brown Noise", desc: "Deep focus masking" },
];

const WebFocus: React.FC = () => {
  const {
    data,
    updateData,
    toast,
    timer,
    timerRemSec,
    timerMsg,
    startTimer,
    togglePauseTimer,
    stopTimer,
    completeTimer,
    setZenOpen,
  } = useStudy();

  const subs = useMemo(() => allSubjects(data), [data]);
  const [selectedSubj, setSelectedSubj] = useState(() => timer.subject || subs[0]);
  const [customMins, setCustomMins] = useState("25");
  const [vols, setVols] = useState(() => getMixerVolumes());
  const [manSubj, setManSubj] = useState(() => subs[0]);
  const [manMins, setManMins] = useState("30");

  const active = Boolean(timer.end || timer.pausedLeft);
  const pct = timer.total ? Math.min(100, Math.max(0, (1 - timerRemSec / timer.total) * 100)) : 0;
  const displayClock = `${String(Math.floor(timerRemSec / 60)).padStart(2, "0")}:${String(timerRemSec % 60).padStart(2, "0")}`;

  const todayMins = useMemo(
    () => data.sessions.filter((x) => x.date === todayISO(0)).reduce((a, x) => a + Number(x.minutes || 0), 0),
    [data.sessions]
  );
  const todaySessions = useMemo(
    () => data.sessions.filter((x) => x.date === todayISO(0)).length,
    [data.sessions]
  );
  const goalPct = Math.min(100, Math.round((todayMins / Math.max(15, data.daily_goal || 120)) * 100));

  // SVG Chronometer Geometry
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  const statusLabel = timer.end
    ? timer.isBreak
      ? "REST INTERVAL"
      : `FOCUSING · ${timer.subject.toUpperCase()}`
    : timer.pausedLeft
      ? "PAUSED"
      : "READY FOR DEEP WORK";

  return (
    <div>
      <PageHeader
        eyebrow="Deep Work Studio"
        title="Focus Chronometer"
        subtitle="Immersive Pomodoro & custom study sprints with real-time progress tracking and ambient acoustics"
        actions={
          <Button variant="primary" onClick={() => setZenOpen(true)}>
            <Maximize2 className="w-4 h-4" /> Distraction-Free Fullscreen
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-5 items-start">
        {/* Left: Forest Editorial Chronometer Stage */}
        <div data-tour="focus-chronometer" className="rounded-[16px] bg-[var(--ink-band)] text-[var(--ink-band-text)] p-6 sm:p-8 flex flex-col items-center shadow-sm">
          {/* Subject & Interval Controls */}
          <div className="flex flex-wrap gap-2 justify-center w-full max-w-[480px]">
            <select
              value={active ? timer.subject : selectedSubj}
              disabled={active && !timer.isBreak}
              onChange={(e) => setSelectedSubj(e.target.value)}
              aria-label="Study subject"
              className="flex-1 min-w-[150px] h-[36px] rounded-[9px] border border-white/15 bg-white/10 px-3 text-[13px] text-white outline-none focus:border-[#8BC4A2]"
            >
              {subs.map((x) => (
                <option key={x} value={x} className="text-black">
                  {x}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={180}
              value={customMins}
              onChange={(e) => setCustomMins(e.target.value)}
              aria-label="Custom duration in minutes"
              className="w-[82px] h-[36px] rounded-[9px] border border-white/15 bg-white/10 px-2.5 text-[13px] text-white font-mono-tabular outline-none focus:border-[#8BC4A2]"
            />
            <button
              type="button"
              onClick={() => startTimer(selectedSubj, Number(customMins || 25))}
              className="h-[36px] px-4 rounded-[9px] bg-[#52936F] hover:bg-[#468160] text-white text-[13px] font-medium cursor-pointer transition inline-flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5" /> Start
            </button>
          </div>

          {/* Precision SVG Chronometer Ring */}
          <div className="relative w-[256px] h-[256px] my-7 flex items-center justify-center">
            <svg viewBox="0 0 240 240" className="w-full h-full -rotate-90">
              <circle
                cx="120"
                cy="120"
                r={radius + 10}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="1"
                strokeDasharray="2 6"
              />
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="10"
              />
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke={timer.isBreak ? "#D9B372" : "#7EC69B"}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
              <span className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-[#8BC4A2] mb-1.5">
                {statusLabel}
              </span>
              <div className="font-mono-tabular text-[52px] font-semibold tracking-tight leading-none text-white">
                {active ? displayClock : `${String(Math.max(1, Number(customMins || 25))).padStart(2, "0")}:00`}
              </div>
              <div className="text-[12px] text-[var(--ink-band-sub)] mt-2 font-mono-tabular">
                {active ? `${Math.round(pct)}% elapsed` : "Choose preset or Start"}
              </div>
            </div>
          </div>

          {/* Active Session Controls */}
          {active && (
            <div className="flex flex-wrap gap-2 justify-center mb-5">
              <button
                type="button"
                onClick={togglePauseTimer}
                className="h-[36px] px-4 rounded-[9px] bg-[#52936F] hover:bg-[#468160] text-white text-[13px] font-medium cursor-pointer inline-flex items-center gap-1.5"
              >
                {timer.end ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {timer.end ? "Pause" : "Resume"}
              </button>
              <button
                type="button"
                onClick={stopTimer}
                className="h-[36px] px-3.5 rounded-[9px] bg-white/10 hover:bg-white/18 border border-white/12 text-white text-[13px] font-medium cursor-pointer inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
              {!timer.isBreak && (
                <button
                  type="button"
                  onClick={() => completeTimer(Math.max(1, Math.round((timer.total - timerRemSec) / 60)))}
                  className="h-[36px] px-3.5 rounded-[9px] bg-white/10 hover:bg-white/18 border border-white/12 text-[#BCE5CC] text-[13px] font-medium cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" /> Log Elapsed
                </button>
              )}
            </div>
          )}

          {/* Mode Presets */}
          <div className="inline-flex flex-wrap justify-center rounded-[10px] border border-white/12 bg-black/20 p-1 gap-1">
            {[
              { label: "Pomodoro 25m", mins: 25, brk: false },
              { label: "Deep 50m", mins: 50, brk: false },
              { label: "Short Break 5m", mins: 5, brk: true },
              { label: "Long Break 15m", mins: 15, brk: true },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setCustomMins(String(p.mins));
                  startTimer(selectedSubj, p.mins, p.brk);
                }}
                className="px-3 py-1.5 rounded-[7px] text-[12.5px] font-medium text-[var(--ink-band-sub)] hover:bg-white/12 hover:text-white cursor-pointer transition"
              >
                {p.label}
              </button>
            ))}
          </div>

          {timerMsg && (
            <div className="mt-4 px-3 py-1.5 rounded-[8px] bg-white/10 text-[12.5px] text-[#BCE5CC] font-medium">
              {timerMsg}
            </div>
          )}
        </div>

        {/* Right: Daily Focus Progress, Soundscape & Log */}
        <div className="flex flex-col gap-4">
          <Card interactive={false}>
            <div className="flex items-center justify-between mb-2">
              <div className="text-[13.5px] font-semibold">Today's Focus Progress</div>
              <Badge tone="accent" className="font-mono-tabular">
                {todayMins}m / {data.daily_goal}m
              </Badge>
            </div>
            <ProgressBar value={goalPct} />
            <div className="flex justify-between text-[12px] text-[var(--text-secondary)] mt-2 font-mono-tabular">
              <span>{todaySessions} sessions completed</span>
              <span>{Math.max(0, data.daily_goal - todayMins)}m remaining</span>
            </div>
          </Card>

          <Card interactive={false}>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-[var(--accent)]" />
                <h2 className="text-[14.5px] font-semibold">Ambient Soundscape</h2>
              </div>
              <div className="flex gap-1.5">
                <Button
                  size="xs"
                  onClick={() => {
                    CHANNELS.forEach((c) => setMixerChannel(c.key, 0));
                    setVols({ rain: 0, cafe: 0, fire: 0, brown: 0 });
                  }}
                >
                  Mute
                </Button>
                <Button size="xs" onClick={() => playBellChime(data.shop.equippedSound)}>
                  Test Chime
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {CHANNELS.map((ch) => {
                const isOn = vols[ch.key] > 0;
                return (
                  <div
                    key={ch.key}
                    className={`rounded-[9px] border p-3 transition ${
                      isOn
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]/50"
                        : "border-[var(--border)] bg-[var(--muted-bg)]/70"
                    }`}
                  >
                    <div className="flex justify-between text-[12.5px] mb-1">
                      <span className="font-medium">{ch.label}</span>
                      <span className="font-mono-tabular font-semibold">{vols[ch.key]}%</span>
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] mb-1.5">{ch.desc}</div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={vols[ch.key]}
                      onChange={(e) => {
                        const next = setMixerChannel(ch.key, Number(e.target.value));
                        setVols(next);
                      }}
                      className="w-full accent-[var(--accent)]"
                    />
                  </div>
                );
              })}
            </div>
          </Card>

          <Card interactive={false}>
            <h2 className="text-[14.5px] font-semibold mb-3">Log Past Study Block</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const mins = Math.max(1, Number(manMins || 30));
                const s = manSubj.trim() || "General";
                updateData((prev) => ({
                  ...prev,
                  sessions: [...prev.sessions, { date: todayISO(0), subject: s, minutes: mins }],
                }));
                toast(`Logged ${mins}m for ${s}.`);
              }}
              className="flex flex-wrap gap-2 mb-4"
            >
              <input value={manSubj} onChange={(e) => setManSubj(e.target.value)} placeholder="Subject" className={`${inputClass} flex-2 min-w-[120px]`} />
              <input type="number" min={1} max={600} value={manMins} onChange={(e) => setManMins(e.target.value)} className={`${inputClass} !w-[76px] font-mono-tabular`} />
              <Button type="submit" variant="primary">Log</Button>
            </form>

            <h3 className="text-[13px] font-semibold mb-2">Recent Session History</h3>
            {[...data.sessions].slice(-5).reverse().length ? (
              [...data.sessions]
                .slice(-5)
                .reverse()
                .map((s, i) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b border-[var(--border)] last:border-b-0 last:pb-0 text-[13px]">
                    <span>
                      <strong>{s.subject}</strong>{" "}
                      <span className="font-mono-tabular text-[12px] text-[var(--text-secondary)]">{s.date}</span>
                    </span>
                    <Badge className="font-mono-tabular">{s.minutes}m</Badge>
                  </div>
                ))
            ) : (
              <div className="text-[12.5px] text-[var(--text-secondary)]">No focus blocks logged yet.</div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};

export const Focus: React.FC = () => {
  const { isAndroidApp } = useAndroidShell();
  return isAndroidApp ? <AndroidFocus /> : <WebFocus />;
};
