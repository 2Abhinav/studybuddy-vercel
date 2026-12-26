import React from "react";
import { useNavigate } from "react-router-dom";
import { Check, Moon, Palette, Play, Smartphone, Sparkles, Sun, Type } from "lucide-react";
import { useStudy } from "../context/StudyContext";
import { FONT_OPTIONS, THEME_PALETTES, resolveFontId, resolvePaletteId } from "../data/themes";
import { demoData } from "../utils/study";
import { useAndroidShell } from "../utils/platform";
import { Badge, Button, Card, PageHeader, selectClass } from "../components/common/UI";

export const Settings: React.FC = () => {
  const { data, updateData, replaceData, toast, replaySplash } = useStudy();
  const navigate = useNavigate();
  const { isAndroidApp, isNativeApk, overrideMode, setMode } = useAndroidShell();

  const activePaletteId = resolvePaletteId(data.theme);
  const activeFontId = resolveFontId(data.prefs.font);
  const effectiveDark =
    data.prefs.colorMode === "dark" ||
    (data.prefs.autoTheme && (new Date().getHours() < 6 || new Date().getHours() >= 19));

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Workspace Preferences"
        title="Settings"
        subtitle="Appearance mode, color themes, user-friendly reading fonts, interface density, and workspace tools"
      />

      {/* Top Row: Light/Dark Mode + Reading Fonts Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card interactive={false}>
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-[14.5px] font-semibold">Color Mode & Layout</h2>
            {effectiveDark && (
              <Badge tone="accent">
                <Sparkles className="w-3 h-3" /> Dark Hover Glow On
              </Badge>
            )}
          </div>

          <div className="flex flex-col gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1.5">Brightness Mode</label>
              <div className="inline-flex flex-wrap rounded-[9px] border border-[var(--border)] bg-[var(--muted-bg)] p-1 gap-1">
                <button
                  type="button"
                  onClick={() =>
                    updateData((prev) => ({ ...prev, prefs: { ...prev.prefs, colorMode: "light", autoTheme: false } }))
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] text-[12.5px] font-medium cursor-pointer transition ${
                    data.prefs.colorMode === "light" && !data.prefs.autoTheme
                      ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" /> Light
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateData((prev) => ({ ...prev, prefs: { ...prev.prefs, colorMode: "dark", autoTheme: false } }))
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] text-[12.5px] font-medium cursor-pointer transition ${
                    data.prefs.colorMode === "dark" && !data.prefs.autoTheme
                      ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" /> Dark (Glow)
                </button>
                <button
                  type="button"
                  onClick={() => updateData((prev) => ({ ...prev, prefs: { ...prev.prefs, autoTheme: true } }))}
                  className={`px-3 py-1.5 rounded-[7px] text-[12.5px] font-medium cursor-pointer transition ${
                    data.prefs.autoTheme ? "bg-[var(--surface)] text-[var(--text)] shadow-xs" : "text-[var(--text-secondary)]"
                  }`}
                >
                  Day / Night Auto
                </button>
              </div>
              <p className="text-[11.5px] text-[var(--text-secondary)] mt-1.5">
                Dark mode restores cursor-tracking radial hover glow across cards, navigation items, and quick tools.
              </p>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1.5">Interface Density</label>
              <select
                value={data.prefs.density}
                onChange={(e) =>
                  updateData((prev) => ({
                    ...prev,
                    prefs: { ...prev.prefs, density: e.target.value as "cozy" | "compact" },
                  }))
                }
                className={selectClass}
              >
                <option value="cozy">Comfortable</option>
                <option value="compact">Compact</option>
              </select>
            </div>
          </div>
        </Card>

        <Card interactive={false}>
          <h2 className="text-[14.5px] font-semibold mb-2">Workspace Data & Intro</h2>
          <p className="text-[12.5px] text-[var(--text-secondary)] mb-3.5">
            Populate sample Operating Systems & DBMS notes, tasks, and exams to preview every feature, or replay the Astrivo launch animation.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => {
                replaceData(demoData(data));
                toast("Sample study dataset loaded.");
                navigate("/dashboard");
              }}
            >
              Load Demo Study Workspace
            </Button>
            <Button onClick={replaySplash}>
              <Play className="w-3.5 h-3.5" /> Replay Intro Animation
            </Button>
          </div>
        </Card>
      </div>

      {/* Color Theme Palettes */}
      <Card interactive={false}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
          <div>
            <h2 className="text-[15px] font-semibold flex items-center gap-2">
              <Palette className="w-4 h-4 text-[var(--accent)]" /> Color Theme Palettes
            </h2>
            <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
              Choose an editorial palette—each includes tuned Light surfaces and glowing Dark charcoal variants.
            </p>
          </div>
          <Badge tone="accent">{THEME_PALETTES.length} Themes</Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {THEME_PALETTES.map((palette) => {
            const selected = activePaletteId === palette.id;
            const swatches = effectiveDark ? palette.darkSwatches : palette.lightSwatches;
            return (
              <button
                key={palette.id}
                type="button"
                onClick={() => {
                  updateData((prev) => ({ ...prev, theme: palette.id }));
                  toast(`Theme switched to ${palette.label}.`);
                }}
                className={`glow-hover text-left rounded-[12px] border p-3.5 transition cursor-pointer ${
                  selected
                    ? "border-[var(--accent)] bg-[var(--accent-soft)]/55 ring-1 ring-[var(--accent)]"
                    : "border-[var(--border)] bg-[var(--surface-elevated)] hover:border-[var(--border-strong)]"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-1.5">
                    {swatches.map((hex, i) => (
                      <span
                        key={i}
                        className="w-5 h-5 rounded-full border border-black/10 dark:border-white/15 shrink-0"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  {selected && (
                    <span className="w-5 h-5 rounded-full bg-[var(--accent)] text-white inline-flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>
                <div className="text-[13px] font-semibold text-[var(--text)]">{palette.label}</div>
                <div className="text-[11.5px] text-[var(--text-secondary)] mt-0.5">{palette.subtitle}</div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Android App UI (Obsidian Spatial OS) Mode Selector */}
      <Card interactive={false}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-[15px] font-semibold flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[var(--accent)]" /> Android APK Interface (Obsidian Spatial OS)
            </h2>
            <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
              {isNativeApk
                ? "Running inside the native Astrivo Android APK with automatic live OTA updates."
                : "Astrivo renders an exclusive dark OLED Spatial OS UI inside the Android APK. Preview or toggle it below."}
            </p>
          </div>
          <Badge tone={isAndroidApp ? "accent" : "neutral"}>
            {isAndroidApp ? "Obsidian OS Active" : "Classic Web UI"}
          </Badge>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant={overrideMode === "auto" ? "primary" : "default"}
            onClick={() => {
              setMode("auto");
              toast("Switched to Automatic (Android APK gets Obsidian OS; browser gets Web UI).");
            }}
          >
            Auto (APK Only)
          </Button>
          <Button
            variant={overrideMode === "force_on" ? "primary" : "default"}
            onClick={() => {
              setMode("force_on");
              toast("Obsidian Spatial OS (Android APK UI) activated.");
            }}
          >
            Preview Obsidian Android UI
          </Button>
          <Button
            variant={overrideMode === "force_off" ? "primary" : "default"}
            onClick={() => {
              setMode("force_off");
              toast("Classic Web UI forced.");
            }}
          >
            Classic Web Layout
          </Button>
        </div>
      </Card>

      {/* User-Friendly Typography Selector */}
      <Card interactive={false}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
          <div>
            <h2 className="text-[15px] font-semibold flex items-center gap-2">
              <Type className="w-4 h-4 text-[var(--accent)]" /> Reading Fonts
            </h2>
            <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
              Pick a comfortable typeface for long study sessions, flashcards, and notes.
            </p>
          </div>
          <Badge tone="neutral">{FONT_OPTIONS.length} Fonts</Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {FONT_OPTIONS.map((fontOpt) => {
            const selected = activeFontId === fontOpt.id;
            return (
              <button
                key={fontOpt.id}
                type="button"
                onClick={() => {
                  updateData((prev) => ({
                    ...prev,
                    prefs: { ...prev.prefs, font: fontOpt.id },
                  }));
                  toast(`Font updated to ${fontOpt.label}.`);
                }}
                className={`glow-hover text-left rounded-[12px] border p-3.5 transition cursor-pointer ${
                  selected
                    ? "border-[var(--accent)] bg-[var(--accent-soft)]/55 ring-1 ring-[var(--accent)]"
                    : "border-[var(--border)] bg-[var(--surface-elevated)] hover:border-[var(--border-strong)]"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span
                    className="text-[15px] font-semibold text-[var(--text)]"
                    style={{ fontFamily: fontOpt.cssFamily }}
                  >
                    {fontOpt.label}
                  </span>
                  <span className="font-mono-tabular text-[10.5px] px-2 py-0.5 rounded-[6px] bg-[var(--muted-bg)] border border-[var(--border)] text-[var(--text-secondary)]">
                    {fontOpt.tag}
                  </span>
                </div>
                <div
                  className="text-[13px] text-[var(--text-secondary)]"
                  style={{ fontFamily: fontOpt.cssFamily }}
                >
                  {fontOpt.sample} — 12:45 · Aa Bb Cc
                </div>
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
};
