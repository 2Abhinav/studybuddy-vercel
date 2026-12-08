import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useStudy } from "./StudyContext";
import { TOUR_STEPS, type TourStepDef } from "../data/guideData";

export type HelpViewMode = "menu" | "page" | "guides" | "faq";

export interface CustomSpotlightDef {
  route?: string;
  selector: string;
  title: string;
  eyebrow: string;
  description: string;
}

interface GuideContextValue {
  welcomeOpen: boolean;
  openWelcome: () => void;
  dismissWelcome: (mode: "explore" | "never") => void;
  tourActive: boolean;
  stepIndex: number;
  totalSteps: number;
  currentStep: TourStepDef | null;
  startTour: (startAt?: number) => void;
  restartTour: () => void;
  nextStep: () => void;
  prevStep: () => void;
  skipTour: () => void;
  finishTour: () => void;
  helpOpen: boolean;
  setHelpOpen: React.Dispatch<React.SetStateAction<boolean>>;
  helpView: HelpViewMode;
  setHelpView: React.Dispatch<React.SetStateAction<HelpViewMode>>;
  openPageGuide: () => void;
  customSpotlight: CustomSpotlightDef | null;
  triggerSpotlight: (spec: CustomSpotlightDef) => void;
  clearCustomSpotlight: () => void;
  markSplashComplete: () => void;
  resetSplashGate: () => void;
}

const GuideContext = createContext<GuideContextValue | null>(null);

export const GuideProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { data, updateData, authLoading, authUser, toast } = useStudy();
  const navigate = useNavigate();
  const location = useLocation();

  const [splashDone, setSplashDone] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [tourActive, setTourActive] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpView, setHelpView] = useState<HelpViewMode>("menu");
  const [customSpotlight, setCustomSpotlight] = useState<CustomSpotlightDef | null>(null);

  const evaluatedKeyRef = useRef<string>("");

  const persistGuide = useCallback(
    (patch: Partial<typeof data.guide>) => {
      updateData(
        (prev) => ({
          ...prev,
          guide: {
            ...prev.guide,
            ...patch,
            updatedAt: new Date().toISOString(),
          },
        }),
        true,
        true
      );
    },
    [updateData]
  );

  // Trigger welcome modal once splash finishes & auth state is settled
  useEffect(() => {
    if (authLoading || !splashDone) return;
    const identityKey = authUser?.id || "guest";
    if (evaluatedKeyRef.current === identityKey) return;
    evaluatedKeyRef.current = identityKey;

    const g = data.guide;
    if (!g.welcomeDismissed && !g.dontShowAgain && !g.tourCompleted) {
      setWelcomeOpen(true);
    }
  }, [authLoading, authUser?.id, data.guide, splashDone]);

  // If remote study state resolves with welcomeDismissed/dontShowAgain/tourCompleted, close automatically
  useEffect(() => {
    if (data.guide.welcomeDismissed || data.guide.dontShowAgain || data.guide.tourCompleted) {
      setWelcomeOpen(false);
    }
  }, [data.guide.dontShowAgain, data.guide.tourCompleted, data.guide.welcomeDismissed]);

  const markSplashComplete = useCallback(() => {
    setSplashDone(true);
  }, []);

  const resetSplashGate = useCallback(() => {
    setSplashDone(false);
  }, []);

  const openWelcome = useCallback(() => {
    setHelpOpen(false);
    setTourActive(false);
    setCustomSpotlight(null);
    setWelcomeOpen(true);
  }, []);

  const dismissWelcome = useCallback(
    (mode: "explore" | "never") => {
      setWelcomeOpen(false);
      persistGuide({
        welcomeDismissed: true,
        ...(mode === "never" ? { dontShowAgain: true } : {}),
      });
    },
    [persistGuide]
  );

  const navigateIfNeeded = useCallback(
    (targetRoute: string) => {
      if (location.pathname !== targetRoute) {
        navigate(targetRoute);
      }
    },
    [location.pathname, navigate]
  );

  const startTour = useCallback(
    (startAt = 0) => {
      const clamped = Math.max(0, Math.min(TOUR_STEPS.length - 1, startAt));
      setWelcomeOpen(false);
      setHelpOpen(false);
      setCustomSpotlight(null);
      setStepIndex(clamped);
      setTourActive(true);
      persistGuide({
        welcomeDismissed: true,
        lastStep: clamped,
      });
      navigateIfNeeded(TOUR_STEPS[clamped].route);
    },
    [navigateIfNeeded, persistGuide]
  );

  const restartTour = useCallback(() => {
    startTour(0);
  }, [startTour]);

  const finishTour = useCallback(() => {
    setTourActive(false);
    setCustomSpotlight(null);
    persistGuide({
      welcomeDismissed: true,
      tourCompleted: true,
      lastStep: 0,
    });
    toast("Astrivo guided tour completed.");
  }, [persistGuide, toast]);

  const skipTour = useCallback(() => {
    setTourActive(false);
    persistGuide({
      welcomeDismissed: true,
      lastStep: stepIndex,
    });
    toast("Tour closed. Reopen anytime from Astrivo Guide.");
  }, [persistGuide, stepIndex, toast]);

  const nextStep = useCallback(() => {
    if (stepIndex >= TOUR_STEPS.length - 1) {
      finishTour();
      return;
    }
    const nextIdx = stepIndex + 1;
    setStepIndex(nextIdx);
    persistGuide({
      welcomeDismissed: true,
      lastStep: nextIdx,
    });
    navigateIfNeeded(TOUR_STEPS[nextIdx].route);
  }, [finishTour, navigateIfNeeded, persistGuide, stepIndex]);

  const prevStep = useCallback(() => {
    if (stepIndex <= 0) return;
    const prevIdx = stepIndex - 1;
    setStepIndex(prevIdx);
    persistGuide({ lastStep: prevIdx });
    navigateIfNeeded(TOUR_STEPS[prevIdx].route);
  }, [navigateIfNeeded, persistGuide, stepIndex]);

  const openPageGuide = useCallback(() => {
    setHelpView("page");
    setHelpOpen(true);
  }, []);

  const triggerSpotlight = useCallback(
    (spec: CustomSpotlightDef) => {
      setHelpOpen(false);
      setWelcomeOpen(false);
      setTourActive(false);
      setCustomSpotlight(spec);
      if (spec.route && location.pathname !== spec.route) {
        navigate(spec.route);
      }
    },
    [location.pathname, navigate]
  );

  const clearCustomSpotlight = useCallback(() => {
    setCustomSpotlight(null);
  }, []);

  const currentStep = tourActive ? TOUR_STEPS[stepIndex] || null : null;

  return (
    <GuideContext.Provider
      value={{
        welcomeOpen,
        openWelcome,
        dismissWelcome,
        tourActive,
        stepIndex,
        totalSteps: TOUR_STEPS.length,
        currentStep,
        startTour,
        restartTour,
        nextStep,
        prevStep,
        skipTour,
        finishTour,
        helpOpen,
        setHelpOpen,
        helpView,
        setHelpView,
        openPageGuide,
        customSpotlight,
        triggerSpotlight,
        clearCustomSpotlight,
        markSplashComplete,
        resetSplashGate,
      }}
    >
      {children}
    </GuideContext.Provider>
  );
};

export function useGuide(): GuideContextValue {
  const ctx = useContext(GuideContext);
  if (!ctx) throw new Error("useGuide must be used inside GuideProvider");
  return ctx;
}
