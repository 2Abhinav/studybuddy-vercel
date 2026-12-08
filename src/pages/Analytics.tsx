import React, { useMemo } from "react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Download } from "lucide-react";
import { useStudy } from "../context/StudyContext";
import { computeReadiness, computeStreak, computeXP, minutesPerDay } from "../utils/study";
import { Button, Card, PageHeader, ProgressBar, StatCard } from "../components/common/UI";

export const Analytics: React.FC = () => {
  const { data, toast } = useStudy();

  const days14 = useMemo(() => minutesPerDay(data.sessions, 14), [data.sessions]);
  const heatDays = useMemo(() => minutesPerDay(data.sessions, 84), [data.sessions]);

  const subjEntries = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of data.sessions) map[s.subject || "General"] = (map[s.subject || "General"] || 0) + Number(s.minutes || 0);
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [data.sessions]);

  const totalMins = useMemo(
    () => data.sessions.reduce((a, s) => a + Number(s.minutes || 0), 0),
    [data.sessions]
  );

  const quizTotalQ = data.quizzes.reduce((a, q) => a + Number(q.total || 0), 0);
  const quizRight = data.quizzes.reduce((a, q) => a + Number(q.score || 0), 0);
  const quizPct = quizTotalQ ? Math.round((quizRight / quizTotalQ) * 100) : 0;
  const streak = computeStreak(data.sessions);
  const readiness = computeReadiness(data);

  const exportSummaryPng = () => {
    const cvs = document.createElement("canvas");
    cvs.width = 900;
    cvs.height = 500;
    const ctx = cvs.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#F7F6F2";
    ctx.fillRect(0, 0, 900, 500);
    ctx.strokeStyle = "#E8E9E4";
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, 852, 452);
    ctx.fillStyle = "#527B61";
    ctx.font = "600 18px sans-serif";
    ctx.fillText("ASTRIVO · STUDY REPORT", 60, 80);
    ctx.fillStyle = "#202321";
    ctx.font = "600 54px sans-serif";
    ctx.fillText(`${(totalMins / 60).toFixed(1)} Hours Studied`, 60, 165);
    ctx.fillStyle = "#747A74";
    ctx.font = "400 24px sans-serif";
    ctx.fillText(`Top Subject: ${subjEntries[0]?.[0] || "None"} (${subjEntries[0]?.[1] || 0} min)`, 60, 240);
    ctx.fillText(`Active Streak: ${streak} days  ·  Readiness: ${readiness}%`, 60, 290);
    ctx.fillText(`Quiz Accuracy: ${quizPct}%  ·  XP Level: ${computeXP(data).level}`, 60, 340);
    const a = document.createElement("a");
    a.href = cvs.toDataURL("image/png");
    a.download = "astrivo_study_summary.png";
    a.click();
    toast("Downloaded Study Summary PNG.");
  };

  return (
    <div>
      <PageHeader
        eyebrow="Performance & Telemetry"
        title="Study Analytics"
        subtitle="Recorded study volume, subject distribution, consistency heatmap, and session logs"
        actions={
          <Button onClick={exportSummaryPng}>
            <Download className="w-3.5 h-3.5" /> Export Summary Card (PNG)
          </Button>
        }
      />

      <div data-tour="analytics-overview" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        <StatCard label="Total Study Time" value={`${(totalMins / 60).toFixed(1)}h`} meta={`${totalMins} minutes total`} />
        <StatCard label="Current Streak" value={`${streak}d`} meta="Consecutive active days" />
        <StatCard label="Quiz Accuracy" value={`${quizPct}%`} meta={`${data.quizzes.length} assessments taken`} />
        <StatCard label="Tasks Completed" value={`${data.tasks.filter((t) => t.done).length}/${data.tasks.length}`} meta={`Readiness ${readiness}%`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <Card>
          <h2 className="text-[14.5px] font-semibold mb-3">14-Day Daily Study Minutes</h2>
          <div className="h-[210px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={days14} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                <XAxis dataKey="day" tick={{ fontSize: 10.5, fill: "var(--text-secondary)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "var(--text-secondary)" }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ stroke: "var(--border-strong)", strokeWidth: 1 }}
                  contentStyle={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                    borderRadius: "8px",
                    fontSize: "12px",
                    color: "var(--text)",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="minutes"
                  stroke="var(--accent)"
                  strokeWidth={2}
                  fill="var(--accent-soft)"
                  fillOpacity={0.7}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="text-[14.5px] font-semibold mb-3">Subject Distribution</h2>
          {subjEntries.length ? (
            subjEntries.map(([sub, mins]) => {
              const p = totalMins ? Math.round((mins / totalMins) * 100) : 0;
              return (
                <div key={sub} className="mb-3">
                  <div className="flex justify-between text-[12.5px] mb-1">
                    <strong>{sub}</strong>
                    <span className="font-mono-tabular text-[var(--text-secondary)]">
                      {mins}m ({p}%)
                    </span>
                  </div>
                  <ProgressBar value={p} />
                </div>
              );
            })
          ) : (
            <div className="text-[12.5px] text-[var(--text-secondary)]">Record study sessions to populate subject distribution.</div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <h2 className="text-[14.5px] font-semibold mb-3">12-Week Activity Heatmap</h2>
          <div className="grid grid-cols-12 gap-1.5">
            {heatDays.map((d) => {
              const bg =
                d.minutes >= 90
                  ? "bg-[var(--accent)] border-[var(--accent)]"
                  : d.minutes >= 45
                    ? "bg-[color-mix(in_srgb,var(--accent)_75%,var(--muted-bg))] border-[var(--border)]"
                    : d.minutes >= 20
                      ? "bg-[color-mix(in_srgb,var(--accent)_50%,var(--muted-bg))] border-[var(--border)]"
                      : d.minutes > 0
                        ? "bg-[color-mix(in_srgb,var(--accent)_26%,var(--muted-bg))] border-[var(--border)]"
                        : "bg-[var(--muted-bg)] border-[var(--border)]";
              return <div key={d.iso} title={`${d.iso}: ${d.minutes}m`} className={`aspect-square rounded-[4px] border ${bg}`} />;
            })}
          </div>
        </Card>

        <Card>
          <h2 className="text-[14.5px] font-semibold mb-3">Study History</h2>
          <div className="max-h-[240px] overflow-y-auto">
            <table className="w-full text-[13px] border-collapse">
              <thead>
                <tr className="bg-[var(--muted-bg)] text-left text-[11.5px] font-semibold text-[var(--text-secondary)]">
                  <th className="py-2 px-2.5 border-b border-[var(--border)]">Date</th>
                  <th className="py-2 px-2.5 border-b border-[var(--border)]">Subject</th>
                  <th className="py-2 px-2.5 border-b border-[var(--border)]">Duration</th>
                </tr>
              </thead>
              <tbody>
                {[...data.sessions].reverse().slice(0, 20).length ? (
                  [...data.sessions]
                    .reverse()
                    .slice(0, 20)
                    .map((s, i) => (
                      <tr key={i} className="border-b border-[var(--border)] last:border-b-0">
                        <td className="py-2 px-2.5 font-mono-tabular">{s.date}</td>
                        <td className="py-2 px-2.5">{s.subject}</td>
                        <td className="py-2 px-2.5 font-mono-tabular">{s.minutes}m</td>
                      </tr>
                    ))
                ) : (
                  <tr>
                    <td colSpan={3} className="py-3 px-2.5 text-[var(--text-secondary)]">No sessions recorded.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
};
