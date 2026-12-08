import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Compass, X } from "lucide-react";
import { useGuide } from "../../context/GuideContext";
import { Button } from "../common/UI";

interface SpotlightRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

function isElementActuallyVisible(el: Element): boolean {
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  if (rect.right <= 2 || rect.left >= window.innerWidth - 2) return false;
  const style = window.getComputedStyle(el);
  if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) {
    return false;
  }
  return true;
}

function resolveFirstVisibleElement(selectors: string[]): HTMLElement | null {
  for (const sel of selectors) {
    try {
      const candidates = document.querySelectorAll(sel);
      for (const el of candidates) {
        if (el instanceof HTMLElement && isElementActuallyVisible(el)) {
          return el;
        }
      }
    } catch {
      // Ignore malformed selector gracefully
    }
  }
  return null;
}

export const SpotlightTour: React.FC = () => {
  const {
    tourActive,
    currentStep,
    stepIndex,
    totalSteps,
    nextStep,
    prevStep,
    skipTour,
    finishTour,
    customSpotlight,
    clearCustomSpotlight,
  } = useGuide();

  const location = useLocation();
  const maskId = useId().replace(/:/g, "");
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const scrolledKeyRef = useRef<string>("");

  const activeSpec = useMemo(() => {
    if (tourActive && currentStep) {
      return {
        key: `tour:${currentStep.id}:${stepIndex}`,
        mode: "tour" as const,
        route: currentStep.route,
        selectors: currentStep.selectors,
        eyebrow: `${currentStep.eyebrow} · Step ${stepIndex + 1} of ${totalSteps}`,
        title: currentStep.title,
        description: currentStep.description,
        bullets: currentStep.bullets,
        preferredPlacement: currentStep.preferredPlacement || "bottom",
      };
    }
    if (customSpotlight) {
      return {
        key: `custom:${customSpotlight.selector}:${customSpotlight.title}`,
        mode: "custom" as const,
        route: customSpotlight.route || location.pathname,
        selectors: [customSpotlight.selector],
        eyebrow: customSpotlight.eyebrow,
        title: customSpotlight.title,
        description: customSpotlight.description,
        bullets: [] as string[],
        preferredPlacement: "bottom" as const,
      };
    }
    return null;
  }, [currentStep, customSpotlight, location.pathname, stepIndex, totalSteps, tourActive]);

  const [targetEl, setTargetEl] = useState<HTMLElement | null>(null);
  const [targetRect, setTargetRect] = useState<SpotlightRect | null>(null);
  const [searching, setSearching] = useState(false);
  const [tooltipPos, setTooltipPos] = useState<{ top: number; left: number; width: number }>({
    top: 80,
    left: 20,
    width: 380,
  });

  const handleDismiss = useCallback(() => {
    if (activeSpec?.mode === "tour") {
      skipTour();
    } else {
      clearCustomSpotlight();
    }
  }, [activeSpec?.mode, clearCustomSpotlight, skipTour]);

  // Discover target element once route matches (handles React.lazy mounts)
  useEffect(() => {
    if (!activeSpec) {
      setTargetEl(null);
      setTargetRect(null);
      setSearching(false);
      scrolledKeyRef.current = "";
      return;
    }

    if (activeSpec.route && location.pathname !== activeSpec.route) {
      setSearching(true);
      return;
    }

    let cancelled = false;
    setSearching(true);

    const tryFind = (): boolean => {
      if (cancelled) return true;
      const found = resolveFirstVisibleElement(activeSpec.selectors);
      if (found) {
        setTargetEl(found);
        setSearching(false);
        return true;
      }
      return false;
    };

    if (!tryFind()) {
      const observer = new MutationObserver(() => {
        if (tryFind()) observer.disconnect();
      });
      observer.observe(document.body, { childList: true, subtree: true });

      const poll = window.setInterval(() => {
        if (tryFind()) {
          window.clearInterval(poll);
          observer.disconnect();
        }
      }, 120);

      const timeout = window.setTimeout(() => {
        if (!cancelled) {
          observer.disconnect();
          window.clearInterval(poll);
          const lastTry = resolveFirstVisibleElement(activeSpec.selectors);
          setTargetEl(lastTry);
          setSearching(false);
        }
      }, 2200);

      return () => {
        cancelled = true;
        observer.disconnect();
        window.clearInterval(poll);
        window.clearTimeout(timeout);
      };
    }

    return () => {
      cancelled = true;
    };
  }, [activeSpec, location.pathname]);

  // Scroll target element into view cleanly once per active step key
  useEffect(() => {
    if (!activeSpec || !targetEl) return;
    if (scrolledKeyRef.current === activeSpec.key) return;
    scrolledKeyRef.current = activeSpec.key;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rawRect = targetEl.getBoundingClientRect();
    const blockMode: ScrollLogicalPosition = rawRect.height > window.innerHeight * 0.62 ? "start" : "center";

    try {
      targetEl.scrollIntoView({
        behavior: reduced ? "auto" : "smooth",
        block: blockMode,
        inline: "nearest",
      });
    } catch {
      targetEl.scrollIntoView();
    }
  }, [activeSpec, targetEl]);

  // Track target bounding box continuously across scroll, resize, and DOM layout changes
  useEffect(() => {
    if (!activeSpec || !targetEl) {
      setTargetRect(null);
      return;
    }

    let rafId = 0;
    const updateRect = () => {
      if (!document.body.contains(targetEl) || !isElementActuallyVisible(targetEl)) {
        setTargetRect(null);
        return;
      }
      const r = targetEl.getBoundingClientRect();
      const pad = 8;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const left = Math.max(4, r.left - pad);
      const top = Math.max(4, r.top - pad);
      const right = Math.min(vw - 4, r.right + pad);
      const bottom = Math.min(vh - 4, r.bottom + pad);
      setTargetRect({
        left,
        top,
        width: Math.max(24, right - left),
        height: Math.max(24, bottom - top),
      });
    };

    const scheduleUpdate = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(updateRect);
    };

    updateRect();
    const settleTimer = window.setTimeout(updateRect, 320);

    const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(scheduleUpdate) : null;
    resizeObserver?.observe(targetEl);
    window.addEventListener("resize", scheduleUpdate);
    window.addEventListener("scroll", scheduleUpdate, true);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
      resizeObserver?.disconnect();
      window.removeEventListener("resize", scheduleUpdate);
      window.removeEventListener("scroll", scheduleUpdate, true);
    };
  }, [activeSpec, targetEl]);

  // Intelligently position tooltip inside viewport around spotlight rect
  useLayoutEffect(() => {
    if (!activeSpec) return;

    const recomputePos = () => {
      const vw = window.visualViewport?.width || window.innerWidth;
      const vh = window.visualViewport?.height || window.innerHeight;
      const edgePad = vw < 640 ? 12 : 18;
      const bottomEdgeReserve = vw < 1024 ? 72 : edgePad;
      const gap = 14;
      const width = Math.min(400, vw - edgePad * 2);
      const measuredH = tooltipRef.current?.offsetHeight || 270;
      const height = Math.min(measuredH, vh - edgePad - bottomEdgeReserve);

      if (!targetRect) {
        setTooltipPos({
          width,
          left: Math.max(edgePad, Math.round((vw - width) / 2)),
          top: Math.max(edgePad, Math.round((vh - height) / 2)),
        });
        return;
      }

      const spaceBottom = vh - (targetRect.top + targetRect.height) - bottomEdgeReserve;
      const spaceTop = targetRect.top - edgePad;
      const spaceRight = vw - (targetRect.left + targetRect.width) - edgePad;
      const spaceLeft = targetRect.left - edgePad;

      const order: Array<"bottom" | "top" | "right" | "left"> = [
        activeSpec.preferredPlacement,
        "bottom",
        "top",
        "right",
        "left",
      ].filter((v, idx, arr) => arr.indexOf(v) === idx) as Array<"bottom" | "top" | "right" | "left">;

      const clampX = (raw: number) => Math.max(edgePad, Math.min(vw - width - edgePad, raw));
      const clampY = (raw: number) => Math.max(edgePad, Math.min(vh - height - bottomEdgeReserve, raw));

      let placed = false;
      let nextTop = edgePad;
      let nextLeft = edgePad;

      for (const side of order) {
        if (side === "bottom" && spaceBottom >= height + gap) {
          nextTop = targetRect.top + targetRect.height + gap;
          nextLeft = clampX(targetRect.left + targetRect.width / 2 - width / 2);
          placed = true;
          break;
        }
        if (side === "top" && spaceTop >= height + gap) {
          nextTop = targetRect.top - height - gap;
          nextLeft = clampX(targetRect.left + targetRect.width / 2 - width / 2);
          placed = true;
          break;
        }
        if (side === "right" && vw >= 768 && spaceRight >= width + gap) {
          nextLeft = targetRect.left + targetRect.width + gap;
          nextTop = clampY(targetRect.top + targetRect.height / 2 - height / 2);
          placed = true;
          break;
        }
        if (side === "left" && vw >= 768 && spaceLeft >= width + gap) {
          nextLeft = targetRect.left - width - gap;
          nextTop = clampY(targetRect.top + targetRect.height / 2 - height / 2);
          placed = true;
          break;
        }
      }

      if (!placed) {
        // Large section spotlight fallback: pin gracefully to bottom or top with plenty of margin
        nextLeft = clampX(targetRect.left + targetRect.width / 2 - width / 2);
        if (spaceBottom >= spaceTop) {
          nextTop = clampY(vh - height - edgePad);
        } else {
          nextTop = edgePad;
        }
      }

      setTooltipPos({
        width,
        left: Math.round(nextLeft),
        top: Math.round(nextTop),
      });
    };

    recomputePos();
    const raf = window.requestAnimationFrame(recomputePos);
    return () => window.cancelAnimationFrame(raf);
  }, [activeSpec, targetRect]);

  // Move keyboard focus safely into tooltip when active step changes
  useEffect(() => {
    if (!activeSpec) return;
    const t = window.setTimeout(() => {
      tooltipRef.current?.focus({ preventScroll: true });
    }, 45);
    return () => window.clearTimeout(t);
  }, [activeSpec?.key]);

  // Global keyboard shortcuts while Spotlight is active (Escape / ArrowLeft / ArrowRight)
  useEffect(() => {
    if (!activeSpec) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        handleDismiss();
        return;
      }
      if (activeSpec.mode !== "tour") return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        nextStep();
      } else if (e.key === "ArrowLeft" && stepIndex > 0) {
        e.preventDefault();
        prevStep();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [activeSpec, handleDismiss, nextStep, prevStep, stepIndex]);

  if (!activeSpec) return null;

  const isLastStep = activeSpec.mode === "tour" && stepIndex >= totalSteps - 1;
  const pct = activeSpec.mode === "tour" ? Math.round(((stepIndex + 1) / totalSteps) * 100) : 100;

  return (
    <div className="fixed inset-0 z-80 pointer-events-none">
      {/* SVG Backdrop Mask with crisp rounded spotlight cutout */}
      <svg
        className="fixed inset-0 w-full h-full pointer-events-auto"
        aria-hidden="true"
      >
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            {targetRect && (
              <rect
                x={targetRect.left}
                y={targetRect.top}
                width={targetRect.width}
                height={targetRect.height}
                rx="14"
                ry="14"
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="rgba(18, 25, 20, 0.56)"
          mask={`url(#${maskId})`}
        />
      </svg>

      {/* Highlighted Focus Frame */}
      {targetRect && (
        <div
          aria-hidden="true"
          style={{
            left: `${targetRect.left}px`,
            top: `${targetRect.top}px`,
            width: `${targetRect.width}px`,
            height: `${targetRect.height}px`,
          }}
          className="fixed rounded-[14px] border-2 border-[#8BC4A2] shadow-[0_0_0_4px_rgba(46,90,68,0.22),0_12px_32px_rgba(18,25,20,0.25)] transition-all duration-200 pointer-events-none"
        />
      )}

      {/* Intelligent Floating Tooltip Card */}
      <div
        ref={tooltipRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        aria-labelledby="astrivo-tour-title"
        aria-describedby="astrivo-tour-desc"
        style={{
          top: `${tooltipPos.top}px`,
          left: `${tooltipPos.left}px`,
          width: `${tooltipPos.width}px`,
        }}
        className="fixed z-82 pointer-events-auto rounded-[14px] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] shadow-[0_22px_54px_rgba(18,24,20,0.26)] outline-none overflow-hidden transition-[top,left] duration-200 max-h-[calc(100dvh-24px)] flex flex-col"
      >
        {/* Top Progress Bar */}
        {activeSpec.mode === "tour" && (
          <div
            role="progressbar"
            aria-label="Tour progress"
            aria-valuemin={1}
            aria-valuemax={totalSteps}
            aria-valuenow={stepIndex + 1}
            className="h-1 w-full bg-[var(--muted-bg)]"
          >
            <div
              className="h-full bg-[var(--accent)] transition-all duration-200"
              style={{ width: `${pct}%` }}
            />
          </div>
        )}

        <div className="p-4 sm:p-5 overflow-y-auto">
          <div className="flex items-start justify-between gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[var(--accent)]">
              <Compass className="w-3.5 h-3.5 shrink-0" />
              {activeSpec.eyebrow}
            </span>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label={activeSpec.mode === "tour" ? "Exit guided tour" : "Close highlight"}
              className="w-7 h-7 -mt-1 -mr-1 inline-flex items-center justify-center rounded-[7px] text-[var(--text-secondary)] hover:bg-[var(--muted-bg)] hover:text-[var(--text)] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <h3
            id="astrivo-tour-title"
            className="font-editorial text-[24px] font-normal leading-[1.12] text-[var(--text)]"
          >
            {activeSpec.title}
          </h3>

          <div id="astrivo-tour-desc" className="mt-2 space-y-2.5">
            <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
              {activeSpec.description}
            </p>

            {activeSpec.bullets.length > 0 && (
              <ul className="space-y-1.5 pt-1">
                {activeSpec.bullets.map((b, i) => (
                  <li key={i} className="flex items-start gap-2 text-[12.5px] leading-snug text-[var(--text)]">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}

            {!searching && !targetRect && (
              <div className="rounded-[8px] border border-[var(--border)] bg-[var(--muted-bg)] px-2.5 py-2 text-[11.5px] text-[var(--text-secondary)]">
                Target panel is collapsed or off-screen in this view—you can still continue through the tour.
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="mt-4 pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
            {activeSpec.mode === "tour" ? (
              <>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    disabled={stepIndex === 0}
                    onClick={prevStep}
                    aria-label="Previous step"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back
                  </Button>
                  <button
                    type="button"
                    onClick={skipTour}
                    className="h-[31px] px-2.5 rounded-[8px] text-[12px] font-medium text-[var(--text-secondary)] hover:bg-[var(--muted-bg)] hover:text-[var(--text)] cursor-pointer"
                  >
                    Skip
                  </button>
                </div>

                {isLastStep ? (
                  <Button size="sm" variant="primary" onClick={finishTour}>
                    <Check className="w-3.5 h-3.5" /> Finish
                  </Button>
                ) : (
                  <Button size="sm" variant="primary" onClick={nextStep}>
                    Next <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                )}
              </>
            ) : (
              <div className="w-full flex items-center justify-end">
                <Button size="sm" variant="primary" onClick={clearCustomSpotlight}>
                  Got it
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
