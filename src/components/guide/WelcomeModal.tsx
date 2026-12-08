import React, { useEffect, useRef } from "react";
import { ArrowRight, Compass, Sparkles, X } from "lucide-react";
import { useGuide } from "../../context/GuideContext";
import { useStudy } from "../../context/StudyContext";
import { TOUR_STEPS } from "../../data/guideData";
import { Button } from "../common/UI";

export const WelcomeModal: React.FC = () => {
  const { welcomeOpen, dismissWelcome, startTour } = useGuide();
  const { authUser, data } = useStudy();
  const primaryBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!welcomeOpen) return;
    const t = setTimeout(() => {
      primaryBtnRef.current?.focus();
    }, 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        dismissWelcome("explore");
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [dismissWelcome, welcomeOpen]);

  if (!welcomeOpen) return null;

  const firstName = (data.user.name || authUser?.name || "").trim().split(/\s+/)[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="astrivo-welcome-title"
      aria-describedby="astrivo-welcome-desc"
      className="fixed inset-0 z-85 bg-[rgba(22,30,25,0.52)] backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
    >
      <div className="w-full max-w-[540px] max-h-[90dvh] overflow-y-auto rounded-[16px] border border-[var(--border-strong)] bg-[var(--surface)] shadow-[0_24px_64px_rgba(18,24,20,0.22)]">
        {/* Deep Forest Editorial Top Band */}
        <div className="bg-[var(--ink-band)] text-[var(--ink-band-text)] px-6 pt-6 pb-5 relative">
          <button
            type="button"
            onClick={() => dismissWelcome("explore")}
            aria-label="Close welcome dialog"
            className="absolute top-4 right-4 w-8 h-8 inline-flex items-center justify-center rounded-[8px] text-[var(--ink-band-sub)] hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[7px] bg-white/10 text-[#8BC4A2] font-mono-tabular text-[10.5px] uppercase tracking-[0.09em] mb-3">
            <Sparkles className="w-3 h-3" /> Astrivo Guide
          </div>

          <h2
            id="astrivo-welcome-title"
            className="font-editorial text-[30px] sm:text-[34px] font-normal leading-[1.1] text-white pr-8"
          >
            {firstName ? `Hello, ${firstName}. ` : ""}
            Welcome to Astrivo.
          </h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--ink-band-sub)]">
            Welcome to Astrivo. Your personal space to learn, focus, and achieve more.
          </p>
        </div>

        {/* Body & Quick Tour Overview */}
        <div id="astrivo-welcome-desc" className="p-6">
          <p className="text-[13.5px] text-[var(--text-secondary)] leading-relaxed mb-4">
            Take a quick interactive walkthrough across all{" "}
            <span className="font-semibold text-[var(--text)]">{TOUR_STEPS.length} core workspaces</span>—including
            your Overview dashboard, Notes, Nova AI Tutor, Leitner Flashcards, Focus Chronometer, Planner, Analytics,
            and VTU SGPA/CGPA Calculator—or jump right in on your own.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-5">
            {["Dashboard & Nav", "Notes & AI Tutor", "Focus & Flashcards", "Tasks & Analytics", "VTU SGPA/CGPA", "Profile & Themes"].map(
              (label) => (
                <div
                  key={label}
                  className="px-2.5 py-2 rounded-[9px] border border-[var(--border)] bg-[var(--muted-bg)]/70 text-[12px] font-medium text-[var(--text)] truncate"
                >
                  {label}
                </div>
              )
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-[var(--border)]">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                ref={primaryBtnRef}
                variant="primary"
                onClick={() => startTour(0)}
              >
                <Compass className="w-4 h-4" /> Start guided tour <ArrowRight className="w-3.5 h-3.5" />
              </Button>
              <Button onClick={() => dismissWelcome("explore")}>
                Explore on my own
              </Button>
            </div>

            <button
              type="button"
              onClick={() => dismissWelcome("never")}
              className="text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text)] underline underline-offset-4 cursor-pointer self-start sm:self-center py-1"
            >
              Don't show again
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
