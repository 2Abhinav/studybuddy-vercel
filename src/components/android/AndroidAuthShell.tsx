import React from "react";
import { AudioLines, Calculator, Sparkles } from "lucide-react";

export const AndroidAuthShell: React.FC<{
  children: React.ReactNode;
  headline?: string;
  tagline?: string;
}> = ({
  children,
  headline = "Astrivo Spatial OS",
  tagline = "Live sync, JARVIS voice intelligence, and deep focus in your pocket.",
}) => (
  <div className="min-h-dvh w-full bg-[#03050A] text-[#F2F6FF] relative overflow-x-hidden flex flex-col justify-between px-4 pt-[max(24px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))]">
    <div className="android-os-backdrop" aria-hidden="true" />

    {/* Top Obsidian Hero Branding */}
    <div className="relative z-10 w-full max-w-[440px] mx-auto text-center pt-4 pb-6">
      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#38BDF8]/12 border border-[#38BDF8]/30 font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[#7DD3FC] mb-4">
        <Sparkles className="w-3 h-3" /> Astrivo Android · Live OTA
      </div>

      <div className="w-16 h-16 rounded-[20px] mx-auto mb-4 p-0.5 bg-gradient-to-br from-[#38BDF8] via-[#6366F1] to-[#34D399] shadow-[0_0_32px_rgba(56,189,248,0.4)]">
        <img
          src="/astrivo-logo.jpg"
          alt="Astrivo"
          className="w-full h-full rounded-[18px] object-cover"
        />
      </div>

      <h1 className="text-[28px] font-bold tracking-tight text-white leading-tight">{headline}</h1>
      <p className="text-[13px] text-[#8DA2C8] mt-1.5 max-w-[340px] mx-auto leading-relaxed">{tagline}</p>

      <div className="flex items-center justify-center gap-2 mt-4 flex-wrap">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/6 border border-white/10 text-[11px] text-[#BAE6FD]">
          <AudioLines className="w-3 h-3 text-[#38BDF8]" /> JARVIS Voice
        </span>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/6 border border-white/10 text-[11px] text-[#C4B5FD]">
          <Sparkles className="w-3 h-3 text-[#A78BFA]" /> NOVA Agent
        </span>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/6 border border-white/10 text-[11px] text-emerald-200">
          <Calculator className="w-3 h-3 text-emerald-400" /> VTU CGPA
        </span>
      </div>
    </div>

    {/* Auth Card Slot */}
    <div className="relative z-10 w-full max-w-[440px] mx-auto my-auto">{children}</div>

    <div className="relative z-10 text-center pt-5 text-[11px] font-mono-tabular text-[#6C82AD]">
      Turso SQLite Sync · Built for Students
    </div>
  </div>
);
