import React, { useMemo, useState } from "react";
import { Check, Maximize2, Pause, Play } from "lucide-react";
import { useStudy } from "../context/StudyContext";
import { getMixerVolumes, playBellChime, setMixerChannel, type MixerChannel } from "../utils/audio";
import { allSubjects, todayISO } from "../utils/study";
import { Badge, Button, Card, PageHeader, StatCard, inputClass, selectClass } from "../components/common/UI";

const CHANNELS: Array<{ key: MixerChannel; label: string }> = [
  { key: "rain", label: "Rain" },
  { key: "cafe", label: "Library / Cafe" },
  { key: "fire", label: "Warm Hearth" },
  { key: "brown", label: "Brown Noise" },
];

export const Focus: React.FC = () => {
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

  return (
    <div>
      <PageHeader
        title="Focus Studio"
        subtitle="Structured Pomodoro sprints, custom intervals, and ambient acoustics"
        actions={
          <Button onClick={() => setZenOpen(true)}>
            <Maximize2 className="w-4 h-4" /> Fullscreen Mode
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-4 items-start">
        <Card className="flex flex-col items-center py-7 px-4">
          <div className="flex flex-wrap gap-2 justify-center w-full max-w-[440px]">
            <select
              value={active ? timer.subject : selectedSubj}
              disabled={active && !timer.isBreak}
              onChange={(e) => setSelectedSubj(e.target.value)}
              className={`${selectClass} flex-1 min-w-[140px]`}
            >
              {subs.map((x) => (
                <option key={x} value={x}>{x}</option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={180}
              value={customMins}
              onChange={(e) => setCustomMins(e.target.value)}
              aria-label="Custom duration in minutes"
              className={`${inputClass} !w-[88px] font-mono-tabular`}
            />
            <Button variant="primary" onClick={() => startTimer(selectedSubj, Number(customMins || 25))}>
              Start
            </Button>
          </div>

          <div
            className="w-[232px] h-[232px] rounded-full p-2.5 flex items-center justify-center border border-[var(--border)] my-5"
            style={{ background: `conic-gradient(var(--accent) ${pct}%, var(--muted-bg) 0)` }}
          >
            <div className="w-full h-full rounded-full bg-[var(--surface)] border border-[var(--border)] flex flex-col items-center justify-center gap-1">
              <div className="font-mono-tabular text-[42px] font-semibold tracking-tight leading-none">
                {active ? displayClock : "00:00"}
              </div>
              <div className="text-[12.5px] text-[var(--text-secondary)]">
                {timer.end ? (timer.isBreak ? "Break interval" : timer.subject) : timer.pausedLeft ? "Paused" : "Ready"}
              </div>
            </div>
          </div>

          {active && (
            <div className="flex flex-wrap gap-2 justify-center mb-4">
              <Button variant="primary" onClick={togglePauseTimer}>
                {timer.end ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {timer.end ? "Pause" : "Resume"}
              </Button>
              <Button onClick={stopTimer}>Reset</Button>
              {!timer.isBreak && (
                <Button
                  variant="soft"
                  onClick={() => completeTimer(Math.max(1, Math.round((timer.total - timerRemSec) / 60)))}
                >
                  <Check className="w-4 h-4" /> Log Elapsed
                </Button>
              )}
            </div>
          )}

          <div className="inline-flex flex-wrap rounded-[8px] border border-[var(--border)] bg-[var(--muted-bg)] p-0.5">
            <button type="button" onClick={() => startTimer(selectedSubj, 25)} className="px-2.5 py-1.5 rounded-[6px] text-[12.5px] font-medium hover:bg-[var(--surface)] cursor-pointer">
              Pomodoro 25m
            </button>
            <button type="button" onClick={() => startTimer(selectedSubj, 50)} className="px-2.5 py-1.5 rounded-[6px] text-[12.5px] font-medium hover:bg-[var(--surface)] cursor-pointer">
              Deep 50m
            </button>
            <button type="button" onClick={() => startTimer(selectedSubj, 5, true)} className="px-2.5 py-1.5 rounded-[6px] text-[12.5px] font-medium hover:bg-[var(--surface)] cursor-pointer">
              Short Break 5m
            </button>
            <button type="button" onClick={() => startTimer(selectedSubj, 15, true)} className="px-2.5 py-1.5 rounded-[6px] text-[12.5px] font-medium hover:bg-[var(--surface)] cursor-pointer">
              Long Break 15m
            </button>
          </div>

          {timerMsg && (
            <Badge tone="accent" className="mt-3">{timerMsg}</Badge>
          )}
        </Card>

        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <StatCard label="Today's Focus" value={`${todayMins}m`} meta={`${todaySessions} sessions today`} />
            <StatCard label="Daily Goal" value={`${data.daily_goal}m`} meta={`${Math.max(0, data.daily_goal - todayMins)}m remaining`} />
          </div>

          <Card>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-[14.5px] font-semibold">Ambient Soundscape</h2>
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
              {CHANNELS.map((ch) => (
                <div key={ch.key} className="rounded-[8px] border border-[var(--border)] bg-[var(--muted-bg)] p-3">
                  <div className="flex justify-between text-[12.5px] mb-1.5">
                    <span>{ch.label}</span>
                    <span className="font-mono-tabular">{vols[ch.key]}%</span>
                  </div>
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
              ))}
            </div>
          </Card>

          <Card>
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
              className="flex gap-2"
            >
              <input value={manSubj} onChange={(e) => setManSubj(e.target.value)} placeholder="Subject" className={inputClass} />
              <input type="number" min={5} max={300} value={manMins} onChange={(e) => setManMins(e.target.value)} className={`${inputClass} !w-[84px] font-mono-tabular`} />
              <Button type="submit" variant="primary">Log</Button>
            </form>
          </Card>

          <Card>
            <h2 className="text-[14.5px] font-semibold mb-2">Recent Session History</h2>
            {[...data.sessions].slice(-5).reverse().length ? (
              [...data.sessions].slice(-5).reverse().map((x, i) => (
                <div key={i} className="flex items-center justify-between py-2 border-b border-[var(--border)] last:border-b-0 last:pb-0">
                  <span className="text-[13px]">
                    <strong>{x.subject}</strong> <span className="text-[12px] text-[var(--text-secondary)]">{x.date}</span>
                  </span>
                  <Badge className="font-mono-tabular">{x.minutes}m</Badge>
                </div>
              ))
            ) : (
              <div className="text-[12.5px] text-[var(--text-secondary)]">No sessions logged yet.</div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
