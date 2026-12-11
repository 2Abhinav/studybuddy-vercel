import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  AudioLines,
  CloudRain,
  Compass,
  Copy,
  HeartHandshake,
  History,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Paperclip,
  Plus,
  Send,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from "lucide-react";
import { useStudy } from "../context/StudyContext";
import {
  JarvisConstellation,
  JARVIS_SUBSYSTEMS,
  type JarvisSubsystemNode,
  type JarvisVisualState,
} from "../components/jarvis/JarvisConstellation";
import { extractStructuredDocument } from "../services/aiService";
import {
  deleteNovaConversation,
  executeNovaActionRequest,
  getNovaMessages,
  getNovaStatus,
  listNovaConversations,
  streamNovaChat,
  synthesizeNovaTts,
  uploadNovaDocument,
  type NovaActionProposal,
  type NovaConversation,
  type NovaMessage,
  type NovaStatusInfo,
} from "../services/novaService";
import { isMixerActive, setMixerChannel, type MixerChannel } from "../utils/audio";

type VoicePersona = "jarvis" | "empathy" | "mentor" | "coach";

const VOICE_QUICK_INTENTS = [
  "I feel overwhelmed and low on motivation right now",
  "Start a 25m focus sprint and turn on calming rain",
  "Summarize my pending tasks and build tonight's plan",
];

function stripMarkdownForSpeech(raw: string): string {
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

function isEmpathyPrompt(text: string): boolean {
  return /\b(depress|sad|anxious|anxiety|stress|stressed|overwhelm|burnt out|burnout|give up|hopeless|lonely|cry|tired of|can't focus|cant focus|scared|panic|motivat|mental health|calm me)\b/i.test(
    text
  );
}

function pickNaturalBrowserVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  // Strictly rank natural neural voices over robotic legacy SAPI engines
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
  return voices.find((v) => v.lang.startsWith("en") && !/espeak|david|zira/i.test(v.name)) || voices.find((v) => v.lang.startsWith("en")) || null;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || "");
      const idx = result.indexOf(",");
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Could not encode recorded audio."));
    reader.readAsDataURL(blob);
  });
}

export const Jarvis: React.FC = () => {
  const {
    updateData,
    toast,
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
    authUser,
    memberName,
  } = useStudy();
  const navigate = useNavigate();

  // Telemetry & Status
  const [nowClock, setNowClock] = useState(() =>
    new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false })
  );
  const [novaStatus, setNovaStatus] = useState<NovaStatusInfo | null>(null);
  const [activeCluster, setActiveCluster] = useState<number | null>(null);
  const [fullscreenHud, setFullscreenHud] = useState(false);
  const [minimalHud, setMinimalHud] = useState(false);
  const [hideResponseCard, setHideResponseCard] = useState(false);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [breatheOpen, setBreatheOpen] = useState(false);
  const [breathePhase, setBreathePhase] = useState<"Inhale 4s" | "Hold 7s" | "Exhale 8s">("Inhale 4s");
  const [rainActive, setRainActive] = useState(() => isMixerActive());

  // Voice & Audio Engine State
  const [captureEngine, setCaptureEngine] = useState<"vad" | "speech">("vad");
  const [voicePersona, setVoicePersona] = useState<VoicePersona>("jarvis");
  const [studioVoiceEnabled, setStudioVoiceEnabled] = useState(true);
  const [listening, setListening] = useState(false);
  const [speechDetected, setSpeechDetected] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [handsFreeLoop, setHandsFreeLoop] = useState(true);
  const [autoExecuteActions, setAutoExecuteActions] = useState(true);
  const [voiceRate, setVoiceRate] = useState<number>(1.04);
  const [liveHeardText, setLiveHeardText] = useState("");
  const [audioLevel, setAudioLevel] = useState(0);
  const [voiceNotice, setVoiceNotice] = useState("");

  // Conversation & Streaming State
  const [conversations, setConversations] = useState<NovaConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string>("");
  const [messages, setMessages] = useState<NovaMessage[]>([]);
  const [attachedDocIds, setAttachedDocIds] = useState<string[]>([]);
  const [attachedNames, setAttachedNames] = useState<string[]>([]);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [empathyActive, setEmpathyActive] = useState(false);
  const [actionLog, setActionLog] = useState<Array<{ id: string; label: string; route?: string }>>([]);

  // Audio & Lifecycle Refs
  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const micAudioCtxRef = useRef<AudioContext | null>(null);
  const playbackAudioCtxRef = useRef<AudioContext | null>(null);
  const playbackSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const micRafRef = useRef<number>(0);
  const speakRafRef = useRef<number>(0);
  const abortRef = useRef<AbortController | null>(null);
  const ttsAbortRef = useRef<number>(0);
  const ttsCooldownUntilRef = useRef<number>(0);
  const vadStoppingRef = useRef(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sendPromptRef = useRef<(text: string, opts?: { fromVoice?: boolean; audioBase64?: string; audioMime?: string }) => void>(() => {});
  const startListeningRef = useRef<() => void>(() => {});

  const handsFreeRef = useRef(handsFreeLoop);
  const voiceMutedRef = useRef(voiceMuted);
  const voiceRateRef = useRef(voiceRate);
  const autoExecRef = useRef(autoExecuteActions);
  const personaRef = useRef(voicePersona);
  const studioVoiceRef = useRef(studioVoiceEnabled);
  const engineRef = useRef(captureEngine);

  useEffect(() => { handsFreeRef.current = handsFreeLoop; }, [handsFreeLoop]);
  useEffect(() => { voiceMutedRef.current = voiceMuted; }, [voiceMuted]);
  useEffect(() => { voiceRateRef.current = voiceRate; }, [voiceRate]);
  useEffect(() => { autoExecRef.current = autoExecuteActions; }, [autoExecuteActions]);
  useEffect(() => { personaRef.current = voicePersona; }, [voicePersona]);
  useEffect(() => { studioVoiceRef.current = studioVoiceEnabled; }, [studioVoiceEnabled]);
  useEffect(() => { engineRef.current = captureEngine; }, [captureEngine]);

  // Smart default capture engine: use Neural Audio VAD on Brave / Firefox / unsupported browsers,
  // and allow fast Speech Stream on Chrome/Edge (with automatic fallback to VAD if cloud STT fails!)
  useEffect(() => {
    let active = true;
    const detect = async () => {
      const w = window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any; brave?: { isBrave?: () => Promise<boolean> } };
      const isBrave = await (w.brave?.isBrave?.().catch(() => false) ?? Promise.resolve(false));
      const hasSR = Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
      if (!active) return;
      // Defaulting to Neural Audio VAD gives universal cross-browser reliability & single-hop Gemini speed on Brave/Chrome/Android
      setCaptureEngine(isBrave || !hasSR ? "vad" : "vad");
    };
    detect();
    return () => { active = false; };
  }, []);

  // Clock tick
  useEffect(() => {
    const id = setInterval(() => {
      setNowClock(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }));
    }, 10000);
    return () => clearInterval(id);
  }, []);

  // Initial API metadata
  useEffect(() => {
    getNovaStatus().then(setNovaStatus).catch(() => {});
    listNovaConversations()
      .then((list) => setConversations(list.filter((c) => c.mode === "jarvis" || c.title)))
      .catch(() => {});
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const warmVoices = () => window.speechSynthesis.getVoices();
      warmVoices();
      window.speechSynthesis.onvoiceschanged = warmVoices;
    }
  }, []);

  // 4-7-8 Breathing loop
  useEffect(() => {
    if (!breatheOpen) return;
    let step = 0;
    const phases: Array<{ label: "Inhale 4s" | "Hold 7s" | "Exhale 8s"; ms: number }> = [
      { label: "Inhale 4s", ms: 4000 },
      { label: "Hold 7s", ms: 7000 },
      { label: "Exhale 8s", ms: 8000 },
    ];
    let timerId: ReturnType<typeof setTimeout>;
    const advance = () => {
      const current = phases[step % phases.length];
      setBreathePhase(current.label);
      step++;
      timerId = setTimeout(advance, current.ms);
    };
    advance();
    return () => clearTimeout(timerId);
  }, [breatheOpen]);

  const stopMicHardware = useCallback(() => {
    if (micRafRef.current) {
      cancelAnimationFrame(micRafRef.current);
      micRafRef.current = 0;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (micAudioCtxRef.current) {
      micAudioCtxRef.current.close().catch(() => {});
      micAudioCtxRef.current = null;
    }
    setAudioLevel(0);
    setSpeechDetected(false);
  }, []);

  const stopSpeech = useCallback(() => {
    ttsAbortRef.current += 1;
    if (speakRafRef.current) {
      cancelAnimationFrame(speakRafRef.current);
      speakRafRef.current = 0;
    }
    if (playbackSourceRef.current) {
      try { playbackSourceRef.current.stop(); } catch {}
      playbackSourceRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
    setAudioLevel(0);
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try { mediaRecorderRef.current.stop(); } catch {}
    }
    mediaRecorderRef.current = null;
    stopMicHardware();
    setListening(false);
  }, [stopMicHardware]);

  useEffect(() => {
    return () => {
      stopListening();
      stopSpeech();
      abortRef.current?.abort();
    };
  }, [stopListening, stopSpeech]);

  const scheduleHandsFreeRelisten = useCallback((allow: boolean) => {
    if (allow && handsFreeRef.current) {
      setTimeout(() => {
        startListeningRef.current();
      }, 320);
    }
  }, []);

  // ElevenLabs-grade Human Neural Voice Synthesis + Real-time Waveform Core Reactivity
  const speakResponse = useCallback(
    async (text: string, allowAutoRelisten: boolean, forcedPersona?: VoicePersona) => {
      if (voiceMutedRef.current) return;
      const clean = stripMarkdownForSpeech(text);
      if (!clean) return;

      stopSpeech();
      const talkToken = ++ttsAbortRef.current;
      const persona = forcedPersona || (isEmpathyPrompt(text) ? "empathy" : personaRef.current);

      const fallbackBrowserVoice = () => {
        if (talkToken !== ttsAbortRef.current || voiceMutedRef.current) return;
        if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
        try {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(clean);
          const v = pickNaturalBrowserVoice();
          if (v) utter.voice = v;
          utter.rate = voiceRateRef.current;
          utter.pitch = 0.98;
          utter.onstart = () => setSpeaking(true);
          utter.onend = () => {
            setSpeaking(false);
            scheduleHandsFreeRelisten(allowAutoRelisten);
          };
          utter.onerror = () => setSpeaking(false);
          setSpeaking(true);
          window.speechSynthesis.speak(utter);
        } catch {
          setSpeaking(false);
        }
      };

      if (!studioVoiceRef.current || Date.now() < ttsCooldownUntilRef.current) {
        fallbackBrowserVoice();
        return;
      }

      setSpeaking(true);
      try {
        const ttsRes = await synthesizeNovaTts(clean, persona);
        if (talkToken !== ttsAbortRef.current || voiceMutedRef.current) {
          setSpeaking(false);
          return;
        }
        if (!ttsRes.ok || !ttsRes.audioBase64) {
          // Cache short cooldown on quota/unsupported so subsequent replies start speaking in <20ms
          if ((ttsRes as any).reason === "quota" || (ttsRes as any).reason === "unsupported") {
            ttsCooldownUntilRef.current = Date.now() + 5 * 60 * 1000;
          }
          fallbackBrowserVoice();
          return;
        }

        // Decode WAV/MP3 cleanly through Web Audio API for ultra-smooth playback + real orb oscillation
        const binStr = atob(ttsRes.audioBase64);
        const bytes = new Uint8Array(binStr.length);
        for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);

        const AudioCtx =
          window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!playbackAudioCtxRef.current || playbackAudioCtxRef.current.state === "closed") {
          playbackAudioCtxRef.current = new AudioCtx();
        }
        const ctx = playbackAudioCtxRef.current;
        if (ctx.state === "suspended") await ctx.resume();

        const audioBuf = await ctx.decodeAudioData(bytes.buffer.slice(0));
        if (talkToken !== ttsAbortRef.current || voiceMutedRef.current) {
          setSpeaking(false);
          return;
        }

        const source = ctx.createBufferSource();
        source.buffer = audioBuf;
        source.playbackRate.value = voiceRateRef.current;

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        source.connect(analyser);
        analyser.connect(ctx.destination);
        playbackSourceRef.current = source;

        const dataArr = new Uint8Array(analyser.frequencyBinCount);
        const tickVisualizer = () => {
          if (talkToken !== ttsAbortRef.current) return;
          analyser.getByteFrequencyData(dataArr);
          let sum = 0;
          for (let i = 0; i < dataArr.length; i++) sum += dataArr[i];
          setAudioLevel(Math.min(1, sum / dataArr.length / 95));
          speakRafRef.current = requestAnimationFrame(tickVisualizer);
        };
        tickVisualizer();

        source.onended = () => {
          if (speakRafRef.current) {
            cancelAnimationFrame(speakRafRef.current);
            speakRafRef.current = 0;
          }
          playbackSourceRef.current = null;
          setSpeaking(false);
          setAudioLevel(0);
          if (talkToken === ttsAbortRef.current) {
            scheduleHandsFreeRelisten(allowAutoRelisten);
          }
        };

        source.start(0);
      } catch {
        fallbackBrowserVoice();
      }
    },
    [scheduleHandsFreeRelisten, stopSpeech]
  );

  // Execute real Astrivo website control & database actions
  const executeJarvisAction = useCallback(
    async (action: NovaActionProposal) => {
      try {
        if (action.type === "navigate_page") {
          const route = String(action.payload.route || "/dashboard");
          setActionLog((prev) => [{ id: action.id, label: `Navigated to ${route}`, route }, ...prev].slice(0, 5));
          toast(`JARVIS opened ${route.replace("/", "") || "dashboard"}`);
          navigate(route);
          return;
        }

        if (action.type === "start_timer") {
          const subject = String(action.payload.subject || "Deep Study");
          const minutes = Number(action.payload.minutes || 25);
          const isBreak = Boolean(action.payload.isBreak);
          startTimer(subject, minutes, isBreak);
          setActionLog((prev) =>
            [{ id: action.id, label: `Started ${minutes}m ${isBreak ? "Break" : subject}`, route: "/focus" }, ...prev].slice(0, 5)
          );
          toast(`JARVIS started ${minutes}m ${isBreak ? "break" : subject} timer.`);
          return;
        }

        if (action.type === "control_timer") {
          const cmd = String(action.payload.command || "");
          if (cmd === "pause" || cmd === "resume") togglePauseTimer();
          else if (cmd === "stop") stopTimer();
          else if (cmd === "zen") setZenOpen(true);
          setActionLog((prev) => [{ id: action.id, label: `Timer: ${cmd}`, route: "/focus" }, ...prev].slice(0, 5));
          toast(`Timer updated: ${cmd}`);
          return;
        }

        if (action.type === "toggle_ambience") {
          const ch = String(action.payload.channel || "rain");
          const vol = Number(action.payload.volume ?? 55);
          if (ch === "off") {
            (["rain", "cafe", "fire", "brown"] as MixerChannel[]).forEach((c) => setMixerChannel(c, 0));
            setRainActive(false);
            setActionLog((prev) => [{ id: action.id, label: "Ambient sound stopped" }, ...prev].slice(0, 5));
          } else {
            (["rain", "cafe", "fire", "brown"] as MixerChannel[]).forEach((c) => setMixerChannel(c, 0));
            setMixerChannel(ch as MixerChannel, vol);
            setRainActive(true);
            setActionLog((prev) => [{ id: action.id, label: `Ambient ${ch} (${vol}%)` }, ...prev].slice(0, 5));
            toast(`Calming ${ch} ambience enabled.`);
          }
          return;
        }

        if (action.type === "switch_theme") {
          const mode = action.payload.colorMode === "light" ? "light" : "dark";
          updateData((prev) => ({
            ...prev,
            prefs: { ...prev.prefs, autoTheme: false, colorMode: mode },
          }));
          setActionLog((prev) => [{ id: action.id, label: `Theme: ${mode}` }, ...prev].slice(0, 5));
          toast(`Theme switched to ${mode} mode.`);
          return;
        }

        if (action.type === "launch_quiz") {
          const qs = Array.isArray(action.payload.questions) ? action.payload.questions : [];
          if (!qs.length) return;
          setQuiz(qs);
          setQuizAnswers({});
          setQuizDone(false);
          setQuizDeadline(null);
          setActionLog((prev) => [{ id: action.id, label: `${qs.length}-Q Quiz ready`, route: "/quizzes" }, ...prev].slice(0, 5));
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
          setActionLog((prev) => [{ id: action.id, label: res.message || "Saved Note", route: "/notes" }, ...prev].slice(0, 5));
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
          setActionLog((prev) => [{ id: action.id, label: res.message || "Saved Flashcards", route: "/flashcards" }, ...prev].slice(0, 5));
        } else if (res.type === "create_tasks" && Array.isArray(res.tasks)) {
          updateData((prev) => ({ ...prev, tasks: [...prev.tasks, ...res.tasks] }));
          setActionLog((prev) => [{ id: action.id, label: res.message || "Added Planner Tasks", route: "/planner" }, ...prev].slice(0, 5));
        } else if (res.type === "complete_task" && res.matchedId) {
          updateData((prev) => ({
            ...prev,
            tasks: prev.tasks.map((t) =>
              t.id === res.matchedId || t.title.toLowerCase() === String(res.title || "").toLowerCase()
                ? { ...t, done: true }
                : t
            ),
          }));
          setActionLog((prev) => [{ id: action.id, label: res.message || "Completed Task", route: "/planner" }, ...prev].slice(0, 5));
        }
        toast(res.message || "JARVIS updated Astrivo.");
      } catch (err) {
        toast(err instanceof Error ? err.message : "Could not complete workspace action.");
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

  // Unified Fast Streaming Pipeline (supports both text AND direct Brave/Firefox/Android recorded audio)
  const sendPrompt = useCallback(
    async (rawText: string, options?: { fromVoice?: boolean; audioBase64?: string; audioMime?: string }) => {
      const hasAudio = Boolean(options?.audioBase64);
      const prompt = rawText.trim() || (hasAudio ? "[Voice message]" : "");
      if ((!prompt && !hasAudio) || thinking) return;

      stopSpeech();
      stopListening();
      setVoiceNotice("");
      setHideResponseCard(false);
      const isEmpathy = isEmpathyPrompt(prompt);
      if (isEmpathy) setEmpathyActive(true);
      else setEmpathyActive(false);

      setStreamingContent("");
      setThinking(true);
      if (!hasAudio) setInput("");

      setMessages((prev) => [
        ...prev,
        { id: `ju_${Date.now()}`, role: "user", content: hasAudio && prompt === "[Voice message]" ? "Voice message sent" : prompt },
      ]);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        await streamNovaChat(
          {
            conversationId: activeConvId || undefined,
            message: prompt,
            audioBase64: options?.audioBase64,
            audioMime: options?.audioMime,
            fastVoice: hasAudio || (!attachedDocIds.length && prompt.length <= 220),
            mode: "jarvis",
            documentIds: attachedDocIds,
            activeNoteTitle: activeNotebook,
            activeNoteText: notesText,
            includeWorkspaceContext: true,
          },
          {
            signal: controller.signal,
            onConversation: (conv) => {
              setActiveConvId(conv.id);
              listNovaConversations().then(setConversations).catch(() => {});
            },
            onDelta: (delta) => {
              setStreamingContent((prev) => prev + delta);
            },
            onDone: async (done) => {
              setThinking(false);
              setStreamingContent("");
              if (isEmpathyPrompt(done.content)) setEmpathyActive(true);
              setMessages((prev) => [
                ...prev,
                { id: done.messageId, role: "assistant", content: done.content, actions: done.actions || [] },
              ]);

              if (done.actions?.length && autoExecRef.current) {
                for (const act of done.actions) {
                  await executeJarvisAction(act);
                }
              }

              speakResponse(
                done.content,
                Boolean(options?.fromVoice),
                isEmpathy || isEmpathyPrompt(done.content) ? "empathy" : undefined
              );
            },
            onError: (err) => {
              setThinking(false);
              setStreamingContent("");
              const fallbackMsg =
                err.unavailable || err.code === "NO_AI_PROVIDER_CONFIGURED"
                  ? "JARVIS is currently unavailable while the backend AI service is offline."
                  : err.message || "JARVIS could not reach the neural core right now.";
              setVoiceNotice(fallbackMsg);
            },
          }
        );
      } catch (err: any) {
        setThinking(false);
        setStreamingContent("");
        if (err?.name !== "AbortError") {
          setVoiceNotice(err?.message || "Connection interrupted. Please try again.");
        }
      } finally {
        abortRef.current = null;
      }
    },
    [
      activeConvId,
      activeNotebook,
      attachedDocIds,
      executeJarvisAction,
      notesText,
      speakResponse,
      stopListening,
      stopSpeech,
      thinking,
    ]
  );

  useEffect(() => {
    sendPromptRef.current = sendPrompt;
  }, [sendPrompt]);

  // Universal Smart VAD + MediaRecorder Voice Capture (Works natively on Brave, Chrome, Edge, Firefox & Android!)
  const startVadRecorder = useCallback(async () => {
    if (thinking) return;
    stopSpeech();
    setVoiceNotice("");
    vadStoppingRef.current = false;

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setVoiceNotice("Microphone recording is unavailable on this browser. Type your message below.");
      inputRef.current?.focus();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      mediaStreamRef.current = stream;

      const mimeCandidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
      const pickedMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || "";
      const recorder = pickedMime ? new MediaRecorder(stream, { mimeType: pickedMime }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      const chunks: Blob[] = [];
      let heardSpeech = false;
      const startTime = performance.now();

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = async () => {
        const elapsed = performance.now() - startTime;
        const mime = recorder.mimeType || pickedMime || "audio/webm";
        stopMicHardware();
        setListening(false);
        setLiveHeardText("");
        mediaRecorderRef.current = null;

        if (!chunks.length || (!heardSpeech && elapsed < 500)) {
          setVoiceNotice("No speech detected — tap the mic orb and speak naturally.");
          return;
        }
        try {
          const blob = new Blob(chunks, { type: mime });
          if (blob.size < 900) {
            setVoiceNotice("Recording too brief — speak a little louder or tap & hold.");
            return;
          }
          const b64 = await blobToBase64(blob);
          sendPromptRef.current("", { fromVoice: true, audioBase64: b64, audioMime: mime.split(";")[0] });
        } catch {
          setVoiceNotice("Could not process audio snippet.");
        }
      };

      // Live AudioContext Energy Monitor & Automatic Silence Cutoff (stops ~700ms after user stops speaking)
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      micAudioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      const timeDomain = new Uint8Array(analyser.fftSize);

      let ambientFloor = 0.015;
      let ambientSamples = 0;
      let ambientSum = 0;
      let lastSpeechMs = performance.now();

      recorder.start(100);
      setListening(true);
      setSpeechDetected(false);
      setLiveHeardText("Listening — speak now...");

      const monitor = () => {
        if (!mediaRecorderRef.current || mediaRecorderRef.current.state === "inactive") return;
        analyser.getByteTimeDomainData(timeDomain);
        let sq = 0;
        for (let i = 0; i < timeDomain.length; i++) {
          const norm = (timeDomain[i] - 128) / 128;
          sq += norm * norm;
        }
        const rms = Math.sqrt(sq / timeDomain.length);
        setAudioLevel(Math.min(1, rms * 5.2));

        const nowMs = performance.now();
        // Quick 180ms room calibration
        if (nowMs - startTime < 180) {
          ambientSum += rms;
          ambientSamples++;
          ambientFloor = Math.max(0.01, ambientSum / Math.max(1, ambientSamples));
        } else {
          const speechThresh = Math.max(0.028, ambientFloor * 2.15);
          if (rms > speechThresh) {
            if (!heardSpeech) {
              heardSpeech = true;
              setSpeechDetected(true);
              setLiveHeardText("Hearing your voice...");
            }
            lastSpeechMs = nowMs;
          } else if (heardSpeech && nowMs - lastSpeechMs > 720 && nowMs - startTime > 450 && !vadStoppingRef.current) {
            vadStoppingRef.current = true;
            setLiveHeardText("Sending...");
            try { recorder.stop(); } catch {}
            return;
          } else if (!heardSpeech && nowMs - startTime > 7000 && !vadStoppingRef.current) {
            vadStoppingRef.current = true;
            try { recorder.stop(); } catch {}
            return;
          } else if (nowMs - startTime > 20000 && !vadStoppingRef.current) {
            vadStoppingRef.current = true;
            try { recorder.stop(); } catch {}
            return;
          }
        }
        micRafRef.current = requestAnimationFrame(monitor);
      };
      micRafRef.current = requestAnimationFrame(monitor);
    } catch (err: any) {
      stopMicHardware();
      setListening(false);
      if (err?.name === "NotAllowedError") {
        setVoiceNotice("Microphone permission denied — allow mic access in the address bar or type below.");
      } else {
        setVoiceNotice("Could not access microphone — check your audio input or type below.");
      }
    }
  }, [stopMicHardware, stopSpeech, thinking]);

  // Native SpeechRecognition Mode (with instant interim capture + 600ms cutoff + automatic VAD fallback for Brave!)
  const startSpeechRecognitionEngine = useCallback(() => {
    const w = window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setCaptureEngine("vad");
      startVadRecorder();
      return;
    }

    stopSpeech();
    setVoiceNotice("");

    try {
      const rec = new SR();
      recognitionRef.current = rec;
      rec.lang = "en-IN";
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      let finalCaptured = "";
      let latestInterim = "";
      let silenceTimer: ReturnType<typeof setTimeout> | null = null;
      let switchedToVad = false;

      const clearSilence = () => {
        if (silenceTimer) {
          clearTimeout(silenceTimer);
          silenceTimer = null;
        }
      };

      rec.onstart = () => {
        setListening(true);
        setSpeechDetected(true);
        setLiveHeardText("Listening — speak now...");
      };

      rec.onresult = (event: any) => {
        let interim = "";
        let finalized = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0]?.transcript || "";
          if (event.results[i].isFinal) finalized += transcript;
          else interim += transcript;
        }
        if (finalized.trim()) finalCaptured = `${finalCaptured} ${finalized}`.trim();
        if (interim.trim()) latestInterim = interim.trim();
        const combined = (finalCaptured || latestInterim).trim();
        if (combined) {
          setLiveHeardText(combined);
          setAudioLevel(0.55);
          clearSilence();
          silenceTimer = setTimeout(() => {
            try { rec.stop(); } catch {}
          }, 620);
        }
      };

      rec.onerror = (event: any) => {
        clearSilence();
        const code = String(event?.error || "");
        if (code === "network" || code === "service-not-allowed") {
          // Brave blocks Google cloud STT — silently upgrade seamlessly to Neural VAD Recorder!
          switchedToVad = true;
          setCaptureEngine("vad");
          stopListening();
          startVadRecorder();
          return;
        }
        if (code === "not-allowed") {
          setVoiceNotice("Microphone permission denied. Allow mic access or type below.");
        }
        stopListening();
      };

      rec.onend = () => {
        clearSilence();
        if (switchedToVad) return;
        const spoken = (finalCaptured || latestInterim).trim();
        stopListening();
        setLiveHeardText("");
        if (spoken) {
          sendPromptRef.current(spoken, { fromVoice: true });
        }
      };

      rec.start();
    } catch {
      setCaptureEngine("vad");
      startVadRecorder();
    }
  }, [startVadRecorder, stopListening, stopSpeech]);

  const startListening = useCallback(() => {
    if (engineRef.current === "speech") {
      startSpeechRecognitionEngine();
    } else {
      startVadRecorder();
    }
  }, [startSpeechRecognitionEngine, startVadRecorder]);

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  const toggleFullscreen = useCallback(async () => {
    const next = !fullscreenHud;
    setFullscreenHud(next);
    try {
      if (next && !document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
      } else if (!next && document.fullscreenElement) {
        await document.exitFullscreen?.();
      }
    } catch {
      // Browser portal full-viewport mode remains active seamlessly even if OS fullscreen is disallowed
    }
  }, [fullscreenHud]);

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        // Keep portal state synced if user exited native OS fullscreen via browser Esc
        setFullscreenHud(false);
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    };
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);

      if (e.key === "Escape") {
        if (transcriptOpen) setTranscriptOpen(false);
        else if (fullscreenHud) {
          setFullscreenHud(false);
          if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
        }
        else if (listening) stopListening();
        else if (speaking) stopSpeech();
        return;
      }

      if (!inInput && e.key === "/") {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (!inInput && e.key.toLowerCase() === "c") {
        e.preventDefault();
        setMinimalHud((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreenHud, listening, speaking, stopListening, stopSpeech, transcriptOpen]);

  const handleSubsystemSelect = (node: JarvisSubsystemNode) => {
    setActiveCluster(node.clusterIndex);
    if (node.id === "wellness") setEmpathyActive(true);
    sendPrompt(node.prompt, { fromVoice: false });
  };

  const handleUploadStudyFile = async (files: FileList | null) => {
    if (!files?.length) return;
    const file = files[0];
    setUploadingDoc(true);
    try {
      const extracted = await extractStructuredDocument(file);
      const uploaded = await uploadNovaDocument(extracted);
      setAttachedDocIds((prev) => [...new Set([...prev, uploaded.id])]);
      setAttachedNames((prev) => [...new Set([...prev, uploaded.fileName])]);
      toast(`JARVIS indexed "${uploaded.fileName}" (${uploaded.pageCount}p).`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to attach file.");
    } finally {
      setUploadingDoc(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const openConversation = async (c: NovaConversation) => {
    try {
      const res = await getNovaMessages(c.id);
      setActiveConvId(c.id);
      setMessages(res.messages || []);
      setAttachedDocIds(res.conversation.documentIds || []);
      setTranscriptOpen(false);
      setHideResponseCard(false);
    } catch {
      toast("Could not load conversation.");
    }
  };

  const startFreshSession = () => {
    stopSpeech();
    stopListening();
    abortRef.current?.abort();
    setActiveConvId("");
    setMessages([]);
    setStreamingContent("");
    setActionLog([]);
    setEmpathyActive(false);
    setActiveCluster(null);
    setVoiceNotice("");
    setHideResponseCard(false);
  };

  const visualState: JarvisVisualState = useMemo(() => {
    if (listening) return "listening";
    if (thinking) return "thinking";
    if (speaking) return empathyActive ? "empathy" : "speaking";
    if (empathyActive) return "empathy";
    return "idle";
  }, [empathyActive, listening, speaking, thinking]);

  const statusPillMeta = useMemo(() => {
    if (listening) {
      return {
        dot: "#22D3EE",
        text: speechDetected ? `VOICE LOCKED · LIVE ${nowClock}` : `LISTENING · VOICE ${nowClock}`,
      };
    }
    if (thinking) return { dot: "#F59E0B", text: `PROCESSING · NEURAL ${nowClock}` };
    if (speaking) return { dot: "#FDE047", text: `SPEAKING · JARVIS ${nowClock}` };
    if (empathyActive) return { dot: "#FB7185", text: `EMPATHY CARE · LIVE ${nowClock}` };
    return { dot: "#E2E8F0", text: `STANDING BY · LIVE ${nowClock}` };
  }, [empathyActive, listening, nowClock, speaking, speechDetected, thinking]);

  const latestAssistantMsg = useMemo(
    () => [...messages].reverse().find((m) => m.role === "assistant") || null,
    [messages]
  );

  const displayName = (authUser?.name || memberName || "Student").split(/\s+/)[0];
  const liveDisplayResponse = streamingContent || latestAssistantMsg?.content || "";

  const cockpitUi = (
    <div
      data-tour="jarvis-cockpit"
      className={`${
        fullscreenHud
          ? "fixed inset-0 z-[120] h-dvh w-dvw"
          : "relative w-full h-[calc(100dvh-114px)] lg:h-[calc(100dvh-56px)]"
      } bg-[#04060B] text-slate-100 overflow-hidden flex flex-col justify-between select-none`}
    >
      {/* 3D Interactive Cosmic Constellation & Solar Core */}
      <JarvisConstellation
        visualState={visualState}
        audioLevel={audioLevel}
        activeCluster={activeCluster}
        minimalHud={minimalHud}
        onSelectSubsystem={handleSubsystemSelect}
      />

      {/* TOP HUD BAR */}
      <header className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-6 pt-3 sm:pt-4 pointer-events-none">
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={() => setTranscriptOpen(true)}
            className="inline-flex items-center gap-1.5 h-[32px] px-2.5 rounded-full border border-white/14 bg-[#070B12]/78 backdrop-blur-md text-[11.5px] font-mono-tabular text-slate-300 hover:text-white hover:border-cyan-400/50 transition cursor-pointer"
          >
            <History className="w-3.5 h-3.5 text-cyan-300" />
            <span className="hidden sm:inline">Memory</span>
            {messages.length > 0 && (
              <span className="px-1.5 rounded-full bg-cyan-500/20 text-cyan-200 text-[10px]">
                {messages.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={startFreshSession}
            title="New JARVIS session"
            className="inline-flex items-center gap-1 h-[32px] px-2.5 rounded-full border border-white/14 bg-[#070B12]/78 backdrop-blur-md text-[11.5px] font-mono-tabular text-slate-300 hover:text-white hover:border-white/35 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>

        {/* Centered Glowing Telemetry Pill */}
        <div
          style={{
            boxShadow: `0 0 24px ${statusPillMeta.dot}35, inset 0 0 12px ${statusPillMeta.dot}18`,
            borderColor: `${statusPillMeta.dot}72`,
          }}
          className="pointer-events-auto inline-flex items-center gap-2.5 h-[34px] px-4 rounded-full border bg-[#070C14]/88 backdrop-blur-md"
        >
          <span
            style={{ backgroundColor: statusPillMeta.dot, boxShadow: `0 0 10px ${statusPillMeta.dot}` }}
            className={`w-2 h-2 rounded-full ${listening || thinking || speaking ? "animate-ping" : ""}`}
          />
          <span className="font-mono-tabular text-[11px] sm:text-[11.5px] font-semibold tracking-[0.14em] text-slate-100 uppercase whitespace-nowrap">
            {statusPillMeta.text}
          </span>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              const next = !rainActive;
              setMixerChannel("rain", next ? 55 : 0);
              setRainActive(next);
              toast(next ? "Calming rain ambience playing" : "Rain ambience muted");
            }}
            title="Toggle calming rain ambience"
            className={`inline-flex items-center gap-1 h-[32px] px-2.5 rounded-full border backdrop-blur-md text-[11px] font-mono-tabular transition cursor-pointer ${
              rainActive
                ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-200"
                : "border-white/14 bg-[#070B12]/78 text-slate-300 hover:text-white"
            }`}
          >
            <CloudRain className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Rain</span>
          </button>

          <button
            type="button"
            onClick={() => setBreatheOpen((v) => !v)}
            title="Guided 4-7-8 calm breathing"
            className={`inline-flex items-center gap-1 h-[32px] px-2.5 rounded-full border backdrop-blur-md text-[11px] font-mono-tabular transition cursor-pointer ${
              breatheOpen
                ? "border-rose-400/60 bg-rose-500/20 text-rose-200"
                : "border-white/14 bg-[#070B12]/78 text-slate-300 hover:text-white"
            }`}
          >
            <Wind className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Breathe</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (speaking) stopSpeech();
              setVoiceMuted((m) => !m);
            }}
            title={voiceMuted ? "Unmute JARVIS voice" : "Mute JARVIS voice"}
            className={`w-[32px] h-[32px] inline-flex items-center justify-center rounded-full border backdrop-blur-md transition cursor-pointer ${
              voiceMuted
                ? "border-rose-400/50 bg-rose-500/15 text-rose-300"
                : "border-white/14 bg-[#070B12]/78 text-slate-200 hover:border-cyan-400/50"
            }`}
          >
            {voiceMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            title={fullscreenHud ? "Exit Fullscreen Cockpit (Esc)" : "Fullscreen Cockpit"}
            className="w-[32px] h-[32px] inline-flex items-center justify-center rounded-full border border-white/14 bg-[#070B12]/78 backdrop-blur-md text-slate-200 hover:border-cyan-400/50 transition cursor-pointer"
          >
            {fullscreenHud ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </header>

      {/* MIDDLE OPEN COSMOS + LOWER NON-OVERLAPPING RESPONSE DOCK */}
      <div className="relative z-15 flex-1 flex flex-col justify-end items-center px-3 sm:px-6 pb-2 pointer-events-none">
        {/* Subtle Intro Prompt ONLY before any message starts, tucked neatly in lower-center so the solar core & all 6 nodes remain untouched! */}
        {!liveDisplayResponse && !thinking && !listening && !breatheOpen && (
          <div className="pointer-events-auto text-center max-w-lg mb-2 px-4 py-3 rounded-[14px] border border-white/10 bg-[#060911]/72 backdrop-blur-md shadow-xl">
            <h1 className="font-editorial text-[26px] sm:text-[32px] leading-[1.1] font-normal text-white">
              Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 17 ? "afternoon" : "evening"}, {displayName}.
            </h1>
            <p className="mt-1 text-[12px] sm:text-[12.5px] text-slate-300/90">
              Tap the cyan orb below and speak naturally—auto-submits as soon as you finish speaking.
            </p>
            <div className="mt-2.5 flex flex-wrap justify-center gap-1.5">
              {VOICE_QUICK_INTENTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendPrompt(q, { fromVoice: false })}
                  className="rounded-full border border-white/15 bg-white/5 hover:border-cyan-400/55 hover:bg-cyan-500/12 px-2.5 py-1 text-[11px] text-slate-200 transition cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 4-7-8 Breathing Card */}
        {breatheOpen && (
          <div className="pointer-events-auto mb-2.5 w-full max-w-[340px] rounded-[14px] border border-rose-400/45 bg-[#090C14]/90 backdrop-blur-xl p-3.5 text-center shadow-[0_0_32px_rgba(251,113,133,0.22)]">
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-mono-tabular text-[10.5px] uppercase tracking-[0.12em] text-rose-300 flex items-center gap-1.5">
                <HeartHandshake className="w-3.5 h-3.5" /> Grounding Reset
              </span>
              <button type="button" onClick={() => setBreatheOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="text-[20px] font-editorial text-rose-100">{breathePhase}</div>
            <p className="text-[11.5px] text-slate-300 mt-1">
              Drop your shoulders and breathe gently. You only need one small step next.
            </p>
          </div>
        )}

        {/* Live Voice Hearing Caption */}
        {listening && (
          <div className="pointer-events-auto mb-2.5 max-w-lg rounded-full border border-cyan-400/60 bg-[#060B14]/90 backdrop-blur-md px-4 py-1.5 text-center shadow-[0_0_24px_rgba(34,211,238,0.28)] flex items-center gap-2">
            <AudioLines className="w-3.5 h-3.5 text-cyan-300 animate-pulse shrink-0" />
            <span className="text-[12.5px] text-white font-medium">
              {liveHeardText || "Listening..."}
            </span>
            <button
              type="button"
              onClick={stopListening}
              className="ml-1 px-2 py-0.5 rounded-full bg-cyan-400/20 text-cyan-200 text-[10.5px] font-mono-tabular cursor-pointer hover:bg-cyan-400/35"
            >
              Done
            </button>
          </div>
        )}

        {/* Non-Overlapping Bottom Subtitle / Response Strip (sits cleanly below all 6 orbital nodes!) */}
        {(liveDisplayResponse || thinking) && !hideResponseCard && (
          <div className="pointer-events-auto w-full max-w-[660px] mb-1.5 rounded-[12px] border border-white/16 bg-[#060A12]/88 backdrop-blur-xl px-3.5 py-2.5 shadow-[0_12px_40px_rgba(0,0,0,0.75)] max-h-[155px] overflow-y-auto">
            <div className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-white/10">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
                <span className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-200">
                  {thinking && !streamingContent ? "JARVIS is thinking..." : speaking ? "Speaking · JARVIS" : "JARVIS"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {speaking && (
                  <button
                    type="button"
                    onClick={stopSpeech}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 text-rose-200 text-[10px] font-mono-tabular cursor-pointer"
                  >
                    <Square className="w-2.5 h-2.5" /> Stop Voice
                  </button>
                )}
                {liveDisplayResponse && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(liveDisplayResponse).catch(() => {});
                      toast("Copied JARVIS reply.");
                    }}
                    className="inline-flex items-center gap-1 text-[10.5px] text-slate-300 hover:text-white cursor-pointer"
                  >
                    <Copy className="w-3 h-3" /> Copy
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setTranscriptOpen(true)}
                  className="text-[10.5px] font-mono-tabular text-cyan-300 hover:underline cursor-pointer"
                >
                  Thread
                </button>
                <button
                  type="button"
                  onClick={() => setHideResponseCard(true)}
                  title="Hide caption card"
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>

            <div className="text-[13px] leading-relaxed text-slate-100 whitespace-pre-wrap select-text">
              {liveDisplayResponse || <span className="text-slate-400 italic">Listening &amp; preparing response...</span>}
            </div>

            {latestAssistantMsg?.actions?.length || actionLog.length ? (
              <div className="flex flex-wrap items-center gap-1.5 mt-2 pt-2 border-t border-white/10">
                {(latestAssistantMsg?.actions || []).map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => executeJarvisAction(act)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-500/12 border border-cyan-400/38 text-cyan-200 text-[10.5px] cursor-pointer hover:bg-cyan-500/22"
                  >
                    <Zap className="w-2.5 h-2.5" /> {act.label}
                  </button>
                ))}
                {actionLog.slice(0, 2).map((item) => (
                  <button
                    key={`${item.id}-${item.label}`}
                    type="button"
                    onClick={() => item.route && navigate(item.route)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/14 border border-emerald-400/35 text-emerald-200 text-[10.5px] font-mono-tabular cursor-pointer"
                  >
                    <Compass className="w-2.5 h-2.5" /> {item.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        )}

        {liveDisplayResponse && hideResponseCard && (
          <button
            type="button"
            onClick={() => setHideResponseCard(false)}
            className="pointer-events-auto mb-1.5 px-3 py-1 rounded-full border border-white/15 bg-[#070B12]/82 text-[11px] font-mono-tabular text-cyan-200 cursor-pointer hover:border-cyan-400/50"
          >
            Show Last Reply
          </button>
        )}

        {voiceNotice && (
          <div className="pointer-events-auto mb-1.5 max-w-lg rounded-[8px] border border-amber-400/45 bg-[#0B0F18]/92 px-3 py-1 text-[11px] text-amber-200 flex items-center gap-2">
            <span>{voiceNotice}</span>
            <button type="button" onClick={() => setVoiceNotice("")} className="text-slate-400 hover:text-white cursor-pointer">
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* BOTTOM COMMAND DOCK */}
      <footer className="relative z-20 px-3 sm:px-6 pb-3 sm:pb-4 space-y-2">
        {/* Mobile Subsystem Strip */}
        {!minimalHud && (
          <div className="flex md:hidden items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {JARVIS_SUBSYSTEMS.map((node) => (
              <button
                key={node.id}
                type="button"
                onClick={() => handleSubsystemSelect(node)}
                style={{ borderColor: `rgba(${node.rgb.join(",")}, 0.55)` }}
                className="shrink-0 rounded-[5px] border bg-[#070B12]/88 px-2.5 py-1 text-left cursor-pointer"
              >
                <div style={{ color: node.color }} className="font-mono-tabular text-[10px] font-bold uppercase tracking-[0.09em] whitespace-nowrap">
                  {node.label}
                </div>
                <div className="font-mono-tabular text-[9.5px] text-slate-400 whitespace-nowrap">{node.subtitle}</div>
              </button>
            ))}
          </div>
        )}

        {attachedNames.length > 0 && (
          <div className="max-w-2xl mx-auto flex flex-wrap gap-1.5">
            {attachedNames.map((n, idx) => (
              <span key={idx} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/35 text-[11px] text-cyan-200 font-mono-tabular">
                <Paperclip className="w-3 h-3" /> {n}
              </span>
            ))}
          </div>
        )}

        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="hidden lg:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setHandsFreeLoop((v) => !v)}
              className={`h-[32px] px-2.5 rounded-[6px] border font-mono-tabular text-[10.5px] uppercase tracking-wider transition cursor-pointer ${
                handsFreeLoop
                  ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                  : "border-white/15 bg-[#070B12]/80 text-slate-400"
              }`}
            >
              Loop: {handsFreeLoop ? "ON" : "OFF"}
            </button>
            <button
              type="button"
              onClick={() => setCaptureEngine((e) => (e === "vad" ? "speech" : "vad"))}
              title="Toggle voice capture mode: Neural VAD (Universal/Brave) vs Browser Speech"
              className="h-[32px] px-2.5 rounded-[6px] border border-white/15 bg-[#070B12]/80 font-mono-tabular text-[10.5px] uppercase tracking-wider text-slate-300 hover:border-cyan-400/45 cursor-pointer"
            >
              Mic: {captureEngine === "vad" ? "Neural VAD" : "Web Speech"}
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input, { fromVoice: false });
            }}
            className="flex-1 min-w-[240px] max-w-[540px] mx-auto flex items-center gap-2 rounded-[10px] border border-white/18 bg-[#080C14]/90 backdrop-blur-xl p-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.65)]"
          >
            <button
              type="button"
              onClick={() => (listening ? stopListening() : startListening())}
              disabled={thinking}
              aria-label={listening ? "Stop listening" : "Speak to JARVIS"}
              title={listening ? "Listening (tap to send now)" : "Tap to talk to JARVIS"}
              className={`relative w-[38px] h-[38px] rounded-[8px] flex items-center justify-center shrink-0 transition cursor-pointer ${
                listening
                  ? "bg-cyan-400 text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.9)] animate-pulse"
                  : "bg-white/10 text-cyan-300 hover:bg-cyan-500/20 hover:text-cyan-100 border border-cyan-400/40"
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={novaStatus && !novaStatus.configured ? "JARVIS offline..." : "type to JARVIS · press /"}
              className="flex-1 min-w-0 bg-transparent outline-none text-[13.5px] sm:text-[13px] font-mono-tabular text-white placeholder:text-slate-400/80 px-1"
            />

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md,.csv,image/*"
              onChange={(e) => handleUploadStudyFile(e.target.files)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingDoc}
              title="Attach PDF, DOCX, Notes or Image"
              className="w-[32px] h-[32px] rounded-[7px] inline-flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
            >
              <Paperclip className="w-3.5 h-3.5" />
            </button>

            {thinking ? (
              <button
                type="button"
                onClick={() => {
                  abortRef.current?.abort();
                  setThinking(false);
                  setStreamingContent("");
                }}
                aria-label="Stop generation"
                className="w-[36px] h-[36px] rounded-[8px] bg-rose-500/25 border border-rose-400/50 text-rose-200 inline-flex items-center justify-center cursor-pointer shrink-0"
              >
                <Square className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send to JARVIS"
                className="w-[36px] h-[36px] rounded-[8px] bg-cyan-400/90 hover:bg-cyan-300 disabled:opacity-35 text-slate-950 inline-flex items-center justify-center cursor-pointer shrink-0 transition"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            )}
          </form>

          <button
            type="button"
            onClick={() => setMinimalHud((v) => !v)}
            title="Toggle floating node overlay (Press C)"
            className="hidden sm:inline-flex items-center gap-1.5 h-[32px] px-3 rounded-[6px] border border-white/16 bg-[#070B12]/88 font-mono-tabular text-[10.5px] font-semibold tracking-[0.12em] text-slate-200 hover:border-cyan-400/55 cursor-pointer"
          >
            <span>CORNER · C</span>
          </button>
        </div>
      </footer>

      {/* SLIDE-OVER VOICE STUDIO & THREAD DRAWER */}
      {transcriptOpen && (
        <div className="fixed inset-0 z-[130] flex justify-end bg-black/60 backdrop-blur-xs">
          <aside className="w-[min(420px,92vw)] h-full bg-[#070B13] border-l border-white/15 p-4 flex flex-col gap-3 text-slate-100 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-white/12">
              <div>
                <div className="font-mono-tabular text-[10.5px] uppercase tracking-[0.12em] text-cyan-300">
                  JARVIS Studio Voice &amp; Memory
                </div>
                <h2 className="font-editorial text-[24px] leading-none mt-0.5">Voice &amp; Session Settings</h2>
              </div>
              <button
                type="button"
                onClick={() => setTranscriptOpen(false)}
                className="w-8 h-8 rounded-[8px] inline-flex items-center justify-center hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-[10px] border border-white/12 bg-white/4 p-3 space-y-2.5 text-[12px]">
              <div className="flex items-center justify-between">
                <span>Human Studio Voice (Neural TTS)</span>
                <button
                  type="button"
                  onClick={() => setStudioVoiceEnabled((v) => !v)}
                  className={`px-2 py-0.5 rounded font-mono-tabular text-[11px] cursor-pointer ${
                    studioVoiceEnabled ? "bg-amber-400/25 text-amber-200" : "bg-white/10 text-slate-400"
                  }`}
                >
                  {studioVoiceEnabled ? "Studio Neural" : "Browser Fast"}
                </button>
              </div>

              <div>
                <div className="text-[11px] text-slate-400 mb-1">Vocal Timbre</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ["jarvis", "Charon (Co-Pilot)"],
                      ["empathy", "Aoede (Warm Care)"],
                      ["mentor", "Orus (Calm Mentor)"],
                      ["coach", "Puck (Upbeat Coach)"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setVoicePersona(id)}
                      className={`px-2 py-1 rounded-[6px] text-left font-mono-tabular text-[11px] border cursor-pointer ${
                        voicePersona === id
                          ? "border-cyan-400/60 bg-cyan-500/20 text-cyan-100"
                          : "border-white/10 bg-white/5 text-slate-300"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span>Capture Engine</span>
                <button
                  type="button"
                  onClick={() => setCaptureEngine((e) => (e === "vad" ? "speech" : "vad"))}
                  className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 font-mono-tabular text-[11px] cursor-pointer"
                >
                  {captureEngine === "vad" ? "Neural VAD (All Browsers)" : "Chrome Speech Stream"}
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span>Hands-Free Mic Loop</span>
                <button
                  type="button"
                  onClick={() => setHandsFreeLoop((v) => !v)}
                  className={`px-2 py-0.5 rounded font-mono-tabular text-[11px] cursor-pointer ${
                    handsFreeLoop ? "bg-cyan-500/25 text-cyan-200" : "bg-white/10 text-slate-400"
                  }`}
                >
                  {handsFreeLoop ? "Enabled" : "Off"}
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span>Auto-Execute Website Actions</span>
                <button
                  type="button"
                  onClick={() => setAutoExecuteActions((v) => !v)}
                  className={`px-2 py-0.5 rounded font-mono-tabular text-[11px] cursor-pointer ${
                    autoExecuteActions ? "bg-emerald-500/25 text-emerald-200" : "bg-white/10 text-slate-400"
                  }`}
                >
                  {autoExecuteActions ? "Enabled" : "Ask First"}
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span>Speech Pace</span>
                <div className="flex gap-1">
                  {[0.95, 1.04, 1.15].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setVoiceRate(r)}
                      className={`px-2 py-0.5 rounded font-mono-tabular text-[11px] cursor-pointer ${
                        voiceRate === r ? "bg-amber-400/25 text-amber-200 border border-amber-400/45" : "bg-white/8 text-slate-300"
                      }`}
                    >
                      {r}x
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {messages.length ? (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-[10px] p-3 text-[12.5px] leading-relaxed ${
                      m.role === "user"
                        ? "bg-cyan-500/12 border border-cyan-400/30 ml-6"
                        : "bg-white/6 border border-white/12 mr-4"
                    }`}
                  >
                    <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                      {m.role === "user" ? displayName : "JARVIS"}
                    </div>
                    <div className="whitespace-pre-wrap">{m.content}</div>
                  </div>
                ))
              ) : (
                <div className="text-[12px] text-slate-400 py-4 text-center">No messages in this live session yet.</div>
              )}

              {conversations.length > 0 && (
                <div className="pt-3 border-t border-white/12 space-y-1.5">
                  <div className="font-mono-tabular text-[10.5px] uppercase tracking-wider text-slate-400">
                    Saved Conversations
                  </div>
                  {conversations.slice(0, 8).map((c) => (
                    <div key={c.id} className="flex items-center justify-between gap-2 rounded-[7px] border border-white/10 bg-white/4 px-2.5 py-1.5">
                      <button
                        type="button"
                        onClick={() => openConversation(c)}
                        className="flex-1 min-w-0 text-left text-[12px] text-slate-200 truncate cursor-pointer hover:text-cyan-200"
                      >
                        {c.title}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          deleteNovaConversation(c.id)
                            .then(() => setConversations((prev) => prev.filter((x) => x.id !== c.id)))
                            .catch(() => {})
                        }
                        className="text-slate-400 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );

  if (fullscreenHud && typeof document !== "undefined") {
    return createPortal(cockpitUi, document.body);
  }
  return cockpitUi;
};
