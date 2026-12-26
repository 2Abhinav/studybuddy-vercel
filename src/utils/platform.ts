import { useCallback, useEffect, useState } from "react";

export type AndroidShellOverride = "auto" | "force_on" | "force_off";

const PREF_KEY = "astrivo_android_shell_mode";
const EVENT_NAME = "astrivo-platform-change";

interface CapacitorLike {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
}

function getCapacitorGlobal(): CapacitorLike | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as unknown as { Capacitor?: CapacitorLike }).Capacitor;
}

/**
 * Detects whether Astrivo is running inside our Capacitor Android APK container.
 * Checks both Capacitor runtime injection (works on already-installed v1/v2 APKs)
 * and our custom Android WebView user-agent marker.
 */
export function isNativeCapacitorAndroid(): boolean {
  if (typeof window === "undefined") return false;
  const cap = getCapacitorGlobal();
  try {
    if (cap?.isNativePlatform?.()) {
      const plat = cap.getPlatform?.();
      if (!plat || plat === "android") return true;
    }
    if (cap?.getPlatform?.() === "android") return true;
  } catch {
    // ignore bridge read issues
  }
  const ua = typeof navigator !== "undefined" ? navigator.userAgent || "" : "";
  return /AstrivoAndroidAPK/i.test(ua);
}

export function getAndroidShellOverride(): AndroidShellOverride {
  if (typeof window === "undefined") return "auto";
  try {
    const params = new URLSearchParams(window.location.search);
    const qp = params.get("apk") || params.get("android");
    if (qp === "1" || qp === "true") {
      localStorage.setItem(PREF_KEY, "force_on");
      return "force_on";
    }
    if (qp === "0" || qp === "false") {
      localStorage.setItem(PREF_KEY, "force_off");
      return "force_off";
    }
    const stored = localStorage.getItem(PREF_KEY);
    if (stored === "force_on" || stored === "force_off" || stored === "auto") {
      return stored;
    }
  } catch {
    // ignore storage failures
  }
  return "auto";
}

export function setAndroidShellOverride(mode: AndroidShellOverride): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PREF_KEY, mode);
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent(EVENT_NAME));
}

export function isAndroidShellActive(): boolean {
  const mode = getAndroidShellOverride();
  if (mode === "force_on") return true;
  if (mode === "force_off") return false;
  return isNativeCapacitorAndroid();
}

export function syncAndroidHtmlAttribute(): boolean {
  const active = isAndroidShellActive();
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    if (active) {
      root.setAttribute("data-android-shell", "true");
    } else {
      root.removeAttribute("data-android-shell");
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && active) {
      meta.setAttribute("content", "#03050A");
    }
  }
  return active;
}

/**
 * React hook keeping components synchronized with Obsidian Spatial OS mode
 * inside the Android APK or optional browser preview toggle.
 */
export function useAndroidShell() {
  const [isNativeApk, setIsNativeApk] = useState<boolean>(() => isNativeCapacitorAndroid());
  const [overrideMode, setOverrideMode] = useState<AndroidShellOverride>(() => getAndroidShellOverride());
  const [isAndroidApp, setIsAndroidApp] = useState<boolean>(() => syncAndroidHtmlAttribute());

  const refresh = useCallback(() => {
    setIsNativeApk(isNativeCapacitorAndroid());
    setOverrideMode(getAndroidShellOverride());
    setIsAndroidApp(syncAndroidHtmlAttribute());
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener(EVENT_NAME, refresh);
    window.addEventListener("storage", refresh);
    // Re-check once after Capacitor finishes bridge hydration if injected asynchronously
    const t = setTimeout(refresh, 250);
    return () => {
      clearTimeout(t);
      window.removeEventListener(EVENT_NAME, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [refresh]);

  const setMode = useCallback((mode: AndroidShellOverride) => {
    setAndroidShellOverride(mode);
    refresh();
  }, [refresh]);

  return {
    isAndroidApp,
    isNativeApk,
    overrideMode,
    previewEnabled: overrideMode === "force_on",
    setMode,
  };
}

/** Subtle Android WebView tactile vibration feedback */
export function triggerHaptic(kind: "light" | "medium" | "success" = "light"): void {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  try {
    if (kind === "success") navigator.vibrate([12, 28, 16]);
    else if (kind === "medium") navigator.vibrate(18);
    else navigator.vibrate(8);
  } catch {
    // ignore permission blocks
  }
}
