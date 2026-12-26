import React, { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, RotateCw, Trash2 } from "lucide-react";
import { useStudy } from "../context/StudyContext";
import {
  SAMPLE_NOTES,
  cardId,
  getActiveNotesContext,
  makeFlashcards,
  todayISO,
} from "../utils/study";
import { Badge, Button, Card, EmptyState, Modal, PageHeader, ProgressBar, inputClass, selectClass } from "../components/common/UI";
import { useAndroidShell } from "../utils/platform";
import { AndroidFlashcards } from "./android/AndroidFlashcards";

const WebFlashcards: React.FC = () => {
  const { data, updateData, toast, notesText, setNotesText } = useStudy();

  const [source, setSource] = useState("active");
  const [dueOnly, setDueOnly] = useState(false);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [customFront, setCustomFront] = useState("");
  const [customBack, setCustomBack] = useState("");

  const notesCtx = useMemo(() => getActiveNotesContext(data, notesText, source), [data, notesText, source]);
  const allCards = useMemo(() => makeFlashcards(notesCtx), [notesCtx]);

  const cards = useMemo(() => {
    if (!dueOnly) return allCards;
    return allCards.filter((c) => !data.cards[cardId(c)] || data.cards[cardId(c)].due <= todayISO(0));
  }, [allCards, data.cards, dueOnly]);

  const boxDistribution = useMemo(() => {
    const counts = [0, 0, 0, 0, 0, 0]; // 0 = New, 1..5 = Leitner Boxes
    for (const c of allCards) {
      const b = Math.min(5, Math.max(0, data.cards[cardId(c)]?.box || 0));
      counts[b] += 1;
    }
    return counts;
  }, [allCards, data.cards]);

  const masteredCount = useMemo(
    () => allCards.filter((c) => (data.cards[cardId(c)]?.box || 0) >= 3).length,
    [allCards, data.cards]
  );

  const safeIdx = cards.length ? Math.min(idx, cards.length - 1) : 0;
  const currentCard = cards[safeIdx] || null;
  const currentBox = currentCard ? data.cards[cardId(currentCard)]?.box || 0 : 0;

  const rateCard = (knew: boolean) => {
    if (!currentCard) return;
    const cid = cardId(currentCard);
    const cur = data.cards[cid]?.box || 0;
    const nextBox = knew ? Math.min(5, cur + 1) : 1;
    const nextDue = todayISO([1, 2, 4, 8, 16][nextBox - 1]);
    updateData((prev) => ({
      ...prev,
      cards: { ...prev.cards, [cid]: { box: nextBox, due: nextDue } },
    }));
    setFlipped(false);
    setIdx((prev) => (cards.length ? (prev + 1) % cards.length : 0));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (addOpen || !cards.length) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setIdx((prev) => (prev - 1 + cards.length) % cards.length);
        setFlipped(false);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setIdx((prev) => (prev + 1) % cards.length);
        setFlipped(false);
      } else if (e.code === "Space") {
        e.preventDefault();
        setFlipped((f) => !f);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [addOpen, cards.length]);

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customFront.trim() || !customBack.trim()) return toast("Enter both front prompt and back answer.");
    const line = `${customFront.trim().replace(/[:\n]/g, " ")}: ${customBack.trim().replace(/\n/g, " ")}`;
    const nextText = notesText.trim() ? `${notesText.trim()}\n${line}` : line;
    setNotesText(nextText);
    updateData((prev) => ({ ...prev, notes_draft: nextText }));
    setSource("active");
    setCustomFront("");
    setCustomBack("");
    setAddOpen(false);
    toast("Flashcard added to active notes.");
  };

  const srcOpts = [
    { value: "active", label: "Active Notes" },
    { value: "all", label: "All Notebooks" },
    ...Object.keys(data.notebooks).map((k) => ({ value: `nb:${k}`, label: `Notebook: ${k}` })),
  ];

  const deckPct = allCards.length ? Math.round((masteredCount / allCards.length) * 100) : 0;

  return (
    <div>
      <PageHeader
        eyebrow="Active Recall Studio"
        title="Flashcards"
        subtitle="Leitner spaced-repetition decks automatically distilled from your notes"
        actions={
          <>
            <select
              value={source}
              onChange={(e) => {
                setSource(e.target.value);
                setIdx(0);
                setFlipped(false);
              }}
              className={`${selectClass} !w-[200px]`}
            >
              {srcOpts.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <Button variant="primary" onClick={() => setAddOpen(true)}>
              <Plus className="w-4 h-4" /> Add Card
            </Button>
          </>
        }
      />

      <div data-tour="flashcards-studio">
      {/* Leitner Mastery Strip */}
      {allCards.length > 0 && (
        <Card interactive={false} className="mb-5 !p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="text-[13px] font-semibold">
              Deck Mastery: <span className="font-mono-tabular text-[var(--accent)]">{masteredCount}/{allCards.length} ({deckPct}%)</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {["New", "Box 1", "Box 2", "Box 3", "Box 4", "Box 5"].map((lbl, bIdx) => (
                <span
                  key={lbl}
                  className="font-mono-tabular text-[11px] px-2 py-0.5 rounded-[6px] border border-[var(--border)] bg-[var(--muted-bg)]/70 text-[var(--text-secondary)]"
                >
                  {lbl}: <strong className="text-[var(--text)]">{boxDistribution[bIdx]}</strong>
                </span>
              ))}
            </div>
          </div>
          <ProgressBar value={deckPct} />
        </Card>
      )}

      {!cards.length ? (
        <EmptyState
          title="No flashcards available"
          description="Write structured notes in My Notes (e.g. 'Term: Definition.') or load the sample Operating Systems notes to generate cards automatically."
          action={
            <div className="flex gap-2">
              {dueOnly && <Button onClick={() => setDueOnly(false)}>Show All Cards</Button>}
              <Button
                variant="primary"
                onClick={() => {
                  setNotesText(SAMPLE_NOTES);
                  updateData((prev) => ({ ...prev, notes_draft: SAMPLE_NOTES }));
                  setSource("active");
                }}
              >
                Load Sample OS Notes
              </Button>
            </div>
          }
        />
      ) : (
        <Card interactive={false}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="font-mono-tabular text-[12.5px] text-[var(--text-secondary)]">
              Card {safeIdx + 1} / {cards.length} · Leitner Box {currentBox}/5
            </span>
            <label className="flex items-center gap-2 text-[12.5px] cursor-pointer">
              <input
                type="checkbox"
                checked={dueOnly}
                onChange={(e) => {
                  setDueOnly(e.target.checked);
                  setIdx(0);
                  setFlipped(false);
                }}
                className="accent-[var(--accent)]"
              />
              Due only
            </label>
          </div>

          <div className="fc-scene my-4">
            <div
              className={`fc-flipper ${flipped ? "flipped" : ""}`}
              onClick={() => setFlipped((f) => !f)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === " " || e.key === "Enter") {
                  e.preventDefault();
                  setFlipped((f) => !f);
                }
              }}
            >
              <div className="fc-face border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-7 flex flex-col items-center justify-center text-center shadow-sm">
                <Badge className="mb-3">Prompt</Badge>
                <h2 className="font-editorial text-[28px] sm:text-[32px] font-normal leading-tight max-w-[560px]">
                  {currentCard?.front}
                </h2>
                <span className="font-mono-tabular text-[11.5px] text-[var(--text-secondary)] mt-4">
                  Click or press Space to reveal answer
                </span>
              </div>
              <div className="fc-face fc-back border border-[var(--accent)]/40 bg-[var(--ink-band)] text-[var(--ink-band-text)] p-7 flex flex-col items-center justify-center text-center shadow-sm">
                <span className="px-2.5 py-0.5 rounded-[6px] bg-white/12 text-[#8BC4A2] font-mono-tabular text-[11px] font-medium mb-3">
                  Answer
                </span>
                <p className="text-[15.5px] leading-relaxed max-w-[560px] text-white">{currentCard?.back}</p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex gap-2">
              <Button
                onClick={() => {
                  setIdx((prev) => (prev - 1 + cards.length) % cards.length);
                  setFlipped(false);
                }}
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </Button>
              <Button onClick={() => setFlipped((f) => !f)}>
                <RotateCw className="w-4 h-4" /> Flip Card
              </Button>
              <Button
                onClick={() => {
                  setIdx((prev) => (prev + 1) % cards.length);
                  setFlipped(false);
                }}
              >
                Next <ChevronRight className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex gap-2">
              <Button
                onClick={() => {
                  if (!currentCard) return;
                  const cid = cardId(currentCard);
                  updateData((prev) => {
                    const copy = { ...prev.cards };
                    delete copy[cid];
                    return { ...prev, cards: copy };
                  });
                  toast("Card schedule reset.");
                }}
                title="Reset Card Schedule"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
              <Button variant="danger" onClick={() => rateCard(false)}>
                Don't Know
              </Button>
              <Button variant="primary" onClick={() => rateCard(true)}>
                Know It
              </Button>
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-[var(--border)] text-[11.5px] font-mono-tabular text-[var(--text-secondary)]">
            Shortcuts: Space = flip · ← / → = previous / next card
          </div>
        </Card>
      )}
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Create Flashcard">
        <form onSubmit={handleAddCard} className="flex flex-col gap-3">
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Term / Question</label>
            <input value={customFront} onChange={(e) => setCustomFront(e.target.value)} placeholder="e.g. Thrashing" className={inputClass} />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Definition / Answer</label>
            <textarea
              rows={3}
              value={customBack}
              onChange={(e) => setCustomBack(e.target.value)}
              placeholder="Excessive paging activity that degrades CPU utilization."
              className="w-full rounded-[9px] border border-[var(--border)] bg-[var(--surface-elevated)] p-2.5 text-[13.5px] outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div className="flex justify-end gap-2 mt-1">
            <Button type="button" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Card</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const Flashcards: React.FC = () => {
  const { isAndroidApp } = useAndroidShell();
  return isAndroidApp ? <AndroidFlashcards /> : <WebFlashcards />;
};
