import React from "react";
import { useStudy } from "../context/StudyContext";
import { SHOP_ITEMS, computeStreak, computeXP } from "../utils/study";
import { Badge, Button, Card, PageHeader, ProgressBar } from "../components/common/UI";

export const Achievements: React.FC = () => {
  const { data, updateData, toast } = useStudy();

  const xp = computeXP(data);
  const balance = Math.max(0, xp.total - (data.shop.spentXp || 0));
  const totalMins = data.sessions.reduce((a, s) => a + Number(s.minutes || 0), 0);
  const streak = computeStreak(data.sessions);
  const doneTasks = data.tasks.filter((t) => t.done).length;

  const milestones = [
    { title: "First Focus Block", desc: "Complete your first recorded study session", ok: data.sessions.length >= 1 },
    { title: "Task Execution", desc: "Complete 5 scheduled tasks", ok: doneTasks >= 5 },
    { title: "Consistent Rhythm", desc: "Maintain a 3-day study streak", ok: streak >= 3 },
    { title: "Ten Hours Logged", desc: "Accumulate 600 focus minutes", ok: totalMins >= 600 },
    { title: "Assessment Readiness", desc: "Score 80%+ on any practice quiz", ok: data.quizzes.some((q) => q.score / Math.max(1, q.total) >= 0.8) },
    { title: "Knowledge Builder", desc: "Save 2 or more notebooks", ok: Object.keys(data.notebooks).length >= 2 },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Academic Milestones"
        title="Achievements & XP"
        subtitle="Rank progression, study milestones, and unlockable customizations"
        actions={<Badge tone="accent" className="font-mono-tabular">{xp.total} Total XP · {balance} Available</Badge>}
      />

      <Card className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div>
            <h2 className="text-[14.5px] font-semibold">Level {xp.level} · {xp.rank}</h2>
            <p className="text-[12px] text-[var(--text-secondary)]">
              {data.shop.equippedTitle ? `Equipped: ${data.shop.equippedTitle.replace("title:", "")}` : "No title equipped"}
            </p>
          </div>
          <span className="font-mono-tabular text-[12px] text-[var(--text-secondary)]">
            {xp.inLvl} / 500 XP to Level {xp.level + 1}
          </span>
        </div>
        <ProgressBar value={Math.round(xp.pct * 100)} />
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <h2 className="text-[14.5px] font-semibold mb-3">Milestones</h2>
          {milestones.map((m) => (
            <div key={m.title} className="flex items-center justify-between gap-2 py-2.5 border-b border-[var(--border)] last:border-b-0 last:pb-0">
              <div>
                <div className="font-medium text-[13.5px]">{m.title}</div>
                <div className="text-[12px] text-[var(--text-secondary)]">{m.desc}</div>
              </div>
              <Badge tone={m.ok ? "accent" : "neutral"}>{m.ok ? "Unlocked" : "Locked"}</Badge>
            </div>
          ))}
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[14.5px] font-semibold">XP Customization Rewards</h2>
            <Badge className="font-mono-tabular">{balance} XP</Badge>
          </div>
          {SHOP_ITEMS.map((item) => {
            const owned = data.shop.unlocked.includes(item.id);
            const equipped = data.shop.equippedTitle === item.id || data.shop.equippedSound === item.id;
            return (
              <div key={item.id} className="flex items-center justify-between gap-2 py-2.5 border-b border-[var(--border)] last:border-b-0 last:pb-0">
                <span className="font-medium text-[13.5px]">{item.label}</span>
                {owned ? (
                  <Button
                    size="sm"
                    variant={equipped ? "primary" : "default"}
                    onClick={() =>
                      updateData((prev) => ({
                        ...prev,
                        shop: {
                          ...prev.shop,
                          equippedTitle:
                            item.kind === "title"
                              ? prev.shop.equippedTitle === item.id
                                ? ""
                                : item.id
                              : prev.shop.equippedTitle,
                          equippedSound: item.kind === "sound" ? item.id : prev.shop.equippedSound,
                        },
                      }))
                    }
                  >
                    {equipped ? "Equipped" : "Equip"}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => {
                      if (balance < item.cost) return toast("Insufficient available XP.");
                      updateData((prev) => ({
                        ...prev,
                        shop: {
                          ...prev.shop,
                          spentXp: (prev.shop.spentXp || 0) + item.cost,
                          unlocked: [...prev.shop.unlocked, item.id],
                          equippedTitle: item.kind === "title" ? item.id : prev.shop.equippedTitle,
                          equippedSound: item.kind === "sound" ? item.id : prev.shop.equippedSound,
                        },
                      }));
                      toast(`Unlocked ${item.label}.`);
                    }}
                  >
                    Unlock ({item.cost} XP)
                  </Button>
                )}
              </div>
            );
          })}
        </Card>
      </div>
    </div>
  );
};
