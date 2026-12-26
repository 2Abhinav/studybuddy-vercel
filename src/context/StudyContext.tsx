import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type {
  AuthUser,
  QuizQuestion,
  StudyData,
  StudyTask,
  TeamMemberOverride,
  TimerState,
  ToastMessage,
} from "../types/study";
import {
  getAdminSession,
  getStudentSession,
  loadRemoteStudyState,
  logoutAdmin,
  logoutStudent,
  migrateGuestStudyData,
  saveRemoteStudyState,
} from "../services/authService";
import { dispatchNotification } from "../services/notifyService";
import {
  getStoredSyncId,
  loadLocalData,
  pushCloudData,
  saveLocalData,
  setStoredSyncId,
} from "../services/syncService";
import { playBellChime } from "../utils/audio";
import {
  STORAGE_KEY,
  ensureDefaults,
  todayISO,
} from "../utils/study";
import { resolveFontId, resolvePaletteId } from "../data/themes";

interface StudyContextValue {
  data: StudyData;
  updateData: (updater: (prev: StudyData) => StudyData, pushCloud?: boolean, immediate?: boolean) => void;
  replaceData: (next: StudyData, pushCloud?: boolean) => void;
  cloudSyncId: string;
  setCloudSyncId: (id: string) => void;
  toasts: ToastMessage[];
  toast: (text: string) => void;
  // Timer
  timer: TimerState;
  timerRemSec: number;
  timerMsg: string;
  startTimer: (subject: string, minutes: number, isBreak?: boolean) => void;
  togglePauseTimer: () => void;
  stopTimer: () => void;
  completeTimer: (loggedMins?: number | null) => void;
  zenOpen: boolean;
  setZenOpen: (v: boolean) => void;
  // Notes
  notesText: string;
  setNotesText: (t: string) => void;
  activeNotebook: string;
  setActiveNotebook: (name: string) => void;
  // NOVA Quick Prompt Handoff
  pendingTutorQ: string | null;
  setPendingTutorQ: (q: string | null) => void;
  // Quiz & Mock
  quiz: QuizQuestion[] | null;
  setQuiz: (q: QuizQuestion[] | null) => void;
  quizAnswers: Record<number, string>;
  setQuizAnswers: React.Dispatch<React.SetStateAction<Record<number, string>>>;
  quizDone: boolean;
  setQuizDone: (v: boolean) => void;
  quizDeadline: number | null;
  setQuizDeadline: (v: number | null) => void;
  quizRemSec: number;
  gradeActiveQuiz: () => void;
  mockQuiz: QuizQuestion[] | null;
  setMockQuiz: (q: QuizQuestion[] | null) => void;
  mockAnswers: Record<number, string>;
  setMockAnswers: React.Dispatch<React.SetStateAction<Record<number, string>>>;
  mockDone: boolean;
  setMockDone: (v: boolean) => void;
  mockDeadline: number | null;
  setMockDeadline: (v: number | null) => void;
  mockRemSec: number;
  gradeMockExam: () => void;
  // Global UI drawers/modals
  cmdOpen: boolean;
  setCmdOpen: (v: boolean) => void;
  scratchOpen: boolean;
  setScratchOpen: (v: boolean) => void;
  taskModalOpen: boolean;
  editingTask: StudyTask | null;
  openTaskModal: (task?: StudyTask | null) => void;
  closeTaskModal: () => void;
  examModalOpen: boolean;
  setExamModalOpen: (v: boolean) => void;
  splashKey: number;
  replaySplash: () => void;
  // Rooms identity
  memberId: string;
  memberName: string;
  setMemberName: (n: string) => void;
  // Authenticated Sessions & RBAC
  authUser: AuthUser | null;
  authLoading: boolean;
  setAuthUser: React.Dispatch<React.SetStateAction<AuthUser | null>>;
  onStudentAuthenticated: (user: AuthUser) => Promise<void>;
  signOutStudent: () => Promise<void>;
  adminUser: AuthUser | null;
  adminLoading: boolean;
  setAdminUser: React.Dispatch<React.SetStateAction<AuthUser | null>>;
  refreshAdminSession: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
  teamProfiles: Record<string, TeamMemberOverride>;
  setTeamProfiles: React.Dispatch<React.SetStateAction<Record<string, TeamMemberOverride>>>;
  dbPersistent: boolean;
}

const StudyContext = createContext<StudyContextValue | null>(null);

export const StudyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<StudyData>(() => loadLocalData());
  const [cloudSyncId, setCloudSyncIdState] = useState<string>(() => getStoredSyncId());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [adminUser, setAdminUser] = useState<AuthUser | null>(null);
  const [adminLoading, setAdminLoading] = useState<boolean>(true);
  const [teamProfiles, setTeamProfiles] = useState<Record<string, TeamMemberOverride>>({});
  const [dbPersistent, setDbPersistent] = useState<boolean>(true);
  const remoteSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingOfflineSyncRef = useRef<boolean>(false);

  const [timer, setTimer] = useState<TimerState>(() => {
    const empty: TimerState = {
      end: null,
      pausedLeft: null,
      total: 0,
      minutes: 0,
      subject: "General",
      isBreak: false,
    };
    try {
      const raw = localStorage.getItem("astrivo_active_timer_v1");
      if (!raw) return empty;
      const parsed = JSON.parse(raw) as Partial<TimerState>;
      if (parsed.end && Number(parsed.end) > Date.now()) {
        return {
          end: Number(parsed.end),
          pausedLeft: null,
          total: Number(parsed.total || 0),
          minutes: Number(parsed.minutes || 25),
          subject: String(parsed.subject || "General"),
          isBreak: Boolean(parsed.isBreak),
        };
      }
      if (parsed.pausedLeft && Number(parsed.pausedLeft) > 0) {
        return {
          end: null,
          pausedLeft: Number(parsed.pausedLeft),
          total: Number(parsed.total || 0),
          minutes: Number(parsed.minutes || 25),
          subject: String(parsed.subject || "General"),
          isBreak: Boolean(parsed.isBreak),
        };
      }
      localStorage.removeItem("astrivo_active_timer_v1");
    } catch {}
    return empty;
  });
  const [timerRemSec, setTimerRemSec] = useState(() => {
    try {
      const raw = localStorage.getItem("astrivo_active_timer_v1");
      if (!raw) return 0;
      const parsed = JSON.parse(raw) as Partial<TimerState>;
      if (parsed.end && Number(parsed.end) > Date.now()) {
        return Math.ceil((Number(parsed.end) - Date.now()) / 1000);
      }
      if (parsed.pausedLeft && Number(parsed.pausedLeft) > 0) {
        return Math.ceil(Number(parsed.pausedLeft));
      }
    } catch {}
    return 0;
  });
  const [timerMsg, setTimerMsg] = useState("");
  const [zenOpen, setZenOpen] = useState(false);

  const [activeNotebook, setActiveNotebook] = useState<string>(() =>
    !data.notes_draft && Object.keys(data.notebooks).length ? Object.keys(data.notebooks)[0] : "(Scratchpad)"
  );
  const [notesText, setNotesText] = useState<string>(
    () => data.notes_draft || Object.values(data.notebooks)[0] || ""
  );

  const [pendingTutorQ, setPendingTutorQ] = useState<string | null>(null);

  const [quiz, setQuiz] = useState<QuizQuestion[] | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({});
  const [quizDone, setQuizDone] = useState(false);
  const [quizDeadline, setQuizDeadline] = useState<number | null>(null);
  const [quizRemSec, setQuizRemSec] = useState(0);

  const [mockQuiz, setMockQuiz] = useState<QuizQuestion[] | null>(null);
  const [mockAnswers, setMockAnswers] = useState<Record<number, string>>({});
  const [mockDone, setMockDone] = useState(false);
  const [mockDeadline, setMockDeadline] = useState<number | null>(null);
  const [mockRemSec, setMockRemSec] = useState(0);

  const [cmdOpen, setCmdOpen] = useState(false);
  const [scratchOpen, setScratchOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<StudyTask | null>(null);
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [splashKey, setSplashKey] = useState(1);

  const [memberId] = useState<string>(() => {
    const existing = localStorage.getItem("sb_mid");
    if (existing) return existing;
    const id = "m_" + Math.random().toString(36).slice(2, 10);
    localStorage.setItem("sb_mid", id);
    return id;
  });

  const [memberName, setMemberNameState] = useState<string>(
    () => localStorage.getItem("sb_mname") || "Scholar-" + Math.random().toString(36).slice(2, 6).toUpperCase()
  );

  const toast = useCallback((text: string) => {
    const id = String(Date.now() + Math.random());
    setToasts((prev) => [...prev, { id, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const persistData = useCallback(
    (next: StudyData, pushCloud = true, immediate = false) => {
      saveLocalData(next);
      if (pushCloud && authUser) {
        if (typeof navigator !== "undefined" && !navigator.onLine) {
          pendingOfflineSyncRef.current = true;
          return;
        }
        if (remoteSaveTimerRef.current) {
          clearTimeout(remoteSaveTimerRef.current);
          remoteSaveTimerRef.current = null;
        }
        const pushNow = () =>
          saveRemoteStudyState(next)
            .then(() => {
              pendingOfflineSyncRef.current = false;
            })
            .catch(() => {
              pendingOfflineSyncRef.current = true;
            });
        if (immediate) {
          pushNow();
        } else {
          remoteSaveTimerRef.current = setTimeout(pushNow, 400);
        }
      } else if (pushCloud && cloudSyncId) {
        pushCloudData(cloudSyncId, next);
      }
    },
    [authUser, cloudSyncId]
  );

  // Flush queued local edits back to Turso automatically when Wi-Fi reconnects
  useEffect(() => {
    const onOnline = () => {
      if (authUser && pendingOfflineSyncRef.current) {
        saveRemoteStudyState(loadLocalData())
          .then(() => {
            pendingOfflineSyncRef.current = false;
            toast("Back online — synced workspace to cloud.");
          })
          .catch(() => {});
      }
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [authUser, toast]);

  const onStudentAuthenticated = useCallback(
    async (user: AuthUser) => {
      setAuthUser(user);
      setMemberNameState(user.name);
      localStorage.setItem("sb_mname", user.name);
      try {
        const remote = await loadRemoteStudyState();
        const remoteEmpty =
          !remote.data.sessions.length &&
          !remote.data.tasks.length &&
          !Object.keys(remote.data.notebooks).length;
        const localGuest = loadLocalData();
        const localHasData =
          localGuest.sessions.length > 0 ||
          localGuest.tasks.length > 0 ||
          Object.keys(localGuest.notebooks).length > 0;

        if (remoteEmpty && localHasData) {
          const merged = {
            ...localGuest,
            user: { ...localGuest.user, name: user.name, email: user.email },
          };
          await migrateGuestStudyData(merged);
          setData(merged);
          saveLocalData(merged);
          toast("Migrated your saved study workspace to your SQLite account.");
        } else {
          const synced = {
            ...remote.data,
            user: { ...remote.data.user, name: user.name, email: user.email },
          };
          setData(synced);
          saveLocalData(synced);
        }
      } catch {
        // Fallback safely if SQLite endpoint temporarily unavailable
      }
    },
    [toast]
  );

  const signOutStudent = useCallback(async () => {
    try {
      await logoutStudent();
    } catch {}
    setAuthUser(null);
    const fresh = ensureDefaults({});
    setData(fresh);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
    toast("Signed out securely.");
  }, [toast]);

  const refreshAdminSession = useCallback(async () => {
    setAdminLoading(true);
    try {
      const res = await getAdminSession();
      setAdminUser(res.authenticated ? res.admin : null);
    } catch {
      setAdminUser(null);
    } finally {
      setAdminLoading(false);
    }
  }, []);

  const signOutAdmin = useCallback(async () => {
    try {
      await logoutAdmin();
    } catch {}
    setAdminUser(null);
    toast("Administrator session ended.");
  }, [toast]);

  // Restore student & admin sessions on mount (refresh persistence)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const st = await getStudentSession();
        if (active && typeof st.dbPersistent === "boolean") {
          setDbPersistent(st.dbPersistent);
        }
        if (active && st.teamProfiles) {
          setTeamProfiles(st.teamProfiles);
        }
        if (active && st.authenticated && st.user) {
          await onStudentAuthenticated(st.user);
        }
      } catch {
        // ignore unauthenticated
      } finally {
        if (active) setAuthLoading(false);
      }
    })();
    refreshAdminSession();
    return () => {
      active = false;
    };
  }, [onStudentAuthenticated, refreshAdminSession]);

  const updateData = useCallback(
    (updater: (prev: StudyData) => StudyData, pushCloud = true, immediate = false) => {
      setData((prev) => {
        const next = updater(prev);
        persistData(next, pushCloud, immediate);
        return next;
      });
    },
    [persistData]
  );

  const replaceData = useCallback(
    (next: StudyData, pushCloud = true) => {
      setData(next);
      persistData(next, pushCloud);
    },
    [persistData]
  );

  const setCloudSyncId = useCallback((id: string) => {
    setCloudSyncIdState(id);
    setStoredSyncId(id);
  }, []);

  const setMemberName = useCallback((n: string) => {
    const clean = n.trim() || "Scholar";
    setMemberNameState(clean);
    localStorage.setItem("sb_mname", clean);
  }, []);

  // Apply light/dark theme tokens, curated palette, font, and density to <html>
  useEffect(() => {
    let mode = data.prefs.colorMode;
    if (data.prefs.autoTheme) {
      const hr = new Date().getHours();
      mode = hr >= 6 && hr < 19 ? "light" : "dark";
    }
    document.documentElement.setAttribute("data-theme", mode);
    document.documentElement.setAttribute("data-palette", resolvePaletteId(data.theme));
    document.documentElement.setAttribute("data-font", resolveFontId(data.prefs.font));
    document.body.dataset.density = data.prefs.density;
  }, [data.prefs.colorMode, data.prefs.autoTheme, data.prefs.density, data.prefs.font, data.theme]);

  // Cursor-tracking hover glow coordinates for interactive cards
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      const card = target?.closest?.(".interactive-card, .glow-hover") as HTMLElement | null;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      card.style.setProperty("--my", `${e.clientY - rect.top}px`);
    };
    document.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => document.removeEventListener("pointermove", onPointerMove);
  }, []);

  const completeTimer = useCallback(
    (loggedMins: number | null = null) => {
      setTimer((cur) => {
        if (cur.isBreak) {
          setTimerMsg("Break complete. Ready for the next focus block.");
          toast("Break complete.");
        } else {
          const mins = Math.max(1, Math.round(loggedMins ?? cur.minutes));
          const msg = `Completed ${mins}m of ${cur.subject} (+${mins * 10} XP).`;
          updateData((prev) => {
            const nextStage = (prev.garden.stage || 0) + 1;
            return {
              ...prev,
              sessions: [...prev.sessions, { date: todayISO(0), subject: cur.subject, minutes: mins }],
              garden: {
                ...prev.garden,
                wilted: false,
                stage: nextStage >= 4 ? 0 : nextStage,
                harvested: nextStage >= 4 ? (prev.garden.harvested || 0) + 1 : prev.garden.harvested,
              },
            };
          });
          setTimerMsg(msg);
          toast(msg);
          dispatchNotification(data.user, "Focus Session Complete", msg);
        }
        playBellChime(data.shop.equippedSound);
        return { end: null, pausedLeft: null, total: 0, minutes: 0, subject: "General", isBreak: false };
      });
    },
    [data.shop.equippedSound, data.user, toast, updateData]
  );

  const startTimer = useCallback(
    (subject: string, minutes: number, isBreak = false) => {
      const secs = Math.max(1, Number(minutes)) * 60;
      setTimer({
        end: Date.now() + secs * 1000,
        pausedLeft: null,
        total: secs,
        minutes: Number(minutes),
        subject: isBreak ? "Break" : subject || "General",
        isBreak,
      });
      setTimerRemSec(secs);
      setTimerMsg("");
      updateData((prev) => ({ ...prev, garden: { ...prev.garden, wilted: false } }), false);
    },
    [updateData]
  );

  const togglePauseTimer = useCallback(() => {
    setTimer((cur) => {
      if (cur.end) {
        return { ...cur, pausedLeft: Math.max(1, (cur.end - Date.now()) / 1000), end: null };
      }
      if (cur.pausedLeft) {
        return { ...cur, end: Date.now() + cur.pausedLeft * 1000, pausedLeft: null };
      }
      return cur;
    });
  }, []);

  const stopTimer = useCallback(() => {
    setTimer((cur) => {
      if (!cur.isBreak && (cur.end || cur.pausedLeft)) {
        updateData((prev) => ({ ...prev, garden: { ...prev.garden, wilted: true } }));
      }
      return { end: null, pausedLeft: null, total: 0, minutes: 0, subject: "General", isBreak: false };
    });
    setTimerRemSec(0);
    toast("Focus timer stopped.");
  }, [toast, updateData]);

  const gradeActiveQuiz = useCallback(() => {
    if (!quiz) return;
    const answers = quiz.map((_, i) => quizAnswers[i] || null);
    const score = quiz.filter((q, i) => answers[i] === q.answer).length;
    let added = 0;
    updateData((prev) => {
      const existing = new Set(prev.mistake_vault.map((x) => x.question));
      const newMistakes = [...prev.mistake_vault];
      quiz.forEach((q, i) => {
        if (answers[i] !== q.answer && !existing.has(q.question)) {
          newMistakes.push({ ...q, streak: 0 });
          existing.add(q.question);
          added++;
        }
      });
      return {
        ...prev,
        quizzes: [...prev.quizzes, { date: todayISO(0), score, total: quiz.length }],
        mistake_vault: newMistakes,
      };
    });
    setQuizDone(true);
    setQuizDeadline(null);
    toast(`Quiz scored ${score}/${quiz.length}.${added ? ` ${added} missed item(s) added to Mistake Vault.` : ""}`);
  }, [quiz, quizAnswers, toast, updateData]);

  const gradeMockExam = useCallback(() => {
    if (!mockQuiz) return;
    const answers = mockQuiz.map((_, i) => mockAnswers[i] || null);
    const score = mockQuiz.filter((q, i) => answers[i] === q.answer).length;
    updateData((prev) => {
      const existing = new Set(prev.mistake_vault.map((x) => x.question));
      const newMistakes = [...prev.mistake_vault];
      mockQuiz.forEach((q, i) => {
        if (answers[i] !== q.answer && !existing.has(q.question)) {
          newMistakes.push({ ...q, streak: 0 });
          existing.add(q.question);
        }
      });
      return {
        ...prev,
        quizzes: [...prev.quizzes, { date: todayISO(0), score, total: mockQuiz.length }],
        mistake_vault: newMistakes,
      };
    });
    setMockDone(true);
    setMockDeadline(null);
    toast(`Mock exam scored ${score}/${mockQuiz.length}.`);
  }, [mockAnswers, mockQuiz, toast, updateData]);

  // Ref wrappers so the 500ms interval reads fresh handlers cleanly
  const completeRef = useRef(completeTimer);
  completeRef.current = completeTimer;
  const gradeQuizRef = useRef(gradeActiveQuiz);
  gradeQuizRef.current = gradeActiveQuiz;
  const gradeMockRef = useRef(gradeMockExam);
  gradeMockRef.current = gradeMockExam;

  // Persist active or paused Focus timer across browser reloads
  useEffect(() => {
    try {
      if (timer.end || timer.pausedLeft) {
        localStorage.setItem("astrivo_active_timer_v1", JSON.stringify(timer));
      } else {
        localStorage.removeItem("astrivo_active_timer_v1");
      }
    } catch {}
  }, [timer]);

  useEffect(() => {
    const id = setInterval(() => {
      if (timer.end) {
        const rem = (timer.end - Date.now()) / 1000;
        if (rem <= 0) {
          completeRef.current();
          setTimerRemSec(0);
        } else {
          setTimerRemSec(Math.ceil(rem));
        }
      } else if (timer.pausedLeft) {
        setTimerRemSec(Math.ceil(timer.pausedLeft));
      } else {
        setTimerRemSec(0);
      }

      if (quizDeadline && !quizDone) {
        const left = Math.ceil((quizDeadline - Date.now()) / 1000);
        if (left <= 0) {
          gradeQuizRef.current();
          setQuizRemSec(0);
        } else {
          setQuizRemSec(left);
        }
      }
      if (mockDeadline && !mockDone) {
        const left = Math.ceil((mockDeadline - Date.now()) / 1000);
        if (left <= 0) {
          gradeMockRef.current();
          setMockRemSec(0);
        } else {
          setMockRemSec(left);
        }
      }
    }, 500);
    return () => clearInterval(id);
  }, [timer.end, timer.pausedLeft, quizDeadline, quizDone, mockDeadline, mockDone]);

  // Global keyboard shortcuts (Ctrl+K / Cmd+K + Escape)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
        setZenOpen(false);
        setTaskModalOpen(false);
        setExamModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const openTaskModal = useCallback((task: StudyTask | null = null) => {
    setEditingTask(task);
    setTaskModalOpen(true);
  }, []);

  const closeTaskModal = useCallback(() => {
    setTaskModalOpen(false);
    setEditingTask(null);
  }, []);

  const replaySplash = useCallback(() => {
    setSplashKey((k) => k + 1);
  }, []);

  return (
    <StudyContext.Provider
      value={{
        data,
        updateData,
        replaceData,
        cloudSyncId,
        setCloudSyncId,
        toasts,
        toast,
        timer,
        timerRemSec,
        timerMsg,
        startTimer,
        togglePauseTimer,
        stopTimer,
        completeTimer,
        zenOpen,
        setZenOpen,
        notesText,
        setNotesText,
        activeNotebook,
        setActiveNotebook,
        pendingTutorQ,
        setPendingTutorQ,
        quiz,
        setQuiz,
        quizAnswers,
        setQuizAnswers,
        quizDone,
        setQuizDone,
        quizDeadline,
        setQuizDeadline,
        quizRemSec,
        gradeActiveQuiz,
        mockQuiz,
        setMockQuiz,
        mockAnswers,
        setMockAnswers,
        mockDone,
        setMockDone,
        mockDeadline,
        setMockDeadline,
        mockRemSec,
        gradeMockExam,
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
        replaySplash,
        memberId,
        memberName,
        setMemberName,
        authUser,
        authLoading,
        setAuthUser,
        onStudentAuthenticated,
        signOutStudent,
        adminUser,
        adminLoading,
        setAdminUser,
        refreshAdminSession,
        signOutAdmin,
        teamProfiles,
        setTeamProfiles,
        dbPersistent,
      }}
    >
      {children}
    </StudyContext.Provider>
  );
};

export function useStudy(): StudyContextValue {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error("useStudy must be used inside StudyProvider");
  return ctx;
}
