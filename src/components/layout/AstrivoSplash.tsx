import React, { useEffect, useRef, useState } from "react";
import { APP_NAME } from "../../utils/study";

export const AstrivoSplash: React.FC<{ triggerKey: number; onFinished?: () => void }> = ({
  triggerKey,
  onFinished,
}) => {
  const [phase, setPhase] = useState<"visible" | "launch" | "warp" | "hidden">("visible");
  const finishedRef = useRef(onFinished);
  finishedRef.current = onFinished;

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPhase("visible");

    const t1 = setTimeout(() => {
      setPhase("launch");
    }, reduced ? 100 : 1200);

    const t2 = setTimeout(() => {
      setPhase("warp");
    }, reduced ? 160 : 1540);

    const t3 = setTimeout(() => {
      setPhase("hidden");
      finishedRef.current?.();
    }, reduced ? 240 : 2000);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [triggerKey]);

  if (phase === "hidden") return null;

  return (
    <div
      className={`welcome-overlay ${phase === "launch" ? "launch-a" : ""} ${phase === "warp" ? "launch-a warp-out" : ""}`}
      aria-hidden="true"
    >
      <div className="astrivo-stage">
        <div className="astro-ring astro-ring-1" />
        <div className="astro-ring astro-ring-2" />
        <div className="astro-ring astro-ring-3" />
        <div className="splash-logo-wrap">
          <img src="/astrivo-logo.jpg" alt={APP_NAME} className="splash-logo-img" />
          <div className="splash-fly-a" aria-hidden="true">
            <svg viewBox="0 0 100 100">
              <defs>
                <linearGradient id="flyAGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#6E9D7F" />
                  <stop offset="55%" stopColor="#527B61" />
                  <stop offset="100%" stopColor="#274231" />
                </linearGradient>
              </defs>
              <polygon points="50,8 86,86 64,86 50,52 36,86 14,86" fill="url(#flyAGrad)" stroke="#DCE8DF" strokeWidth="2" />
              <polygon points="50,56 62,84 38,84" fill="#F7F6F2" />
            </svg>
            <div className="splash-a-trail" />
          </div>
        </div>
        <div className="astrivo-hero-word">{APP_NAME.toUpperCase()}</div>
        <div className="astrivo-sub-word">ACADEMIC WORKSPACE</div>
      </div>
    </div>
  );
};
