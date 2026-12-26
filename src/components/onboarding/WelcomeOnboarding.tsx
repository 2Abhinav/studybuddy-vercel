import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Calculator, FileText, Play, Plus, Sparkles, X } from "lucide-react";
import { useStudy } from "../../context/StudyContext";
import { demoData } from "../../utils/study";
import { Badge, Button } from "../common/UI";

const GOAL_PRESETS = [60, 90, 120, 180];

export const WelcomeOnboarding: React.FC<{
  onDismiss: () => void;
}> = ({ onDismiss }) => {
  const { data, updateData, replaceData, toast, startTimer, openTaskModal } = useStudy();
  const navigate = useNavigate();
  const [goalChoice, setGoalChoice] = useState<number>(data.daily_goal || 120);

  useEffect(() => {
    void import("../../pages/Focus").catch(() => {});
  }, []);

  const selectGoal = (mins: number) => {
    setGoalChoice(mins);
    updateData((prev) => ({ ...prev, daily_goal: mins }));
    toast(`Daily focus target set to ${mins} minutes.`);
  };

  return (
    <section
      aria-label="Workspace Setup Guide"
      className="mb-6 rounded-[14px] border border-[var(--border-strong)] bg-[var(--surface)] p-5 sm:p-6 shadow-[0_6px_20px_rgba(30,33,30,0.04)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--border)]">
        <div>
          <Badge tone="accent" className="mb-2">
            <Sparkles className="w-3 h-3" /> Getting Started
          </Badge>
          <h2 className="font-editorial text-[26px] leading-tight text-[var(--text)]">
            Set up your Astrivo workspace in under a minute
          </h2>
          <p className="text-[13px] text-[var(--text-secondary)] mt-1 max-w-2xl">
            Pick your daily focus target and jump straight into your first study block, notebook, or Dr. AIT (VTU) grade sheet.
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss setup guide"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] text-[12px] font-medium text-[var(--text-secondary)] hover:bg-[var(--muted-bg)] hover:text-[var(--text)] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" /> Dismiss
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.5fr] gap-5 pt-4 items-center">
        <div>
          <div className="font-mono-tabular text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-2">
            1. Daily Focus Target
          </div>
          <div className="flex flex-wrap gap-2">
            {GOAL_PRESETS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => selectGoal(m)}
                className={`h-[34px] px-3.5 rounded-[9px] border font-mono-tabular text-[12.5px] font-medium cursor-pointer transition ${
                  goalChoice === m
                    ? "bg-[var(--accent)] text-white border-[var(--accent)]"
                    : "bg-[var(--muted-bg)] text-[var(--text)] border-[var(--border)] hover:border-[var(--border-strong)]"
                }`}
              >
                {m}m/day
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="font-mono-tabular text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-2">
            2. Choose Your First Action
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                startTimer("Deep Study", 25);
                navigate("/focus");
                setTimeout(() => navigate("/focus"), 0);
              }}
            >
              <Play className="w-3.5 h-3.5" /> Start 25m Sprint
            </Button>
            <Button size="sm" onClick={() => navigate("/notes")}>
              <FileText className="w-3.5 h-3.5" /> Create Note
            </Button>
            <Button size="sm" onClick={() => openTaskModal(null)}>
              <Plus className="w-3.5 h-3.5" /> Add Task
            </Button>
            <Button size="sm" onClick={() => navigate("/cgpa")}>
              <Calculator className="w-3.5 h-3.5" /> SGPA & CGPA
            </Button>
            <Button
              size="sm"
              variant="soft"
              onClick={() => {
                replaceData(demoData(data));
                toast("Loaded sample OS & DBMS workspace.");
                onDismiss();
              }}
            >
              Explore Demo Workspace
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};
