import { useEffect, useState } from 'react';
import { CognexaLoader } from '../components';

interface RevisionItemData {
  id: string;
  easeFactor: number;
  intervalDays: number;
  reps: number;
  topic: { id: string; name: string };
  question: {
    id: string;
    stem: string;
    type: 'MCQ' | 'MSQ' | 'NAT';
    marks: number;
    options: Array<{ id: string; label: string; text: string }>;
  };
}

interface TodayResponse {
  dueTotal: number;
  shownToday: number;
  completedToday: number;
  nextDueAt: string | null;
  items: RevisionItemData[];
}

interface AnswerFeedback {
  isCorrect: boolean;
  marksAwarded: number;
  correctAnswer: string;
  explanation: string;
}

interface RevisionViewProps {
  apiUrl: string;
  token: string;
  onAskTutor: (prompt: string, context?: { stem: string; studentAnswer: string; questionId: string }) => void;
}

const RATINGS: Array<{ key: 'AGAIN' | 'HARD' | 'GOOD' | 'EASY'; label: string; shortcut: string }> = [
  { key: 'AGAIN', label: "Didn't get it", shortcut: '1' },
  { key: 'HARD', label: 'Hard', shortcut: '2' },
  { key: 'GOOD', label: 'Got it', shortcut: '3' },
  { key: 'EASY', label: 'Easy', shortcut: '4' },
];

export function RevisionView({ apiUrl, token, onAskTutor }: RevisionViewProps) {
  const [data, setData] = useState<TodayResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [idx, setIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState('');
  const [selectedOpts, setSelectedOpts] = useState<string[]>([]);
  const [numericAns, setNumericAns] = useState('');
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [doneCount, setDoneCount] = useState(0);

  async function fetchToday(limit?: number) {
    setLoading(true);
    try {
      const qs = limit ? `?limit=${limit}` : '';
      const res = await fetch(`${apiUrl}/revision/today${qs}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json: TodayResponse = await res.json();
        setData(json);
        setIdx(0);
        setFeedback(null);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchToday();
  }, [apiUrl, token]);

  const current = data?.items[idx];

  async function handleCheck() {
    if (!current) return;
    const body =
      current.question.type === 'MSQ'
        ? { selectedOptions: selectedOpts }
        : current.question.type === 'NAT'
          ? { numericAnswer: numericAns ? Number(numericAns) : undefined }
          : { selectedOption: selectedOpt };

    const res = await fetch(`${apiUrl}/revision/${current.id}/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      setFeedback(await res.json());
    }
  }

  async function handleRate(rating: 'AGAIN' | 'HARD' | 'GOOD' | 'EASY') {
    if (!current) return;
    const res = await fetch(`${apiUrl}/revision/${current.id}/rate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ rating }),
    });
    if (res.ok) {
      setDoneCount((c) => c + 1);
      setFeedback(null);
      setSelectedOpt('');
      setSelectedOpts([]);
      setNumericAns('');
      setIdx((i) => i + 1);
    }
  }

  async function handleSuspend() {
    if (!current) return;
    await fetch(`${apiUrl}/revision/${current.id}/suspend`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    });
    setFeedback(null);
    setIdx((i) => i + 1);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      if (e.key === 'Enter' && !feedback && current) {
        e.preventDefault();
        handleCheck();
      } else if (feedback && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        handleRate(RATINGS[Number(e.key) - 1].key);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (loading) {
    return (
      <div className="card">
        <CognexaLoader size={36} label="Loading today's revision..." />
      </div>
    );
  }

  const totalShown = data?.items.length ?? 0;
  const pct = totalShown > 0 ? Math.min(100, Math.round((doneCount / totalShown) * 100)) : 100;

  return (
    <section style={{ maxWidth: 780 }}>
      <div style={{ marginBottom: 18 }}>
        <div style={{ color: 'var(--color-action-primary)', fontSize: 11, fontWeight: 750, letterSpacing: '1.3px', textTransform: 'uppercase' }}>
          Spaced Repetition
        </div>
        <h1 style={{ margin: '4px 0 4px', fontSize: 28 }}>
          Today&apos;s revision: {doneCount} of {totalShown} done
        </h1>
        <div className="progress-line">
          <span style={{ width: `${pct}%` }} />
        </div>
      </div>

      {!current ? (
        <article className="card">
          <h2 style={{ marginTop: 0 }}>
            {totalShown === 0 ? 'Nothing due right now' : "That's today's revision. Nice work."}
          </h2>
          <p style={{ color: 'var(--color-text-secondary)' }}>
            {data?.nextDueAt
              ? `Next scheduled review: ${new Date(data.nextDueAt).toLocaleDateString()}`
              : 'Questions you miss or bookmark in practice will appear here.'}
          </p>
          {(data?.dueTotal ?? 0) > totalShown && (
            <button type="button" className="btn secondary" onClick={() => fetchToday(totalShown + 5)}>
              Do 5 more
            </button>
          )}
        </article>
      ) : (
        <article className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span className="tag">
              {current.topic.name} · {current.question.type}
            </span>
            <button type="button" className="btn ghost" style={{ fontSize: 12, padding: '4px 10px' }} onClick={handleSuspend}>
              Suspend this question
            </button>
          </div>

          <h3 style={{ margin: '8px 0 14px', fontSize: 17 }}>{current.question.stem}</h3>

          {current.question.type === 'NAT' ? (
            <input
              type="number"
              step="any"
              value={numericAns}
              onChange={(e) => setNumericAns(e.target.value)}
              disabled={Boolean(feedback)}
              className="explainer-input-sm"
              style={{ width: 200 }}
              placeholder="Enter number"
            />
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {current.question.options.map((opt) => {
                const checked =
                  current.question.type === 'MSQ' ? selectedOpts.includes(opt.label) : selectedOpt === opt.label;
                return (
                  <label
                    key={opt.id}
                    style={{
                      display: 'flex',
                      gap: 10,
                      alignItems: 'center',
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: `1px solid ${checked ? 'var(--color-action-primary)' : 'var(--color-border-default)'}`,
                      background: checked ? 'var(--color-action-secondary-bg)' : 'var(--color-bg-surface)',
                      cursor: feedback ? 'default' : 'pointer',
                    }}
                  >
                    <input
                      type={current.question.type === 'MSQ' ? 'checkbox' : 'radio'}
                      disabled={Boolean(feedback)}
                      checked={checked}
                      onChange={() => {
                        if (current.question.type === 'MSQ') {
                          setSelectedOpts((prev) =>
                            prev.includes(opt.label) ? prev.filter((x) => x !== opt.label) : [...prev, opt.label],
                          );
                        } else {
                          setSelectedOpt(opt.label);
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

          {!feedback ? (
            <div style={{ marginTop: 14 }}>
              <button type="button" className="btn primary" onClick={handleCheck}>
                Check (Enter)
              </button>
            </div>
          ) : (
            <div style={{ marginTop: 14 }}>
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: feedback.isCorrect ? 'var(--color-progress-surface)' : 'var(--color-warning-bg)',
                  color: feedback.isCorrect ? 'var(--color-progress-text)' : 'var(--color-warning-fg)',
                  fontSize: 13,
                  marginBottom: 12,
                }}
              >
                <strong>{feedback.isCorrect ? 'Got it!' : `Answer: ${feedback.correctAnswer}`}</strong>
                <p style={{ margin: '4px 0 0' }}>{feedback.explanation}</p>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                {RATINGS.map((r) => (
                  <button
                    key={r.key}
                    type="button"
                    className="btn secondary"
                    onClick={() => handleRate(r.key)}
                  >
                    {r.shortcut}. {r.label}
                  </button>
                ))}
                <button
                  type="button"
                  className="btn ghost"
                  style={{ marginLeft: 'auto' }}
                  onClick={() =>
                    onAskTutor(`Help me understand: "${current.question.stem}"`, {
                      stem: current.question.stem,
                      studentAnswer: selectedOpt || selectedOpts.join(', ') || numericAns || 'Unattempted',
                      questionId: current.question.id,
                    })
                  }
                >
                  ✧ Ask the tutor
                </button>
              </div>
            </div>
          )}
        </article>
      )}
    </section>
  );
}
