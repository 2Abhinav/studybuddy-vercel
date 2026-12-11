import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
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
  uploadNovaDocument,
  type NovaActionProposal,
  type NovaConversation,
  type NovaMessage,
  type NovaStatusInfo,
} from "../services/novaService";
import { isMixerActive, setMixerChannel, type MixerChannel } from "../utils/audio";

const VOICE_QUICK_INTENTS = [
  "I feel overwhelmed and low on motivation right now",
  "Start a 25m focus sprint and turn on calming rain",
  "Summarize my pending tasks and build tonight's plan",
  "Check my VTU SGPA & study readiness",
  "Quiz me quickly on my active notes",
];

function stripMarkdownForSpeech(raw: string): string {
  return String(raw || "")
    .replace(/```[\s\S]*?```/g, " Code snippet displayed on your screen. ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[#>*_~|]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 1400);
}

function isEmpathyPrompt(text: string): boolean {
  return /\b(depress|sad|anxious|anxiety|stress|stressed|overwhelm|burnt out|burnout|give up|hopeless|lonely|cry|tired of|can't focus|cant focus|scared|panic|motivat|mental health|calm me)\b/i.test(
    text
  );
}

function pickPreferredVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const preferredNames = [
    "Google UK English Male",
    "Daniel",
    "Microsoft George",
    "Microsoft Ryan",
    "Google US English",
    "Microsoft Guy",
    "Natural",
  ];
  for (const name of preferredNames) {
    const hit = voices.find((v) => v.name.includes(name) && v.lang.startsWith("en"));
    if (hit) return hit;
  }
  return voices.find((v) => v.lang.startsWith("en")) || voices[0] || null;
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
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [breatheOpen, setBreatheOpen] = useState(false);
  const [breathePhase, setBreathePhase] = useState<"Inhale 4s" | "Hold 7s" | "Exhale 8s">("Inhale 4s");
  const [rainActive, setRainActive] = useState(() => isMixerActive());

  // Voice & Audio Engine State
  const [speechSupported] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    const w = window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any };
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  });
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [handsFreeLoop, setHandsFreeLoop] = useState(true);
  const [autoExecuteActions, setAutoExecuteActions] = useState(true);
  const [voiceRate, setVoiceRate] = useState<number>(1.05);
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

  // Refs for cleanup & async sync
  const recognitionRef = useRef<any>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const rafLevelRef = useRef<number>(0);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sendPromptRef = useRef<(text: string, opts?: { fromVoice?: boolean }) => void>(() => {});
  const startListeningRef = useRef<() => void>(() => {});
  const handsFreeRef = useRef(handsFreeLoop);
  const voiceMutedRef = useRef(voiceMuted);
  const voiceRateRef = useRef(voiceRate);
  const autoExecRef = useRef(autoExecuteActions);

  useEffect(() => { handsFreeRef.current = handsFreeLoop; }, [handsFreeLoop]);
  useEffect(() => { voiceMutedRef.current = voiceMuted; }, [voiceMuted]);
  useEffect(() => { voiceRateRef.current = voiceRate; }, [voiceRate]);
  useEffect(() => { autoExecRef.current = autoExecuteActions; }, [autoExecuteActions]);

  // Live Clock Tick
  useEffect(() => {
    const id = setInterval(() => {
      setNowClock(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }));
    }, 10000);
    return () => clearInterval(id);
  }, []);

  // Load status + recent conversations on mount
  useEffect(() => {
    getNovaStatus().then(setNovaStatus).catch(() => {});
    listNovaConversations()
      .then((list) => setConversations(list.filter((c) => c.mode === "jarvis" || c.title)))
      .catch(() => {});
  }, []);

  // 4-7-8 Calming Breath Timer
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

  const stopAudioMonitor = useCallback(() => {
    if (rafLevelRef.current) {
      cancelAnimationFrame(rafLevelRef.current);
      rafLevelRef.current = 0;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const stopSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    stopAudioMonitor();
    setListening(false);
  }, [stopAudioMonitor]);

  // Global cleanups on unmount
  useEffect(() => {
    return () => {
      stopListening();
      stopSpeech();
      abortRef.current?.abort();
    };
  }, [stopListening, stopSpeech]);

  // Speak JARVIS response aloud naturally
  const speakResponse = useCallback(
    (text: string, allowAutoRelisten: boolean) => {
      if (voiceMutedRef.current || typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }
      const spoken = stripMarkdownForSpeech(text);
      if (!spoken) return;

      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(spoken);
        const voice = pickPreferredVoice();
        if (voice) utter.voice = voice;
        utter.rate = voiceRateRef.current;
        utter.pitch = 0.96;

        utter.onstart = () => setSpeaking(true);
        utter.onend = () => {
          setSpeaking(false);
          if (allowAutoRelisten && handsFreeRef.current) {
            setTimeout(() => {
              startListeningRef.current();
            }, 380);
          }
        };
        utter.onerror = () => setSpeaking(false);

        setSpeaking(true);
        window.speechSynthesis.speak(utter);
      } catch {
        setSpeaking(false);
      }
    },
    []
  );

  // Execute real Astrivo website control & data persistence actions
  const executeJarvisAction = useCallback(
    async (action: NovaActionProposal) => {
      try {
        if (action.type === "navigate_page") {
          const route = String(action.payload.route || "/dashboard");
          setActionLog((prev) => [{ id: action.id, label: `Navigated to ${route}`, route }, ...prev].slice(0, 6));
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
            [{ id: action.id, label: `Started ${minutes}m ${isBreak ? "Break" : subject}`, route: "/focus" }, ...prev].slice(0, 6)
          );
          toast(`JARVIS started ${minutes}m ${isBreak ? "break" : subject} timer.`);
          return;
        }

        if (action.type === "control_timer") {
          const cmd = String(action.payload.command || "");
          if (cmd === "pause" || cmd === "resume") togglePauseTimer();
          else if (cmd === "stop") stopTimer();
          else if (cmd === "zen") setZenOpen(true);
          setActionLog((prev) => [{ id: action.id, label: `Focus timer: ${cmd}`, route: "/focus" }, ...prev].slice(0, 6));
          toast(`Timer command executed: ${cmd}`);
          return;
        }

        if (action.type === "toggle_ambience") {
          const ch = String(action.payload.channel || "rain");
          const vol = Number(action.payload.volume ?? 55);
          if (ch === "off") {
            (["rain", "cafe", "fire", "brown"] as MixerChannel[]).forEach((c) => setMixerChannel(c, 0));
            setRainActive(false);
            setActionLog((prev) => [{ id: action.id, label: "Ambient sound stopped" }, ...prev].slice(0, 6));
            toast("Ambient soundscape muted.");
          } else {
            (["rain", "cafe", "fire", "brown"] as MixerChannel[]).forEach((c) => setMixerChannel(c, 0));
            setMixerChannel(ch as MixerChannel, vol);
            setRainActive(true);
            setActionLog((prev) => [{ id: action.id, label: `Ambient ${ch} enabled (${vol}%)` }, ...prev].slice(0, 6));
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
          setActionLog((prev) => [{ id: action.id, label: `Switched workspace to ${mode} mode` }, ...prev].slice(0, 6));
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
          setActionLog((prev) => [{ id: action.id, label: `Generated ${qs.length}-Q Quiz`, route: "/quizzes" }, ...prev].slice(0, 6));
          toast(`Quiz ready (${qs.length} questions). Opening Quizzes...`);
          navigate("/quizzes");
          return;
        }

        // Persistent DB actions (notes, flashcards, tasks, task completion)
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
          setActionLog((prev) => [{ id: action.id, label: res.message || "Saved Note", route: "/notes" }, ...prev].slice(0, 6));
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
          setActionLog((prev) =>
            [{ id: action.id, label: res.message || "Saved Flashcards", route: "/flashcards" }, ...prev].slice(0, 6)
          );
        } else if (res.type === "create_tasks" && Array.isArray(res.tasks)) {
          updateData((prev) => ({ ...prev, tasks: [...prev.tasks, ...res.tasks] }));
          setActionLog((prev) =>
            [{ id: action.id, label: res.message || "Added Planner Tasks", route: "/planner" }, ...prev].slice(0, 6)
          );
        } else if (res.type === "complete_task" && res.matchedId) {
          updateData((prev) => ({
            ...prev,
            tasks: prev.tasks.map((t) =>
              t.id === res.matchedId || t.title.toLowerCase() === String(res.title || "").toLowerCase()
                ? { ...t, done: true }
                : t
            ),
          }));
          setActionLog((prev) =>
            [{ id: action.id, label: res.message || "Completed Task", route: "/planner" }, ...prev].slice(0, 6)
          );
        }
        toast(res.message || "JARVIS updated your Astrivo workspace.");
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

  // Main JARVIS Query + Real SSE Streaming Pipeline
  const sendPrompt = useCallback(
    async (rawText: string, options?: { fromVoice?: boolean }) => {
      const prompt = rawText.trim();
      if (!prompt || thinking) return;

      stopSpeech();
      stopListening();
      setVoiceNotice("");
      setEmpathyActive(isEmpathyPrompt(prompt));
      setStreamingContent("");
      setThinking(true);
      setInput("");

      const optimisticUser: NovaMessage = {
        id: `ju_${Date.now()}`,
        role: "user",
        content: prompt,
      };
      setMessages((prev) => [...prev, optimisticUser]);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        await streamNovaChat(
          {
            conversationId: activeConvId || undefined,
            message: prompt,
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
              const assistantMsg: NovaMessage = {
                id: done.messageId,
                role: "assistant",
                content: done.content,
                actions: done.actions || [],
              };
              setMessages((prev) => [...prev, assistantMsg]);

              // Auto-execute workspace tools so JARVIS acts immediately when commanded
              if (done.actions?.length && autoExecRef.current) {
                for (const act of done.actions) {
                  await executeJarvisAction(act);
                }
              }

              speakResponse(done.content, Boolean(options?.fromVoice));
            },
            onError: (err) => {
              setThinking(false);
              setStreamingContent("");
              const fallbackMsg =
                err.unavailable || err.code === "NO_AI_PROVIDER_CONFIGURED"
                  ? "JARVIS is currently unavailable while the backend AI service is offline. Please try again later."
                  : err.message || "JARVIS could not reach the neural core right now.";
              setVoiceNotice(fallbackMsg);
              setMessages((prev) => [
                ...prev,
                { id: `jerr_${Date.now()}`, role: "assistant", content: fallbackMsg },
              ]);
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

  // Real-time Microphone Capture + Audio Amplitude Visualizer + Web Speech Recognition
  const startListening = useCallback(async () => {
    if (thinking) return;
    stopSpeech();
    setVoiceNotice("");

    const w = window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setVoiceNotice("Live voice recognition requires Chrome, Edge, or Android WebView. You can type commands below anytime.");
      inputRef.current?.focus();
      return;
    }

    // Start live mic amplitude analyzer (non-blocking if mic permissions are handled by SpeechRecognition)
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        const AudioCtx =
          window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const dataArr = new Uint8Array(analyser.frequencyBinCount);
        const sample = () => {
          analyser.getByteFrequencyData(dataArr);
          let sum = 0;
          for (let i = 0; i < dataArr.length; i++) sum += dataArr[i];
          const avg = sum / dataArr.length / 128;
          setAudioLevel(Math.min(1, avg));
          rafLevelRef.current = requestAnimationFrame(sample);
        };
        sample();
      }
    } catch {
      // Proceed cleanly even if visualizer AudioContext isn't granted
    }

    try {
      const rec = new SR();
      recognitionRef.current = rec;
      rec.lang = "en-IN";
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      let finalCaptured = "";

      rec.onstart = () => {
        setListening(true);
        setLiveHeardText("");
      };

      rec.onresult = (event: any) => {
        let interim = "";
        let finalized = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0]?.transcript || "";
          if (event.results[i].isFinal) {
            finalized += transcript;
          } else {
            interim += transcript;
          }
        }
        const combined = (finalized || interim).trim();
        setLiveHeardText(combined);
        if (finalized.trim()) {
          finalCaptured = `${finalCaptured} ${finalized}`.trim();
        }
      };

      rec.onerror = (event: any) => {
        const code = String(event?.error || "");
        if (code === "not-allowed" || code === "service-not-allowed") {
          setVoiceNotice("Microphone permission was denied. Enable mic access in your browser or type below.");
        } else if (code !== "aborted" && code !== "no-speech") {
          setVoiceNotice(`Voice capture note (${code}). Try tapping Mic again or typing below.`);
        }
        stopListening();
      };

      rec.onend = () => {
        const spoken = finalCaptured.trim();
        stopListening();
        setLiveHeardText("");
        if (spoken) {
          sendPromptRef.current(spoken, { fromVoice: true });
        }
      };

      rec.start();
    } catch {
      stopListening();
      setVoiceNotice("Could not initialize voice capture on this device.");
    }
  }, [stopListening, stopSpeech, thinking]);

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  // Global Keyboard Shortcuts: `/` to focus prompt, `c` for Corner minimal toggle, `Escape` to stop/close
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);

      if (e.key === "Escape") {
        if (transcriptOpen) setTranscriptOpen(false);
        else if (fullscreenHud) setFullscreenHud(false);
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
      toast(`JARVIS indexed "${uploaded.fileName}" (${uploaded.pageCount}p). Ask anything about it!`);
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
  };

  // Derive visual state & top telemetry pill text (matching reference screenshot!)
  const visualState: JarvisVisualState = useMemo(() => {
    if (listening) return "listening";
    if (thinking) return "thinking";
    if (speaking) return empathyActive ? "empathy" : "speaking";
    if (empathyActive) return "empathy";
    return "idle";
  }, [empathyActive, listening, speaking, thinking]);

  const statusPillMeta = useMemo(() => {
    if (listening) return { dot: "#22D3EE", text: `LISTENING · VOICE ${nowClock}` };
    if (thinking) return { dot: "#F59E0B", text: `THINKING · NEURAL ${nowClock}` };
    if (speaking) return { dot: "#FDE047", text: `SPEAKING · JARVIS ${nowClock}` };
    if (empathyActive) return { dot: "#FB7185", text: `EMPATHY CARE · LIVE ${nowClock}` };
    return { dot: "#E2E8F0", text: `STANDING BY · LIVE ${nowClock}` };
  }, [empathyActive, listening, nowClock, speaking, thinking]);

  const latestAssistantMsg = useMemo(
    () => [...messages].reverse().find((m) => m.role === "assistant") || null,
    [messages]
  );

  const displayName = (authUser?.name || memberName || "Student").split(/\s+/)[0];
  const liveDisplayResponse = streamingContent || latestAssistantMsg?.content || "";

  return (
    <div
      data-tour="jarvis-cockpit"
      className={`${
        fullscreenHud
          ? "fixed inset-0 z-85 h-dvh w-screen"
          : "relative w-full min-h-[calc(100dvh-116px)] lg:min-h-[calc(100dvh-56px)]"
      } bg-[#04060B] text-slate-100 overflow-hidden flex flex-col justify-between select-none`}
    >
      {/* 3D Interactive Neural Constellation Core */}
      <JarvisConstellation
        visualState={visualState}
        audioLevel={audioLevel}
        activeCluster={activeCluster}
        minimalHud={minimalHud}
        onSelectSubsystem={handleSubsystemSelect}
      />

      {/* TOP BAR: Signature Floating Telemetry Pill + Subtle System Controls */}
      <header className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-6 pt-3 sm:pt-5 pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto">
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

        {/* Exact Signature Centered Pill HUD ("STANDING BY LIVE HH:MM") */}
        <div
          style={{
            boxShadow: `0 0 22px ${statusPillMeta.dot}30, inset 0 0 12px ${statusPillMeta.dot}18`,
            borderColor: `${statusPillMeta.dot}70`,
          }}
          className="pointer-events-auto inline-flex items-center gap-2.5 h-[34px] px-4 rounded-full border bg-[#070C14]/86 backdrop-blur-md"
        >
          <span
            style={{ backgroundColor: statusPillMeta.dot, boxShadow: `0 0 10px ${statusPillMeta.dot}` }}
            className={`w-2 h-2 rounded-full ${listening || thinking || speaking ? "animate-ping" : ""}`}
          />
          <span className="font-mono-tabular text-[11px] sm:text-[11.5px] font-semibold tracking-[0.14em] text-slate-100 uppercase whitespace-nowrap">
            {statusPillMeta.text}
          </span>
        </div>

        {/* Right Controls: Audio, Empathy Reset, Fullscreen */}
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
            onClick={() => setFullscreenHud((f) => !f)}
            title={fullscreenHud ? "Exit Fullscreen Cockpit (Esc)" : "Fullscreen Cockpit"}
            className="w-[32px] h-[32px] inline-flex items-center justify-center rounded-full border border-white/14 bg-[#070B12]/78 backdrop-blur-md text-slate-200 hover:border-cyan-400/50 transition cursor-pointer"
          >
            {fullscreenHud ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </header>

      {/* CENTER STAGE: Hero Greeting OR Live JARVIS Voice Caption / Empathy Card */}
      <div className="relative z-15 flex-1 flex flex-col items-center justify-center px-4 pointer-events-none">
        {/* Calming 4-7-8 Breathing Overlay for Stressed Students */}
        {breatheOpen && (
          <div className="pointer-events-auto mb-4 w-full max-w-[340px] rounded-[14px] border border-rose-400/45 bg-[#090C14]/88 backdrop-blur-xl p-4 text-center shadow-[0_0_32px_rgba(251,113,133,0.22)]">
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono-tabular text-[10.5px] uppercase tracking-[0.12em] text-rose-300 flex items-center gap-1.5">
                <HeartHandshake className="w-3.5 h-3.5" /> Grounding Reset
              </span>
              <button
                type="button"
                onClick={() => setBreatheOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="text-[20px] font-editorial text-rose-100">{breathePhase}</div>
            <p className="text-[12px] text-slate-300 mt-1">
              Drop your shoulders. Unclench your jaw. You only have to take the next gentle step.
            </p>
          </div>
        )}

        {/* Live Hearing Caption Ticker */}
        {listening && (
          <div className="pointer-events-auto mb-3 max-w-xl rounded-full border border-cyan-400/55 bg-[#060B14]/88 backdrop-blur-md px-4 py-1.5 text-center shadow-[0_0_24px_rgba(34,211,238,0.28)]">
            <span className="font-mono-tabular text-[11px] uppercase tracking-[0.1em] text-cyan-300 mr-2">
              Hearing:
            </span>
            <span className="text-[13.5px] text-white">
              {liveHeardText || "Listening to your voice..."}
            </span>
          </div>
        )}

        {/* Initial Cosmic Center Prompt when no conversation yet */}
        {!liveDisplayResponse && !thinking && !listening && (
          <div className="pointer-events-auto text-center max-w-lg my-auto px-3 py-4 rounded-[18px] bg-[#04070D]/40 backdrop-blur-[2px]">
            <div className="font-mono-tabular text-[10.5px] uppercase tracking-[0.18em] text-amber-200/80 mb-1.5">
              ASTRIVO · JARVIS VOICE INTELLIGENCE
            </div>
            <h1 className="font-editorial text-[34px] sm:text-[42px] leading-[1.08] font-normal text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.9)]">
              Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 17 ? "afternoon" : "evening"}, {displayName}.
            </h1>
            <p className="mt-2 text-[13px] sm:text-[13.5px] text-slate-200/85 max-w-md mx-auto leading-relaxed drop-shadow-[0_1px_10px_rgba(0,0,0,0.95)]">
              Tap the orb below to speak freely—ask study doubts, control timers and tasks across Astrivo, or talk honestly whenever pressure feels heavy.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-1.5">
              {VOICE_QUICK_INTENTS.slice(0, 3).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendPrompt(q, { fromVoice: false })}
                  className="rounded-full border border-white/18 bg-[#080D16]/82 hover:border-cyan-400/60 hover:bg-cyan-500/10 px-3 py-1.5 text-[11.5px] text-slate-200 transition cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Live JARVIS Response Floating Glass Card */}
        {(liveDisplayResponse || thinking) && (
          <div className="pointer-events-auto w-full max-w-2xl mt-auto mb-3 rounded-[14px] border border-white/16 bg-[#070B13]/82 backdrop-blur-xl px-4 py-3.5 shadow-[0_12px_40px_rgba(0,0,0,0.65)] max-h-[42dvh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span className="font-mono-tabular text-[10.5px] font-semibold uppercase tracking-[0.12em] text-amber-200">
                  {thinking && !streamingContent ? "JARVIS is thinking..." : "JARVIS Response"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {speaking && (
                  <button
                    type="button"
                    onClick={stopSpeech}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 text-rose-200 text-[10.5px] font-mono-tabular cursor-pointer"
                  >
                    <Square className="w-2.5 h-2.5" /> Mute Turn
                  </button>
                )}
                {liveDisplayResponse && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(liveDisplayResponse).catch(() => {});
                      toast("Copied JARVIS reply.");
                    }}
                    className="inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-white cursor-pointer"
                  >
                    <Copy className="w-3 h-3" /> Copy
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setTranscriptOpen(true)}
                  className="text-[11px] font-mono-tabular text-cyan-300 hover:underline cursor-pointer"
                >
                  Full Thread
                </button>
              </div>
            </div>

            <div className="text-[13.5px] sm:text-[14px] leading-relaxed text-slate-100 whitespace-pre-wrap select-text">
              {liveDisplayResponse || (
                <span className="text-slate-400 italic">Synthesizing answer & workspace actions...</span>
              )}
            </div>

            {/* Action Buttons (Manual confirmation if autoExecute off, or executed status badge) */}
            {latestAssistantMsg?.actions?.length ? (
              <div className="flex flex-wrap gap-1.5 mt-3 pt-2.5 border-t border-white/10">
                {latestAssistantMsg.actions.map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => executeJarvisAction(act)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[7px] border border-cyan-400/40 bg-cyan-500/12 hover:bg-cyan-500/22 text-cyan-200 text-[11.5px] font-medium cursor-pointer"
                  >
                    <Zap className="w-3 h-3" /> {act.label}
                  </button>
                ))}
              </div>
            ) : null}

            {/* Recent Autonomous Action Log */}
            {actionLog.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                {actionLog.slice(0, 3).map((item) => (
                  <button
                    key={`${item.id}-${item.label}`}
                    type="button"
                    onClick={() => item.route && navigate(item.route)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-[10.5px] font-mono-tabular cursor-pointer hover:bg-emerald-500/25"
                  >
                    <Compass className="w-3 h-3" /> {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {voiceNotice && (
          <div className="pointer-events-auto mb-2 max-w-xl rounded-[8px] border border-amber-400/40 bg-[#0B0F18]/90 px-3 py-1.5 text-[11.5px] text-amber-200 flex items-center gap-2">
            <span>{voiceNotice}</span>
            <button type="button" onClick={() => setVoiceNotice("")} className="text-slate-400 hover:text-white cursor-pointer">
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* BOTTOM SECTION: Mobile Subsystem Strip + Cosmic Command Bar + Corner Toggle */}
      <footer className="relative z-20 px-3 sm:px-6 pb-3 sm:pb-5 space-y-2.5">
        {/* Mobile/Small Tablet Subsystem Dock (replaces floating absolute nodes so nothing overlaps on Android) */}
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
                <div
                  style={{ color: node.color }}
                  className="font-mono-tabular text-[10px] font-bold uppercase tracking-[0.09em] whitespace-nowrap"
                >
                  {node.label}
                </div>
                <div className="font-mono-tabular text-[9.5px] text-slate-400 whitespace-nowrap">
                  {node.subtitle}
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Attached Files Indicator */}
        {attachedNames.length > 0 && (
          <div className="max-w-2xl mx-auto flex flex-wrap gap-1.5">
            {attachedNames.map((n, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/35 text-[11px] text-cyan-200 font-mono-tabular"
              >
                <Paperclip className="w-3 h-3" /> {n}
              </span>
            ))}
          </div>
        )}

        {/* Bottom Dock: Signature "type to JARVIS · press /" Command Input + Central Glowing Voice Button + "CORNER · C" */}
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
          {/* Hands-Free Loop & Auto-Actions Quick Pills (Desktop left) */}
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
              onClick={() => setAutoExecuteActions((v) => !v)}
              className={`h-[32px] px-2.5 rounded-[6px] border font-mono-tabular text-[10.5px] uppercase tracking-wider transition cursor-pointer ${
                autoExecuteActions
                  ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
                  : "border-white/15 bg-[#070B12]/80 text-slate-400"
              }`}
            >
              Auto-Act: {autoExecuteActions ? "ON" : "OFF"}
            </button>
          </div>

          {/* Center Interactive Command Bar + Luminous Mic Orb */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input, { fromVoice: false });
            }}
            className="flex-1 min-w-[240px] max-w-[540px] mx-auto flex items-center gap-2 rounded-[10px] border border-white/18 bg-[#080C14]/88 backdrop-blur-xl p-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.65)]"
          >
            {/* Glowing Voice Activation Button */}
            <button
              type="button"
              onClick={() => (listening ? stopListening() : startListening())}
              disabled={thinking}
              aria-label={listening ? "Stop listening" : "Speak to JARVIS"}
              title={
                speechSupported
                  ? listening
                    ? "Tap to stop listening"
                    : "Tap to speak to JARVIS"
                  : "Browser speech capture unavailable — type your command"
              }
              className={`relative w-[38px] h-[38px] rounded-[8px] flex items-center justify-center shrink-0 transition cursor-pointer ${
                listening
                  ? "bg-cyan-400 text-slate-950 shadow-[0_0_22px_rgba(34,211,238,0.85)]"
                  : "bg-white/10 text-cyan-300 hover:bg-cyan-500/20 hover:text-cyan-100 border border-cyan-400/35"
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

          {/* Signature Right Corner Badge ("CORNER · C") toggling Zen constellation focus */}
          <button
            type="button"
            onClick={() => setMinimalHud((v) => !v)}
            title="Toggle floating node overlay (Press C)"
            className="hidden sm:inline-flex items-center gap-1.5 h-[32px] px-3 rounded-[6px] border border-white/16 bg-[#070B12]/86 font-mono-tabular text-[10.5px] font-semibold tracking-[0.12em] text-slate-200 hover:border-cyan-400/55 cursor-pointer"
          >
            <span>CORNER · C</span>
          </button>
        </div>
      </footer>

      {/* SLIDE-OVER MEMORY / TRANSCRIPT & VOICE SETTINGS DRAWER */}
      {transcriptOpen && (
        <div className="fixed inset-0 z-90 flex justify-end bg-black/60 backdrop-blur-xs">
          <aside className="w-[min(420px,92vw)] h-full bg-[#070B13] border-l border-white/15 p-4 flex flex-col gap-3 text-slate-100 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-white/12">
              <div>
                <div className="font-mono-tabular text-[10.5px] uppercase tracking-[0.12em] text-cyan-300">
                  JARVIS Neural Log
                </div>
                <h2 className="font-editorial text-[24px] leading-none mt-0.5">Session &amp; Voice Controls</h2>
              </div>
              <button
                type="button"
                onClick={() => setTranscriptOpen(false)}
                className="w-8 h-8 rounded-[8px] inline-flex items-center justify-center hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Voice Config Strip */}
            <div className="rounded-[10px] border border-white/12 bg-white/4 p-3 space-y-2 text-[12px]">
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
                <span>Voice Pace</span>
                <div className="flex gap-1">
                  {[0.95, 1.05, 1.2].map((r) => (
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

            {/* Conversation History Thread */}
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
                <div className="text-[12px] text-slate-400 py-4 text-center">
                  No messages in this live session yet.
                </div>
              )}

              {conversations.length > 0 && (
                <div className="pt-3 border-t border-white/12 space-y-1.5">
                  <div className="font-mono-tabular text-[10.5px] uppercase tracking-wider text-slate-400">
                    Saved Conversations
                  </div>
                  {conversations.slice(0, 8).map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-2 rounded-[7px] border border-white/10 bg-white/4 px-2.5 py-1.5"
                    >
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
};
