import React, { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  AudioLines,
  Maximize2,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useStudy } from "../../context/StudyContext";
import { useGuide } from "../../context/GuideContext";
import {
  executeNovaActionRequest,
  streamNovaChat,
  type NovaActionProposal,
} from "../../services/novaService";
import { isMixerActive, setMixerChannel, type MixerChannel } from "../../utils/audio";
import { inferFallbackJarvisActions } from "../../utils/jarvisCommands";
import {
  registerJarvisSpeechListeners,
  speakJarvisText,
  stopJarvisSpeech,
  warmBrowserVoices,
} from "../../services/jarvisVoice";

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const s = String(reader.result || "");
      const idx = s.indexOf(",");
      resolve(idx >= 0 ? s.slice(idx + 1) : s);
    };
    reader.onerror = () => reject(new Error("Audio read failed"));
    reader.readAsDataURL(blob);
  });
}

export const FloatingJarvisWidget: React.FC = () => {
  const {
    updateData,
    toast,
    timer,
    zenOpen,
    notesText,
    activeNotebook,
    startTimer,
    togglePauseTimer,
    stopTimer,
    setZenOpen,
    setQuiz,
    setQuizAnswers,
    setQuizDone,
    setQuizDeadline,
  } = useStudy();
  const { welcomeOpen, tourActive, customSpotlight } = useGuide();
  const location = useLocation();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [input, setInput] = useState("");
  const [liveHint, setLiveHint] = useState("");
  const [reply, setReply] = useState("");
  const [lastActionLabel, setLastActionLabel] = useState("");

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number>(0);
  const abortRef = useRef<AbortController | null>(null);
  const vadStoppingRef = useRef(false);

  const isOnJarvisPage = location.pathname.startsWith("/jarvis");
  const timerRunningOrPaused = Boolean(timer.end || timer.pausedLeft);

  useEffect(() => {
    warmBrowserVoices();
    if (!isOnJarvisPage) {
      registerJarvisSpeechListeners({
        onStateChange: setSpeaking,
      });
    }
  }, [isOnJarvisPage]);

  const stopMic = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try { mediaRecorderRef.current.stop(); } catch {}
    }
    mediaRecorderRef.current = null;
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setListening(false);
  }, []);

  useEffect(() => {
    return () => {
      stopMic();
      abortRef.current?.abort();
    };
  }, [stopMic]);

  const runAction = useCallback(
    async (action: NovaActionProposal) => {
      try {
        if (action.type === "navigate_page") {
          const route = String(action.payload.route || "/dashboard");
          setLastActionLabel(`Opened ${route}`);
          navigate(route);
          return;
        }
        if (action.type === "start_timer") {
          const subject = String(action.payload.subject || "Deep Study");
          const minutes = Number(action.payload.minutes || 25);
          const isBreak = Boolean(action.payload.isBreak);
          startTimer(subject, minutes, isBreak);
          setLastActionLabel(`Started ${minutes}m ${isBreak ? "Break" : subject}`);
          toast(`JARVIS started ${minutes}m ${isBreak ? "break" : subject}.`);
          return;
        }
        if (action.type === "control_timer") {
          const cmd = String(action.payload.command || "");
          if (cmd === "pause" || cmd === "resume") togglePauseTimer();
          else if (cmd === "stop") stopTimer();
          else if (cmd === "zen") setZenOpen(true);
          setLastActionLabel(`Timer: ${cmd}`);
          return;
        }
        if (action.type === "toggle_ambience") {
          const ch = String(action.payload.channel || "rain");
          const vol = Number(action.payload.volume ?? 55);
          if (ch === "off") {
            (["rain", "cafe", "fire", "brown"] as MixerChannel[]).forEach((c) => setMixerChannel(c, 0));
            setLastActionLabel("Ambient stopped");
          } else {
            (["rain", "cafe", "fire", "brown"] as MixerChannel[]).forEach((c) => setMixerChannel(c, 0));
            setMixerChannel(ch as MixerChannel, vol);
            setLastActionLabel(`Ambient ${ch} on`);
          }
          return;
        }
        if (action.type === "switch_theme") {
          const mode = action.payload.colorMode === "light" ? "light" : "dark";
          updateData((prev) => ({
            ...prev,
            prefs: { ...prev.prefs, autoTheme: false, colorMode: mode },
          }));
          setLastActionLabel(`Switched to ${mode} mode`);
          return;
        }
        if (action.type === "launch_quiz") {
          const qs = Array.isArray(action.payload.questions) ? action.payload.questions : [];
          if (!qs.length) return;
          setQuiz(qs);
          setQuizAnswers({});
          setQuizDone(false);
          setQuizDeadline(null);
          setLastActionLabel(`Quiz (${qs.length} Qs)`);
          navigate("/quizzes");
          return;
        }
        const res = await executeNovaActionRequest(action);
        if (res.type === "save_notes" && res.title) {
          updateData((prev) => ({
            ...prev,
            notebooks: {
              ...prev.notebooks,
              [res.title]: prev.notebooks[res.title]?.includes(res.content)
                ? prev.notebooks[res.title]
                : prev.notebooks[res.title]
                  ? `${prev.notebooks[res.title]}\n\n${res.content}`
                  : res.content,
            },
          }));
        } else if (res.type === "save_flashcards" && res.notebookTitle) {
          updateData((prev) => ({
            ...prev,
            notebooks: {
              ...prev.notebooks,
              [res.notebookTitle]: prev.notebooks[res.notebookTitle]
                ? `${prev.notebooks[res.notebookTitle]}\n${res.notebookContent}`
                : res.notebookContent,
            },
            cards: { ...prev.cards, ...(res.cards || {}) },
          }));
        } else if (res.type === "create_tasks" && Array.isArray(res.tasks)) {
          updateData((prev) => ({ ...prev, tasks: [...prev.tasks, ...res.tasks] }));
        } else if (res.type === "complete_task" && res.matchedId) {
          updateData((prev) => ({
            ...prev,
            tasks: prev.tasks.map((t) =>
              t.id === res.matchedId || t.title.toLowerCase() === String(res.title || "").toLowerCase()
                ? { ...t, done: true }
                : t
            ),
          }));
        }
        setLastActionLabel(res.message || "Updated Astrivo");
        toast(res.message || "JARVIS updated Astrivo.");
      } catch (err) {
        toast(err instanceof Error ? err.message : "Could not complete action.");
      }
    },
    [
      navigate,
      setQuiz,
      setQuizAnswers,
      setQuizDeadline,
      setQuizDone,
      setZenOpen,
      startTimer,
      stopTimer,
      toast,
      togglePauseTimer,
      updateData,
    ]
  );

  const sendCommand = useCallback(
    async (rawText: string, audioOpts?: { audioBase64: string; audioMime: string }) => {
      const prompt = rawText.trim();
      const hasAudio = Boolean(audioOpts?.audioBase64);
      if ((!prompt && !hasAudio) || thinking) return;

      stopJarvisSpeech();
      stopMic();
      setOpen(true);
      setThinking(true);
      setReply("");
      setLastActionLabel("");
      setLiveHint(hasAudio ? "Hearing voice..." : prompt);
      if (!hasAudio) setInput("");

      // Execute obvious immediate local navigation cleanly right away or via fallback after stream
      const instantFallback = !hasAudio ? inferFallbackJarvisActions(prompt, []) : [];
      if (instantFallback.length && instantFallback.every((a) => ["navigate_page", "switch_theme", "toggle_ambience", "control_timer", "start_timer"].includes(a.type))) {
        for (const act of instantFallback) {
          await runAction(act);
        }
      }

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        await streamNovaChat(
          {
            message: prompt || "[Voice message]",
            audioBase64: audioOpts?.audioBase64,
            audioMime: audioOpts?.audioMime,
            fastVoice: true,
            mode: "jarvis",
            documentIds: [],
            activeNoteTitle: activeNotebook,
            activeNoteText: notesText,
            includeWorkspaceContext: true,
          },
          {
            signal: controller.signal,
            onDelta: (delta) => setReply((prev) => prev + delta),
            onDone: async (done) => {
              setThinking(false);
              setReply(done.content);
              const extra = instantFallback.length ? [] : inferFallbackJarvisActions(prompt, done.actions || []);
              const merged = [...(done.actions || []), ...extra];
              for (const act of merged) {
                if (!instantFallback.some((f) => f.type === act.type)) {
                  await runAction(act);
                }
              }
              speakJarvisText(done.content, { muted, studioEnabled: true });
            },
            onError: (err) => {
              setThinking(false);
              setReply(err.message || "JARVIS could not respond right now.");
            },
          }
        );
      } catch {
        setThinking(false);
      } finally {
        abortRef.current = null;
      }
    },
    [activeNotebook, muted, notesText, runAction, stopMic, thinking]
  );

  const startVoiceListen = useCallback(async () => {
    if (thinking) return;
    stopJarvisSpeech();
    setOpen(true);
    vadStoppingRef.current = false;

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setLiveHint("Type a command below (e.g. 'Open Planner')");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      mediaStreamRef.current = stream;
      const mime =
        ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((m) => MediaRecorder.isTypeSupported(m)) || "";
      const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      const chunks: Blob[] = [];
      let heardSpeech = false;
      const started = performance.now();

      recorder.ondataavailable = (e) => {
        if (e.data?.size) chunks.push(e.data);
      };

      recorder.onstop = async () => {
        const finalMime = recorder.mimeType || mime || "audio/webm";
        stopMic();
        if (!chunks.length || (!heardSpeech && performance.now() - started < 500)) {
          setLiveHint("No voice heard — tap Mic or type below.");
          return;
        }
        try {
          const b64 = await blobToBase64(new Blob(chunks, { type: finalMime }));
          sendCommand("", { audioBase64: b64, audioMime: finalMime.split(";")[0] });
        } catch {
          setLiveHint("Audio processing failed.");
        }
      };

      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      const td = new Uint8Array(analyser.fftSize);

      let floor = 0.015;
      let n = 0;
      let sum = 0;
      let lastVoice = performance.now();

      recorder.start(100);
      setListening(true);
      setLiveHint("Listening anywhere — speak now...");

      const tick = () => {
        if (!mediaRecorderRef.current || mediaRecorderRef.current.state === "inactive") return;
        analyser.getByteTimeDomainData(td);
        let sq = 0;
        for (let i = 0; i < td.length; i++) {
          const v = (td[i] - 128) / 128;
          sq += v * v;
        }
        const rms = Math.sqrt(sq / td.length);
        const nowMs = performance.now();
        if (nowMs - started < 180) {
          sum += rms;
          n++;
          floor = Math.max(0.01, sum / Math.max(1, n));
        } else if (rms > Math.max(0.028, floor * 2.15)) {
          if (!heardSpeech) {
            heardSpeech = true;
            setLiveHint("Voice detected...");
          }
          lastVoice = nowMs;
        } else if (heardSpeech && nowMs - lastVoice > 700 && nowMs - started > 450 && !vadStoppingRef.current) {
          vadStoppingRef.current = true;
          try { recorder.stop(); } catch {}
          return;
        } else if (!heardSpeech && nowMs - started > 6500 && !vadStoppingRef.current) {
          vadStoppingRef.current = true;
          try { recorder.stop(); } catch {}
          return;
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      stopMic();
      setLiveHint("Mic blocked — type your command below.");
    }
  }, [sendCommand, stopMic, thinking]);

  if (isOnJarvisPage || zenOpen || welcomeOpen || tourActive || customSpotlight) return null;

  const hideMobileOverlay = location.pathname.startsWith("/nova") || location.pathname.startsWith("/focus");
  const posClass = `${timerRunningOrPaused ? "bottom-[126px]" : "bottom-[76px]"} lg:bottom-5 left-3 lg:left-[264px]`;

  return (
    <div className={`fixed ${posClass} z-37 transition-all duration-200 ${hideMobileOverlay ? "hidden lg:block" : ""}`}>
      {open && (
        <div className="mb-2.5 w-[min(340px,calc(100vw-24px))] rounded-[14px] border border-cyan-400/35 bg-[#080C16]/95 text-slate-100 backdrop-blur-xl p-3.5 shadow-[0_14px_38px_rgba(0,0,0,0.65)] space-y-2.5">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
            <div className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${listening ? "bg-cyan-400 animate-ping" : thinking ? "bg-amber-400 animate-pulse" : speaking ? "bg-yellow-300 animate-pulse" : "bg-emerald-400"}`} />
              <span className="font-mono-tabular text-[10.5px] font-semibold uppercase tracking-[0.12em] text-cyan-200">
                Mini JARVIS {isMixerActive() ? "· Rain On" : ""}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (speaking) stopJarvisSpeech();
                  setMuted((m) => !m);
                }}
                className="p-1 text-slate-300 hover:text-white cursor-pointer"
                title={muted ? "Unmute" : "Mute"}
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate("/jarvis");
                }}
                className="p-1 text-cyan-300 hover:text-cyan-100 cursor-pointer"
                title="Open Full JARVIS View"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {liveHint && <div className="text-[11.5px] text-cyan-200/90 font-mono-tabular truncate">{liveHint}</div>}

          {(reply || thinking) && (
            <div className="max-h-[120px] overflow-y-auto text-[12.5px] leading-relaxed text-slate-100 bg-white/5 rounded-[8px] p-2.5 border border-white/8">
              {reply || "JARVIS is processing..."}
            </div>
          )}

          {lastActionLabel && (
            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10.5px] font-mono-tabular">
              <Sparkles className="w-2.5 h-2.5" /> {lastActionLabel}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendCommand(input);
            }}
            className="flex items-center gap-1.5 rounded-[9px] border border-white/15 bg-white/6 p-1"
          >
            <button
              type="button"
              onClick={() => (listening ? stopMic() : startVoiceListen())}
              className={`w-[32px] h-[32px] rounded-[7px] flex items-center justify-center shrink-0 cursor-pointer transition ${
                listening ? "bg-cyan-400 text-slate-950" : "bg-white/10 text-cyan-300 hover:bg-cyan-500/20"
              }`}
            >
              {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            </button>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Say 'Open planner' or ask..."
              className="flex-1 min-w-0 bg-transparent outline-none text-[12px] text-white placeholder:text-slate-400 px-1"
            />
            {thinking ? (
              <button
                type="button"
                onClick={() => { abortRef.current?.abort(); setThinking(false); }}
                className="w-[30px] h-[30px] rounded-[7px] bg-rose-500/25 text-rose-200 flex items-center justify-center cursor-pointer"
              >
                <Square className="w-3 h-3" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="w-[30px] h-[30px] rounded-[7px] bg-cyan-400/90 text-slate-950 flex items-center justify-center disabled:opacity-35 cursor-pointer"
              >
                <Send className="w-3 h-3" />
              </button>
            )}
          </form>
        </div>
      )}

      {/* Compact Persistent Voice Pill */}
      <div className="inline-flex items-center rounded-full border border-cyan-400/40 bg-[#080D18]/92 backdrop-blur-md p-1 shadow-[0_6px_22px_rgba(0,0,0,0.35)]">
        <button
          type="button"
          onClick={() => (listening ? stopMic() : startVoiceListen())}
          aria-label="Talk to JARVIS"
          title="Speak a command from any page"
          className={`w-[30px] h-[30px] rounded-full flex items-center justify-center transition cursor-pointer ${
            listening
              ? "bg-cyan-400 text-slate-950 animate-pulse"
              : "bg-cyan-500/20 text-cyan-300 hover:bg-cyan-400 hover:text-slate-950"
          }`}
        >
          {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="px-2.5 h-[30px] inline-flex items-center gap-1.5 text-[11.5px] font-mono-tabular font-semibold tracking-wider text-slate-100 hover:text-cyan-200 cursor-pointer"
        >
          <AudioLines className="w-3.5 h-3.5 text-cyan-300" />
          <span>JARVIS</span>
        </button>
      </div>
    </div>
  );
};
