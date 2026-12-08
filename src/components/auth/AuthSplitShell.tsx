import React from "react";
import { BookOpen, Calculator, Clock, Sparkles } from "lucide-react";

const PILLARS = [
  { icon: Clock, title: "Focus Chronometer", desc: "Pomodoro & deep work blocks with ambient soundscapes" },
  { icon: BookOpen, title: "Smart Notes & Recall", desc: "Markdown notebooks, Leitner flashcards, and Nova AI Tutor" },
  { icon: Calculator, title: "Academic Precision", desc: "Planner, exam countdowns, and Dr. AIT (VTU) SGPA/CGPA counter" },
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
}) => (
  <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-[1.06fr_1fr] bg-[var(--bg)] text-[var(--text)]">
    {/* Left Editorial Forest Panel */}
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

    {/* Right Form Column */}
    <main className="flex flex-col items-center justify-center p-5 sm:p-8 lg:p-12">
      <div className="w-full max-w-[440px]">
        <div className="flex items-center gap-2.5 mb-6 justify-center lg:hidden">
          <img
            src="/astrivo-logo.jpg"
            alt="Astrivo"
            className="w-9 h-9 rounded-[10px] object-cover border border-[var(--border)]"
          />
          <div>
            <div className="font-editorial text-[24px] leading-none">Astrivo</div>
            <div className="text-[11px] text-[var(--text-secondary)]">Academic Studio</div>
          </div>
        </div>
        {children}
      </div>
    </main>
  </div>
);
