import React, { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, Download, Layers, Maximize2, Mic, Minimize2, Sparkles, Trash2, Upload } from "lucide-react";
import { useStudy } from "../context/StudyContext";
import { extractAnyFile, polishWithAiIfAvailable } from "../services/aiService";
import { fetchYoutubeTranscript } from "../services/youtubeService";
import {
  SAMPLE_NOTES,
  extractKeywords,
  makeFlashcards,
  summarizeText,
} from "../utils/study";
import { Badge, Button, Card, PageHeader, inputClass } from "../components/common/UI";
import { ConceptMapCanvas } from "../components/notes/ConceptMapCanvas";

export const Notes: React.FC = () => {
  const {
    data,
    updateData,
    toast,
    notesText,
    setNotesText,
    activeNotebook,
    setActiveNotebook,
    aiProvider,
    apiKeys,
  } = useStudy();
  const navigate = useNavigate();

  const [nbSearch, setNbSearch] = useState("");
  const [saveTitle, setSaveTitle] = useState(() => (activeNotebook === "(Scratchpad)" ? "" : activeNotebook));
  const [autosaveStatus, setAutosaveStatus] = useState("Saved");
  const [fileStatus, setFileStatus] = useState("Drop PDF, DOCX, TXT, or Image (OCR)");
  const [ytUrl, setYtUrl] = useState("");
  const [panelTab, setPanelTab] = useState<"summary" | "map">("summary");
  const [polishing, setPolishing] = useState(false);
  const [recording, setRecording] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [focusWriter, setFocusWriter] = useState(false);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const srRef = useRef<any>(null);

  const nbKeys = useMemo(() => {
    const q = nbSearch.trim().toLowerCase();
    return Object.keys(data.notebooks)
      .sort()
      .filter((k) => !q || k.toLowerCase().includes(q) || (data.notebooks[k] || "").toLowerCase().includes(q));
  }, [data.notebooks, nbSearch]);

  const words = notesText.trim() ? notesText.trim().split(/\s+/).length : 0;
  const flashcardsCount = useMemo(() => makeFlashcards(notesText).length, [notesText]);
  const summaryBullets = useMemo(() => (words >= 30 ? summarizeText(notesText, 4) : []), [notesText, words]);
  const keywords = useMemo(() => (words >= 30 ? extractKeywords(notesText, 10) : []), [notesText, words]);

  const handleEditorChange = (val: string) => {
    setNotesText(val);
    setAutosaveStatus("Saving...");
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      if (activeNotebook !== "(Scratchpad)") {
        updateData((prev) => ({
          ...prev,
          notebooks: { ...prev.notebooks, [activeNotebook]: val },
        }));
      } else {
        updateData((prev) => ({ ...prev, notes_draft: val }));
      }
      setAutosaveStatus("Saved");
    }, 450);
  };

  const selectNotebook = (name: string) => {
    setActiveNotebook(name);
    if (name === "(Scratchpad)") {
      setNotesText(data.notes_draft || "");
      setSaveTitle("");
    } else {
      setNotesText(data.notebooks[name] || "");
      setSaveTitle(name);
    }
    setAutosaveStatus("Saved");
  };

  const insertSnippet = (snippet: string) => {
    const next = notesText.trimEnd() ? `${notesText.trimEnd()}\n${snippet}` : snippet;
    handleEditorChange(next);
  };

  const handleFileUpload = async (file?: File) => {
    if (!file) return;
    try {
      const text = await extractAnyFile(file, aiProvider, apiKeys, setFileStatus);
      if (!text.trim()) return toast("No readable text found in file.");
      handleEditorChange(text);
      toast(`Imported ${file.name}.`);
    } catch (err) {
      setFileStatus("Import failed");
      toast(err instanceof Error ? err.message : "Could not read file.");
    }
  };

  const handleYoutubeImport = async () => {
    if (!ytUrl.trim()) return toast("Paste a YouTube URL.");
    toast("Fetching transcript...");
    try {
      const res = await fetchYoutubeTranscript(ytUrl.trim());
      if (!res.ok || !res.transcript) return toast(res.error || "Failed to fetch captions.");
      handleEditorChange(res.transcript);
      toast("YouTube transcript imported.");
    } catch {
      toast("Network error fetching YouTube captions.");
    }
  };

  const handleVoiceToggle = () => {
    const w = window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) return toast("Voice dictation requires Chrome or Edge SpeechRecognition.");
    if (srRef.current) {
      srRef.current.stop();
      srRef.current = null;
      setRecording(false);
      return;
    }
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";
    const base = notesText.trim() ? notesText.trim() + "\n" : "";
    rec.onresult = (ev: any) => {
      let txt = "";
      for (let i = 0; i < ev.results.length; i++) txt += ev.results[i][0].transcript;
      handleEditorChange(base + txt.trim());
    };
    rec.onend = () => {
      srRef.current = null;
      setRecording(false);
    };
    rec.start();
    srRef.current = rec;
    setRecording(true);
    toast("Listening for voice notes...");
  };

  const handleAiPolish = async () => {
    if (!notesText.trim()) return toast("Add notes first.");
    setPolishing(true);
    try {
      const out = await polishWithAiIfAvailable(notesText, aiProvider, apiKeys);
      handleEditorChange(out);
      toast("Notes structured cleanly.");
    } finally {
      setPolishing(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Knowledge Studio"
        title="Notes & Notebooks"
        subtitle="Editorial writing workspace with OCR & YouTube imports, automated summaries, concept maps, and recall decks"
        actions={
          <>
            <Button onClick={() => setFocusWriter((v) => !v)}>
              {focusWriter ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              {focusWriter ? "Exit Focus Writer" : "Focus Writer"}
            </Button>
            <Button onClick={() => handleEditorChange(SAMPLE_NOTES)}>Load Sample OS Notes</Button>
            <Button
              onClick={() => {
                const title = activeNotebook === "(Scratchpad)" ? "notes" : activeNotebook.toLowerCase().replace(/\s+/g, "_");
                const a = document.createElement("a");
                a.href = URL.createObjectURL(new Blob([notesText], { type: "text/markdown" }));
                a.download = `${title}.md`;
                a.click();
              }}
            >
              <Download className="w-3.5 h-3.5" /> Export .md
            </Button>
            <Button variant="primary" onClick={() => navigate("/flashcards")}>
              <Layers className="w-3.5 h-3.5" /> Study Flashcards ({flashcardsCount})
            </Button>
          </>
        }
      />

      <div data-tour="notes-workspace" className={focusWriter ? "max-w-[820px] mx-auto" : "grid grid-cols-1 lg:grid-cols-[248px_1fr] gap-5 items-start"}>
        {/* Left Notebook Sidebar */}
        {!focusWriter && (
          <aside className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-3 flex flex-col gap-2">
          <input
            value={nbSearch}
            onChange={(e) => setNbSearch(e.target.value)}
            placeholder="Search notebooks..."
            className={`${inputClass} !h-[31px]`}
          />
          <button
            type="button"
            onClick={() => selectNotebook("(Scratchpad)")}
            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-[8px] text-[13px] cursor-pointer ${
              activeNotebook === "(Scratchpad)"
                ? "bg-[var(--accent-soft)] text-[var(--accent-ink)] font-semibold"
                : "hover:bg-[var(--muted-bg)]"
            }`}
          >
            <span>Draft Scratchpad</span>
            <span className="font-mono-tabular text-[11.5px] text-[var(--text-secondary)]">
              {(activeNotebook === "(Scratchpad)" ? notesText : data.notes_draft || "").trim().split(/\s+/).filter(Boolean).length}w
            </span>
          </button>

          <div className="border-t border-[var(--border)] my-0.5" />

          <div className="flex flex-col gap-1 max-h-[380px] overflow-y-auto">
            {nbKeys.length ? (
              nbKeys.map((k) => (
                <div key={k} className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => selectNotebook(k)}
                    className={`flex-1 min-w-0 flex items-center justify-between px-2.5 py-2 rounded-[8px] text-[13px] text-left cursor-pointer ${
                      activeNotebook === k
                        ? "bg-[var(--accent-soft)] text-[var(--accent-ink)] font-semibold"
                        : "hover:bg-[var(--muted-bg)]"
                    }`}
                  >
                    <span className="truncate">{k}</span>
                    <span className="font-mono-tabular text-[11.5px] text-[var(--text-secondary)] shrink-0 ml-1">
                      {(data.notebooks[k] || "").trim().split(/\s+/).filter(Boolean).length}w
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${k}`}
                    onClick={() => {
                      updateData((prev) => {
                        const copy = { ...prev.notebooks };
                        delete copy[k];
                        return { ...prev, notebooks: copy };
                      });
                      if (activeNotebook === k) selectNotebook("(Scratchpad)");
                      toast("Notebook removed.");
                    }}
                    className="w-7 h-7 inline-flex items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--muted-bg)] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            ) : (
              <div className="p-2 text-[12px] text-[var(--text-secondary)]">No matching notebooks.</div>
            )}
          </div>
        </aside>
        )}

        {/* Right Editor */}
        <div className="flex flex-col gap-4">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const name = saveTitle.trim();
                  if (!name) return toast("Enter a notebook title first.");
                  updateData((prev) => ({ ...prev, notebooks: { ...prev.notebooks, [name]: notesText } }));
                  setActiveNotebook(name);
                  setAutosaveStatus("Saved");
                  toast(`Saved notebook "${name}".`);
                }}
                className="flex gap-2 flex-1 min-w-[220px]"
              >
                <input
                  value={saveTitle}
                  onChange={(e) => setSaveTitle(e.target.value)}
                  placeholder="Notebook title (e.g. Operating Systems)"
                  className={inputClass}
                />
                <Button type="submit" variant="primary">Save</Button>
              </form>
              <div className="flex items-center gap-2.5">
                <Badge tone={autosaveStatus === "Saved" ? "accent" : "warning"}>{autosaveStatus}</Badge>
                <span className="font-mono-tabular text-[12px] text-[var(--text-secondary)]">
                  {words} words · {Math.max(1, Math.round(words / 200))}m read
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 mb-3">
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  handleFileUpload(e.dataTransfer?.files?.[0]);
                }}
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-[8px] border border-dashed cursor-pointer transition ${
                  dragOver
                    ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                    : "border-[var(--border-strong)] bg-[var(--muted-bg)] hover:border-[var(--accent)]"
                }`}
              >
                <span className="text-[12px] text-[var(--text-secondary)] truncate">{fileStatus}</span>
                <span className="inline-flex items-center gap-1 text-[11.5px] font-medium px-2 py-1 rounded-[6px] bg-[var(--surface)] border border-[var(--border)] shrink-0">
                  <Upload className="w-3 h-3" /> Browse
                </span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt,.md,.rtf,.csv,.tsv,.json,.html,.htm,.log,.png,.jpg,.jpeg,.webp,.bmp,.gif,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/*,text/*"
                  className="hidden"
                  onChange={(e) => handleFileUpload(e.target.files?.[0])}
                />
              </label>

              <div className="flex gap-2 items-center">
                <input
                  value={ytUrl}
                  onChange={(e) => setYtUrl(e.target.value)}
                  placeholder="Paste YouTube URL to import transcript..."
                  className={inputClass}
                />
                <Button onClick={handleYoutubeImport}>Import</Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={handleVoiceToggle}>
                  <Mic className="w-3.5 h-3.5" /> {recording ? "Stop Recording" : "Voice Dictation"}
                </Button>
                <Button size="sm" disabled={polishing} onClick={handleAiPolish}>
                  <Sparkles className="w-3.5 h-3.5" /> {polishing ? "Structuring..." : "AI Structure & Clean"}
                </Button>
                <Button size="sm" onClick={() => navigate("/vault")}>
                  <AlertCircle className="w-3.5 h-3.5" /> Mistake Vault ({data.mistake_vault.length})
                </Button>
              </div>
              <div className="inline-flex flex-wrap gap-1 rounded-[8px] border border-[var(--border)] bg-[var(--muted-bg)] p-0.5">
                <Button size="xs" variant="soft" onClick={() => insertSnippet("## Section Title")} title="Insert section heading">
                  H2
                </Button>
                <Button size="xs" variant="soft" onClick={() => insertSnippet("- Key point")} title="Insert bullet point">
                  List
                </Button>
                <Button size="xs" variant="soft" onClick={() => insertSnippet("Term: Clear definition.")} title="Insert flashcard-ready definition">
                  Term: Def
                </Button>
                <Button size="xs" variant="soft" onClick={() => insertSnippet("> Key insight or rule")} title="Insert quote callout">
                  Quote
                </Button>
              </div>
            </div>

            <textarea
              value={notesText}
              onChange={(e) => handleEditorChange(e.target.value)}
              placeholder="Write, paste, or import lecture notes here..."
              className={`w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] p-5 text-[15px] leading-[1.75] outline-none focus:border-[var(--accent)] resize-y ${
                focusWriter ? "min-h-[480px]" : "min-h-[340px]"
              }`}
            />
          </Card>

          {!focusWriter && (
          <Card interactive={false}>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="inline-flex rounded-[8px] border border-[var(--border)] bg-[var(--muted-bg)] p-0.5">
                <button
                  type="button"
                  onClick={() => setPanelTab("summary")}
                  className={`px-3 py-1 rounded-[6px] text-[12.5px] font-medium cursor-pointer ${
                    panelTab === "summary" ? "bg-[var(--surface)] text-[var(--text)] shadow-xs" : "text-[var(--text-secondary)]"
                  }`}
                >
                  Key Summary & Terms
                </button>
                <button
                  type="button"
                  onClick={() => setPanelTab("map")}
                  className={`px-3 py-1 rounded-[6px] text-[12.5px] font-medium cursor-pointer ${
                    panelTab === "map" ? "bg-[var(--surface)] text-[var(--text)] shadow-xs" : "text-[var(--text-secondary)]"
                  }`}
                >
                  Concept Map
                </button>
              </div>
              <Button size="xs" onClick={() => navigate("/quizzes")}>
                Generate Quiz
              </Button>
            </div>

            {words < 30 ? (
              <p className="text-[12.5px] text-[var(--text-secondary)]">
                Write or import at least 30 words to enable automated summary, concept map, flashcards, and quizzes.
              </p>
            ) : panelTab === "summary" ? (
              <div>
                <ul className="list-disc pl-5 space-y-1.5 text-[13.5px] leading-relaxed mb-3">
                  {summaryBullets.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-1.5">
                  {keywords.map((k) => (
                    <Badge key={k}>{k}</Badge>
                  ))}
                </div>
              </div>
            ) : (
              <ConceptMapCanvas notes={notesText} title={activeNotebook} />
            )}
          </Card>
          )}
        </div>
      </div>
    </div>
  );
};
