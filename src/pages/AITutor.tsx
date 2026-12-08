import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, Mic, Send, Trash2, Upload } from "lucide-react";
import { useStudy } from "../context/StudyContext";
import { callAiApi, extractAnyFile } from "../services/aiService";
import { fetchYoutubeTranscript } from "../services/youtubeService";
import type { AiProvider } from "../types/study";
import {
  TUTOR_NAME,
  evaluateFeynmanOffline,
  getActiveNotesContext,
  smartOfflineAnswer,
} from "../utils/study";
import { Button, Card, LoadingSkeleton, PageHeader, inputClass, selectClass } from "../components/common/UI";

const MarkdownBlock: React.FC<{ content: string }> = ({ content }) => {
  // Pure declarative React renderer without dangerouslySetInnerHTML
  const segments = content.split(/```([\s\S]*?)```/g);
  const renderInline = (text: string) => {
    const parts = text.split(/(`[^`\n]+`|\*\*[^*]+\*\*)/g);
    return parts.map((p, idx) => {
      if (p.startsWith("`") && p.endsWith("`")) return <code key={idx}>{p.slice(1, -1)}</code>;
      if (p.startsWith("**") && p.endsWith("**")) return <strong key={idx}>{p.slice(2, -2)}</strong>;
      return <React.Fragment key={idx}>{p}</React.Fragment>;
    });
  };

  return (
    <div className="prose-tutor text-[13.5px] leading-relaxed space-y-1.5">
      {segments.map((seg, sIdx) => {
        if (sIdx % 2 === 1) {
          return (
            <pre key={sIdx}>
              <code>{seg.trim()}</code>
            </pre>
          );
        }
        return seg.split("\n").map((line, lIdx) => {
          const t = line.trim();
          if (!t) return <div key={`${sIdx}-${lIdx}`} className="h-1" />;
          if (t.startsWith("### ")) return <h4 key={`${sIdx}-${lIdx}`} className="font-semibold text-[13.5px] mt-2">{renderInline(t.slice(4))}</h4>;
          if (t.startsWith("## ")) return <h3 key={`${sIdx}-${lIdx}`} className="font-semibold text-[14.5px] mt-2">{renderInline(t.slice(3))}</h3>;
          if (t.startsWith("> ")) return <blockquote key={`${sIdx}-${lIdx}`}>{renderInline(t.slice(2))}</blockquote>;
          if (/^\d+\.\s/.test(t)) return <div key={`${sIdx}-${lIdx}`} className="pl-2">{renderInline(t)}</div>;
          if (t.startsWith("- ") || t.startsWith("• ")) {
            return <div key={`${sIdx}-${lIdx}`} className="pl-3">• {renderInline(t.slice(2))}</div>;
          }
          return <p key={`${sIdx}-${lIdx}`}>{renderInline(line)}</p>;
        });
      })}
    </div>
  );
};

export const AITutor: React.FC = () => {
  const {
    data,
    toast,
    notesText,
    setNotesText,
    aiProvider,
    setAiProvider,
    apiKeys,
    setApiKey,
    chat,
    setChat,
    feynmanChat,
    setFeynmanChat,
    pendingTutorQ,
    setPendingTutorQ,
  } = useStudy();

  const [mode, setMode] = useState<"qa" | "feynman">("qa");
  const [ctxChoice, setCtxChoice] = useState("active");
  const [input, setInput] = useState("");
  const [ytInput, setYtInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [fileStatus, setFileStatus] = useState("Upload PDF / Image / TXT");
  const [tutorError, setTutorError] = useState("");
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const logRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (pendingTutorQ) {
      setInput(pendingTutorQ);
      setPendingTutorQ(null);
    }
  }, [pendingTutorQ, setPendingTutorQ]);

  const msgs = mode === "feynman" ? feynmanChat : chat;
  const setMsgs = mode === "feynman" ? setFeynmanChat : setChat;

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [msgs.length, loading]);

  const suggestions =
    mode === "feynman"
      ? [
          "Deadlock occurs when processes wait cyclically on held resources...",
          "Virtual memory separates logical addresses from physical RAM frames via paging...",
        ]
      : [
          "Summarize the key points from my notes",
          "Create a structured exam checklist",
          "Explain deadlock conditions simply",
          "What are the top key terms to memorize?",
        ];

  const nbChoices = [
    { value: "active", label: "Active Notes" },
    { value: "all", label: "All Notebooks" },
    ...Object.keys(data.notebooks).map((k) => ({ value: `nb:${k}`, label: `Notebook: ${k}` })),
  ];

  const handleSend = async () => {
    const q = input.trim();
    if (!q || loading) return;
    setTutorError("");
    const notes = getActiveNotesContext(data, notesText, ctxChoice);
    const historySnapshot = [...msgs, { role: "user" as const, content: q }];
    setMsgs(historySnapshot);
    setInput("");
    setLoading(true);

    let reply = "";
    const key = apiKeys[aiProvider];
    if (aiProvider === "offline" || !key) {
      if (aiProvider !== "offline" && !key) {
        setTutorError(`No ${aiProvider.toUpperCase()} API key entered — fell back to Built-in Offline Tutor.`);
      }
      reply = mode === "feynman" ? evaluateFeynmanOffline(q, notes) : smartOfflineAnswer(q, notes);
    } else {
      try {
        const sys =
          mode === "feynman"
            ? `Grade this student's Feynman explanation against their notes (Clarity Score 0-100%, strengths, gaps):\n\n${notes.slice(0, 12000)}`
            : undefined;
        const out = await callAiApi({
          provider: aiProvider,
          apiKey: key,
          prompt: q,
          notes,
          history: historySnapshot.slice(0, -1),
          systemOverride: sys,
        });
        if (!out.text && out.error) {
          setTutorError(`${aiProvider.toUpperCase()} error: ${out.error}. Showing offline fallback.`);
        }
        reply = out.text || smartOfflineAnswer(q, notes);
      } catch (err) {
        setTutorError(err instanceof Error ? `${err.message} (showing offline fallback)` : "Provider error; showing offline fallback.");
        reply = smartOfflineAnswer(q, notes);
      }
    }

    setLoading(false);
    setMsgs((prev) => [...prev, { role: "assistant", content: reply }]);
  };

  const handleFile = async (f?: File) => {
    if (!f) return;
    try {
      const text = await extractAnyFile(f, aiProvider, apiKeys, setFileStatus);
      if (!text.trim()) return toast("No readable text extracted.");
      setNotesText(notesText ? `${notesText}\n\n${text}` : text);
      setCtxChoice("active");
      setFileStatus("Upload PDF / Image / TXT");
      toast(`Added ${f.name} to Active Notes context.`);
    } catch (err) {
      setFileStatus("Upload PDF / Image / TXT");
      toast(err instanceof Error ? err.message : "Failed to extract file.");
    }
  };

  const handleVoice = () => {
    const w = window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) return toast("Voice recognition requires Chrome or Edge.");
    const rec = new SR();
    rec.lang = "en-US";
    rec.onresult = (e: any) => setInput(e.results[0][0].transcript);
    rec.start();
    toast("Listening...");
  };

  return (
    <div>
      <PageHeader
        title={`${TUTOR_NAME} AI Study Tutor`}
        subtitle="Contextual Q&A, Feynman active recall grading, OCR upload, and YouTube import"
        actions={
          <>
            <div className="inline-flex rounded-[8px] border border-[var(--border)] bg-[var(--muted-bg)] p-0.5">
              <button
                type="button"
                onClick={() => setMode("qa")}
                className={`px-3 py-1 rounded-[6px] text-[12.5px] font-medium cursor-pointer ${
                  mode === "qa" ? "bg-[var(--surface)] text-[var(--text)] shadow-xs" : "text-[var(--text-secondary)]"
                }`}
              >
                Q&A Assistant
              </button>
              <button
                type="button"
                onClick={() => setMode("feynman")}
                className={`px-3 py-1 rounded-[6px] text-[12.5px] font-medium cursor-pointer ${
                  mode === "feynman" ? "bg-[var(--surface)] text-[var(--text)] shadow-xs" : "text-[var(--text-secondary)]"
                }`}
              >
                Feynman Mode
              </button>
            </div>
            <Button onClick={() => setMsgs([])}>
              <Trash2 className="w-3.5 h-3.5" /> Clear
            </Button>
          </>
        }
      />

      <Card className="mb-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Model Provider</label>
            <select
              value={aiProvider}
              onChange={(e) => setAiProvider(e.target.value as AiProvider)}
              className={selectClass}
            >
              <option value="offline">Built-in Offline Tutor</option>
              <option value="gemini">Google Gemini</option>
              <option value="groq">Groq Llama 3.3</option>
              <option value="claude">Anthropic Claude</option>
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Reference Context</label>
            <select value={ctxChoice} onChange={(e) => setCtxChoice(e.target.value)} className={selectClass}>
              {nbChoices.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Attach File (OCR / PDF)</label>
            <label className="inline-flex w-full items-center justify-center gap-2 h-[36px] px-3 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--muted-bg)] text-[13px] font-medium cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span className="truncate">{fileStatus}</span>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.txt,.md,.png,.jpg,.jpeg,.webp"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
          {aiProvider !== "offline" && (
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
                {aiProvider.toUpperCase()} API Key (session only)
              </label>
              <input
                type="password"
                value={apiKeys[aiProvider] || ""}
                onChange={(e) => setApiKey(aiProvider, e.target.value)}
                placeholder="Enter your API key..."
                className={inputClass}
              />
            </div>
          )}
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Import YouTube Transcript</label>
            <div className="flex gap-2">
              <input value={ytInput} onChange={(e) => setYtInput(e.target.value)} placeholder="https://youtube.com/watch?v=..." className={inputClass} />
              <Button
                onClick={async () => {
                  if (!ytInput.trim()) return toast("Paste a YouTube URL.");
                  const res = await fetchYoutubeTranscript(ytInput.trim());
                  if (!res.ok || !res.transcript) return toast(res.error || "Failed");
                  setNotesText(res.transcript);
                  setCtxChoice("active");
                  toast("Transcript loaded into Active Notes.");
                }}
              >
                Import
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <Card>
        {tutorError && (
          <div
            role="alert"
            className="mb-3 flex items-center justify-between gap-2 rounded-[8px] border border-[color-mix(in_srgb,var(--warning)_35%,transparent)] bg-[var(--warning-soft)] px-3 py-2 text-[12.5px] text-[var(--warning)]"
          >
            <span>{tutorError}</span>
            <button type="button" onClick={() => setTutorError("")} className="text-[11.5px] font-semibold underline cursor-pointer">
              Dismiss
            </button>
          </div>
        )}
        <div ref={logRef} className="flex flex-col gap-3 min-h-[320px] max-h-[460px] overflow-y-auto pr-1">
          {msgs.length ? (
            msgs.map((m, i) => (
              <div
                key={i}
                className={`rounded-[10px] border border-[var(--border)] px-4 py-3 ${
                  m.role === "user"
                    ? "bg-[var(--muted-bg)] self-end max-w-[85%]"
                    : "bg-[var(--surface)] self-stretch"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
                    {m.role === "user" ? "You" : TUTOR_NAME}
                  </span>
                  {m.role === "assistant" && (
                    <Button
                      size="xs"
                      onClick={() => {
                        navigator.clipboard.writeText(m.content);
                        setCopiedIdx(i);
                        setTimeout(() => setCopiedIdx((cur) => (cur === i ? null : cur)), 1800);
                        toast("Copied response.");
                      }}
                    >
                      {copiedIdx === i ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {copiedIdx === i ? "Copied" : "Copy"}
                    </Button>
                  )}
                </div>
                <MarkdownBlock content={m.content} />
              </div>
            ))
          ) : (
            <div className="py-6 px-2 text-center">
              <h3 className="text-[14.5px] font-semibold mb-1.5">
                {mode === "feynman" ? "Explain a concept in plain language" : "Ask a question grounded in your notes"}
              </h3>
              <p className="text-[12.5px] text-[var(--text-secondary)] max-w-md mx-auto mb-4">
                {mode === "feynman"
                  ? "Write your explanation below. Nova will score concept coverage and highlight missing points."
                  : "Responses reference your active notebook or uploaded study documents."}
              </p>
              <div className="flex flex-wrap gap-2 justify-center">
                {suggestions.map((s) => (
                  <Button key={s} size="sm" onClick={() => setInput(s)}>
                    {s}
                  </Button>
                ))}
              </div>
            </div>
          )}
          {loading && (
            <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 space-y-2">
              <div className="text-[12px] font-semibold text-[var(--text-secondary)]">
                {TUTOR_NAME} is analyzing your notes...
              </div>
              <LoadingSkeleton lines={3} />
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex gap-2 mt-4 pt-3.5 border-t border-[var(--border)]"
        >
          <Button type="button" onClick={handleVoice} title="Voice input">
            <Mic className="w-4 h-4" />
          </Button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              mode === "feynman"
                ? "Explain a concept as if teaching someone..."
                : "Ask a question about your notes..."
            }
            className={inputClass}
          />
          <Button type="submit" variant="primary" disabled={loading}>
            <Send className="w-4 h-4" /> Send
          </Button>
        </form>
      </Card>
    </div>
  );
};
