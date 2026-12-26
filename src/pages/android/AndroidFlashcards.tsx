import React, { useMemo, useRef, useState } from "react";
import { Check, Plus, RotateCw, Sparkles, X } from "lucide-react";
import { useStudy } from "../../context/StudyContext";
import { cardId, getActiveNotesContext, makeFlashcards, todayISO } from "../../utils/study";
import { triggerHaptic } from "../../utils/platform";
import { Button, Modal, inputClass, selectClass } from "../../components/common/UI";

export const AndroidFlashcards: React.FC = () => {
  const { data, updateData, toast, notesText, setNotesText } = useStudy();
  const [source, setSource] = useState("active");
  const [dueOnly, setDueOnly] = useState(false);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [customFront, setCustomFront] = useState("");
  const [customBack, setCustomBack] = useState("");

  // Touch drag / swipe physics
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const movedRef = useRef(false);

  const notesCtx = useMemo(() => getActiveNotesContext(data, notesText, source), [data, notesText, source]);
  const allCards = useMemo(() => makeFlashcards(notesCtx), [notesCtx]);

  const cards = useMemo(() => {
    if (!dueOnly) return allCards;
    return allCards.filter((c) => !data.cards[cardId(c)] || data.cards[cardId(c)].due <= todayISO(0));
  }, [allCards, data.cards, dueOnly]);

  const masteredCount = useMemo(
    () => allCards.filter((c) => (data.cards[cardId(c)]?.box || 0) >= 3).length,
    [allCards, data.cards]
  );

  const safeIdx = cards.length ? Math.min(idx, cards.length - 1) : 0;
  const currentCard = cards[safeIdx] || null;
  const currentBox = currentCard ? data.cards[cardId(currentCard)]?.box || 0 : 0;

  const rateCard = (knew: boolean) => {
    if (!currentCard) return;
    triggerHaptic(knew ? "success" : "medium");
    const cid = cardId(currentCard);
    const cur = data.cards[cid]?.box || 0;
    const nextBox = knew ? Math.min(5, cur + 1) : 1;
    const nextDue = todayISO([1, 2, 4, 8, 16][nextBox - 1]);
    updateData((prev) => ({
      ...prev,
      cards: { ...prev.cards, [cid]: { box: nextBox, due: nextDue } },
    }));
    setFlipped(false);
    setDragX(0);
    setIdx((prev) => (cards.length ? (prev + 1) % cards.length : 0));
  };

  const onPointerDown = (e: React.PointerEvent) => {
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    movedRef.current = false;
    setDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging || !pointerStartRef.current) return;
    const dx = e.clientX - pointerStartRef.current.x;
    if (Math.abs(dx) > 8) movedRef.current = true;
    setDragX(Math.max(-180, Math.min(180, dx)));
  };

  const onPointerEnd = () => {
    if (!dragging) return;
    setDragging(false);
    if (dragX > 85) {
      rateCard(true);
    } else if (dragX < -85) {
      rateCard(false);
    } else {
      if (!movedRef.current) {
        triggerHaptic("light");
        setFlipped((f) => !f);
      }
      setDragX(0);
    }
    pointerStartRef.current = null;
  };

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
    toast("Flashcard added.");
  };

  const srcOpts = [
    { value: "active", label: "Active Notes" },
    { value: "all", label: "All Notebooks" },
    ...Object.keys(data.notebooks).map((k) => ({ value: `nb:${k}`, label: `Notebook: ${k}` })),
  ];

  const swipeRightPct = Math.max(0, Math.min(1, dragX / 95));
  const swipeLeftPct = Math.max(0, Math.min(1, -dragX / 95));

  return (
    <div className="space-y-4">
      {/* Top Deck Bar */}
      <div className="flex items-center gap-2">
        <select
          value={source}
          onChange={(e) => {
            setSource(e.target.value);
            setIdx(0);
            setFlipped(false);
          }}
          className={`${selectClass} flex-1 !h-[40px] !rounded-full`}
        >
          {srcOpts.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setDueOnly((v) => !v)}
          className={`h-[40px] px-3.5 rounded-full text-[12px] font-semibold border transition cursor-pointer shrink-0 ${
            dueOnly ? "bg-[#38BDF8] text-[#031221] border-transparent" : "bg-[#0A1020] text-[#9CB4DC] border-white/14"
          }`}
        >
          {dueOnly ? "Due Only" : "All"}
        </button>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          aria-label="Add card"
          className="w-[40px] h-[40px] rounded-full bg-[#38BDF8]/20 border border-[#38BDF8]/40 text-[#38BDF8] flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Plus className="w-4.5 h-4.5" />
        </button>
      </div>

      {/* Mastery Telemetry Pill */}
      <div className="android-glass-card px-4 py-3 flex items-center justify-between text-[12px]">
        <span className="text-[#9CB4DC]">
          Mastered <strong className="text-white font-mono-tabular">{masteredCount}</strong>/{allCards.length}
        </span>
        <span className="font-mono-tabular text-[#38BDF8]">
          Card {cards.length ? safeIdx + 1 : 0} of {cards.length} · Box {currentBox || "New"}
        </span>
      </div>

      {/* Interactive Swipe Gesture Card */}
      {currentCard ? (
        <>
          <div className="relative py-2 select-none touch-pan-y">
            <div
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerEnd}
              onPointerCancel={onPointerEnd}
              style={{
                transform: `translate3d(${dragX}px, 0, 0) rotate(${dragX * 0.045}deg)`,
                transition: dragging ? "none" : "transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)",
              }}
              className="android-glass-card min-h-[310px] p-6 flex flex-col items-center justify-center text-center relative overflow-hidden cursor-grab active:cursor-grabbing border-[rgba(148,176,255,0.24)]"
            >
              {/* Swipe Right / Left Live Stamps */}
              {swipeRightPct > 0.08 && (
                <div
                  style={{ opacity: swipeRightPct }}
                  className="absolute top-4 left-4 px-3 py-1 rounded-full bg-emerald-500/25 border border-emerald-400 text-emerald-300 font-mono-tabular text-[11px] font-bold tracking-wider"
                >
                  GOT IT ✓
                </div>
              )}
              {swipeLeftPct > 0.08 && (
                <div
                  style={{ opacity: swipeLeftPct }}
                  className="absolute top-4 right-4 px-3 py-1 rounded-full bg-amber-500/25 border border-amber-400 text-amber-300 font-mono-tabular text-[11px] font-bold tracking-wider"
                >
                  REVIEW ↺
                </div>
              )}

              <span className="font-mono-tabular text-[10.5px] uppercase tracking-[0.16em] text-[#38BDF8] mb-3">
                {flipped ? "Answer" : "Tap to flip · Swipe to grade"}
              </span>

              <div className="text-[20px] font-semibold leading-snug text-white max-w-[300px] break-words">
                {flipped ? currentCard.back : currentCard.front}
              </div>

              <div className="mt-6 inline-flex items-center gap-1.5 text-[11px] text-[#7D93BC]">
                <RotateCw className="w-3.5 h-3.5" /> {flipped ? "Showing back" : "Tap card to reveal"}
              </div>
            </div>
          </div>

          {/* Large Thumb Controls */}
          <div className="grid grid-cols-[1fr_auto_1fr] gap-2.5">
            <button
              type="button"
              onClick={() => rateCard(false)}
              className="h-[48px] rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-200 font-semibold text-[13px] inline-flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer"
            >
              <X className="w-4 h-4" /> Review
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic("light");
                setFlipped((f) => !f);
              }}
              className="h-[48px] px-5 rounded-full bg-white/8 border border-white/15 text-white font-medium text-[13px] inline-flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer"
            >
              <RotateCw className="w-4 h-4" /> Flip
            </button>
            <button
              type="button"
              onClick={() => rateCard(true)}
              className="h-[48px] rounded-full bg-emerald-500 text-[#041410] font-semibold text-[13px] inline-flex items-center justify-center gap-1.5 shadow-[0_8px_22px_rgba(52,211,153,0.3)] active:scale-95 transition cursor-pointer"
            >
              <Check className="w-4 h-4" /> Got It
            </button>
          </div>
        </>
      ) : (
        <div className="android-glass-card p-8 text-center space-y-3">
          <Sparkles className="w-7 h-7 text-[#38BDF8] mx-auto" />
          <div className="text-[15px] font-semibold text-white">No flashcards in this view</div>
          <p className="text-[12.5px] text-[#8DA2C8]">
            Write <code className="text-[#38BDF8]">Term: Definition</code> lines in Notes or tap + above to create a card.
          </p>
        </div>
      )}

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Create Flashcard">
        <form onSubmit={handleAddCard} className="space-y-3">
          <div>
            <label className="block text-[12px] text-[var(--text-secondary)] mb-1">Front Prompt</label>
            <input
              value={customFront}
              onChange={(e) => setCustomFront(e.target.value)}
              placeholder="e.g. Time complexity of Binary Search"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-[12px] text-[var(--text-secondary)] mb-1">Back Answer</label>
            <textarea
              value={customBack}
              onChange={(e) => setCustomBack(e.target.value)}
              placeholder="O(log n)"
              className={`${inputClass} !h-[96px] py-2`}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Card
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
