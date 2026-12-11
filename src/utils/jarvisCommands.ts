import type { NovaActionProposal } from "../services/novaService";

const ROUTE_ALIASES: Array<{ route: string; label: string; patterns: RegExp[] }> = [
  {
    route: "/dashboard",
    label: "Open Dashboard",
    patterns: [/\b(dashboard|overview|home page|main page|home screen)\b/i],
  },
  {
    route: "/planner",
    label: "Open Planner",
    patterns: [/\b(planner|tasks?|to[- ]?do|schedule|calendar|syllabus)\b/i],
  },
  {
    route: "/cgpa",
    label: "Open SGPA & CGPA Calculator",
    patterns: [/\b(cgpa|sgpa|gpa calculator|grade calculator|academic calculator|vtu calculator)\b/i],
  },
  {
    route: "/focus",
    label: "Open Focus Timer",
    patterns: [/\b(focus page|focus timer|pomodoro page|timer page|chronometer)\b/i],
  },
  {
    route: "/notes",
    label: "Open My Notes",
    patterns: [/\b(my notes|notes page|notebooks?|scratchpad page)\b/i],
  },
  {
    route: "/flashcards",
    label: "Open Flashcards",
    patterns: [/\b(flash ?cards?|leitner|revision cards)\b/i],
  },
  {
    route: "/quizzes",
    label: "Open Quizzes",
    patterns: [/\b(quiz|quizzes|mock exam|practice test)\b/i],
  },
  {
    route: "/nova",
    label: "Open NOVA Workspace",
    patterns: [/\b(nova|nova chat|ai tutor)\b/i],
  },
  {
    route: "/jarvis",
    label: "Open JARVIS Full View",
    patterns: [/\b(jarvis|voice assistant|constellation)\b/i],
  },
  {
    route: "/study-rooms",
    label: "Open Study Rooms",
    patterns: [/\b(study rooms?|co-study|group room)\b/i],
  },
  {
    route: "/goals",
    label: "Open Goals & Habits",
    patterns: [/\b(goals?|habits?|study garden|streak shop)\b/i],
  },
  {
    route: "/analytics",
    label: "Open Analytics",
    patterns: [/\b(analytics|telemetry|progress report|stats|statistics|heatmap)\b/i],
  },
  {
    route: "/vault",
    label: "Open Mistake Vault",
    patterns: [/\b(mistake vault|mistakes|vault)\b/i],
  },
  {
    route: "/achievements",
    label: "Open Achievements",
    patterns: [/\b(achievements?|badges|xp levels?)\b/i],
  },
  {
    route: "/profile",
    label: "Open Profile",
    patterns: [/\b(profile|my account|account settings)\b/i],
  },
  {
    route: "/settings",
    label: "Open Settings",
    patterns: [/\b(settings|themes?|appearance|preferences|fonts?)\b/i],
  },
  {
    route: "/backup",
    label: "Open Backup & Import",
    patterns: [/\b(backup|export data|import data)\b/i],
  },
  {
    route: "/about",
    label: "Open About Us",
    patterns: [/\b(about us|developers?|team page)\b/i],
  },
];

const NAV_VERBS_RE = /\b(open|go to|take me to|switch to|show me|show|navigate to|launch|visit|head to|pull up)\b/i;

/**
 * Deterministic safety-net parser so explicit user commands ("open dashboard", "dark mode",
 * "turn on rain", "start 25m timer", "pause timer") ALWAYS execute even if the LLM omits <nova_actions>.
 */
export function inferFallbackJarvisActions(userText: string, existingActions: NovaActionProposal[] = []): NovaActionProposal[] {
  const clean = String(userText || "").trim();
  if (!clean) return [];

  const seenTypes = new Set(existingActions.map((a) => a.type));
  const out: NovaActionProposal[] = [];

  // 1. Navigation commands
  if (!seenTypes.has("navigate_page") && NAV_VERBS_RE.test(clean)) {
    for (const item of ROUTE_ALIASES) {
      if (item.patterns.some((rx) => rx.test(clean))) {
        out.push({
          id: `fb_nav_${item.route.replace(/\W+/g, "")}`,
          type: "navigate_page",
          label: item.label,
          payload: { route: item.route },
        });
        seenTypes.add("navigate_page");
        break;
      }
    }
  }

  // 2. Theme switching
  if (!seenTypes.has("switch_theme")) {
    if (/\b(dark mode|dark theme|night mode)\b/i.test(clean) && /\b(turn on|enable|switch|change|make|set|go)\b/i.test(clean)) {
      out.push({ id: "fb_theme_dark", type: "switch_theme", label: "Switch to Dark Mode", payload: { colorMode: "dark" } });
      seenTypes.add("switch_theme");
    } else if (/\b(light mode|light theme|day mode)\b/i.test(clean) && /\b(turn on|enable|switch|change|make|set|go)\b/i.test(clean)) {
      out.push({ id: "fb_theme_light", type: "switch_theme", label: "Switch to Light Mode", payload: { colorMode: "light" } });
      seenTypes.add("switch_theme");
    }
  }

  // 3. Ambient Soundscape controls
  if (!seenTypes.has("toggle_ambience")) {
    if (/\b(stop|mute|turn off|disable)\b.*\b(rain|sound|music|ambience|fire|cafe|noise)\b/i.test(clean)) {
      out.push({ id: "fb_amb_off", type: "toggle_ambience", label: "Stop Ambient Sound", payload: { channel: "off", volume: 0 } });
      seenTypes.add("toggle_ambience");
    } else if (/\b(play|turn on|start|enable)\b.*\brain\b/i.test(clean)) {
      out.push({ id: "fb_amb_rain", type: "toggle_ambience", label: "Play Calming Rain", payload: { channel: "rain", volume: 55 } });
      seenTypes.add("toggle_ambience");
    } else if (/\b(play|turn on|start|enable)\b.*\bcafe\b/i.test(clean)) {
      out.push({ id: "fb_amb_cafe", type: "toggle_ambience", label: "Play Cafe Ambience", payload: { channel: "cafe", volume: 55 } });
      seenTypes.add("toggle_ambience");
    } else if (/\b(play|turn on|start|enable)\b.*\b(fire|hearth)\b/i.test(clean)) {
      out.push({ id: "fb_amb_fire", type: "toggle_ambience", label: "Play Warm Hearth", payload: { channel: "fire", volume: 55 } });
      seenTypes.add("toggle_ambience");
    }
  }

  // 4. Focus Timer controls & quick starts
  if (!seenTypes.has("control_timer")) {
    if (/\b(pause)\b.*\btimer\b/i.test(clean)) {
      out.push({ id: "fb_tctrl_pause", type: "control_timer", label: "Pause Timer", payload: { command: "pause" } });
      seenTypes.add("control_timer");
    } else if (/\b(resume|continue)\b.*\btimer\b/i.test(clean)) {
      out.push({ id: "fb_tctrl_resume", type: "control_timer", label: "Resume Timer", payload: { command: "resume" } });
      seenTypes.add("control_timer");
    } else if (/\b(stop|reset|cancel)\b.*\btimer\b/i.test(clean)) {
      out.push({ id: "fb_tctrl_stop", type: "control_timer", label: "Stop Timer", payload: { command: "stop" } });
      seenTypes.add("control_timer");
    } else if (/\b(zen mode|fullscreen focus)\b/i.test(clean)) {
      out.push({ id: "fb_tctrl_zen", type: "control_timer", label: "Enter Zen Mode", payload: { command: "zen" } });
      seenTypes.add("control_timer");
    }
  }

  if (!seenTypes.has("start_timer")) {
    const startTimerMatch = clean.match(/\b(?:start|begin|set|run)\b.*?\b(\d{1,3})\s*(?:min|mins|minutes?|m)\b.*?(?:timer|sprint|focus|break|study)?/i);
    if (startTimerMatch) {
      const mins = Math.max(1, Math.min(180, Number(startTimerMatch[1] || 25)));
      const isBreak = /\bbreak\b/i.test(clean);
      out.push({
        id: "fb_timer_start",
        type: "start_timer",
        label: `Start ${mins}m ${isBreak ? "Break" : "Focus"}`,
        payload: { subject: isBreak ? "Break" : "Deep Study", minutes: mins, isBreak },
      });
    }
  }

  return out;
}
