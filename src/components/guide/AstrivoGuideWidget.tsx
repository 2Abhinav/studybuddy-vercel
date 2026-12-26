import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Compass,
  Crosshair,
  HelpCircle,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { useGuide } from "../../context/GuideContext";
import { useStudy } from "../../context/StudyContext";
import { GUIDE_FAQS, PAGE_GUIDES, TOUR_STEPS, resolvePageGuide } from "../../data/guideData";
import { Badge, Button } from "../common/UI";

export const AstrivoGuideWidget: React.FC = () => {
  const {
    data,
    authUser,
    timer,
    zenOpen,
  } = useStudy();
  const {
    welcomeOpen,
    openWelcome,
    tourActive,
    customSpotlight,
    startTour,
    restartTour,
    helpOpen,
    setHelpOpen,
    helpView,
    setHelpView,
    triggerSpotlight,
  } = useGuide();

  const location = useLocation();
  const navigate = useNavigate();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const [openFaqId, setOpenFaqId] = useState<string | null>(GUIDE_FAQS[0].id);

  const pageGuide = useMemo(() => resolvePageGuide(location.pathname), [location.pathname]);
  const timerRunningOrPaused = Boolean(timer.end || timer.pausedLeft);
  const desktopMiniTimerVisible = timerRunningOrPaused && location.pathname !== "/focus" && !zenOpen;

  // Close panel cleanly on Escape or outside click
  useEffect(() => {
    if (!helpOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setHelpOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (
        target &&
        panelRef.current &&
        !panelRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        setHelpOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onMouseDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, [helpOpen, setHelpOpen]);

  // Hide launcher during fullscreen Zen focus mode, JARVIS cosmic HUD, Welcome modal, or active Spotlight walkthrough
  if (zenOpen || welcomeOpen || tourActive || customSpotlight || location.pathname.startsWith("/jarvis")) return null;

  const hasResumeStep = !data.guide.tourCompleted && (data.guide.lastStep || 0) > 0;
  const resumeStepNumber = Math.min(TOUR_STEPS.length, (data.guide.lastStep || 0) + 1);

  // Compute safe non-overlapping bottom-right coordinates across mobile + tablet (< lg bottom nav) + desktop + active mini-timer
  const hideMobilePill = location.pathname.startsWith("/nova") || location.pathname.startsWith("/focus");
  const launcherPositionClass = `${
    timerRunningOrPaused ? "bottom-[126px]" : "bottom-[76px]"
  } ${desktopMiniTimerVisible ? "lg:bottom-[80px]" : "lg:bottom-5"} right-3 lg:right-5`;

  const panelPositionClass = `${
    timerRunningOrPaused ? "bottom-[176px]" : "bottom-[124px]"
  } ${desktopMiniTimerVisible ? "lg:bottom-[132px]" : "lg:bottom-[68px]"} left-3 right-3 sm:left-auto sm:right-5 sm:w-[392px]`;

  return (
    <>
      {/* Help Panel Popover */}
      {helpOpen && (
        <aside
          ref={panelRef}
          role="dialog"
          aria-modal="false"
          aria-label="Astrivo Guide & Help Center"
          className={`fixed ${panelPositionClass} z-55 max-h-[min(70dvh,560px)] rounded-[15px] border border-[var(--border-strong)] bg-[var(--surface)] shadow-[0_20px_54px_rgba(20,27,22,0.20)] flex flex-col overflow-hidden`}
        >
          {/* Header */}
          <div className="bg-[var(--ink-band)] text-[var(--ink-band-text)] px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              {helpView !== "menu" ? (
                <button
                  type="button"
                  onClick={() => setHelpView("menu")}
                  aria-label="Back to Astrivo Guide menu"
                  className="w-7 h-7 inline-flex items-center justify-center rounded-[7px] bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              ) : (
                <span className="w-7 h-7 inline-flex items-center justify-center rounded-[7px] bg-white/12 text-[#8BC4A2] shrink-0">
                  <Compass className="w-4 h-4" />
                </span>
              )}
              <div className="min-w-0">
                <div className="font-editorial text-[20px] leading-none text-white truncate">
                  {helpView === "menu"
                    ? "Astrivo Guide"
                    : helpView === "page"
                      ? pageGuide.title
                      : helpView === "guides"
                        ? "Feature Guides"
                        : "Frequently Asked Questions"}
                </div>
                <div className="text-[11px] text-[var(--ink-band-sub)] mt-0.5 truncate">
                  {helpView === "menu"
                    ? "Tours, page guidance & workspace docs"
                    : helpView === "page"
                      ? pageGuide.eyebrow
                      : helpView === "guides"
                        ? "Jump to and highlight any core module"
                        : "Verified workspace answers"}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              aria-label="Close Astrivo Guide"
              className="w-7 h-7 inline-flex items-center justify-center rounded-[7px] text-[var(--ink-band-sub)] hover:bg-white/10 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="p-3.5 overflow-y-auto flex-1 space-y-3">
            {helpView === "menu" && (
              <>
                {/* Tour Launch Controls */}
                <div className="rounded-[11px] border border-[var(--border)] bg-[var(--muted-bg)]/60 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono-tabular uppercase tracking-wider text-[var(--text-secondary)]">
                      Guided Walkthrough
                    </span>
                    <Badge tone={data.guide.tourCompleted ? "accent" : "neutral"}>
                      {data.guide.tourCompleted
                        ? "Completed"
                        : hasResumeStep
                          ? `Step ${resumeStepNumber}/${TOUR_STEPS.length}`
                          : `${TOUR_STEPS.length} steps`}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => startTour(hasResumeStep ? data.guide.lastStep : 0)}
                      className="w-full"
                    >
                      <Play className="w-3.5 h-3.5" />
                      {hasResumeStep ? `Continue (Step ${resumeStepNumber})` : "Start full website tour"}
                    </Button>
                    <Button size="sm" onClick={restartTour} className="w-full">
                      <RotateCcw className="w-3.5 h-3.5" /> Restart the tour
                    </Button>
                  </div>
                </div>

                {/* Contextual & Knowledge Navigation */}
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => setHelpView("page")}
                    className="w-full flex items-center justify-between gap-2.5 p-3 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)] text-left cursor-pointer transition"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-[8px] bg-[var(--accent-soft)] text-[var(--accent-ink)] inline-flex items-center justify-center shrink-0">
                        <Sparkles className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[var(--text)]">Explain this page</div>
                        <div className="text-[11.5px] text-[var(--text-secondary)] truncate">
                          Contextual guide for {pageGuide.title}
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setHelpView("guides")}
                    className="w-full flex items-center justify-between gap-2.5 p-3 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)] text-left cursor-pointer transition"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-[8px] bg-[var(--muted-bg)] text-[var(--text)] inline-flex items-center justify-center shrink-0">
                        <BookOpen className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[var(--text)]">Feature guides</div>
                        <div className="text-[11.5px] text-[var(--text-secondary)] truncate">
                          Walkthroughs for {PAGE_GUIDES.length} Astrivo workspace tools
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setHelpView("faq")}
                    className="w-full flex items-center justify-between gap-2.5 p-3 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)] text-left cursor-pointer transition"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-[8px] bg-[var(--muted-bg)] text-[var(--text)] inline-flex items-center justify-center shrink-0">
                        <HelpCircle className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[var(--text)]">Frequently asked questions</div>
                        <div className="text-[11.5px] text-[var(--text-secondary)] truncate">
                          Sync, AI providers, VTU grading & exports
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                  </button>
                </div>

                {/* Footer Status */}
                <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
                  <span>
                    {authUser ? "Synced to SQLite account" : "Saved in browser storage"}
                  </span>
                  <button
                    type="button"
                    onClick={openWelcome}
                    className="text-[var(--accent)] font-medium hover:underline cursor-pointer"
                  >
                    Open welcome dialog
                  </button>
                </div>
              </>
            )}

            {helpView === "page" && (
              <div className="space-y-3">
                <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  {pageGuide.summary}
                </p>

                <div className="space-y-2">
                  {pageGuide.highlights.map((h) => (
                    <div
                      key={h.label}
                      className="rounded-[10px] border border-[var(--border)] bg-[var(--muted-bg)]/50 p-2.5"
                    >
                      <div className="text-[12.5px] font-semibold text-[var(--text)]">{h.label}</div>
                      <p className="text-[12px] text-[var(--text-secondary)] leading-snug mt-0.5">{h.detail}</p>
                    </div>
                  ))}
                </div>

                <div className="rounded-[10px] border border-[color-mix(in_srgb,var(--accent)_24%,transparent)] bg-[var(--accent-soft)] px-3 py-2.5 text-[12px] text-[var(--accent-ink)]">
                  <span className="font-semibold">Tip:</span> {pageGuide.tip}
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() =>
                      triggerSpotlight({
                        route: location.pathname,
                        selector: pageGuide.targetSelector,
                        title: pageGuide.title,
                        eyebrow: pageGuide.eyebrow,
                        description: pageGuide.summary,
                      })
                    }
                    className="flex-1"
                  >
                    <Crosshair className="w-3.5 h-3.5" /> Highlight on screen
                  </Button>
                  <Button size="sm" onClick={restartTour}>
                    Full tour <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            )}

            {helpView === "guides" && (
              <div className="space-y-2">
                {PAGE_GUIDES.map((g) => {
                  const isCurrent = location.pathname === g.routePrefix;
                  return (
                    <div
                      key={g.routePrefix}
                      className={`rounded-[10px] border p-2.5 transition ${
                        isCurrent
                          ? "border-[var(--accent)] bg-[var(--accent-soft)]/50"
                          : "border-[var(--border)] bg-[var(--surface)]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[13px] font-semibold text-[var(--text)]">{g.title}</span>
                            {isCurrent && <Badge tone="accent">Here</Badge>}
                          </div>
                          <p className="text-[12px] text-[var(--text-secondary)] leading-snug mt-0.5 line-clamp-2">
                            {g.summary}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <Button
                          size="xs"
                          onClick={() => {
                            setHelpOpen(false);
                            navigate(g.routePrefix);
                          }}
                        >
                          Open page
                        </Button>
                        <Button
                          size="xs"
                          variant="soft"
                          onClick={() =>
                            triggerSpotlight({
                              route: g.routePrefix,
                              selector: g.targetSelector,
                              title: g.title,
                              eyebrow: g.eyebrow,
                              description: g.summary,
                            })
                          }
                        >
                          <Crosshair className="w-3 h-3" /> Highlight
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {helpView === "faq" && (
              <div className="space-y-2">
                {GUIDE_FAQS.map((item) => {
                  const open = openFaqId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] overflow-hidden"
                    >
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() => setOpenFaqId(open ? null : item.id)}
                        className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left text-[12.5px] font-semibold text-[var(--text)] hover:bg-[var(--muted-bg)]/60 cursor-pointer"
                      >
                        <span>{item.question}</span>
                        <ChevronDown
                          className={`w-4 h-4 text-[var(--text-secondary)] shrink-0 transition-transform ${
                            open ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {open && (
                        <div className="px-3 pb-3 text-[12px] leading-relaxed text-[var(--text-secondary)] border-t border-[var(--border)] pt-2">
                          {item.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      )}

      {/* Persistent Floating Bottom-Right Astrivo Guide Launcher */}
      <button
        ref={triggerRef}
        type="button"
        data-tour="astrivo-guide-launcher"
        aria-label={helpOpen ? "Close Astrivo Guide" : "Open Astrivo Guide"}
        aria-expanded={helpOpen}
        onClick={() => {
          if (!helpOpen) setHelpView("menu");
          setHelpOpen((o) => !o);
        }}
        className={`fixed ${launcherPositionClass} z-56 ${
          hideMobilePill ? "hidden lg:inline-flex" : "inline-flex"
        } items-center gap-1.5 sm:gap-2 h-[38px] sm:h-[40px] px-3 sm:px-3.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[var(--text)] shadow-[0_8px_24px_rgba(24,33,27,0.16)] transition-all duration-150 active:scale-[0.97] cursor-pointer`}
      >
        <span className="w-6 h-6 rounded-full bg-[var(--ink-band)] text-[color-mix(in_srgb,var(--accent)_55%,#FFFFFF)] inline-flex items-center justify-center shrink-0">
          <Compass className="w-3.5 h-3.5" />
        </span>
        <span className="text-[12.5px] font-semibold tracking-[-0.01em] whitespace-nowrap sm:hidden">
          Guide
        </span>
        <span className="hidden sm:inline text-[12.5px] font-semibold tracking-[-0.01em] whitespace-nowrap">
          Astrivo Guide
        </span>
      </button>
    </>
  );
};
