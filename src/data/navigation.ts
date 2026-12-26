import {
  AlertCircle,
  AudioLines,
  Award,
  BarChart2,
  Calculator,
  Calendar,
  Database,
  FileText,
  Info,
  Layers,
  LayoutDashboard,
  ListChecks,
  Settings,
  Sparkles,
  Target,
  Timer,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavItemDef {
  to: string;
  label: string;
  shortLabel?: string;
  icon: LucideIcon;
  badgeKey?: "tasks" | "vault";
  accent?: string;
  desc?: string;
}

export interface NavGroupDef {
  label: string;
  items: NavItemDef[];
}

export const NAV_GROUPS: NavGroupDef[] = [
  {
    label: "Workspace",
    items: [
      { to: "/dashboard", label: "Overview", shortLabel: "Home", icon: LayoutDashboard, accent: "#38BDF8", desc: "Spatial command center" },
      { to: "/planner", label: "Planner", shortLabel: "Planner", icon: Calendar, badgeKey: "tasks", accent: "#60A5FA", desc: "Tasks & exam timeline" },
      { to: "/cgpa", label: "SGPA & CGPA", shortLabel: "VTU GPA", icon: Calculator, accent: "#34D399", desc: "VTU credit calculator" },
      { to: "/focus", label: "Focus", shortLabel: "Focus", icon: Timer, accent: "#22D3EE", desc: "Pomodoro & soundscapes" },
      { to: "/notes", label: "My Notes", shortLabel: "Notes", icon: FileText, accent: "#A78BFA", desc: "Markdown & concept maps" },
      { to: "/flashcards", label: "Flashcards", shortLabel: "Cards", icon: Layers, accent: "#F472B6", desc: "Swipe recall decks" },
      { to: "/quizzes", label: "Quizzes", shortLabel: "Quizzes", icon: ListChecks, accent: "#FBBF24", desc: "Timed test drills" },
      { to: "/nova", label: "NOVA", shortLabel: "NOVA", icon: Sparkles, accent: "#818CF8", desc: "Multimodal AI agent" },
      { to: "/jarvis", label: "JARVIS", shortLabel: "JARVIS", icon: AudioLines, accent: "#38BDF8", desc: "Live voice AI orb" },
      { to: "/study-rooms", label: "Study Rooms", shortLabel: "Rooms", icon: Users, accent: "#2DD4BF", desc: "Peer focus rooms" },
    ],
  },
  {
    label: "Personal",
    items: [
      { to: "/goals", label: "Goals & Habits", shortLabel: "Goals", icon: Target, accent: "#4ADE80", desc: "Daily streaks & habits" },
      { to: "/analytics", label: "Analytics", shortLabel: "Stats", icon: BarChart2, accent: "#38BDF8", desc: "Study velocity & XP" },
      { to: "/vault", label: "Mistake Vault", shortLabel: "Vault", icon: AlertCircle, badgeKey: "vault", accent: "#FB7185", desc: "Missed quiz review" },
      { to: "/achievements", label: "Achievements", shortLabel: "Badges", icon: Award, accent: "#FACC15", desc: "Milestones & ranks" },
    ],
  },
  {
    label: "Account",
    items: [
      { to: "/profile", label: "Profile", shortLabel: "Profile", icon: User, accent: "#94A3B8", desc: "Student bio & avatar" },
      { to: "/settings", label: "Settings", shortLabel: "Settings", icon: Settings, accent: "#CBD5E1", desc: "Themes, fonts & APK UI" },
      { to: "/backup", label: "Backup & Import", shortLabel: "Backup", icon: Database, accent: "#64748B", desc: "JSON export & sync" },
      { to: "/about", label: "About Us", shortLabel: "About", icon: Info, accent: "#7DD3FC", desc: "Team & architecture" },
    ],
  },
];

export function resolveActiveNavMeta(pathname: string): { section: string; label: string; shortLabel: string } {
  for (const g of NAV_GROUPS) {
    const hit = g.items.find((it) => pathname.startsWith(it.to));
    if (hit) return { section: g.label, label: hit.label, shortLabel: hit.shortLabel || hit.label };
  }
  return { section: "Workspace", label: "Overview", shortLabel: "Home" };
}
