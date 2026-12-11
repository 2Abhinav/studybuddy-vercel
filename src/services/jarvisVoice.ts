// Shared Singleton Voice Synthesis & Playback Engine so JARVIS speech survives page navigation seamlessly
import { synthesizeNovaTts } from "../services/novaService";

export type JarvisVoicePersona = "jarvis" | "empathy" | "mentor" | "coach";

interface SpeechListeners {
  onStateChange?: (speaking: boolean) => void;
  onLevelChange?: (level: number) => void;
  onFinished?: () => void;
}

let talkToken = 0;
let playbackCtx: AudioContext | null = null;
let playbackSource: AudioBufferSourceNode | null = null;
let rafId = 0;
let ttsCooldownUntil = 0;
let activeListeners: SpeechListeners = {};

export function stripMarkdownForSpeech(raw: string): string {
  return String(raw || "")
    .replace(/```[\s\S]*?```/g, " Code example is displayed on your screen. ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[#>*_~|]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 950);
}

export function isEmpathyPrompt(text: string): boolean {
  return /\b(depress|sad|anxious|anxiety|stress|stressed|overwhelm|burnt out|burnout|give up|hopeless|lonely|cry|tired of|can't focus|cant focus|scared|panic|motivat|mental health|calm me)\b/i.test(
    text
  );
}

export function pickNaturalBrowserVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const priorityPatterns = [
    /Natural.*English/i,
    /Online \(Natural\).*English/i,
    /Google UK English Male/i,
    /Google US English/i,
    /Daniel/i,
    /Samantha/i,
    /Ryan|Libby|Aria|Guy|Jenny/i,
  ];
  for (const pat of priorityPatterns) {
    const match = voices.find((v) => pat.test(v.name) && v.lang.startsWith("en"));
    if (match) return match;
  }
  return (
    voices.find((v) => v.lang.startsWith("en") && !/espeak|david|zira/i.test(v.name)) ||
    voices.find((v) => v.lang.startsWith("en")) ||
    null
  );
}

export function warmBrowserVoices() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    const load = () => window.speechSynthesis.getVoices();
    load();
    window.speechSynthesis.onvoiceschanged = load;
  }
}

export function registerJarvisSpeechListeners(listeners: SpeechListeners) {
  activeListeners = listeners;
}

export function stopJarvisSpeech() {
  talkToken += 1;
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
  if (playbackSource) {
    try { playbackSource.stop(); } catch {}
    playbackSource = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  activeListeners.onLevelChange?.(0);
  activeListeners.onStateChange?.(false);
}

export async function speakJarvisText(
  rawText: string,
  opts: {
    muted?: boolean;
    studioEnabled?: boolean;
    persona?: JarvisVoicePersona;
    rate?: number;
  } = {}
) {
  if (opts.muted) return;
  const clean = stripMarkdownForSpeech(rawText);
  if (!clean) return;

  stopJarvisSpeech();
  const myToken = ++talkToken;
  const rate = opts.rate ?? 1.04;
  const persona: JarvisVoicePersona = opts.persona || (isEmpathyPrompt(rawText) ? "empathy" : "jarvis");

  const runBrowserFallback = () => {
    if (myToken !== talkToken || opts.muted) return;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(clean);
      const voice = pickNaturalBrowserVoice();
      if (voice) utter.voice = voice;
      utter.rate = rate;
      utter.pitch = 0.98;
      utter.onstart = () => activeListeners.onStateChange?.(true);
      utter.onend = () => {
        if (myToken === talkToken) {
          activeListeners.onStateChange?.(false);
          activeListeners.onLevelChange?.(0);
          activeListeners.onFinished?.();
        }
      };
      utter.onerror = () => {
        if (myToken === talkToken) {
          activeListeners.onStateChange?.(false);
          activeListeners.onLevelChange?.(0);
        }
      };
      activeListeners.onStateChange?.(true);
      window.speechSynthesis.speak(utter);
    } catch {
      activeListeners.onStateChange?.(false);
    }
  };

  if (opts.studioEnabled === false || Date.now() < ttsCooldownUntil) {
    runBrowserFallback();
    return;
  }

  activeListeners.onStateChange?.(true);
  try {
    const ttsRes = await synthesizeNovaTts(clean, persona);
    if (myToken !== talkToken || opts.muted) {
      activeListeners.onStateChange?.(false);
      return;
    }
    if (!ttsRes.ok || !ttsRes.audioBase64) {
      if ((ttsRes as any).reason === "quota" || (ttsRes as any).reason === "unsupported") {
        ttsCooldownUntil = Date.now() + 5 * 60 * 1000;
      }
      runBrowserFallback();
      return;
    }

    const binStr = atob(ttsRes.audioBase64);
    const bytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);

    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!playbackCtx || playbackCtx.state === "closed") {
      playbackCtx = new AudioCtx();
    }
    if (playbackCtx.state === "suspended") await playbackCtx.resume();

    const audioBuf = await playbackCtx.decodeAudioData(bytes.buffer.slice(0));
    if (myToken !== talkToken || opts.muted) {
      activeListeners.onStateChange?.(false);
      return;
    }

    const source = playbackCtx.createBufferSource();
    source.buffer = audioBuf;
    source.playbackRate.value = rate;

    const analyser = playbackCtx.createAnalyser();
    analyser.fftSize = 128;
    source.connect(analyser);
    analyser.connect(playbackCtx.destination);
    playbackSource = source;

    const dataArr = new Uint8Array(analyser.frequencyBinCount);
    const tick = () => {
      if (myToken !== talkToken) return;
      analyser.getByteFrequencyData(dataArr);
      let sum = 0;
      for (let i = 0; i < dataArr.length; i++) sum += dataArr[i];
      activeListeners.onLevelChange?.(Math.min(1, sum / dataArr.length / 95));
      rafId = requestAnimationFrame(tick);
    };
    tick();

    source.onended = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      playbackSource = null;
      if (myToken === talkToken) {
        activeListeners.onStateChange?.(false);
        activeListeners.onLevelChange?.(0);
        activeListeners.onFinished?.();
      }
    };

    source.start(0);
  } catch {
    runBrowserFallback();
  }
}
