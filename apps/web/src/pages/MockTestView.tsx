import { useEffect, useMemo, useRef, useState } from 'react';
import { CognexaLoader } from '../components';
import { AnswerDraft, formatCountdown, getPaletteState } from './mockTestUtils';

interface MockQuestion {
  id: string;
  stem: string;
  type: 'MCQ' | 'MSQ' | 'NAT';
  marks: number;
  options: Array<{ id: string; label: string; text: string }>;
}

interface MockSection {
  name: string;
  questions: MockQuestion[];
}

interface StartMockResponse {
  attemptId: string;
  quizTitle: string;
  durationMinutes: number;
  totalMarks: number;
  expiresAt: string;
  sections: MockSection[];
  savedAnswers: Array<{
    questionId: string;
    selectedOption: string | null;
    selectedOptions: string[];
    numericAnswer: number | null;
    markedForReview: boolean;
    timeSpentSeconds: number;
  }>;
}

interface MockTestViewProps {
  apiUrl: string;
  token: string;
  quizId: string;
  onSubmitted: (attemptId: string) => void;
  onExit: () => void;
}

const PALETTE_META: Record<string, { icon: string; label: string }> = {
  'not-visited': { icon: '○', label: 'Not visited' },
  'not-answered': { icon: '◔', label: 'Not answered' },
  answered: { icon: '●', label: 'Answered' },
  marked: { icon: '⚑', label: 'Marked' },
  'answered-marked': { icon: '◈', label: 'Answered + Marked' },
};

export function MockTestView({ apiUrl, token, quizId, onSubmitted, onExit }: MockTestViewProps) {
  const [session, setSession] = useState<StartMockResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [sectionIdx, setSectionIdx] = useState(0);
  const [qIdx, setQIdx] = useState(0);
  const [drafts, setDrafts] = useState<Record<string, AnswerDraft>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'reconnecting'>('idle');
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const saveTimer = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`${apiUrl}/learning/mocks/${quizId}/start`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: StartMockResponse | null) => {
        if (!active || !data) return;
        setSession(data);
        const init: Record<string, AnswerDraft> = {};
        for (const a of data.savedAnswers) {
          init[a.questionId] = {
            selectedOption: a.selectedOption,
            selectedOptions: a.selectedOptions,
            numericAnswer: a.numericAnswer !== null ? String(a.numericAnswer) : '',
            markedForReview: a.markedForReview,
            visited: true,
          };
        }
        const firstQ = data.sections[0]?.questions[0];
        if (firstQ && !init[firstQ.id]) init[firstQ.id] = { visited: true };
        setDrafts(init);
        const rem = Math.max(0, Math.floor((new Date(data.expiresAt).getTime() - Date.now()) / 1000));
        setSecondsLeft(rem);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiUrl, token, quizId]);

  useEffect(() => {
    if (!session) return;
    const syncTimer = () => {
      const rem = Math.max(0, Math.floor((new Date(session.expiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem === 0) handleFinalSubmit();
    };
    const id = window.setInterval(syncTimer, 1000);
    window.addEventListener('focus', syncTimer);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', syncTimer);
    };
  }, [session]);

  const currentSection = session?.sections[sectionIdx];
  const currentQuestion = currentSection?.questions[qIdx];

  function visitQuestion(sIdx: number, questionIndex: number) {
    setSectionIdx(sIdx);
    setQIdx(questionIndex);
    const q = session?.sections[sIdx]?.questions[questionIndex];
    if (q) {
      setDrafts((prev) => ({
        ...prev,
        [q.id]: { ...prev[q.id], visited: true },
      }));
    }
  }

  function queueAutosave(questionId: string, nextDraft: AnswerDraft) {
    if (!session) return;
    setSaveState('saving');
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(async () => {
      try {
        const res = await fetch(`${apiUrl}/learning/attempts/${session.attemptId}/answers/${questionId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            selectedOption: nextDraft.selectedOption ?? null,
            selectedOptions: nextDraft.selectedOptions ?? [],
            numericAnswer:
              nextDraft.numericAnswer !== undefined && nextDraft.numericAnswer !== ''
                ? Number(nextDraft.numericAnswer)
                : null,
            markedForReview: Boolean(nextDraft.markedForReview),
          }),
        });
        if (res.status === 409) {
          onSubmitted(session.attemptId);
          return;
        }
        setSaveState(res.ok ? 'saved' : 'reconnecting');
      } catch {
        setSaveState('reconnecting');
      }
    }, 350);
  }

  function updateDraft(questionId: string, patch: Partial<AnswerDraft>) {
    setDrafts((prev) => {
      const next = { ...prev[questionId], ...patch, visited: true };
      queueAutosave(questionId, next);
      return { ...prev, [questionId]: next };
    });
  }

  async function handleFinalSubmit() {
    if (!session || submitting) return;
    setSubmitting(true);
    try {
      await fetch(`${apiUrl}/learning/attempts/${session.attemptId}/submit`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      onSubmitted(session.attemptId);
    } finally {
      setSubmitting(false);
    }
  }

  const allQuestions = useMemo(() => session?.sections.flatMap((s) => s.questions) ?? [], [session]);
  const summaryCounts = useMemo(() => {
    let answered = 0;
    let marked = 0;
    for (const q of allQuestions) {
      const st = getPaletteState(drafts[q.id]);
      if (st === 'answered' || st === 'answered-marked') answered += 1;
      if (st === 'marked' || st === 'answered-marked') marked += 1;
    }
    return { answered, unanswered: allQuestions.length - answered, marked };
  }, [allQuestions, drafts]);

  if (loading || !session || !currentQuestion) {
    return (
      <div className="card">
        <CognexaLoader size={36} label="Preparing your mock test..." />
      </div>
    );
  }

  const draft = drafts[currentQuestion.id] ?? { visited: true };

  return (
    <section>
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <div>
          <strong style={{ fontSize: 16 }}>{session.quizTitle}</strong>
          <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
            {saveState === 'saved' && '✓ Saved'}
            {saveState === 'saving' && 'Saving...'}
            {saveState === 'reconnecting' && 'Reconnecting — will retry'}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {secondsLeft <= 600 && secondsLeft > 60 && (
            <span className="tag" style={{ background: 'var(--color-warning-bg)', color: 'var(--color-warning-fg)' }}>
              ⏱ 10 min or less remaining
            </span>
          )}
          {secondsLeft <= 60 && (
            <span className="tag" style={{ background: 'var(--color-error-bg)', color: 'var(--color-error-fg)' }}>
              ⏱ Final minute
            </span>
          )}
          <span className="tag progress" style={{ fontSize: 14, fontVariantNumeric: 'tabular-nums' }}>
            ⏱ {formatCountdown(secondsLeft)}
          </span>
          <button type="button" className="btn primary" onClick={() => setShowConfirm(true)}>
            Submit test
          </button>
          <button type="button" className="btn ghost" onClick={onExit}>
            Exit
          </button>
        </div>
      </div>

      {/* Section tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
        {session.sections.map((sec, idx) => (
          <button
            key={sec.name}
            type="button"
            className={`btn ${idx === sectionIdx ? 'primary' : 'ghost'}`}
            onClick={() => visitQuestion(idx, 0)}
          >
            {sec.name} ({sec.questions.length})
          </button>
        ))}
      </div>

      <div className="dashboard-grid">
        <article className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
            <span className="tag">
              Q{qIdx + 1} · {currentQuestion.type} · {currentQuestion.marks} mark{currentQuestion.marks > 1 ? 's' : ''}
            </span>
            <span style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
              {currentQuestion.type === 'MCQ' ? 'Negative: -1/3' : 'No negative marking'}
            </span>
          </div>

          <h2 style={{ fontSize: 18, margin: '8px 0 16px' }}>{currentQuestion.stem}</h2>

          {currentQuestion.type === 'NAT' ? (
            <div>
              <input
                type="text"
                aria-label="Numerical answer"
                value={draft.numericAnswer ?? ''}
                onChange={(e) => updateDraft(currentQuestion.id, { numericAnswer: e.target.value })}
                className="explainer-input-sm"
                style={{ width: 220, marginBottom: 10 }}
                placeholder="Enter number"
              />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 56px)', gap: 6 }}>
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', '-', '0', '.'].map((k) => (
                  <button
                    key={k}
                    type="button"
                    className="btn ghost"
                    onClick={() =>
                      updateDraft(currentQuestion.id, {
                        numericAnswer: `${draft.numericAnswer ?? ''}${k}`,
                      })
                    }
                  >
                    {k}
                  </button>
                ))}
                <button
                  type="button"
                  className="btn ghost"
                  style={{ gridColumn: 'span 3' }}
                  onClick={() =>
                    updateDraft(currentQuestion.id, {
                      numericAnswer: (draft.numericAnswer ?? '').slice(0, -1),
                    })
                  }
                >
                  ⌫ Backspace
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {currentQuestion.options.map((opt) => {
                const checked =
                  currentQuestion.type === 'MSQ'
                    ? (draft.selectedOptions ?? []).includes(opt.label)
                    : draft.selectedOption === opt.label;
                return (
                  <label
                    key={opt.id}
                    style={{
                      display: 'flex',
                      gap: 10,
                      alignItems: 'center',
                      padding: '12px 14px',
                      borderRadius: 10,
                      border: `1px solid ${checked ? 'var(--color-action-primary)' : 'var(--color-border-default)'}`,
                      background: checked ? 'var(--color-action-secondary-bg)' : 'var(--color-bg-surface)',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type={currentQuestion.type === 'MSQ' ? 'checkbox' : 'radio'}
                      name={`mock-${currentQuestion.id}`}
                      checked={checked}
                      onChange={() => {
                        if (currentQuestion.type === 'MSQ') {
                          const cur = draft.selectedOptions ?? [];
                          const next = cur.includes(opt.label)
                            ? cur.filter((x) => x !== opt.label)
                            : [...cur, opt.label];
                          updateDraft(currentQuestion.id, { selectedOptions: next });
                        } else {
                          updateDraft(currentQuestion.id, { selectedOption: opt.label });
                        }
                      }}
                    />
                    <strong>{opt.label}.</strong>
                    <span>{opt.text}</span>
                  </label>
                );
              })}
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 20 }}>
            <button
              type="button"
              className="btn ghost"
              disabled={qIdx === 0}
              onClick={() => visitQuestion(sectionIdx, qIdx - 1)}
            >
              ← Previous
            </button>
            <button
              type="button"
              className="btn ghost"
              onClick={() =>
                updateDraft(currentQuestion.id, {
                  selectedOption: null,
                  selectedOptions: [],
                  numericAnswer: '',
                })
              }
            >
              Clear response
            </button>
            <button
              type="button"
              className="btn secondary"
              onClick={() => {
                updateDraft(currentQuestion.id, { markedForReview: !draft.markedForReview });
                if (qIdx + 1 < currentSection.questions.length) visitQuestion(sectionIdx, qIdx + 1);
              }}
            >
              ⚑ Mark for review &amp; Next
            </button>
            <button
              type="button"
              className="btn primary"
              style={{ marginLeft: 'auto' }}
              onClick={() => {
                if (qIdx + 1 < currentSection.questions.length) {
                  visitQuestion(sectionIdx, qIdx + 1);
                } else if (sectionIdx + 1 < session.sections.length) {
                  visitQuestion(sectionIdx + 1, 0);
                }
              }}
            >
              Save &amp; Next →
            </button>
          </div>
        </article>

        {/* Question Palette */}
        <aside className="card">
          <h3 style={{ margin: '0 0 10px', fontSize: 14 }}>Question Palette</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6, marginBottom: 14 }}>
            {currentSection.questions.map((q, idx) => {
              const st = getPaletteState(drafts[q.id]);
              const meta = PALETTE_META[st];
              const isCurrent = idx === qIdx;
              return (
                <button
                  key={q.id}
                  type="button"
                  aria-label={`Question ${idx + 1}: ${meta.label}`}
                  onClick={() => visitQuestion(sectionIdx, idx)}
                  style={{
                    padding: '8px 4px',
                    borderRadius: 8,
                    border: isCurrent ? '2px solid var(--color-focus-ring)' : '1px solid var(--color-border-default)',
                    background:
                      st === 'answered' || st === 'answered-marked'
                        ? 'var(--color-progress-surface)'
                        : st === 'marked'
                          ? 'var(--color-ai-surface)'
                          : 'var(--color-bg-surface)',
                    color: 'var(--color-text-primary)',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {meta.icon} {idx + 1}
                </button>
              );
            })}
          </div>
          <div style={{ display: 'grid', gap: 4, fontSize: 11, color: 'var(--color-text-secondary)' }}>
            {Object.values(PALETTE_META).map((m) => (
              <div key={m.label}>
                {m.icon} {m.label}
              </div>
            ))}
          </div>
        </aside>
      </div>

      {showConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 50,
          }}
        >
          <div className="card" style={{ maxWidth: 400, width: '90%' }}>
            <h3 style={{ marginTop: 0 }}>Submit mock test?</h3>
            <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
              Answered: <strong>{summaryCounts.answered}</strong> · Unanswered:{' '}
              <strong>{summaryCounts.unanswered}</strong> · Marked: <strong>{summaryCounts.marked}</strong>
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn ghost" onClick={() => setShowConfirm(false)}>
                Continue test
              </button>
              <button type="button" className="btn primary" onClick={handleFinalSubmit} disabled={submitting}>
                {submitting ? 'Submitting...' : 'Confirm submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
