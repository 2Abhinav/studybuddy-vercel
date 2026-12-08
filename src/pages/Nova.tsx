import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  BookOpen,
  CalendarPlus,
  Check,
  Copy,
  Edit2,
  FileText,
  History,
  Layers,
  ListChecks,
  Mic,
  Paperclip,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Square,
  Timer,
  Trash2,
  X,
} from "lucide-react";
import { useStudy } from "../context/StudyContext";
import { extractStructuredDocument } from "../services/aiService";
import {
  deleteNovaConversation,
  deleteNovaDocument,
  executeNovaActionRequest,
  getNovaMessages,
  getNovaStatus,
  listNovaConversations,
  listNovaDocuments,
  streamNovaChat,
  updateNovaConversation,
  uploadNovaDocument,
  type NovaActionProposal,
  type NovaConversation,
  type NovaDocumentInfo,
  type NovaMessage,
  type NovaMode,
  type NovaStatusInfo,
} from "../services/novaService";
import { Badge, Button, Card } from "../components/common/UI";

const MODES: Array<{ id: NovaMode; label: string }> = [
  { id: "general", label: "General" },
  { id: "exam", label: "Exam Prep" },
  { id: "feynman", label: "Feynman" },
  { id: "code", label: "Coding" },
  { id: "planner", label: "Planner" },
];

const SUGGESTED_PROMPTS = [
  "Summarize my PDF.",
  "Explain a difficult concept.",
  "Prepare me for an examination.",
  "Create flashcards from my notes.",
  "Help me solve a programming problem.",
  "Build my study schedule.",
];

function formatFileSize(bytes: number): string {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const NovaMarkdown: React.FC<{ content: string; onCopyCode?: (code: string) => void }> = ({
  content,
  onCopyCode,
}) => {
  const segments = content.split(/```([a-zA-Z0-9_+-]*)\n?([\s\S]*?)```/g);

  const renderInline = (text: string) => {
    const parts = text.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*|\$[^$\n]+\$)/g);
    return parts.map((p, idx) => {
      if (p.startsWith("`") && p.endsWith("`") && p.length >= 2) {
        return <code key={idx}>{p.slice(1, -1)}</code>;
      }
      if (p.startsWith("**") && p.endsWith("**") && p.length >= 4) {
        return <strong key={idx}>{p.slice(2, -2)}</strong>;
      }
      if (p.startsWith("$") && p.endsWith("$") && p.length >= 3) {
        return (
          <span
            key={idx}
            className="font-mono-tabular text-[12.5px] px-1 py-0.5 rounded bg-[var(--muted-bg)] text-[var(--accent-ink)]"
          >
            {p.slice(1, -1)}
          </span>
        );
      }
      return <React.Fragment key={idx}>{p}</React.Fragment>;
    });
  };

  const renderTextChunk = (chunk: string, chunkKey: number) => {
    const lines = chunk.split("\n");
    const nodes: React.ReactNode[] = [];
    let i = 0;

    while (i < lines.length) {
      const trimmed = lines[i].trim();

      // Markdown Pipe Table detection
      if (
        trimmed.startsWith("|") &&
        i + 1 < lines.length &&
        /^\|?[\s:|-]+\|/.test(lines[i + 1].trim())
      ) {
        const headerCells = trimmed
          .split("|")
          .map((c) => c.trim())
          .filter((cell, idx, arr) => !((idx === 0 || idx === arr.length - 1) && cell === ""));
        i += 2; // Skip header + separator
        const rows: string[][] = [];
        while (i < lines.length && lines[i].trim().startsWith("|")) {
          const cells = lines[i]
            .trim()
            .split("|")
            .slice(1, -1)
            .map((c) => c.trim());
          rows.push(cells);
          i++;
        }
        nodes.push(
          <div key={`${chunkKey}-tbl-${i}`} className="overflow-x-auto my-2 rounded-[8px] border border-[var(--border)]">
            <table className="w-full text-left text-[12.5px] border-collapse">
              <thead className="bg-[var(--muted-bg)]">
                <tr>
                  {headerCells.map((h, hIdx) => (
                    <th key={hIdx} className="px-3 py-1.5 font-semibold border-b border-[var(--border)]">
                      {renderInline(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, rIdx) => (
                  <tr key={rIdx} className="border-b border-[var(--border)] last:border-b-0">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-3 py-1.5 align-top">
                        {renderInline(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }

      if (!trimmed) {
        nodes.push(<div key={`${chunkKey}-sp-${i}`} className="h-1.5" />);
      } else if (trimmed.startsWith("### ")) {
        nodes.push(
          <h4 key={`${chunkKey}-h4-${i}`} className="font-semibold text-[14px] text-[var(--text)] mt-2.5">
            {renderInline(trimmed.slice(4))}
          </h4>
        );
      } else if (trimmed.startsWith("## ")) {
        nodes.push(
          <h3 key={`${chunkKey}-h3-${i}`} className="font-semibold text-[15.5px] text-[var(--text)] mt-3">
            {renderInline(trimmed.slice(3))}
          </h3>
        );
      } else if (trimmed.startsWith("# ")) {
        nodes.push(
          <h2 key={`${chunkKey}-h2-${i}`} className="font-editorial text-[22px] text-[var(--text)] mt-3">
            {renderInline(trimmed.slice(2))}
          </h2>
        );
      } else if (trimmed.startsWith("> ")) {
        nodes.push(
          <blockquote key={`${chunkKey}-bq-${i}`}>{renderInline(trimmed.slice(2))}</blockquote>
        );
      } else if (/^\d+\.\s/.test(trimmed)) {
        nodes.push(
          <div key={`${chunkKey}-ol-${i}`} className="pl-2 leading-relaxed">
            {renderInline(trimmed)}
          </div>
        );
      } else if (trimmed.startsWith("- ") || trimmed.startsWith("* ") || trimmed.startsWith("• ")) {
        nodes.push(
          <div key={`${chunkKey}-ul-${i}`} className="pl-3 flex items-start gap-2">
            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0" />
            <span>{renderInline(trimmed.slice(2))}</span>
          </div>
        );
      } else {
        nodes.push(
          <p key={`${chunkKey}-p-${i}`} className="leading-relaxed">
            {renderInline(lines[i])}
          </p>
        );
      }
      i++;
    }

    return nodes;
  };

  // Every code fence produces 3 groups: textBefore, lang, code
  const output: React.ReactNode[] = [];
  for (let i = 0; i < segments.length; i += 3) {
    const textPart = segments[i] || "";
    const lang = segments[i + 1];
    const code = segments[i + 2];

    if (textPart) {
      output.push(<React.Fragment key={`txt-${i}`}>{renderTextChunk(textPart, i)}</React.Fragment>);
    }
    if (code !== undefined) {
      const trimmedCode = code.replace(/^\n+|\n+$/g, "");
      output.push(
        <div key={`code-${i}`} className="my-2 rounded-[9px] border border-[var(--border)] overflow-hidden bg-[var(--muted-bg)]">
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-[var(--border)] bg-[var(--surface)]/70">
            <span className="font-mono-tabular text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
              {lang || "code"}
            </span>
            <button
              type="button"
              onClick={() => onCopyCode?.(trimmedCode)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
            >
              <Copy className="w-3 h-3" /> Copy
            </button>
          </div>
          <pre className="!m-0 !border-0 !rounded-none">
            <code>{trimmedCode}</code>
          </pre>
        </div>
      );
    }
  }

  return <div className="prose-tutor text-[13.5px] leading-relaxed space-y-1">{output}</div>;
};

export const Nova: React.FC = () => {
  const {
    data,
    updateData,
    toast,
    notesText,
    activeNotebook,
    pendingTutorQ,
    setPendingTutorQ,
    startTimer,
    setQuiz,
    setQuizAnswers,
    setQuizDone,
    setQuizDeadline,
  } = useStudy();
  const navigate = useNavigate();

  const [status, setStatus] = useState<NovaStatusInfo | null>(null);
  const [conversations, setConversations] = useState<NovaConversation[]>([]);
  const [convSearch, setConvSearch] = useState("");
  const [activeConvId, setActiveConvId] = useState<string>("");
  const [mode, setMode] = useState<NovaMode>("general");
  const [messages, setMessages] = useState<NovaMessage[]>([]);
  const [documents, setDocuments] = useState<NovaDocumentInfo[]>([]);
  const [attachedDocIds, setAttachedDocIds] = useState<string[]>([]);
  const [includeWorkspaceContext, setIncludeWorkspaceContext] = useState(true);

  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [errorState, setErrorState] = useState<{
    message: string;
    code?: string;
    setupRequired?: boolean;
    setup?: NovaStatusInfo["setup"];
    lastFailedPrompt?: string;
  } | null>(null);

  const [uploadingStatus, setUploadingStatus] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmedActions, setConfirmedActions] = useState<Record<string, boolean>>({});
  const [executingActionId, setExecutingActionId] = useState<string | null>(null);
  const [renamingConvId, setRenamingConvId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadInitial = useCallback(async () => {
    try {
      const [st, convs, docs] = await Promise.all([
        getNovaStatus().catch(() => null),
        listNovaConversations().catch(() => []),
        listNovaDocuments().catch(() => []),
      ]);
      if (st) setStatus(st);
      setConversations(convs);
      setDocuments(docs);
    } catch {}
  }, []);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  useEffect(() => {
    if (pendingTutorQ) {
      setInput(pendingTutorQ);
      setPendingTutorQ(null);
      textareaRef.current?.focus();
    }
  }, [pendingTutorQ, setPendingTutorQ]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, streamingContent]);

  const filteredConversations = useMemo(() => {
    const q = convSearch.trim().toLowerCase();
    return conversations.filter(
      (c) => !q || c.title.toLowerCase().includes(q) || (c.preview || "").toLowerCase().includes(q)
    );
  }, [conversations, convSearch]);

  const openConversation = async (conv: NovaConversation) => {
    setMobileSidebarOpen(false);
    setErrorState(null);
    setActiveConvId(conv.id);
    setMode(conv.mode || "general");
    setAttachedDocIds(conv.documentIds || []);
    try {
      const res = await getNovaMessages(conv.id);
      setMessages(res.messages || []);
      setAttachedDocIds(res.conversation.documentIds || []);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not load conversation.");
    }
  };

  const handleNewChat = () => {
    if (streaming) abortRef.current?.abort();
    setActiveConvId("");
    setMessages([]);
    setStreamingContent("");
    setErrorState(null);
    setMobileSidebarOpen(false);
    textareaRef.current?.focus();
  };

  const handleRenameConversation = async (convId: string) => {
    const clean = renameText.trim();
    if (!clean) {
      setRenamingConvId(null);
      return;
    }
    try {
      await updateNovaConversation(convId, { title: clean });
      setConversations((prev) => prev.map((c) => (c.id === convId ? { ...c, title: clean } : c)));
      setRenamingConvId(null);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Rename failed.");
    }
  };

  const handleDeleteConversation = async (convId: string) => {
    try {
      await deleteNovaConversation(convId);
      setConversations((prev) => prev.filter((c) => c.id !== convId));
      if (activeConvId === convId) {
        setActiveConvId("");
        setMessages([]);
      }
      toast("Conversation deleted.");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || !fileList.length) return;
    const files = Array.from(fileList).slice(0, 4);

    for (const f of files) {
      try {
        setUploadingStatus(`Reading ${f.name}...`);
        const extracted = await extractStructuredDocument(f, setUploadingStatus);
        setUploadingStatus(`Indexing ${f.name} for NOVA...`);
        const uploaded = await uploadNovaDocument(extracted);
        setDocuments((prev) => [uploaded, ...prev]);
        setAttachedDocIds((prev) => [...new Set([...prev, uploaded.id])]);
        toast(`Attached ${uploaded.fileName} (${uploaded.pageCount}p).`);
      } catch (err) {
        toast(err instanceof Error ? err.message : `Failed to process ${f.name}`);
      }
    }
    setUploadingStatus("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const sendPrompt = async (promptText: string, options?: { regenerate?: boolean }) => {
    const trimmed = promptText.trim();
    if (!trimmed || streaming) return;

    setErrorState(null);
    const attachedMeta = documents
      .filter((d) => attachedDocIds.includes(d.id))
      .map((d) => ({
        id: d.id,
        fileName: d.fileName,
        fileSize: d.fileSize,
        pageCount: d.pageCount,
        scannedNotice: d.scannedNotice,
      }));

    if (options?.regenerate) {
      setMessages((prev) => {
        const copy = [...prev];
        if (copy.length && copy[copy.length - 1].role === "assistant") copy.pop();
        return copy;
      });
    } else {
      const optimisticUserMsg: NovaMessage = {
        id: `temp_u_${Date.now()}`,
        role: "user",
        content: trimmed,
        attachments: attachedMeta,
      };
      setMessages((prev) => [...prev, optimisticUserMsg]);
      setInput("");
    }

    setStreaming(true);
    setStreamingContent("");
    const controller = new AbortController();
    abortRef.current = controller;

    let resolvedConvId = activeConvId;

    try {
      await streamNovaChat(
        {
          conversationId: activeConvId || undefined,
          message: trimmed,
          mode,
          documentIds: attachedDocIds,
          attachments: attachedMeta,
          activeNoteTitle: activeNotebook,
          activeNoteText: notesText,
          includeWorkspaceContext,
          regenerate: options?.regenerate,
        },
        {
          signal: controller.signal,
          onConversation: (conv) => {
            resolvedConvId = conv.id;
            setActiveConvId(conv.id);
            setConversations((prev) => {
              const exists = prev.some((c) => c.id === conv.id);
              if (exists) return prev.map((c) => (c.id === conv.id ? { ...c, ...conv } : c));
              return [{ ...conv, preview: trimmed.slice(0, 80), updatedAt: new Date().toISOString() }, ...prev];
            });
          },
          onDelta: (delta) => {
            setStreamingContent((prev) => prev + delta);
          },
          onDone: (done) => {
            setStreaming(false);
            setStreamingContent("");
            setMessages((prev) => [
              ...prev,
              {
                id: done.messageId,
                role: "assistant",
                content: done.content,
                actions: done.actions || [],
              },
            ]);
            if (typeof done.dailyRemaining === "number") {
              setStatus((s) => (s ? { ...s, dailyRemaining: done.dailyRemaining! } : s));
            }
            if (resolvedConvId) {
              listNovaConversations().then(setConversations).catch(() => {});
            }
          },
          onError: (err) => {
            setStreaming(false);
            setStreamingContent("");
            setErrorState({
              message: err.message,
              code: err.code,
              setupRequired: err.setupRequired,
              setup: err.setup,
              lastFailedPrompt: trimmed,
            });
          },
        }
      );
    } catch (err: any) {
      setStreaming(false);
      setStreamingContent("");
      if (err?.name !== "AbortError") {
        setErrorState({
          message: err?.message || "Connection interrupted. Please retry.",
          lastFailedPrompt: trimmed,
        });
      }
    } finally {
      abortRef.current = null;
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
    if (streamingContent.trim()) {
      setMessages((prev) => [
        ...prev,
        { id: `partial_${Date.now()}`, role: "assistant", content: streamingContent.trim() },
      ]);
    }
    setStreaming(false);
    setStreamingContent("");
  };

  const handleRegenerate = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    sendPrompt(lastUser.content, { regenerate: true });
  };

  const handleExecuteAction = async (msgId: string, action: NovaActionProposal) => {
    const key = `${msgId}:${action.id}`;
    if (confirmedActions[key] || executingActionId === key) return;

    if (action.type === "start_timer") {
      startTimer(
        String(action.payload.subject || "Deep Study"),
        Number(action.payload.minutes || 25),
        Boolean(action.payload.isBreak)
      );
      setConfirmedActions((prev) => ({ ...prev, [key]: true }));
      toast(`Timer configured for ${action.payload.minutes}m (${action.payload.subject}).`);
      navigate("/focus");
      return;
    }

    if (action.type === "launch_quiz") {
      const qs = Array.isArray(action.payload.questions) ? action.payload.questions : [];
      if (!qs.length) return toast("No quiz questions found.");
      setQuiz(qs);
      setQuizAnswers({});
      setQuizDone(false);
      setQuizDeadline(null);
      setConfirmedActions((prev) => ({ ...prev, [key]: true }));
      toast(`Loaded ${qs.length} questions into Quizzes.`);
      navigate("/quizzes");
      return;
    }

    setExecutingActionId(key);
    try {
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
        updateData((prev) => ({
          ...prev,
          tasks: [...prev.tasks, ...res.tasks],
        }));
      }

      setConfirmedActions((prev) => ({ ...prev, [key]: true }));
      toast(res.message || "Saved to Astrivo.");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not apply action.");
    } finally {
      setExecutingActionId(null);
    }
  };

  const handleVoice = () => {
    const w = window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) return toast("Voice dictation requires Chrome or Edge.");
    const rec = new SR();
    rec.lang = "en-US";
    rec.onresult = (e: any) => {
      const spoken = e.results?.[0]?.[0]?.transcript || "";
      setInput((prev) => (prev ? `${prev} ${spoken}` : spoken));
    };
    rec.start();
    toast("Listening...");
  };

  const attachedDocs = documents.filter((d) => attachedDocIds.includes(d.id));
  const setupNeeded = (status && !status.configured) || errorState?.setupRequired;

  const actionIcon = (type: NovaActionProposal["type"]) => {
    if (type === "save_flashcards") return Layers;
    if (type === "save_notes") return FileText;
    if (type === "create_tasks") return CalendarPlus;
    if (type === "start_timer") return Timer;
    return ListChecks;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border)]">
        <div>
          <div className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--accent)]">
            Astrivo Intelligent Companion
          </div>
          <h1 className="font-editorial text-[34px] sm:text-[38px] font-normal leading-[1.06] text-[var(--text)]">
            NOVA
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 h-[34px] px-3 rounded-[9px] border border-[var(--border)] bg-[var(--surface)] text-[12.5px] font-medium cursor-pointer"
          >
            <History className="w-3.5 h-3.5" /> Chats & Files
          </button>

          <div className="inline-flex flex-wrap rounded-[9px] border border-[var(--border)] bg-[var(--muted-bg)] p-0.5 gap-0.5">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMode(m.id);
                  if (activeConvId) updateNovaConversation(activeConvId, { mode: m.id }).catch(() => {});
                }}
                className={`px-2.5 py-1 rounded-[7px] text-[12px] font-medium cursor-pointer transition ${
                  mode === m.id
                    ? "bg-[var(--surface-elevated)] text-[var(--text)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text)]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <Button size="sm" variant="primary" onClick={handleNewChat}>
            <Plus className="w-3.5 h-3.5" /> New Chat
          </Button>
        </div>
      </div>

      {/* Main Split NOVA Studio */}
      <div
        data-tour="nova-studio"
        className="grid grid-cols-1 lg:grid-cols-[288px_1fr] gap-4 items-start relative"
      >
        {/* Mobile Backdrop for History Drawer */}
        {mobileSidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/40 lg:hidden"
            onClick={() => setMobileSidebarOpen(false)}
          />
        )}

        {/* Left Sidebar: Conversations + Documents Library */}
        <aside
          className={`${
            mobileSidebarOpen
              ? "fixed top-0 left-0 bottom-0 z-50 w-[min(320px,88vw)] p-4 bg-[var(--bg)] overflow-y-auto shadow-2xl"
              : "hidden lg:flex"
          } flex-col gap-3.5`}
        >
          <div className="flex items-center justify-between lg:hidden pb-2 border-b border-[var(--border)]">
            <span className="font-editorial text-[22px]">NOVA Memory</span>
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="w-8 h-8 inline-flex items-center justify-center rounded-[8px] hover:bg-[var(--muted-bg)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <Card interactive={false} className="!p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] font-semibold">Conversations</span>
              <button
                type="button"
                onClick={handleNewChat}
                className="text-[11.5px] font-medium text-[var(--accent)] hover:underline cursor-pointer inline-flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> New
              </button>
            </div>

            <div className="flex items-center h-[32px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-elevated)] px-2">
              <Search className="w-3.5 h-3.5 text-[var(--text-secondary)] mr-1.5 shrink-0" />
              <input
                value={convSearch}
                onChange={(e) => setConvSearch(e.target.value)}
                placeholder="Search chats..."
                className="flex-1 min-w-0 bg-transparent outline-none text-[12px]"
              />
            </div>

            <div className="max-h-[250px] overflow-y-auto space-y-1 pr-0.5">
              {filteredConversations.length ? (
                filteredConversations.map((c) => {
                  const isActive = c.id === activeConvId;
                  return (
                    <div
                      key={c.id}
                      className={`group flex items-center gap-1 rounded-[8px] px-2 py-1.5 transition ${
                        isActive
                          ? "bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                          : "hover:bg-[var(--muted-bg)]"
                      }`}
                    >
                      {renamingConvId === c.id ? (
                        <input
                          autoFocus
                          value={renameText}
                          onChange={(e) => setRenameText(e.target.value)}
                          onBlur={() => handleRenameConversation(c.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleRenameConversation(c.id);
                            if (e.key === "Escape") setRenamingConvId(null);
                          }}
                          className="flex-1 min-w-0 bg-[var(--surface)] border border-[var(--accent)] rounded px-1.5 py-0.5 text-[12px] outline-none"
                        />
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => openConversation(c)}
                            className="flex-1 min-w-0 text-left cursor-pointer"
                          >
                            <div className="text-[12.5px] font-medium truncate">{c.title}</div>
                            {c.preview && (
                              <div className="text-[11px] text-[var(--text-secondary)] truncate">{c.preview}</div>
                            )}
                          </button>
                          <button
                            type="button"
                            aria-label="Rename conversation"
                            onClick={() => {
                              setRenamingConvId(c.id);
                              setRenameText(c.title);
                            }}
                            className="opacity-70 lg:opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-[var(--surface)] cursor-pointer"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            aria-label="Delete conversation"
                            onClick={() => handleDeleteConversation(c.id)}
                            className="opacity-70 lg:opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="text-[12px] text-[var(--text-secondary)] py-3 text-center">
                  No saved chats yet
                </div>
              )}
            </div>
          </Card>

          <Card interactive={false} className="!p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] font-semibold">Uploaded Study Files</span>
              <Badge tone="neutral">{documents.length}</Badge>
            </div>

            <div className="max-h-[210px] overflow-y-auto space-y-1.5">
              {documents.length ? (
                documents.map((d) => {
                  const selected = attachedDocIds.includes(d.id);
                  return (
                    <div
                      key={d.id}
                      className={`flex items-start justify-between gap-1.5 p-2 rounded-[8px] border text-[12px] transition ${
                        selected
                          ? "border-[var(--accent)] bg-[var(--accent-soft)]/50"
                          : "border-[var(--border)] bg-[var(--muted-bg)]/45"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setAttachedDocIds((prev) =>
                            selected ? prev.filter((id) => id !== d.id) : [...prev, d.id]
                          )
                        }
                        className="flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <div className="font-medium truncate">{d.fileName}</div>
                        <div className="font-mono-tabular text-[10.5px] text-[var(--text-secondary)]">
                          {d.pageCount}p · {formatFileSize(d.fileSize)} · {selected ? "Attached" : "Click to attach"}
                        </div>
                        {d.scannedNotice && (
                          <div className="text-[10.5px] text-[var(--warning)] mt-0.5">{d.scannedNotice}</div>
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${d.fileName}`}
                        onClick={async () => {
                          await deleteNovaDocument(d.id).catch(() => {});
                          setDocuments((prev) => prev.filter((x) => x.id !== d.id));
                          setAttachedDocIds((prev) => prev.filter((x) => x !== d.id));
                        }}
                        className="p-1 text-[var(--text-secondary)] hover:text-[var(--danger)] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })
              ) : (
                <div className="text-[11.5px] text-[var(--text-secondary)] py-2">
                  Upload PDFs, DOCX, notes, or images using the paperclip below.
                </div>
              )}
            </div>

            <label className="flex items-center gap-2 pt-2 border-t border-[var(--border)] text-[12px] text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={includeWorkspaceContext}
                onChange={(e) => setIncludeWorkspaceContext(e.target.checked)}
                className="accent-[var(--accent)]"
              />
              <span>Connect to Notes, Planner & VTU CGPA</span>
            </label>
          </Card>
        </aside>

        {/* Right: Main Chat Stage */}
        <Card
          interactive={false}
          className={`flex flex-col min-h-[460px] lg:h-[calc(100dvh-210px)] !p-4 sm:!p-5 ${
            dragOver ? "ring-2 ring-[var(--accent)] bg-[var(--accent-soft)]/15" : ""
          }`}
          onClick={undefined}
        >
          {/* Server Configuration Notice if no provider key is present */}
          {setupNeeded && (
            <div
              role="alert"
              className="mb-4 rounded-[12px] border border-[color-mix(in_srgb,var(--warning)_40%,transparent)] bg-[var(--warning-soft)] p-4 text-[12.5px] text-[var(--text)] space-y-2"
            >
              <div className="flex items-center gap-2 font-semibold text-[var(--warning)]">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>NOVA Backend AI Setup Required</span>
              </div>
              <p className="text-[var(--text-secondary)] leading-relaxed">
                No AI provider key is currently set on the server. To activate NOVA securely without exposing keys in the browser:
              </p>
              <ol className="list-decimal pl-5 space-y-1 text-[var(--text-secondary)]">
                <li>
                  Create a Google Gemini API key in Google AI Studio (or an OpenRouter key as fallback).
                </li>
                <li>
                  Add <code className="font-mono-tabular px-1 rounded bg-[var(--surface)]">GEMINI_API_KEY</code> (and optionally{" "}
                  <code className="font-mono-tabular px-1 rounded bg-[var(--surface)]">OPENROUTER_API_KEY</code>) in Vercel Project Settings → Environment Variables.
                </li>
                <li>Redeploy and send any message to verify the live connection.</li>
              </ol>
            </div>
          )}

          {/* Runtime Error Banner with Retry */}
          {errorState && !errorState.setupRequired && (
            <div
              role="alert"
              className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[color-mix(in_srgb,var(--danger)_35%,transparent)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-[12.5px] text-[var(--danger)]"
            >
              <span>{errorState.message}</span>
              <div className="flex items-center gap-2">
                {errorState.lastFailedPrompt && (
                  <Button
                    size="xs"
                    onClick={() => sendPrompt(errorState.lastFailedPrompt!)}
                  >
                    <RefreshCw className="w-3 h-3" /> Retry
                  </Button>
                )}
                <button
                  type="button"
                  onClick={() => setErrorState(null)}
                  className="text-[11.5px] font-semibold underline cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Conversation Scroll Area */}
          <div className="flex-1 flex flex-col gap-4 min-h-[260px] overflow-y-auto pr-1">
            {messages.length === 0 && !streaming ? (
              <div className="my-auto py-8 px-2 sm:px-6 text-center max-w-2xl mx-auto">
                <div className="w-12 h-12 rounded-[14px] bg-[var(--ink-band)] text-[#8BC4A2] mx-auto mb-3.5 flex items-center justify-center shadow-xs">
                  <Sparkles className="w-5 h-5" />
                </div>
                <h2 className="font-editorial text-[28px] sm:text-[32px] font-normal leading-[1.12] text-[var(--text)]">
                  Meet NOVA. Your intelligent academic companion.
                </h2>
                <p className="mt-2 text-[13.5px] text-[var(--text-secondary)] max-w-lg mx-auto leading-relaxed">
                  Ask questions, upload full PDFs or lecture notes, solve code or math step-by-step, prepare for exams, and turn plans directly into flashcards, notes, timers, or planner tasks.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-6 text-left">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => {
                        setInput(prompt);
                        textareaRef.current?.focus();
                      }}
                      className="glow-hover rounded-[10px] border border-[var(--border)] bg-[var(--muted-bg)]/55 hover:bg-[var(--surface-elevated)] hover:border-[var(--accent)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--text)] transition cursor-pointer flex items-center justify-between gap-2"
                    >
                      <span>{prompt}</span>
                      <Sparkles className="w-3.5 h-3.5 text-[var(--accent)] shrink-0 opacity-75" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {messages.map((m, idx) => {
                  const isLastAssistant =
                    m.role === "assistant" &&
                    idx === messages.length - 1 &&
                    !streaming;
                  return (
                    <div
                      key={m.id || idx}
                      className={`rounded-[13px] border px-4 py-3.5 ${
                        m.role === "user"
                          ? "border-[color-mix(in_srgb,var(--accent)_28%,transparent)] bg-[var(--accent-soft)]/55 self-end max-w-[90%] sm:max-w-[82%]"
                          : "border-[var(--border)] bg-[var(--surface-elevated)] self-stretch"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5 pb-1 border-b border-[var(--border)]/60">
                        <span className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] inline-flex items-center gap-1.5">
                          {m.role === "user" ? (
                            "You"
                          ) : (
                            <>
                              <Sparkles className="w-3 h-3 text-[var(--accent)]" /> NOVA
                            </>
                          )}
                        </span>

                        {m.role === "assistant" && (
                          <div className="flex items-center gap-1.5">
                            {isLastAssistant && (
                              <Button size="xs" onClick={handleRegenerate} title="Regenerate response">
                                <RefreshCw className="w-3 h-3" /> Regenerate
                              </Button>
                            )}
                            <Button
                              size="xs"
                              onClick={() => {
                                navigator.clipboard.writeText(m.content);
                                setCopiedId(m.id);
                                setTimeout(() => setCopiedId((cur) => (cur === m.id ? null : cur)), 1800);
                                toast("Response copied.");
                              }}
                            >
                              {copiedId === m.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                              {copiedId === m.id ? "Copied" : "Copy"}
                            </Button>
                          </div>
                        )}
                      </div>

                      {m.attachments && m.attachments.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {m.attachments.map((att) => (
                            <span
                              key={att.id}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] text-[11px] font-mono-tabular"
                            >
                              <BookOpen className="w-3 h-3 text-[var(--accent)]" />
                              {att.fileName} ({att.pageCount}p)
                            </span>
                          ))}
                        </div>
                      )}

                      <NovaMarkdown
                        content={m.content}
                        onCopyCode={(c) => {
                          navigator.clipboard.writeText(c);
                          toast("Code copied.");
                        }}
                      />

                      {/* Interactive Agent Confirmation Cards */}
                      {m.actions && m.actions.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-[var(--border)] flex flex-wrap gap-2">
                          {m.actions.map((act) => {
                            const key = `${m.id}:${act.id}`;
                            const done = Boolean(confirmedActions[key]);
                            const IconComp = actionIcon(act.type);
                            return (
                              <div
                                key={act.id}
                                className="flex items-center gap-2.5 rounded-[10px] border border-[var(--border-strong)] bg-[var(--muted-bg)]/60 px-3 py-2 text-[12.5px]"
                              >
                                <span className="w-7 h-7 rounded-[7px] bg-[var(--accent-soft)] text-[var(--accent-ink)] inline-flex items-center justify-center shrink-0">
                                  <IconComp className="w-3.5 h-3.5" />
                                </span>
                                <div className="min-w-0">
                                  <div className="font-semibold text-[var(--text)] truncate">{act.label}</div>
                                  <div className="text-[11px] text-[var(--text-secondary)]">
                                    {act.type === "save_flashcards"
                                      ? `${act.payload.cards?.length || 0} cards -> Flashcards`
                                      : act.type === "save_notes"
                                        ? `Notebook: ${act.payload.title}`
                                        : act.type === "create_tasks"
                                          ? `${act.payload.tasks?.length || 0} tasks -> Planner`
                                          : act.type === "start_timer"
                                            ? `${act.payload.minutes}m sprint (${act.payload.subject})`
                                            : `${act.payload.questions?.length || 0} questions -> Quizzes`}
                                  </div>
                                </div>
                                <Button
                                  size="xs"
                                  variant={done ? "soft" : "primary"}
                                  disabled={done || executingActionId === key}
                                  onClick={() => handleExecuteAction(m.id, act)}
                                >
                                  {done ? (
                                    <>
                                      <Check className="w-3 h-3" /> Saved
                                    </>
                                  ) : act.type === "start_timer" ? (
                                    <>
                                      <Play className="w-3 h-3" /> Start
                                    </>
                                  ) : (
                                    "Confirm"
                                  )}
                                </Button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}

                {streaming && (
                  <div className="rounded-[13px] border border-[var(--border)] bg-[var(--surface-elevated)] px-4 py-3.5">
                    <div className="flex items-center justify-between gap-2 mb-1.5 pb-1 border-b border-[var(--border)]/60">
                      <span className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)] inline-flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3 animate-pulse" /> NOVA · Thinking & Streaming...
                      </span>
                    </div>
                    {streamingContent ? (
                      <NovaMarkdown content={streamingContent} />
                    ) : (
                      <div className="text-[13px] text-[var(--text-secondary)]">Reading context and formulating answer...</div>
                    )}
                  </div>
                )}
              </>
            )}
            <div ref={scrollEndRef} />
          </div>

          {/* Composer & Attachment Tray */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              handleFilesSelected(e.dataTransfer.files);
            }}
            className="mt-4 pt-3.5 border-t border-[var(--border)] space-y-2.5"
          >
            {/* Upload Progress & Attached Document Chips */}
            {(uploadingStatus || attachedDocs.length > 0) && (
              <div className="flex flex-wrap items-center gap-1.5">
                {uploadingStatus && (
                  <Badge tone="accent">
                    <RefreshCw className="w-3 h-3 animate-spin" /> {uploadingStatus}
                  </Badge>
                )}
                {attachedDocs.map((d) => (
                  <span
                    key={d.id}
                    className="inline-flex items-center gap-1.5 h-[28px] px-2.5 rounded-[7px] border border-[var(--accent)]/40 bg-[var(--accent-soft)]/50 text-[12px]"
                  >
                    <FileText className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                    <span className="truncate max-w-[180px] font-medium">{d.fileName}</span>
                    <span className="font-mono-tabular text-[10.5px] text-[var(--text-secondary)]">
                      {d.pageCount}p · {formatFileSize(d.fileSize)}
                    </span>
                    <button
                      type="button"
                      aria-label={`Detach ${d.fileName}`}
                      onClick={() => setAttachedDocIds((prev) => prev.filter((x) => x !== d.id))}
                      className="text-[var(--text-secondary)] hover:text-[var(--danger)] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendPrompt(input);
              }}
              className="flex flex-col gap-2 rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-2.5 focus-within:border-[var(--accent)] focus-within:ring-2 focus-within:ring-[var(--accent-soft)] transition"
            >
              <textarea
                ref={textareaRef}
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendPrompt(input);
                  }
                }}
                placeholder={
                  mode === "exam"
                    ? "Ask NOVA for 2/5/10-mark questions, unit summaries, or practice MCQs... (Shift+Enter for new line)"
                    : mode === "feynman"
                      ? "Explain a concept in your own words and let NOVA evaluate your clarity..."
                      : "Message NOVA — ask questions, attach PDFs, solve code, create flashcards or study plans..."
                }
                className="w-full max-h-[180px] min-h-[52px] resize-y bg-transparent text-[14.5px] sm:text-[13.5px] text-[var(--text)] outline-none placeholder:text-[var(--text-secondary)] leading-relaxed px-1"
              />

              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--border)]/60">
                <div className="flex items-center gap-1.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".pdf,.doc,.docx,.txt,.md,.markdown,.csv,.rtf,.html,.htm,.png,.jpg,.jpeg,.webp"
                    className="hidden"
                    onChange={(e) => handleFilesSelected(e.target.files)}
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={Boolean(uploadingStatus)}
                    title="Attach PDF, DOCX, TXT, or Image"
                  >
                    <Paperclip className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Attach File</span>
                  </Button>
                  <Button type="button" size="sm" onClick={handleVoice} title="Voice dictation">
                    <Mic className="w-3.5 h-3.5" />
                  </Button>
                  {typeof status?.dailyRemaining === "number" && (
                    <span className="hidden sm:inline font-mono-tabular text-[11px] text-[var(--text-secondary)] ml-1">
                      {status.dailyRemaining} msgs left today
                    </span>
                  )}
                </div>

                {streaming ? (
                  <Button type="button" size="sm" variant="danger" onClick={handleStop}>
                    <Square className="w-3.5 h-3.5" /> Stop
                  </Button>
                ) : (
                  <Button type="submit" size="sm" variant="primary" disabled={!input.trim()}>
                    <Send className="w-3.5 h-3.5" /> Send
                  </Button>
                )}
              </div>
            </form>
          </div>
        </Card>
      </div>
    </div>
  );
};
