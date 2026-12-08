import React, { useState } from "react";
import { Trash2 } from "lucide-react";
import { useStudy } from "../context/StudyContext";
import { todayISO } from "../utils/study";
import { Badge, Button, Card, PageHeader, inputClass } from "../components/common/UI";

export const Goals: React.FC = () => {
  const { data, updateData, toast } = useStudy();
  const [goalInput, setGoalInput] = useState(String(data.daily_goal || 120));
  const [newHabit, setNewHabit] = useState("");

  const days7 = Array.from({ length: 7 }, (_, i) => todayISO(i - 6));
  const gardenStages = ["Seedling", "Sprout", "Sapling", "Mature Bloom"];

  return (
    <div>
      <PageHeader
        eyebrow="Daily Consistency"
        title="Goals & Habits"
        subtitle="Daily study time targets, consistency tracking, and focus milestone progression"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <Card>
          <h2 className="text-[14.5px] font-semibold mb-3">Daily Study Goal</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const val = Math.max(15, Number(goalInput || 120));
              updateData((prev) => ({ ...prev, daily_goal: val }));
              toast("Daily goal saved.");
            }}
            className="flex gap-2.5 items-center"
          >
            <input
              type="number"
              min={15}
              max={720}
              step={15}
              value={goalInput}
              onChange={(e) => setGoalInput(e.target.value)}
              className={`${inputClass} !max-w-[140px] font-mono-tabular`}
            />
            <Button type="submit" variant="primary">Update Minutes/Day</Button>
          </form>
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-2 mb-2">
            <h2 className="text-[14.5px] font-semibold">Focus Streak Progression</h2>
            <Badge tone="accent">{data.garden.harvested} Completed Cycles</Badge>
          </div>
          <p className="text-[12.5px] text-[var(--text-secondary)]">
            4 uninterrupted study sprints complete one cycle ({gardenStages[Math.min(3, data.garden.stage || 0)]} · Stage{" "}
            {data.garden.stage || 0}/4).
          </p>
        </Card>
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-[14.5px] font-semibold">7-Day Habit Matrix</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newHabit.trim()) return toast("Enter habit name.");
              updateData((prev) => ({
                ...prev,
                habits: [...prev.habits, { id: `h_${Date.now()}`, label: newHabit.trim(), history: {} }],
              }));
              setNewHabit("");
            }}
            className="flex flex-wrap gap-2"
          >
            <input
              value={newHabit}
              onChange={(e) => setNewHabit(e.target.value)}
              placeholder="Add a daily habit..."
              className={`${inputClass} !w-[190px] !h-[31px]`}
            />
            <Button type="submit" size="sm" variant="primary">Add Habit</Button>
          </form>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[520px] text-[13px] border-collapse">
            <thead>
              <tr className="bg-[var(--muted-bg)] text-left text-[11.5px] font-semibold text-[var(--text-secondary)]">
                <th className="py-2 px-2.5 border-b border-[var(--border)]">Habit</th>
                {days7.map((d) => (
                  <th key={d} className="py-2 px-2.5 border-b border-[var(--border)] text-center font-mono-tabular">
                    {d.slice(5)}
                  </th>
                ))}
                <th className="py-2 px-2.5 border-b border-[var(--border)]" />
              </tr>
            </thead>
            <tbody>
              {data.habits.map((h) => (
                <tr key={h.id} className="border-b border-[var(--border)] last:border-b-0">
                  <td className="py-2.5 px-2.5 font-medium">{h.label}</td>
                  {days7.map((d) => (
                    <td key={d} className="py-2.5 px-2.5 text-center">
                      <input
                        type="checkbox"
                        checked={Boolean(h.history?.[d])}
                        onChange={(e) => {
                          const val = e.target.checked;
                          updateData((prev) => ({
                            ...prev,
                            habits: prev.habits.map((it) =>
                              it.id === h.id ? { ...it, history: { ...(it.history || {}), [d]: val } } : it
                            ),
                          }));
                        }}
                        className="accent-[var(--accent)]"
                      />
                    </td>
                  ))}
                  <td className="py-2.5 px-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => updateData((prev) => ({ ...prev, habits: prev.habits.filter((x) => x.id !== h.id) }))}
                      className="p-1.5 rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--muted-bg)] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
