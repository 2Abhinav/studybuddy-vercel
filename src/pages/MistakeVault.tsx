import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStudy } from "../context/StudyContext";
import { Badge, Button, Card, EmptyState, PageHeader } from "../components/common/UI";

export const MistakeVault: React.FC = () => {
  const { data, updateData, toast, setPendingTutorQ } = useStudy();
  const navigate = useNavigate();
  const [selected, setSelected] = useState<Record<number, string>>({});

  return (
    <div>
      <PageHeader
        eyebrow="Spaced Remediation"
        title="Mistake Vault"
        subtitle="Answer each previously missed question correctly twice in a row to clear it"
        actions={<Badge tone="accent" className="font-mono-tabular">{data.mistake_vault.length} active item(s)</Badge>}
      />

      {data.mistake_vault.length ? (
        <div className="flex flex-col gap-3.5">
          {data.mistake_vault.map((item, idx) => (
            <Card key={idx}>
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="font-semibold text-[14px]">Q{idx + 1}. {item.question}</div>
                <Badge className="font-mono-tabular shrink-0">Streak {item.streak || 0}/2</Badge>
              </div>
              <div className="flex flex-wrap gap-2 mb-3">
                {item.options.map((opt) => (
                  <label
                    key={opt}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-[8px] border text-[13px] cursor-pointer ${
                      selected[idx] === opt
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                        : "border-[var(--border)] bg-[var(--muted-bg)] hover:bg-[var(--surface)]"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`mv_${idx}`}
                      checked={selected[idx] === opt}
                      onChange={() => setSelected((prev) => ({ ...prev, [idx]: opt }))}
                      className="accent-[var(--accent)]"
                    />
                    {opt}
                  </label>
                ))}
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    const ans = selected[idx];
                    if (!ans) return toast("Select an answer first.");
                    if (ans === item.answer) {
                      const nextStreak = (item.streak || 0) + 1;
                      if (nextStreak >= 2) {
                        updateData((prev) => ({
                          ...prev,
                          mistake_vault: prev.mistake_vault.filter((_, k) => k !== idx),
                        }));
                        toast("Mastered and cleared from vault.");
                      } else {
                        updateData((prev) => ({
                          ...prev,
                          mistake_vault: prev.mistake_vault.map((x, k) => (k === idx ? { ...x, streak: nextStreak } : x)),
                        }));
                        toast("Correct. Answer correctly one more time to clear.");
                      }
                    } else {
                      updateData((prev) => ({
                        ...prev,
                        mistake_vault: prev.mistake_vault.map((x, k) => (k === idx ? { ...x, streak: 0 } : x)),
                      }));
                      toast(`Incorrect. Expected: ${item.answer}`);
                    }
                  }}
                >
                  Verify Answer
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    setPendingTutorQ(`Explain why "${item.answer}" is the right answer for: ${item.source || item.question}`);
                    navigate("/ai-tutor");
                  }}
                >
                  Explain with AI Tutor
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          title="Mistake Vault is clear"
          description="Missed questions from Practice Quizzes and Mock Exams appear here for spaced mastery."
        />
      )}
    </div>
  );
};
