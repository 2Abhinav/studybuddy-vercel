import React, { useEffect, useMemo, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  AudioLines,
  Award,
  BarChart2,
  Calculator,
  Calendar,
  Compass,
  Database,
  FileText,
  Info,
  Layers,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Maximize2,
  Menu,
  Moon,
  Palette,
  PanelLeft,
  Play,
  Pause,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  StickyNote,
  Sun,
  Target,
  Timer,
  User,
  Users,
  Volume2,
  X,
} from "lucide-react";
import { useStudy } from "../../context/StudyContext";
import { useGuide } from "../../context/GuideContext";
import { isMixerActive, setMixerChannel } from "../../utils/audio";
import { allSubjects, computeXP, todayISO } from "../../utils/study";
import { Button, Modal, inputClass } from "../common/UI";
import { AstrivoSplash } from "./AstrivoSplash";
import { WelcomeModal } from "../guide/WelcomeModal";
import { SpotlightTour } from "../guide/SpotlightTour";
import { AstrivoGuideWidget } from "../guide/AstrivoGuideWidget";
import { FloatingJarvisWidget } from "../jarvis/FloatingJarvisWidget";
import { THEME_PALETTES, resolvePaletteId } from "../../data/themes";

const NAV_GROUPS = [
  {
    label: "Workspace",
    items: [
      { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
      { to: "/planner", label: "Planner", icon: Calendar, badgeKey: "tasks" as const },
      { to: "/cgpa", label: "SGPA & CGPA", icon: Calculator },
      { to: "/focus", label: "Focus", icon: Timer },
      { to: "/notes", label: "My Notes", icon: FileText },
      { to: "/flashcards", label: "Flashcards", icon: Layers },
      { to: "/quizzes", label: "Quizzes", icon: ListChecks },
      { to: "/nova", label: "NOVA", icon: Sparkles },
      { to: "/jarvis", label: "JARVIS", icon: AudioLines },
      { to: "/study-rooms", label: "Study Rooms", icon: Users },
    ],
  },
  {
    label: "Personal",
    items: [
      { to: "/goals", label: "Goals & Habits", icon: Target },
      { to: "/analytics", label: "Analytics", icon: BarChart2 },
      { to: "/vault", label: "Mistake Vault", icon: AlertCircle, badgeKey: "vault" as const },
      { to: "/achievements", label: "Achievements", icon: Award },
    ],
  },
  {
    label: "Account",
    items: [
      { to: "/profile", label: "Profile", icon: User },
      { to: "/settings", label: "Settings", icon: Settings },
      { to: "/backup", label: "Backup & Import", icon: Database },
      { to: "/about", label: "About Us", icon: Info },
    ],
  },
];

const MOBILE_TABS = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/focus", label: "Focus", icon: Timer },
  { to: "/jarvis", label: "JARVIS", icon: AudioLines },
  { to: "/notes", label: "Notes", icon: FileText },
  { to: "/nova", label: "NOVA", icon: Sparkles },
];

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    data,
    updateData,
    toasts,
    toast,
    timer,
    timerRemSec,
    startTimer,
    togglePauseTimer,
    stopTimer,
    zenOpen,
    setZenOpen,
    setActiveNotebook,
    setNotesText,
    cmdOpen,
    setCmdOpen,
    scratchOpen,
    setScratchOpen,
    taskModalOpen,
    editingTask,
    openTaskModal,
    closeTaskModal,
    examModalOpen,
    setExamModalOpen,
    splashKey,
    memberName,
    authUser,
    signOutStudent,
  } = useStudy();

  const location = useLocation();
  const navigate = useNavigate();
  const { startTour, openPageGuide, markSplashComplete } = useGuide();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [rainActive, setRainActive] = useState(() => isMixerActive());
  const [paletteOpen, setPaletteOpen] = useState(false);
  const isJarvisRoute = location.pathname.startsWith("/jarvis");
  const activePaletteId = resolvePaletteId(data.theme);

  // Task Modal Form State
  const [tSubj, setTSubj] = useState("");
  const [tTitle, setTTitle] = useState("");
  const [tDue, setTDue] = useState(todayISO(2));
  const [tHours, setTHours] = useState("2");
  const [tDiff, setTDiff] = useState("3");

  useEffect(() => {
    if (taskModalOpen) {
      setTSubj(editingTask?.subject || "");
      setTTitle(editingTask?.title || "");
      setTDue(editingTask?.due || todayISO(2));
      setTHours(String(editingTask?.hours || 2));
      setTDiff(String(editingTask?.difficulty || 3));
    }
  }, [taskModalOpen, editingTask]);

  // Exam Modal Form State
  const [exSubj, setExSubj] = useState("");
  const [exTitle, setExTitle] = useState("");
  const [exDate, setExDate] = useState(`${todayISO(7)}T09:00`);

  const collapsed = data.prefs.sidebarCollapsed;
  const isDark =
    data.prefs.colorMode === "dark" ||
    (data.prefs.autoTheme && (new Date().getHours() < 6 || new Date().getHours() >= 19));

  const xp = useMemo(() => computeXP(data), [data]);
  const uname = (data.user.name || "").trim() || memberName;
  const initials = uname
    .split(/\s+/)
    .map((w) => w[0] || "")
    .join("")
    .slice(0, 2)
    .toUpperCase() || "AS";

  const activeNavMeta = useMemo(() => {
    for (const g of NAV_GROUPS) {
      const hit = g.items.find((it) => location.pathname.startsWith(it.to));
      if (hit) return { section: g.label, label: hit.label };
    }
    return { section: "Workspace", label: "Overview" };
  }, [location.pathname]);

  const commands = useMemo(() => {
    const items: Array<{ label: string; meta: string; run: () => void }> = [];
    for (const g of NAV_GROUPS) {
      for (const it of g.items) {
        items.push({ label: `Go to ${it.label}`, meta: g.label, run: () => navigate(it.to) });
      }
    }
    items.push({
      label: "Start 25m Focus Session",
      meta: "Action",
      run: () => {
        startTimer(allSubjects(data)[0], 25);
        navigate("/focus");
      },
    });
    items.push({ label: "New Study Task", meta: "Action", run: () => openTaskModal(null) });
    items.push({ label: "Add Exam Countdown", meta: "Action", run: () => setExamModalOpen(true) });
    items.push({ label: "Start Astrivo Guided Tour", meta: "Guide", run: () => startTour(0) });
    items.push({ label: "Explain This Page", meta: "Guide", run: () => openPageGuide() });
    items.push({
      label: "Toggle Light / Dark Theme",
      meta: "Appearance",
      run: () =>
        updateData((prev) => ({
          ...prev,
          prefs: {
            ...prev.prefs,
            autoTheme: false,
            colorMode: prev.prefs.colorMode === "dark" ? "light" : "dark",
          },
        })),
    });
    for (const nb of Object.keys(data.notebooks)) {
      items.push({
        label: `Open Notebook: ${nb}`,
        meta: "My Notes",
        run: () => {
          setActiveNotebook(nb);
          setNotesText(data.notebooks[nb]);
          navigate("/notes");
        },
      });
    }
    for (const t of data.tasks.filter((x) => !x.done)) {
      items.push({
        label: `Task: ${t.title} (${t.subject})`,
        meta: `Due ${t.due}`,
        run: () => navigate("/planner"),
      });
    }
    return items;
  }, [data, navigate, openPageGuide, openTaskModal, setActiveNotebook, setExamModalOpen, setNotesText, startTimer, startTour, updateData]);

  const searchHits = useMemo(() => {
    const ql = searchQuery.trim().toLowerCase();
    return commands.filter((c) => !ql || c.label.toLowerCase().includes(ql) || c.meta.toLowerCase().includes(ql)).slice(0, 8);
  }, [commands, searchQuery]);

  const cmdHits = useMemo(() => {
    const ql = cmdQuery.trim().toLowerCase();
    return commands.filter((c) => !ql || c.label.toLowerCase().includes(ql) || c.meta.toLowerCase().includes(ql)).slice(0, 14);
  }, [commands, cmdQuery]);

  const timerDisplay = `${String(Math.floor(timerRemSec / 60)).padStart(2, "0")}:${String(timerRemSec % 60).padStart(2, "0")}`;
  const timerRunningOrPaused = Boolean(timer.end || timer.pausedLeft);

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (zenOpen) setZenOpen(false);
      if (scratchOpen) setScratchOpen(false);
      if (cmdOpen) setCmdOpen(false);
      if (mobileMenuOpen) setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [cmdOpen, mobileMenuOpen, scratchOpen, setCmdOpen, setScratchOpen, setZenOpen, zenOpen]);

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tTitle.trim()) return toast("Please enter a task title.");
    const payload = {
      id: editingTask?.id || `t_${Date.now()}`,
      subject: tSubj.trim() || "General",
      title: tTitle.trim(),
      due: tDue || todayISO(2),
      hours: Number(tHours || 2),
      difficulty: Number(tDiff || 3),
      done: Boolean(editingTask?.done),
    };
    updateData((prev) => ({
      ...prev,
      tasks: editingTask ? prev.tasks.map((t) => (t.id === editingTask.id ? payload : t)) : [...prev.tasks, payload],
    }));
    toast(editingTask ? "Task updated." : "Task added.");
    closeTaskModal();
  };

  const handleSaveExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exTitle.trim()) return toast("Please enter an exam name.");
    updateData((prev) => ({
      ...prev,
      exams: [
        ...prev.exams,
        {
          id: `ex_${Date.now()}`,
          subject: exSubj.trim() || "Exam",
          title: exTitle.trim(),
          date: exDate || `${todayISO(7)}T09:00`,
        },
      ],
    }));
    toast("Exam added to calendar.");
    setExTitle("");
    setExSubj("");
    setExamModalOpen(false);
  };

  const pendingTasksCount = data.tasks.filter((t) => !t.done).length;
  const vaultCount = data.mistake_vault.length;

  return (
    <div
      data-density={data.prefs.density}
      data-theme={isJarvisRoute ? "dark" : undefined}
      className={`min-h-dvh w-full overflow-x-hidden flex ${
        isJarvisRoute ? "bg-[#04060B] text-slate-100" : "bg-[var(--bg)] text-[var(--text)]"
      }`}
    >
      <AstrivoSplash triggerKey={splashKey} onFinished={markSplashComplete} />

      {/* Sidebar */}
      <aside
        data-tour="sidebar-nav"
        aria-label="Primary Navigation"
        className={`fixed top-0 left-0 bottom-0 z-40 flex flex-col border-r transition-all duration-200 ${
          isJarvisRoute ? "bg-[#060911] border-white/10" : "bg-[var(--muted-bg)] border-[var(--border)]"
        } ${
          collapsed ? "lg:w-[68px]" : "lg:w-[248px]"
        } w-[248px] ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        <div
          className={`h-[56px] px-3.5 flex items-center justify-between border-b relative ${
            isJarvisRoute ? "border-white/10" : "border-[var(--border)]"
          }`}
        >
          <button
            type="button"
            onClick={() => {
              navigate("/dashboard");
              setMobileMenuOpen(false);
            }}
            className="flex items-center gap-2.5 p-1 rounded-[8px] hover:bg-[var(--surface-hover)] text-left min-w-0 cursor-pointer"
          >
            <img
              src="/astrivo-logo.jpg"
              alt="Astrivo"
              className="w-7 h-7 rounded-[8px] object-cover border border-[var(--border)] shrink-0"
            />
            {!collapsed && (
              <span className="flex flex-col min-w-0">
                <span className="font-editorial text-[21px] font-normal tracking-tight leading-none text-[var(--text)]">Astrivo</span>
                <span className="font-mono-tabular text-[10px] uppercase tracking-[0.08em] text-[var(--text-secondary)] mt-0.5">Academic Studio</span>
              </span>
            )}
          </button>

          <button
            type="button"
            aria-label="Toggle sidebar"
            onClick={() =>
              updateData((prev) => ({
                ...prev,
                prefs: { ...prev.prefs, sidebarCollapsed: !prev.prefs.sidebarCollapsed },
              }))
            }
            className={`hidden lg:inline-flex w-8 h-8 items-center justify-center rounded-[8px] text-[var(--text-secondary)] hover:bg-[var(--surface)] hover:text-[var(--text)] cursor-pointer ${
              collapsed ? "absolute -right-3.5 top-3.5 bg-[var(--surface)] border border-[var(--border)] shadow-xs !w-7 !h-7" : ""
            }`}
          >
            <PanelLeft className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3 flex flex-col gap-4">
          {!collapsed && (
            <button
              type="button"
              onClick={() => {
                if (!timerRunningOrPaused) startTimer(allSubjects(data)[0], 25);
                navigate("/focus");
                setMobileMenuOpen(false);
              }}
              className="flex items-center justify-between gap-2 rounded-[10px] bg-[var(--ink-band)] text-[var(--ink-band-text)] px-3 py-2.5 text-[12.5px] font-medium hover:opacity-95 transition cursor-pointer shadow-xs"
            >
              <span className="inline-flex items-center gap-2">
                <Play className="w-3.5 h-3.5 text-[color-mix(in_srgb,var(--accent)_55%,#FFFFFF)]" />
                <span>{timerRunningOrPaused ? `Active · ${timerDisplay}` : "Start 25m Sprint"}</span>
              </span>
              <span className="font-mono-tabular text-[10.5px] text-[var(--ink-band-sub)]">Focus</span>
            </button>
          )}
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="flex flex-col gap-0.5">
              {!collapsed && (
                <div className="px-2.5 pb-1 text-[10px] font-mono-tabular font-semibold uppercase tracking-[0.09em] text-[var(--text-secondary)]">
                  {group.label}
                </div>
              )}
              {group.items.map((item) => {
                const IconComp = item.icon;
                const badgeVal =
                  item.badgeKey === "tasks" ? pendingTasksCount : item.badgeKey === "vault" ? vaultCount : 0;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    title={item.label}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-[13.5px] font-medium border transition-colors ${
                        collapsed ? "lg:justify-center lg:px-2" : ""
                      } ${
                        isActive
                          ? "bg-[var(--surface-elevated)] text-[var(--accent-ink)] border-[var(--border-strong)] shadow-[0_1px_2px_rgba(30,33,30,0.05)] font-semibold"
                          : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface)]/70 hover:text-[var(--text)]"
                      }`
                    }
                  >
                    <IconComp className="w-4 h-4 shrink-0" />
                    {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                    {!collapsed && badgeVal > 0 && (
                      <span className="font-mono-tabular text-[11px] px-1.5 py-0.5 rounded-[6px] bg-[var(--surface)] border border-[var(--border)] text-[var(--text-secondary)]">
                        {badgeVal}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-[var(--border)] flex flex-col gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                navigate("/profile");
                setMobileMenuOpen(false);
              }}
              className="flex-1 min-w-0 flex items-center gap-2.5 p-1.5 rounded-[8px] bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--border-strong)] text-left cursor-pointer"
            >
              <div className="w-7.5 h-7.5 rounded-[8px] bg-[var(--accent-soft)] text-[var(--accent-ink)] flex items-center justify-center text-[12px] font-semibold shrink-0">
                {initials}
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <div className="text-[12.5px] font-semibold truncate">{uname}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    Lvl {xp.level} · {xp.rank}
                  </div>
                </div>
              )}
            </button>
            {authUser && !collapsed && (
              <button
                type="button"
                title="Sign out"
                aria-label="Sign out"
                onClick={async () => {
                  await signOutStudent();
                  navigate("/login", { replace: true });
                }}
                className="w-8 h-[42px] inline-flex items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
          {!collapsed && (
            <div className="text-[10.5px] leading-snug text-[var(--text-secondary)] px-1">
              Lead Dev: Abhinav · Co-Devs: Mrityunjay, Agrima, Aman
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-35 bg-black/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Main Column */}
      <div
        className={`flex-1 min-w-0 flex flex-col min-h-dvh transition-all duration-200 ${
          collapsed ? "lg:ml-[68px]" : "lg:ml-[248px]"
        }`}
      >
        <header
          className={`sticky top-0 z-30 h-[56px] border-b px-3 md:px-6 flex items-center justify-between gap-3 ${
            isJarvisRoute
              ? "bg-[#060911]/95 border-white/10 backdrop-blur-md text-slate-100"
              : "bg-[color-mix(in_srgb,var(--bg)_92%,var(--surface))] border-[var(--border)]"
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-8 h-8 inline-flex items-center justify-center rounded-[8px] text-[var(--text-secondary)] hover:bg-[var(--muted-bg)] cursor-pointer"
            >
              <Menu className="w-4.5 h-4.5" />
            </button>
            <div className="hidden sm:flex items-center gap-1.5 text-[13px] whitespace-nowrap">
              <span className="text-[var(--text-secondary)]">{activeNavMeta.section}</span>
              <span className="text-[var(--border-strong)]">/</span>
              <span className="font-semibold">{activeNavMeta.label}</span>
            </div>
          </div>

          <div className="flex-1 max-w-[260px] xl:max-w-[360px] min-w-[90px] relative">
            <div className="flex items-center h-[36px] sm:h-[34px] rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-2.5 focus-within:border-[var(--accent)] focus-within:ring-2 focus-within:ring-[var(--accent-soft)]">
              <Search className="w-3.5 h-3.5 text-[var(--text-secondary)] mr-1.5 sm:mr-2 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notes, tasks..."
                className="flex-1 min-w-0 bg-transparent outline-none text-[14px] sm:text-[13px] placeholder:text-[var(--text-secondary)]"
              />
              <button
                type="button"
                onClick={() => {
                  setCmdQuery("");
                  setCmdOpen(true);
                }}
                className="hidden sm:inline-block font-mono-tabular text-[11px] text-[var(--text-secondary)] bg-[var(--muted-bg)] border border-[var(--border)] rounded-[6px] px-1.5 py-0.5 cursor-pointer"
                title="Command Palette (Ctrl+K)"
              >
                ⌘K
              </button>
            </div>

            {searchFocused && (
              <div className="absolute top-[calc(100%+6px)] left-0 right-0 z-60 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] shadow-lg p-1.5 max-h-[320px] overflow-y-auto">
                {searchHits.length ? (
                  searchHits.map((c, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setSearchFocused(false);
                        setSearchQuery("");
                        c.run();
                      }}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[8px] text-[13px] hover:bg-[var(--muted-bg)] text-left cursor-pointer"
                    >
                      <span className="truncate">{c.label}</span>
                      <span className="text-[11px] px-1.5 py-0.5 rounded-[6px] bg-[var(--muted-bg)] text-[var(--text-secondary)] border border-[var(--border)] shrink-0">
                        {c.meta}
                      </span>
                    </button>
                  ))
                ) : (
                  <div className="p-2.5 text-[12.5px] text-[var(--text-secondary)]">No matching items</div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {timerRunningOrPaused && (
              <div className="hidden xl:flex items-center gap-1.5 rounded-[8px] bg-[var(--accent-soft)] border border-[color-mix(in_srgb,var(--accent)_28%,transparent)] text-[var(--accent-ink)] px-2.5 py-1 text-[12px] font-medium shrink-0">
                <span className="max-w-[96px] truncate">{timer.isBreak ? "Break" : timer.subject}</span>
                <span className="font-mono-tabular font-semibold">{timerDisplay}</span>
                <Button size="xs" onClick={togglePauseTimer}>
                  {timer.end ? "Pause" : "Resume"}
                </Button>
                <Button size="xs" onClick={() => setZenOpen(true)}>
                  Fullscreen
                </Button>
                <Button size="xs" onClick={stopTimer}>
                  Stop
                </Button>
              </div>
            )}

            <button
              type="button"
              onClick={openPageGuide}
              title="Page Guide & Tour"
              aria-label="Page Guide & Tour"
              className="lg:hidden w-8 h-8 inline-flex items-center justify-center rounded-[8px] text-[var(--text-secondary)] hover:bg-[var(--muted-bg)] hover:text-[var(--text)] cursor-pointer"
            >
              <Compass className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setScratchOpen(!scratchOpen)}
              title="Quick Scratchpad"
              aria-label="Quick Scratchpad"
              className="w-8 h-8 inline-flex items-center justify-center rounded-[8px] text-[var(--text-secondary)] hover:bg-[var(--muted-bg)] hover:text-[var(--text)] cursor-pointer"
            >
              <StickyNote className="w-4 h-4" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setPaletteOpen((v) => !v)}
                title="Switch Color Theme"
                aria-label="Switch Color Theme"
                aria-expanded={paletteOpen}
                className="w-8 h-8 inline-flex items-center justify-center rounded-[8px] text-[var(--text-secondary)] hover:bg-[var(--muted-bg)] hover:text-[var(--text)] cursor-pointer"
              >
                <Palette className="w-4 h-4" />
              </button>

              {paletteOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setPaletteOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-[264px] z-50 rounded-[12px] border border-[var(--border)] bg-[var(--surface-elevated)] p-2.5 shadow-xl">
                    <div className="flex items-center justify-between px-1 pb-2 border-b border-[var(--border)] mb-2">
                      <span className="font-mono-tabular text-[10.5px] uppercase tracking-[0.09em] font-semibold text-[var(--text-secondary)]">
                        Quick Theme
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateData((prev) => ({
                            ...prev,
                            prefs: {
                              ...prev.prefs,
                              autoTheme: false,
                              colorMode: isDark ? "light" : "dark",
                            },
                          }))
                        }
                        className="text-[11px] font-medium px-2 py-0.5 rounded-[6px] border border-[var(--border)] bg-[var(--muted-bg)] hover:border-[var(--accent)] cursor-pointer"
                      >
                        {isDark ? "Dark On" : "Light On"}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-1 max-h-[280px] overflow-y-auto">
                      {THEME_PALETTES.map((pal) => {
                        const selected = activePaletteId === pal.id;
                        const swatches = isDark ? pal.darkSwatches : pal.lightSwatches;
                        return (
                          <button
                            key={pal.id}
                            type="button"
                            onClick={() => {
                              updateData((prev) => ({
                                ...prev,
                                theme: pal.label,
                                ...(pal.defaultMode
                                  ? { prefs: { ...prev.prefs, autoTheme: false, colorMode: pal.defaultMode } }
                                  : {}),
                              }));
                              toast(`Theme switched to ${pal.label}`);
                              setPaletteOpen(false);
                            }}
                            className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[8px] border text-left transition cursor-pointer ${
                              selected
                                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                                : "border-transparent hover:bg-[var(--muted-bg)] text-[var(--text)]"
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-[12.5px] font-medium truncate">{pal.label}</div>
                              <div className="text-[10.5px] text-[var(--text-secondary)] truncate">{pal.subtitle}</div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-black/15"
                                style={{ background: swatches[0] }}
                              />
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-black/15"
                                style={{ background: swatches[2] }}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                updateData((prev) => ({
                  ...prev,
                  prefs: {
                    ...prev.prefs,
                    autoTheme: false,
                    colorMode: isDark ? "light" : "dark",
                  },
                }))
              }
              title="Toggle Theme"
              aria-label="Toggle Theme"
              className="w-8 h-8 inline-flex items-center justify-center rounded-[8px] text-[var(--text-secondary)] hover:bg-[var(--muted-bg)] hover:text-[var(--text)] cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => navigate("/settings")}
              title="Settings"
              aria-label="Settings"
              className="hidden sm:inline-flex w-8 h-8 items-center justify-center rounded-[8px] text-[var(--text-secondary)] hover:bg-[var(--muted-bg)] hover:text-[var(--text)] cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => navigate("/profile")}
              className="flex items-center gap-2 h-[34px] px-2.5 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[12.5px] font-medium cursor-pointer"
            >
              <span className="w-5.5 h-5.5 rounded-[6px] bg-[var(--accent-soft)] text-[var(--accent-ink)] flex items-center justify-center text-[10.5px] font-semibold">
                {initials}
              </span>
              <span className="hidden sm:inline max-w-[110px] truncate">{uname}</span>
            </button>
          </div>
        </header>

        <main
          key={location.pathname}
          className={
            location.pathname.startsWith("/jarvis")
              ? "jarvis-main flex-1 w-full min-w-0 p-0 pb-[58px] lg:pb-0 flex flex-col"
              : "page-enter flex-1 w-full max-w-[1220px] mx-auto px-4 pt-5 pb-[124px] md:px-9 md:pt-8 lg:pb-12"
          }
        >
          {children}
        </main>
      </div>

      {/* Desktop Floating Mini Timer (visible when timer active off /focus) */}
      {timerRunningOrPaused && location.pathname !== "/focus" && !zenOpen && (
        <div className="hidden lg:flex fixed bottom-5 right-5 z-45 items-center gap-3 rounded-[12px] bg-[var(--ink-band)] text-[var(--ink-band-text)] border border-white/10 px-3.5 py-2.5 shadow-xl">
          <button
            type="button"
            onClick={() => navigate("/focus")}
            className="flex items-center gap-2 text-left cursor-pointer"
          >
            <Timer className="w-4 h-4 text-[color-mix(in_srgb,var(--accent)_55%,#FFFFFF)]" />
            <div>
              <div className="text-[11px] text-[var(--ink-band-sub)] leading-none">
                {timer.isBreak ? "Break" : timer.subject}
              </div>
              <div className="font-mono-tabular text-[16px] font-semibold leading-tight mt-0.5">
                {timerDisplay}
              </div>
            </div>
          </button>
          <div className="flex items-center gap-1.5 pl-2 border-l border-white/15">
            <button
              type="button"
              onClick={togglePauseTimer}
              className="h-[27px] px-2.5 rounded-[7px] bg-white/12 hover:bg-white/20 text-[11.5px] font-medium cursor-pointer"
            >
              {timer.end ? "Pause" : "Resume"}
            </button>
            <button
              type="button"
              onClick={() => setZenOpen(true)}
              aria-label="Fullscreen focus mode"
              className="w-[27px] h-[27px] inline-flex items-center justify-center rounded-[7px] bg-white/12 hover:bg-white/20 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={stopTimer}
              aria-label="Reset timer"
              className="w-[27px] h-[27px] inline-flex items-center justify-center rounded-[7px] bg-white/12 hover:bg-red-500/40 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Floating Mini Timer for Mobile/Tablet (when focus session active off /focus) */}
      {timerRunningOrPaused && location.pathname !== "/focus" && !zenOpen && (
        <div className="lg:hidden fixed left-3 right-3 bottom-[68px] z-39 flex items-center justify-between gap-2 rounded-[10px] border border-[color-mix(in_srgb,var(--accent)_32%,transparent)] bg-[var(--surface)] px-3 py-2 shadow-md">
          <button
            type="button"
            onClick={() => navigate("/focus")}
            className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
          >
            <Timer className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <span className="text-[12.5px] font-medium truncate">
              {timer.isBreak ? "Break" : timer.subject}
            </span>
            <span className="font-mono-tabular text-[13px] font-semibold text-[var(--accent-ink)]">
              {timerDisplay}
            </span>
          </button>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button size="xs" variant="soft" onClick={togglePauseTimer}>
              {timer.end ? "Pause" : "Resume"}
            </Button>
            <Button size="xs" onClick={stopTimer}>
              Stop
            </Button>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        data-tour="mobile-nav"
        aria-label="Mobile Navigation"
        className={`lg:hidden fixed left-0 right-0 bottom-0 h-[calc(58px+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] border-t flex items-center justify-around px-1 z-38 ${
          isJarvisRoute ? "bg-[#060911] border-white/10" : "bg-[var(--surface)] border-[var(--border)]"
        }`}
      >
        {MOBILE_TABS.map((t) => {
          const IconComp = t.icon;
          return (
            <NavLink
              key={t.to}
              to={t.to}
              className={({ isActive }) =>
                `flex-1 h-full flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium ${
                  isActive ? "text-[var(--accent)] font-semibold" : "text-[var(--text-secondary)]"
                }`
              }
            >
              <IconComp className="w-4.5 h-4.5" />
              <span>{t.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Quick Scratchpad Drawer */}
      {scratchOpen && (
        <aside
          aria-label="Quick Scratchpad"
          className="fixed top-[68px] right-4 z-70 w-[min(360px,calc(100vw-24px))] rounded-[12px] border border-[var(--border)] bg-[var(--surface)] shadow-xl overflow-hidden"
        >
          <div className="px-3.5 py-2.5 border-b border-[var(--border)] bg-[var(--muted-bg)] flex items-center justify-between">
            <div className="flex items-center gap-2 text-[13px] font-semibold">
              <StickyNote className="w-4 h-4" />
              <span>Quick Scratchpad</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11.5px] text-[var(--text-secondary)]">Auto-saved</span>
              <button
                type="button"
                aria-label="Close scratchpad"
                onClick={() => setScratchOpen(false)}
                className="w-7 h-7 inline-flex items-center justify-center rounded-[6px] hover:bg-[var(--border)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <textarea
            value={data.scratchpad}
            onChange={(e) =>
              updateData((prev) => ({
                ...prev,
                scratchpad: e.target.value,
              }))
            }
            placeholder="Capture formulas, rough notes, or reminders..."
            className="w-full h-[220px] p-3.5 bg-[var(--surface)] text-[13.5px] leading-relaxed outline-none resize-none"
          />
        </aside>
      )}

      {/* Fullscreen Zen Focus Overlay */}
      {zenOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Fullscreen Focus Mode"
          className="fixed inset-0 z-90 bg-[var(--bg)] flex flex-col items-center justify-center gap-4 p-6 text-center"
        >
          <span className="px-2.5 py-1 rounded-[6px] bg-[var(--accent-soft)] text-[var(--accent-ink)] text-[12px] font-medium">
            Distraction-Free Focus
          </span>
          <div className="font-mono-tabular text-[clamp(56px,11vw,96px)] font-semibold tracking-tight leading-none">
            {timerRunningOrPaused ? timerDisplay : "25:00"}
          </div>
          <div className="text-[15px] text-[var(--text-secondary)]">
            {timerRunningOrPaused ? (timer.isBreak ? "Break interval" : timer.subject) : "25-minute Pomodoro ready"}
          </div>
          <div className="flex flex-wrap gap-2.5 justify-center mt-2">
            {!timerRunningOrPaused ? (
              <Button variant="primary" onClick={() => startTimer(allSubjects(data)[0], 25)}>
                <Play className="w-4 h-4" /> Start 25m Session
              </Button>
            ) : (
              <Button variant="primary" onClick={togglePauseTimer}>
                {timer.end ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {timer.end ? "Pause" : "Resume"}
              </Button>
            )}
            <Button
              onClick={() => {
                setMixerChannel("rain", rainActive ? 0 : 60);
                setRainActive(!rainActive);
              }}
            >
              <Volume2 className="w-4 h-4" /> {rainActive ? "Mute Rain" : "Ambient Rain"}
            </Button>
            <Button onClick={() => setZenOpen(false)}>
              <X className="w-4 h-4" /> Exit Fullscreen
            </Button>
          </div>
        </div>
      )}

      {/* Command Palette Modal */}
      <Modal
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        title="Command Palette"
        subtitle="Jump to any page, notebook, task, or quick action"
      >
        <input
          autoFocus
          value={cmdQuery}
          onChange={(e) => setCmdQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && cmdHits[0]) {
              setCmdOpen(false);
              cmdHits[0].run();
            }
          }}
          placeholder="Type a command, route, or notebook..."
          className={inputClass}
        />
        <div className="mt-3 max-h-[320px] overflow-y-auto flex flex-col gap-1">
          {cmdHits.length ? (
            cmdHits.map((c, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setCmdOpen(false);
                  c.run();
                }}
                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-[8px] text-[13px] hover:bg-[var(--muted-bg)] text-left cursor-pointer"
              >
                <span>{c.label}</span>
                <span className="text-[11px] px-2 py-0.5 rounded-[6px] bg-[var(--muted-bg)] border border-[var(--border)] text-[var(--text-secondary)]">
                  {c.meta}
                </span>
              </button>
            ))
          ) : (
            <div className="p-3 text-[13px] text-[var(--text-secondary)]">No matching commands found.</div>
          )}
        </div>
      </Modal>

      {/* Add / Edit Task Modal */}
      <Modal
        open={taskModalOpen}
        onClose={closeTaskModal}
        title={editingTask ? "Edit Task" : "New Study Task"}
      >
        <form onSubmit={handleSaveTask} className="flex flex-col gap-3">
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Subject</label>
            <input
              value={tSubj}
              onChange={(e) => setTSubj(e.target.value)}
              placeholder="e.g. Operating Systems"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Task Title</label>
            <input
              value={tTitle}
              onChange={(e) => setTTitle(e.target.value)}
              placeholder="e.g. Complete Virtual Memory worksheet"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Due Date</label>
              <input type="date" value={tDue} onChange={(e) => setTDue(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Estimated Hours</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={tHours}
                onChange={(e) => setTHours(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
              Difficulty (1–5): {tDiff}
            </label>
            <input
              type="range"
              min="1"
              max="5"
              value={tDiff}
              onChange={(e) => setTDiff(e.target.value)}
              className="w-full accent-[var(--accent)]"
            />
          </div>
          <div className="flex justify-end gap-2 mt-2">
            <Button type="button" onClick={closeTaskModal}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingTask ? "Save Changes" : "Add Task"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Exam Modal */}
      <Modal open={examModalOpen} onClose={() => setExamModalOpen(false)} title="Add Exam Countdown">
        <form onSubmit={handleSaveExam} className="flex flex-col gap-3">
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Subject</label>
            <input
              value={exSubj}
              onChange={(e) => setExSubj(e.target.value)}
              placeholder="e.g. DBMS"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Assessment Name</label>
            <input
              value={exTitle}
              onChange={(e) => setExTitle(e.target.value)}
              placeholder="e.g. Midterm Examination"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Date & Time</label>
            <input
              type="datetime-local"
              value={exDate}
              onChange={(e) => setExDate(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2 mt-2">
            <Button type="button" onClick={() => setExamModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Add Exam
            </Button>
          </div>
        </form>
      </Modal>

      {/* Toast Stack */}
      <div className="fixed right-4 bottom-20 lg:bottom-5 flex flex-col gap-2 z-95 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto max-w-[340px] rounded-[8px] border border-[var(--border)] border-l-[3px] border-l-[var(--accent)] bg-[var(--surface)] px-3.5 py-2.5 text-[13px] font-medium shadow-md"
          >
            {t.text}
          </div>
        ))}
      </div>

      <WelcomeModal />
      <SpotlightTour />
      <FloatingJarvisWidget />
      <AstrivoGuideWidget />
    </div>
  );
};
