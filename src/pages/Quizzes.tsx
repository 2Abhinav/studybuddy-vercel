import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStudy } from "../context/StudyContext";
import { getActiveNotesContext, smartMakeQuiz } from "../utils/study";
import { Badge, Button, Card, EmptyState, PageHeader, selectClass } from "../components/common/UI";

export const Quizzes: React.FC = () => {
  const {
    data,
    toast,
    notesText,
    setPendingTutorQ,
    quiz,
    setQuiz,
    quizAnswers,
    setQuizAnswers,
    quizDone,
    setQuizDone,
    setQuizDeadline,
    quizRemSec,
    gradeActiveQuiz,
    mockQuiz,
    setMockQuiz,
    mockAnswers,
    setMockAnswers,
    mockDone,
    setMockDone,
    setMockDeadline,
    mockRemSec,
    gradeMockExam,
  } = useStudy();
  const navigate = useNavigate();

  const [tab, setTab] = useState<"quiz" | "mock">("quiz");
  const [source, setSource] = useState("active");
  const [speedSec, setSpeedSec] = useState("0");
  const [mockMins, setMockMins] = useState("0");

  const notesCtx = useMemo(() => getActiveNotesContext(data, notesText, source), [data, notesText, source]);

  const srcOpts = [
    { value: "active", label: "Active Notes" },
    { value: "all", label: "All Notebooks" },
    ...Object.keys(data.notebooks).map((k) => ({ value: `nb:${k}`, label: `Notebook: ${k}` })),
  ];

  const startQuiz = () => {
    const qz = smartMakeQuiz(notesCtx, 5);
    if (!qz.length) return toast("Add more detailed notes (~40+ words) first.");
    setQuiz(qz);
    setQuizAnswers({});
    setQuizDone(false);
    const sec = Number(speedSec || 0);
    setQuizDeadline(sec ? Date.now() + sec * 1000 : null);
  };

  const startMock = () => {
    const combined = [notesText, ...Object.values(data.notebooks)].filter(Boolean).join("\n\n");
    const mq = smartMakeQuiz(combined, 10);
    if (!mq.length) return toast("Add notes to build a mock exam.");
    setMockQuiz(mq);
    setMockAnswers({});
    setMockDone(false);
    const mins = Number(mockMins || 0);
    setMockDeadline(mins ? Date.now() + mins * 60000 : null);
  };

  const fmtSec = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  return (
    <div>
      <PageHeader
        eyebrow="Assessments"
        title="Quizzes & Mock Assessments"
        subtitle="Auto-generated multiple-choice tests with Mistake Vault tracking"
        actions={
          <>
            {tab === "quiz" && (
              <select value={source} onChange={(e) => setSource(e.target.value)} className={`${selectClass} !w-[190px]`}>
                {srcOpts.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            )}
            <div className="inline-flex rounded-[8px] border border-[var(--border)] bg-[var(--muted-bg)] p-0.5">
              <button
                type="button"
                onClick={() => setTab("quiz")}
                className={`px-3 py-1 rounded-[6px] text-[12.5px] font-medium cursor-pointer ${
                  tab === "quiz" ? "bg-[var(--surface)] text-[var(--text)] shadow-xs" : "text-[var(--text-secondary)]"
                }`}
              >
                Practice Quiz
              </button>
              <button
                type="button"
                onClick={() => setTab("mock")}
                className={`px-3 py-1 rounded-[6px] text-[12.5px] font-medium cursor-pointer ${
                  tab === "mock" ? "bg-[var(--surface)] text-[var(--text)] shadow-xs" : "text-[var(--text-secondary)]"
                }`}
              >
                Mock Exam
              </button>
            </div>
          </>
        }
      />

      {tab === "quiz" ? (
        <Card>
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <select value={speedSec} onChange={(e) => setSpeedSec(e.target.value)} className={`${selectClass} !w-[160px]`}>
              <option value="0">Untimed</option>
              <option value="60">60 Seconds</option>
              <option value="120">2 Minutes</option>
            </select>
            <Button variant="primary" onClick={startQuiz}>Generate Practice Quiz</Button>
            {quizRemSec > 0 && !quizDone && <Badge tone="warning" className="font-mono-tabular">{fmtSec(quizRemSec)}</Badge>}
          </div>

          {quiz ? (
            <div>
              {quiz.map((q, i) => (
                <div key={i} className="py-3.5 border-b border-[var(--border)] last:border-b-0">
                  <div className="font-medium text-[14px]">Q{i + 1}. {q.question}</div>
                  <div className="flex flex-wrap gap-2 mt-2.5">
                    {q.options.map((o) => (
                      <label
                        key={o}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-[8px] border text-[13px] cursor-pointer ${
                          quizAnswers[i] === o
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                            : "border-[var(--border)] bg-[var(--muted-bg)] hover:bg-[var(--surface)]"
                        }`}
                      >
                        <input
                          type="radio"
                          name={`qz_${i}`}
                          checked={quizAnswers[i] === o}
                          disabled={quizDone}
                          onChange={() => setQuizAnswers((prev) => ({ ...prev, [i]: o }))}
                          className="accent-[var(--accent)]"
                        />
                        {o}
                      </label>
                    ))}
                  </div>
                  {quizDone && quizAnswers[i] !== q.answer && (
                    <div className="mt-2 flex items-center gap-2">
                      <Badge tone="danger">Correct answer: {q.answer}</Badge>
                      <Button
                        size="xs"
                        onClick={() => {
                          setPendingTutorQ(`Explain why "${q.answer}" is correct in: ${q.source}`);
                          navigate("/ai-tutor");
                        }}
                      >
                        Ask AI Tutor
                      </Button>
                    </div>
                  )}
                </div>
              ))}
              {!quizDone ? (
                <Button variant="primary" className="mt-4" onClick={gradeActiveQuiz}>Submit & Grade</Button>
              ) : (
                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <Badge tone="accent" className="font-mono-tabular">
                    Score: {quiz.filter((q, i) => quizAnswers[i] === q.answer).length} / {quiz.length}
                  </Badge>
                  {data.mistake_vault.length > 0 && (
                    <Button size="sm" onClick={() => navigate("/vault")}>
                      Review Mistakes ({data.mistake_vault.length})
                    </Button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <EmptyState
              title="Ready to test your knowledge"
              description="Click Generate Practice Quiz to build multiple-choice questions directly from your notes."
            />
          )}
        </Card>
      ) : (
        <Card>
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <select value={mockMins} onChange={(e) => setMockMins(e.target.value)} className={`${selectClass} !w-[160px]`}>
              <option value="0">Untimed</option>
              <option value="5">5 Minutes</option>
              <option value="10">10 Minutes</option>
              <option value="15">15 Minutes</option>
            </select>
            <Button variant="primary" onClick={startMock}>Start 10-Question Mock Exam</Button>
            {mockRemSec > 0 && !mockDone && <Badge tone="warning" className="font-mono-tabular">{fmtSec(mockRemSec)}</Badge>}
          </div>

          {mockQuiz ? (
            <div>
              {mockQuiz.map((q, i) => (
                <div key={i} className="py-3.5 border-b border-[var(--border)] last:border-b-0">
                  <div className="font-medium text-[14px]">Exam Q{i + 1}. {q.question}</div>
                  <div className="flex flex-wrap gap-2 mt-2.5">
                    {q.options.map((o) => (
                      <label
                        key={o}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-[8px] border text-[13px] cursor-pointer ${
                          mockAnswers[i] === o
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                            : "border-[var(--border)] bg-[var(--muted-bg)] hover:bg-[var(--surface)]"
                        }`}
                      >
                        <input
                          type="radio"
                          name={`mq_${i}`}
                          checked={mockAnswers[i] === o}
                          disabled={mockDone}
                          onChange={() => setMockAnswers((prev) => ({ ...prev, [i]: o }))}
                          className="accent-[var(--accent)]"
                        />
                        {o}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
              {!mockDone ? (
                <Button variant="primary" className="mt-4" onClick={gradeMockExam}>Finish Mock Exam</Button>
              ) : (
                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <Badge tone="accent" className="font-mono-tabular">
                    Exam Score: {mockQuiz.filter((q, i) => mockAnswers[i] === q.answer).length} / {mockQuiz.length}
                  </Badge>
                  {data.mistake_vault.length > 0 && (
                    <Button size="sm" onClick={() => navigate("/vault")}>
                      Review Mistakes ({data.mistake_vault.length})
                    </Button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <EmptyState
              title="Comprehensive Multi-Notebook Mock Exam"
              description="Combines your active scratchpad and all saved notebooks into a 10-question assessment."
            />
          )}
        </Card>
      )}
    </div>
  );
};
