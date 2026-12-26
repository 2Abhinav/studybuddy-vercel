import React, { useMemo, useState } from "react";
import { Check, CloudRain, Coffee, Flame, Maximize2, Pause, Play, RotateCcw, Volume2, Waves } from "lucide-react";
import { useStudy } from "../../context/StudyContext";
import { getMixerVolumes, setMixerChannel, type MixerChannel } from "../../utils/audio";
import { allSubjects, todayISO } from "../../utils/study";
import { triggerHaptic } from "../../utils/platform";

const PRESETS = [15, 25, 45, 60, 90];

const CHANNELS: Array<{ key: MixerChannel; label: string; icon: typeof CloudRain; accent: string }> = [
  { key: "rain", label: "Soft Rain", icon: CloudRain, accent: "#38BDF8" },
  { key: "cafe", label: "Library", icon: Coffee, accent: "#A78BFA" },
  { key: "fire", label: "Hearth", icon: Flame, accent: "#FBBF24" },
  { key: "brown", label: "Brown Noise", icon: Waves, accent: "#34D399" },
];

export const AndroidFocus: React.FC = () => {
  const {
    data,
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
  const [duration, setDuration] = useState(25);
  const [vols, setVols] = useState(() => getMixerVolumes());

  const active = Boolean(timer.end || timer.pausedLeft);
  const pct = timer.total ? Math.min(100, Math.max(0, (1 - timerRemSec / timer.total) * 100)) : 0;
  const displayClock = `${String(Math.floor(timerRemSec / 60)).padStart(2, "0")}:${String(timerRemSec % 60).padStart(2, "0")}`;

  const todayMins = useMemo(
    () => data.sessions.filter((x) => x.date === todayISO(0)).reduce((a, x) => a + Number(x.minutes || 0), 0),
    [data.sessions]
  );

  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <div className="space-y-4 pb-2">
      {/* Main Spatial Dial Stage */}
      <section className="android-glass-card p-5 flex flex-col items-center relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-x-10 top-0 h-32 bg-[#38BDF8]/12 blur-3xl pointer-events-none"
        />

        {/* Subject + Zen */}
        <div className="w-full flex items-center justify-between gap-2 mb-4 relative z-10">
          <select
            value={active ? timer.subject : selectedSubj}
            disabled={active && !timer.isBreak}
            onChange={(e) => setSelectedSubj(e.target.value)}
            aria-label="Study subject"
            className="flex-1 h-[40px] rounded-full bg-[#070B16] border border-white/14 px-4 text-[13px] font-medium text-white outline-none focus:border-[#38BDF8]"
          >
            {subs.map((s) => (
              <option key={s} value={s} className="bg-[#0A1020] text-white">
                {s}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              triggerHaptic("light");
              setZenOpen(true);
            }}
            aria-label="Fullscreen Zen Focus"
            className="w-[40px] h-[40px] rounded-full bg-white/8 border border-white/12 flex items-center justify-center text-[#BAE6FD] cursor-pointer active:scale-90 transition"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>

        {/* Glowing Chronometer Ring */}
        <div className="relative w-[244px] h-[244px] flex items-center justify-center my-1">
          <svg viewBox="0 0 240 240" className="w-full h-full -rotate-90">
            <defs>
              <linearGradient id="androidFocusGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={timer.isBreak ? "#FBBF24" : "#38BDF8"} />
                <stop offset="100%" stopColor={timer.isBreak ? "#F59E0B" : "#34D399"} />
              </linearGradient>
            </defs>
            <circle
              cx="120"
              cy="120"
              r={radius + 10}
              fill="none"
              stroke="rgba(148,176,255,0.14)"
              strokeWidth="1.5"
              strokeDasharray="2 7"
            />
            <circle cx="120" cy="120" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="11" />
            <circle
              cx="120"
              cy="120"
              r={radius}
              fill="none"
              stroke="url(#androidFocusGrad)"
              strokeWidth="11"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: "stroke-dashoffset 0.55s linear" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-mono-tabular text-[10px] uppercase tracking-[0.18em] text-[#38BDF8]">
              {timer.end ? (timer.isBreak ? "REST MODE" : "DEEP FOCUS") : timer.pausedLeft ? "PAUSED" : "READY"}
            </span>
            <div className="font-mono-tabular text-[52px] font-bold tracking-tight text-white leading-none mt-1.5">
              {active ? displayClock : `${String(duration).padStart(2, "0")}:00`}
            </div>
            <span className="text-[11.5px] text-[#8DA2C8] mt-1.5">{todayMins}m focused today</span>
          </div>
        </div>

        {/* Duration Preset Pills */}
        {!active && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar max-w-full py-2 mt-1">
            {PRESETS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  triggerHaptic("light");
                  setDuration(m);
                }}
                className={`px-3.5 py-1.5 rounded-full font-mono-tabular text-[12px] font-semibold transition cursor-pointer ${
                  duration === m
                    ? "bg-[#38BDF8] text-[#031221] shadow-[0_0_16px_rgba(56,189,248,0.4)]"
                    : "bg-[#070C18] border border-white/10 text-[#9CB4DC]"
                }`}
              >
                {m}m
              </button>
            ))}
          </div>
        )}

        {/* Primary Thumb Controls */}
        <div className="w-full flex items-center justify-center gap-2.5 mt-3">
          {!active ? (
            <button
              type="button"
              onClick={() => {
                triggerHaptic("medium");
                startTimer(selectedSubj, duration);
              }}
              className="flex-1 max-w-[260px] h-[48px] rounded-full bg-gradient-to-r from-[#38BDF8] to-[#6366F1] text-white font-semibold text-[14.5px] inline-flex items-center justify-center gap-2 shadow-[0_12px_28px_rgba(56,189,248,0.34)] active:scale-95 transition cursor-pointer"
            >
              <Play className="w-4.5 h-4.5 fill-current" /> Start {duration}m Focus
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("medium");
                  togglePauseTimer();
                }}
                className="flex-1 h-[46px] rounded-full bg-[#38BDF8] text-[#031221] font-semibold text-[14px] inline-flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer"
              >
                {timer.end ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {timer.end ? "Pause" : "Resume"}
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("success");
                  completeTimer(null);
                }}
                aria-label="Complete and log session"
                className="h-[46px] px-4 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-semibold text-[13px] inline-flex items-center gap-1.5 active:scale-95 transition cursor-pointer"
              >
                <Check className="w-4 h-4" /> Finish
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("light");
                  stopTimer();
                }}
                aria-label="Reset timer"
                className="w-[46px] h-[46px] rounded-full bg-white/8 border border-white/12 text-rose-300 flex items-center justify-center active:scale-90 transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </>
          )}
        </div>

        {timerMsg && <div className="mt-3 text-[12px] text-emerald-300 font-medium text-center">{timerMsg}</div>}
      </section>

      {/* Ambient Acoustic Soundboard */}
      <section className="android-glass-card p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-white">
            <Volume2 className="w-4 h-4 text-[#38BDF8]" />
            <span>Ambient Soundscape</span>
          </div>
          <span className="text-[11px] font-mono-tabular text-[#8DA2C8]">Tap or slide</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {CHANNELS.map((ch) => {
            const IconComp = ch.icon;
            const v = vols[ch.key] || 0;
            const on = v > 0;
            return (
              <div
                key={ch.key}
                className={`rounded-[18px] p-3 border transition ${
                  on ? "bg-[#0F1B36] border-[#38BDF8]/45" : "bg-[#070C18] border-white/10"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("light");
                    const nextVal = on ? 0 : 60;
                    setMixerChannel(ch.key, nextVal);
                    setVols((prev) => ({ ...prev, [ch.key]: nextVal }));
                  }}
                  className="w-full flex items-center justify-between mb-2 cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-[12.5px] font-semibold text-white">
                    <IconComp className="w-4 h-4" style={{ color: ch.accent }} />
                    {ch.label}
                  </span>
                  <span className="font-mono-tabular text-[11px] text-[#8DA2C8]">{v}%</span>
                </button>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={v}
                  onChange={(e) => {
                    const nv = Number(e.target.value);
                    setMixerChannel(ch.key, nv);
                    setVols((prev) => ({ ...prev, [ch.key]: nv }));
                  }}
                  aria-label={`${ch.label} volume`}
                  className="w-full accent-[#38BDF8]"
                />
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
