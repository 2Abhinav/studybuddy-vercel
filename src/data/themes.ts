export interface ThemePaletteDef {
  id: string;
  label: string;
  subtitle: string;
  lightSwatches: [string, string, string]; // [bg, inkBand, accent]
  darkSwatches: [string, string, string];
  defaultMode?: "light" | "dark";
}

export interface FontOptionDef {
  id: string;
  label: string;
  tag: string;
  sample: string;
  cssFamily: string;
}

export const THEME_PALETTES: ThemePaletteDef[] = [
  {
    id: "celestial",
    label: "Astrivo Signature",
    subtitle: "Crisp alabaster & electric sapphire",
    lightSwatches: ["#F4F7FC", "#0B1226", "#4F46E5"],
    darkSwatches: ["#080C17", "#0D1631", "#7C8BFF"],
  },
  {
    id: "nord-aurora",
    label: "Arctic Aurora",
    subtitle: "Frost slate & aurora emerald",
    lightSwatches: ["#F2F7F6", "#132B29", "#1D786C"],
    darkSwatches: ["#0D1414", "#152B28", "#4CD4BE"],
  },
  {
    id: "midnight-ocean",
    label: "Midnight Ocean",
    subtitle: "Coastal ice & deep cerulean",
    lightSwatches: ["#F3F7F9", "#132936", "#1D607B"],
    darkSwatches: ["#0E1418", "#152834", "#4EB3DB"],
  },
  {
    id: "nordic-indigo",
    label: "Nordic Indigo",
    subtitle: "Slate alabaster & cobalt glow",
    lightSwatches: ["#F4F5F9", "#1B223D", "#3C4E9E"],
    darkSwatches: ["#10121A", "#19203A", "#8197FF"],
  },
  {
    id: "graphite-violet",
    label: "Obsidian Violet",
    subtitle: "Cool quartz & amethyst aura",
    lightSwatches: ["#F5F4F9", "#231B36", "#5E45A3"],
    darkSwatches: ["#121018", "#201933", "#A78BFA"],
  },
  {
    id: "espresso-amber",
    label: "Espresso Amber",
    subtitle: "Oat parchment & warm bronze",
    lightSwatches: ["#F8F4EE", "#2C2017", "#9C5B25"],
    darkSwatches: ["#15120F", "#281D14", "#E59D54"],
  },
  {
    id: "rosewood-dusk",
    label: "Rosewood Dusk",
    subtitle: "Rose ivory & velvet plum",
    lightSwatches: ["#F9F4F5", "#2E1922", "#833852"],
    darkSwatches: ["#161114", "#2B1821", "#D87B9B"],
  },
  {
    id: "sage-botanical",
    label: "Sage Botanical",
    subtitle: "Soft eucalyptus & mint moss",
    lightSwatches: ["#F2F6F3", "#1A2E23", "#367052"],
    darkSwatches: ["#0F1512", "#182B21", "#68CE96"],
  },
  {
    id: "forest",
    label: "Warm Forest",
    subtitle: "Classic linen & deep evergreen",
    lightSwatches: ["#F6F4EE", "#1E3126", "#2E5A44"],
    darkSwatches: ["#111412", "#19281F", "#689E7E"],
  },
];

export const FONT_OPTIONS: FontOptionDef[] = [
  {
    id: "modern",
    label: "Inter",
    tag: "Default",
    sample: "Clean geometric clarity",
    cssFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  {
    id: "jakarta",
    label: "Plus Jakarta Sans",
    tag: "Friendly",
    sample: "Warm, approachable curves",
    cssFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
  },
  {
    id: "outfit",
    label: "Outfit",
    tag: "Modern",
    sample: "Crisp studio proportions",
    cssFamily: '"Outfit", "Inter", sans-serif',
  },
  {
    id: "lexend",
    label: "Lexend",
    tag: "Easy Reading",
    sample: "Designed to cut eye strain",
    cssFamily: '"Lexend", "Inter", sans-serif',
  },
  {
    id: "serif",
    label: "Lora",
    tag: "Editorial",
    sample: "Classic bookish cadence",
    cssFamily: '"Lora", Georgia, "Times New Roman", serif',
  },
  {
    id: "mono",
    label: "JetBrains Mono",
    tag: "Technical",
    sample: "Crisp fixed-width precision",
    cssFamily: '"JetBrains Mono", ui-monospace, monospace',
  },
];

export function resolvePaletteId(raw?: string): string {
  const clean = String(raw || "").trim();
  if (!clean || clean === "Warm Academic Light") return "celestial";
  const direct = THEME_PALETTES.find((t) => t.id === clean || t.label === clean);
  if (direct) return direct.id;
  return "celestial";
}

export function resolveFontId(raw?: string): string {
  const clean = String(raw || "").trim();
  const direct = FONT_OPTIONS.find((f) => f.id === clean);
  return direct ? direct.id : "modern";
}
