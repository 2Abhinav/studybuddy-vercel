import React, { useEffect, useMemo, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  AudioLines,
  CalendarPlus,
  Compass,
  Flame,
  Grid2x2,
  Home,
  LayoutGrid,
  LogOut,
  Monitor,
  Pause,
  Play,
  Plus,
  Search,
  Sparkles,
  StickyNote,
  Timer,
  X,
} from "lucide-react";
import { useStudy } from "../../context/StudyContext";
import { useGuide } from "../../context/GuideContext";
import { NAV_GROUPS, resolveActiveNavMeta } from "../../data/navigation";
import { allSubjects, computeStreak, computeXP, todayISO } from "../../utils/study";
import { triggerHaptic, useAndroidShell } from "../../utils/platform";
import { AstrivoSplash } from "../layout/AstrivoSplash";
import { WorkspaceOverlays, type WorkspaceCommandItem } from "../layout/WorkspaceOverlays";

export const AndroidShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    data,
    toast,
    timer,
    timerRemSec,
    startTimer,
    togglePauseTimer,
    setActiveNotebook,
    setNotesText,
    cmdOpen,
    setCmdOpen,
    scratchOpen,
    setScratchOpen,
    openTaskModal,
    setExamModalOpen,
    splashKey,
    memberName,
    signOutStudent,
  } = useStudy();

  const location = useLocation();
  const navigate = useNavigate();
  const { startTour, openPageGuide, markSplashComplete } = useGuide();
  const { isNativeApk, setMode } = useAndroidShell();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerQuery, setDrawerQuery] = useState("");

  const isDashboard = location.pathname === "/dashboard" || location.pathname === "/";
  const isJarvisRoute = location.pathname.startsWith("/jarvis");
  const activeMeta = useMemo(() => resolveActiveNavMeta(location.pathname), [location.pathname]);

  const timerDisplay = `${String(Math.floor(timerRemSec / 60)).padStart(2, "0")}:${String(timerRemSec % 60).padStart(2, "0")}`;
  const timerRunningOrPaused = Boolean(timer.end || timer.pausedLeft);
  const timerPct = timer.total ? Math.min(100, Math.max(0, (1 - timerRemSec / timer.total) * 100)) : 0;

  const todayMins = useMemo(
    () => data.sessions.filter((s) => s.date === todayISO(0)).reduce((a, s) => a + Number(s.minutes || 0), 0),
    [data.sessions]
  );
  const streak = useMemo(() => computeStreak(data.sessions), [data.sessions]);
  const xp = useMemo(() => computeXP(data), [data]);
  const pendingTasksCount = data.tasks.filter((t) => !t.done).length;
  const vaultCount = data.mistake_vault.length;
  const uname = (data.user.name || "").trim() || memberName;
  const initials =
    uname
      .split(/\s+/)
      .map((w) => w[0] || "")
      .join("")
      .slice(0, 2)
      .toUpperCase() || "AS";

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, []);

  const commands = useMemo<WorkspaceCommandItem[]>(() => {
    const items: WorkspaceCommandItem[] = [];
    for (const g of NAV_GROUPS) {
      for (const it of g.items) {
        items.push({ label: `Open ${it.label}`, meta: g.label, run: () => navigate(it.to) });
      }
    }
    items.push({
      label: "Start 25m Focus Session",
      meta: "Focus",
      run: () => {
        startTimer(allSubjects(data)[0], 25);
        navigate("/focus");
      },
    });
    items.push({ label: "New Study Task", meta: "Planner", run: () => openTaskModal(null) });
    items.push({ label: "Add Exam Countdown", meta: "Planner", run: () => setExamModalOpen(true) });
    items.push({ label: "Explain Current Screen", meta: "Guide", run: () => openPageGuide() });
    items.push({ label: "Start Interactive Tour", meta: "Guide", run: () => startTour(0) });
    for (const nb of Object.keys(data.notebooks)) {
      items.push({
        label: `Notebook: ${nb}`,
        meta: "Notes",
        run: () => {
          setActiveNotebook(nb);
          setNotesText(data.notebooks[nb]);
          navigate("/notes");
        },
      });
    }
    return items;
  }, [data, navigate, openPageGuide, openTaskModal, setActiveNotebook, setExamModalOpen, setNotesText, startTimer, startTour]);

  const filteredGroups = useMemo(() => {
    const q = drawerQuery.trim().toLowerCase();
    if (!q) return NAV_GROUPS;
    return NAV_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter(
        (it) =>
          it.label.toLowerCase().includes(q) ||
          (it.desc && it.desc.toLowerCase().includes(q)) ||
          g.label.toLowerCase().includes(q)
      ),
    })).filter((g) => g.items.length > 0);
  }, [drawerQuery]);

  return (
    <div className="min-h-dvh w-full bg-[#03050A] text-[#F2F6FF] relative overflow-x-hidden flex flex-col">
      <div className="android-os-backdrop" aria-hidden="true" />
      <AstrivoSplash triggerKey={splashKey} onFinished={markSplashComplete} />

      {/* Spatial Top Bar with Dynamic Focus Island */}
      <header className="sticky top-0 z-40 pt-[max(10px,env(safe-area-inset-top))] pb-2 px-3 bg-gradient-to-b from-[#03050A]/95 via-[#03050A]/80 to-transparent backdrop-blur-md">
        <div className="max-w-[680px] mx-auto flex items-center justify-between gap-2">
          {/* Left Identity or Subpage Back */}
          {isDashboard ? (
            <button
              type="button"
              onClick={() => {
                triggerHaptic("light");
                setDrawerOpen(true);
              }}
              className="flex items-center gap-2 rounded-full pl-1 pr-2.5 py-1 bg-[#0A1020]/90 border border-white/10 active:scale-95 transition cursor-pointer shrink-0"
              aria-label="Open Astrivo App Launcher"
            >
              <img
                src="/astrivo-logo.jpg"
                alt="Astrivo"
                className="w-7 h-7 rounded-full object-cover border border-[#38BDF8]/40"
              />
              <div className="text-left leading-none">
                <div className="text-[12px] font-semibold tracking-tight text-white">Astrivo</div>
                <div className="text-[9px] font-mono-tabular uppercase tracking-[0.1em] text-[#38BDF8]">
                  OS 2.0
                </div>
              </div>
            </button>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("light");
                  if (window.history.length > 1) navigate(-1);
                  else navigate("/dashboard");
                }}
                aria-label="Go back"
                className="w-9 h-9 rounded-full bg-[#0A1020]/90 border border-white/12 inline-flex items-center justify-center text-white active:scale-90 transition cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <span className="text-[14px] font-semibold tracking-tight text-white truncate">
                {activeMeta.shortLabel}
              </span>
            </div>
          )}

          {/* Center Dynamic Focus / Streak Island */}
          {timerRunningOrPaused ? (
            <div
              className={`android-island-pill android-island-pill-live rounded-full px-2.5 py-1.5 flex items-center gap-2 min-w-0 transition-all`}
            >
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("light");
                  navigate("/focus");
                }}
                className="flex items-center gap-2 min-w-0 cursor-pointer"
              >
                <span className="relative w-2 h-2 rounded-full bg-emerald-400 shrink-0">
                  <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-75" />
                </span>
                <span className="font-mono-tabular text-[12.5px] font-bold text-white tracking-tight">
                  {timerDisplay}
                </span>
                <span className="text-[11px] text-[#9CB4DC] truncate max-w-[78px] hidden xs:inline">
                  {timer.isBreak ? "Break" : timer.subject}
                </span>
              </button>
              <div className="w-[26px] h-[3px] rounded-full bg-white/15 overflow-hidden hidden sm:block">
                <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${timerPct}%` }} />
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("medium");
                  togglePauseTimer();
                }}
                aria-label={timer.end ? "Pause timer" : "Resume timer"}
                className="w-6 h-6 rounded-full bg-white/14 inline-flex items-center justify-center text-white active:scale-90 cursor-pointer shrink-0"
              >
                {timer.end ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                triggerHaptic("light");
                navigate("/focus");
              }}
              className="android-island-pill rounded-full px-3 py-1.5 flex items-center gap-2 cursor-pointer active:scale-95 transition"
              title="Tap to open Focus Chronometer"
            >
              <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="font-mono-tabular text-[11.5px] font-semibold text-white">{streak}d</span>
              <span className="w-1 h-1 rounded-full bg-white/25" />
              <span className="font-mono-tabular text-[11.5px] text-[#38BDF8]">{todayMins}m</span>
            </button>
          )}

          {/* Right Action Pills */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                triggerHaptic("light");
                setScratchOpen(!scratchOpen);
              }}
              aria-label="Quick Scratchpad"
              className={`w-9 h-9 rounded-full border inline-flex items-center justify-center transition active:scale-90 cursor-pointer ${
                scratchOpen
                  ? "bg-[#38BDF8]/20 border-[#38BDF8]/50 text-[#BAE6FD]"
                  : "bg-[#0A1020]/90 border-white/12 text-[#9CB4DC]"
              }`}
            >
              <StickyNote className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic("light");
                setCmdOpen(!cmdOpen);
              }}
              aria-label="Quick Command Search"
              className="w-9 h-9 rounded-full bg-[#0A1020]/90 border border-white/12 inline-flex items-center justify-center text-[#9CB4DC] active:scale-90 transition cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Spatial Viewport */}
      <main
        key={location.pathname}
        className={
          isJarvisRoute
            ? "android-stage relative z-10 flex-1 w-full min-w-0 p-0 pb-[92px] flex flex-col"
            : "android-stage page-enter relative z-10 flex-1 w-full max-w-[680px] mx-auto px-3.5 pt-1.5 pb-[calc(112px+env(safe-area-inset-bottom))]"
        }
      >
        {children}
      </main>

      {/* Floating Capsule Dock with Center Levitating JARVIS Orb */}
      <nav
        aria-label="Astrivo Android Navigation Dock"
        className="fixed left-3 right-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-45 pointer-events-none flex justify-center"
      >
        <div className="pointer-events-auto android-dock-capsule w-full max-w-[440px] h-[64px] rounded-[30px] px-2 flex items-center justify-between relative">
          {/* 1. Home */}
          <NavLink
            to="/dashboard"
            onClick={() => triggerHaptic("light")}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-[20px] transition ${
                isActive ? "text-[#38BDF8]" : "text-[#8DA2C8] hover:text-white"
              }`
            }
          >
            <Home className="w-[19px] h-[19px]" />
            <span className="text-[10px] font-medium tracking-tight">Home</span>
          </NavLink>

          {/* 2. Focus */}
          <NavLink
            to="/focus"
            onClick={() => triggerHaptic("light")}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-[20px] transition relative ${
                isActive ? "text-[#38BDF8]" : "text-[#8DA2C8] hover:text-white"
              }`
            }
          >
            <Timer className="w-[19px] h-[19px]" />
            <span className="text-[10px] font-medium tracking-tight">Focus</span>
            {timerRunningOrPaused && (
              <span className="absolute top-1 right-4 w-2 h-2 rounded-full bg-emerald-400" />
            )}
          </NavLink>

          {/* 3. Center Levitating JARVIS Voice Orb */}
          <div className="relative flex flex-col items-center justify-center px-1.5 -mt-6">
            <span
              aria-hidden="true"
              className="android-orb-ring absolute w-[60px] h-[60px] rounded-full border border-[#38BDF8]/40 pointer-events-none"
            />
            <button
              type="button"
              onClick={() => {
                triggerHaptic("medium");
                navigate("/jarvis");
              }}
              aria-label="Open JARVIS Live Voice AI"
              className={`android-orb-fab relative w-[54px] h-[54px] rounded-full flex items-center justify-center text-white cursor-pointer ${
                isJarvisRoute ? "ring-2 ring-white/80" : ""
              }`}
            >
              <AudioLines className="w-6 h-6 drop-shadow" />
            </button>
            <span
              className={`text-[9.5px] font-mono-tabular uppercase tracking-[0.08em] mt-1 ${
                isJarvisRoute ? "text-[#38BDF8] font-semibold" : "text-[#9CB4DC]"
              }`}
            >
              JARVIS
            </span>
          </div>

          {/* 4. NOVA */}
          <NavLink
            to="/nova"
            onClick={() => triggerHaptic("light")}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-[20px] transition ${
                isActive ? "text-[#A78BFA]" : "text-[#8DA2C8] hover:text-white"
              }`
            }
          >
            <Sparkles className="w-[19px] h-[19px]" />
            <span className="text-[10px] font-medium tracking-tight">NOVA</span>
          </NavLink>

          {/* 5. Apps Launcher */}
          <button
            type="button"
            onClick={() => {
              triggerHaptic("light");
              setDrawerOpen(true);
            }}
            aria-label="Open All Apps Drawer"
            className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-[20px] transition cursor-pointer ${
              drawerOpen ? "text-[#38BDF8]" : "text-[#8DA2C8] hover:text-white"
            }`}
          >
            <LayoutGrid className="w-[19px] h-[19px]" />
            <span className="text-[10px] font-medium tracking-tight">Apps</span>
          </button>
        </div>
      </nav>

      {/* Slide-Up Obsidian Spatial App Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-80 flex flex-col justify-end">
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-md"
            onClick={() => setDrawerOpen(false)}
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Astrivo App Launcher"
            className="relative z-10 w-full max-w-[680px] mx-auto max-h-[88dvh] rounded-t-[30px] border-t border-x border-[rgba(148,176,255,0.22)] bg-[#060B17]/98 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Drag Handle & Header */}
            <div className="px-5 pt-3 pb-3 border-b border-white/10">
              <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mb-3" />
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-[12px] bg-[#38BDF8]/18 border border-[#38BDF8]/35 text-[#7DD3FC] flex items-center justify-center text-[13px] font-bold shrink-0">
                    {initials}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[15px] font-semibold text-white truncate">{uname}</div>
                    <div className="text-[11px] font-mono-tabular text-[#8DA2C8]">
                      Lvl {xp.level} · {xp.rank} · {xp.total} XP
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close app drawer"
                  className="w-9 h-9 rounded-full bg-white/8 border border-white/12 flex items-center justify-center text-[#9CB4DC] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Search Inside Drawer */}
              <div className="relative mt-3">
                <Search className="w-4 h-4 text-[#8DA2C8] absolute left-3.5 top-3" />
                <input
                  value={drawerQuery}
                  onChange={(e) => setDrawerQuery(e.target.value)}
                  placeholder="Search 18 Astrivo modules..."
                  className="w-full h-[40px] rounded-[14px] bg-[#0D1528] border border-white/12 pl-10 pr-3 text-[13.5px] text-white placeholder:text-[#6B82AC] outline-none focus:border-[#38BDF8]"
                />
              </div>

              {/* Quick Actions Strip */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-3">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("medium");
                    startTimer(allSubjects(data)[0], 25);
                    setDrawerOpen(false);
                    navigate("/focus");
                  }}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#38BDF8] text-[#031221] text-[12px] font-semibold cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" /> 25m Sprint
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("light");
                    setDrawerOpen(false);
                    openTaskModal(null);
                  }}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/12 text-white text-[12px] font-medium cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> New Task
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("light");
                    setDrawerOpen(false);
                    setExamModalOpen(true);
                  }}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/12 text-white text-[12px] font-medium cursor-pointer"
                >
                  <CalendarPlus className="w-3.5 h-3.5" /> Add Exam
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("light");
                    setDrawerOpen(false);
                    openPageGuide();
                  }}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/12 text-white text-[12px] font-medium cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" /> Page Guide
                </button>
              </div>
            </div>

            {/* Squircle Launcher Grid */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              {filteredGroups.map((group) => (
                <div key={group.label}>
                  <div className="font-mono-tabular text-[10.5px] uppercase tracking-[0.12em] text-[#7B92BA] mb-2.5">
                    {group.label}
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                    {group.items.map((item) => {
                      const IconComp = item.icon;
                      const active = location.pathname.startsWith(item.to);
                      const badgeVal =
                        item.badgeKey === "tasks"
                          ? pendingTasksCount
                          : item.badgeKey === "vault"
                            ? vaultCount
                            : 0;
                      return (
                        <button
                          key={item.to}
                          type="button"
                          onClick={() => {
                            triggerHaptic("light");
                            navigate(item.to);
                            setDrawerOpen(false);
                          }}
                          className={`relative rounded-[20px] p-3 border text-left transition active:scale-95 cursor-pointer flex flex-col justify-between min-h-[86px] ${
                            active
                              ? "bg-[#122042] border-[#38BDF8]/60 shadow-[0_0_20px_rgba(56,189,248,0.18)]"
                              : "bg-[#0D1426] border-white/10 hover:border-white/25"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <span
                              className="w-9 h-9 rounded-[12px] flex items-center justify-center"
                              style={{
                                background: `${item.accent || "#38BDF8"}22`,
                                color: item.accent || "#38BDF8",
                                border: `1px solid ${item.accent || "#38BDF8"}44`,
                              }}
                            >
                              <IconComp className="w-4.5 h-4.5" />
                            </span>
                            {badgeVal > 0 && (
                              <span className="font-mono-tabular text-[10px] px-1.5 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/35 text-rose-200">
                                {badgeVal}
                              </span>
                            )}
                          </div>
                          <div className="mt-2">
                            <div className="text-[12px] font-semibold text-white leading-tight truncate">
                              {item.shortLabel || item.label}
                            </div>
                            {item.desc && (
                              <div className="text-[10px] text-[#7D93BC] truncate mt-0.5">{item.desc}</div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* Footer Controls */}
              <div className="pt-2 pb-[max(12px,env(safe-area-inset-bottom))] border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMode("force_off");
                    setDrawerOpen(false);
                    toast("Switched to Classic Web layout.");
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[12px] bg-white/6 border border-white/10 text-[12px] text-[#9CB4DC] cursor-pointer"
                >
                  <Monitor className="w-3.5 h-3.5" />
                  {isNativeApk ? "Use Classic Web UI" : "Exit APK Preview"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    signOutStudent();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[12px] bg-rose-500/12 border border-rose-400/25 text-[12px] text-rose-200 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" /> Sign Out
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      <WorkspaceOverlays commands={commands} androidShell />
    </div>
  );
};
