import React from "react";
import { BookOpen, Calculator, Clock, Sparkles } from "lucide-react";
import { useAndroidShell } from "../../utils/platform";
import { AndroidAuthShell } from "../android/AndroidAuthShell";

const PILLARS = [
  { icon: Clock, short: "Focus Chronometer", title: "Focus Chronometer", desc: "Pomodoro & deep work blocks with ambient soundscapes" },
  { icon: BookOpen, short: "Notes & AI Tutor", title: "Smart Notes & Recall", desc: "Markdown notebooks, Leitner flashcards, and Nova AI Tutor" },
  { icon: Calculator, short: "VTU SGPA & CGPA", title: "Academic Precision", desc: "Planner, exam countdowns, and Dr. AIT (VTU) SGPA/CGPA counter" },
];

export const AuthSplitShell: React.FC<{
  children: React.ReactNode;
  eyebrow?: string;
  headline?: string;
  tagline?: string;
}> = ({
  children,
  eyebrow = "Academic Studio · Est. 2026",
  headline = "Plan deliberately. Focus deeply. Master your coursework.",
  tagline = "Everything a student needs to organize lectures, track semesters, and build lasting recall — inside one calm workspace.",
}) => {
  const { isAndroidApp } = useAndroidShell();
  if (isAndroidApp) {
    return (
      <AndroidAuthShell headline="Astrivo Spatial OS" tagline={tagline}>
        {children}
      </AndroidAuthShell>
    );
  }
  return (
  <div className="min-h-dvh w-full flex flex-col lg:grid lg:grid-cols-[1.06fr_1fr] bg-[var(--bg)] text-[var(--text)] overflow-x-hidden">
    {/* Mobile / Tablet Editorial Forest Header Band (Android & Touch First) */}
    <section className="lg:hidden bg-[var(--ink-band)] text-[var(--ink-band-text)] px-5 pt-5 pb-9 sm:px-8 sm:pt-7 sm:pb-11 relative overflow-hidden">
      <div className="max-w-[520px] mx-auto">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/astrivo-logo.jpg"
              alt="Astrivo"
              className="w-8.5 h-8.5 rounded-[9px] object-cover border border-white/15 shrink-0"
            />
            <div>
              <div className="font-editorial text-[22px] leading-none text-white">Astrivo</div>
              <div className="font-mono-tabular text-[9.5px] uppercase tracking-[0.12em] text-[var(--ink-band-sub)] mt-0.5">
                Study Workspace
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 border border-white/10 font-mono-tabular text-[10px] uppercase tracking-[0.08em] text-[#8BC4A2]">
            <Sparkles className="w-3 h-3 shrink-0" /> Est. 2026
          </span>
        </div>

        <h2 className="font-editorial text-[29px] sm:text-[36px] font-normal leading-[1.08] tracking-[-0.015em] text-white mt-5">
          {headline}
        </h2>
        <p className="mt-2 text-[13px] sm:text-[13.5px] leading-relaxed text-[var(--ink-band-sub)]">
          {tagline}
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {PILLARS.map((item) => {
            const IconComp = item.icon;
            return (
              <span
                key={item.title}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] bg-white/8 border border-white/10 text-[11.5px] font-medium text-white/95"
              >
                <IconComp className="w-3.5 h-3.5 text-[#8BC4A2] shrink-0" />
                <span>{item.short}</span>
              </span>
            );
          })}
        </div>
      </div>
    </section>

    {/* Desktop Left Editorial Forest Panel */}
    <aside className="hidden lg:flex flex-col justify-between p-10 xl:p-14 bg-[var(--ink-band)] text-[var(--ink-band-text)] relative overflow-hidden">
      <div>
        <div className="flex items-center gap-3">
          <img
            src="/astrivo-logo.jpg"
            alt="Astrivo"
            className="w-9 h-9 rounded-[10px] object-cover border border-white/15"
          />
          <div>
            <div className="font-editorial text-[23px] leading-none">Astrivo</div>
            <div className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[var(--ink-band-sub)] mt-0.5">
              Study Workspace
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-lg my-auto py-8">
        <div className="font-mono-tabular text-[11px] uppercase tracking-[0.12em] text-[#8BC4A2] mb-3 inline-flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" /> {eyebrow}
        </div>
        <h2 className="font-editorial text-[44px] xl:text-[50px] font-normal leading-[1.06] tracking-[-0.02em] text-white">
          {headline}
        </h2>
        <p className="mt-4 text-[14.5px] leading-relaxed text-[var(--ink-band-sub)]">{tagline}</p>

        <div className="mt-8 space-y-3.5 pt-6 border-t border-white/12">
          {PILLARS.map((item) => {
            const IconComp = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-[8px] bg-white/10 border border-white/10 flex items-center justify-center shrink-0 text-[#8BC4A2]">
                  <IconComp className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[13.5px] font-semibold text-white">{item.title}</div>
                  <div className="text-[12.5px] text-[var(--ink-band-sub)]">{item.desc}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between text-[11.5px] text-[var(--ink-band-sub)] border-t border-white/10 pt-4">
        <span>Permanent Turso SQLite Sync · HTTP-Only Auth</span>
        <span className="font-mono-tabular">Lead Dev: Abhinav</span>
      </div>
    </aside>

    {/* Form Column (lifts seamlessly into mobile forest header, centers cleanly on desktop) */}
    <main className="flex-1 flex flex-col items-center justify-start lg:justify-center px-4 pb-8 -mt-5 sm:px-6 lg:mt-0 lg:p-12 relative z-10">
      <div className="w-full max-w-[440px]">
        {children}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[var(--text-secondary)] lg:hidden">
          <span>Permanent Turso SQLite Sync · HTTP-Only Auth</span>
          <span className="font-mono-tabular">Lead Dev: Abhinav</span>
        </div>
      </div>
    </main>
  </div>
  );
};
