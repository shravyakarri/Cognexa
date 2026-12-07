import { useEffect, useState } from 'react';
import { CognexaLoader } from '../components';

interface QuizOption {
  id: string;
  label: string;
  text: string;
}

interface QuizQuestionItem {
  questionId: string;
  question: {
    id: string;
    stem: string;
    options: QuizOption[];
    solution?: { explanation: string } | null;
  };
}

interface QuizItem {
  id: string;
  title: string;
  topic: { name: string };
  questions: QuizQuestionItem[];
}

interface AttemptResult {
  id: string;
  score: number;
  answers: Array<{ questionId: string; selectedOption: string | null; isCorrect: boolean }>;
}

interface PracticeViewProps {
  apiUrl: string;
  token: string;
}

export function PracticeView({ apiUrl, token }: PracticeViewProps) {
  const [quizzes, setQuizzes] = useState<QuizItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeQuiz, setActiveQuiz] = useState<QuizItem | null>(null);
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`${apiUrl}/learning/quizzes`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (active && Array.isArray(data)) {
          setQuizzes(data);
          if (data.length > 0) setActiveQuiz(data[0]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiUrl, token]);

  async function handleSubmit() {
    if (!activeQuiz) return;
    setSubmitting(true);
    try {
      const answers = activeQuiz.questions.map((q) => ({
        questionId: q.questionId,
        selectedOption: selected[q.questionId] ?? '',
      }));
      const res = await fetch(`${apiUrl}/learning/quizzes/${activeQuiz.id}/attempt`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ answers }),
      });
      if (res.ok) {
        setResult(await res.json());
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="card">
        <CognexaLoader size={36} label="Loading quizzes..." />
      </div>
    );
  }

  if (!activeQuiz) {
    return (
      <section className="card">
        <h2 style={{ marginTop: 0 }}>Practice &amp; quizzes</h2>
        <p style={{ color: 'var(--color-text-secondary)', margin: 0 }}>
          No quizzes found in the database yet. Run the seed script or add curated questions.
        </p>
      </section>
    );
  }

  return (
    <section style={{ maxWidth: 820 }}>
      <div style={{ marginBottom: 20 }}>
        <div style={{ color: 'var(--color-action-primary)', fontSize: 11, fontWeight: 750, letterSpacing: '1.3px', textTransform: 'uppercase' }}>
          {activeQuiz.topic.name}
        </div>
        <h1 style={{ margin: '4px 0 4px', fontSize: 28 }}>{activeQuiz.title}</h1>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
          Select the best option for each question and submit to review explanations.
        </p>
      </div>

      {quizzes.length > 1 && (
        <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
          {quizzes.map((q) => (
            <button
              key={q.id}
              type="button"
              className={`btn ${q.id === activeQuiz.id ? 'primary' : 'ghost'}`}
              onClick={() => {
                setActiveQuiz(q);
                setSelected({});
                setResult(null);
              }}
            >
              {q.title}
            </button>
          ))}
        </div>
      )}

      <div style={{ display: 'grid', gap: 16 }}>
        {activeQuiz.questions.map((qq, idx) => {
          const evalItem = result?.answers.find((a) => a.questionId === qq.questionId);
          return (
            <article key={qq.questionId} className="card">
              <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginBottom: 8 }}>
                Question {idx + 1} of {activeQuiz.questions.length}
              </div>
              <h3 style={{ margin: '0 0 14px', fontSize: 17 }}>{qq.question.stem}</h3>
              <div style={{ display: 'grid', gap: 8 }}>
                {qq.question.options.map((opt) => {
                  const isChosen = selected[qq.questionId] === opt.label;
                  let borderColor = isChosen ? 'var(--color-action-primary)' : 'var(--color-border-default)';
                  let bg = isChosen ? 'var(--color-action-secondary-bg)' : 'var(--color-bg-surface)';
                  if (result && isChosen) {
                    borderColor = evalItem?.isCorrect ? 'var(--color-progress-accent)' : 'var(--color-error-fg)';
                    bg = evalItem?.isCorrect ? 'var(--color-progress-surface)' : 'var(--color-error-bg)';
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={Boolean(result)}
                      onClick={() => setSelected((prev) => ({ ...prev, [qq.questionId]: opt.label }))}
                      style={{
                        textAlign: 'left',
                        padding: '12px 14px',
                        borderRadius: 10,
                        border: `1px solid ${borderColor}`,
                        background: bg,
                        color: 'var(--color-text-primary)',
                        display: 'flex',
                        gap: 10,
                        alignItems: 'center',
                        cursor: result ? 'default' : 'pointer',
                      }}
                    >
                      <strong style={{ minWidth: 22 }}>{opt.label}.</strong>
                      <span>{opt.text}</span>
                    </button>
                  );
                })}
              </div>

              {result && qq.question.solution?.explanation && (
                <div
                  style={{
                    marginTop: 12,
                    padding: '10px 12px',
                    borderRadius: 8,
                    background: evalItem?.isCorrect ? 'var(--color-progress-surface)' : 'var(--color-warning-bg)',
                    color: evalItem?.isCorrect ? 'var(--color-progress-text)' : 'var(--color-warning-fg)',
                    fontSize: 13,
                  }}
                >
                  <strong>{evalItem?.isCorrect ? 'Correct: ' : 'Explanation: '}</strong>
                  {qq.question.solution.explanation}
                </div>
              )}
            </article>
          );
        })}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18 }}>
        {result ? (
          <div className="tag progress" style={{ fontSize: 13, padding: '6px 12px' }}>
            Score: {result.score}%
          </div>
        ) : (
          <span />
        )}
        <button
          className="btn primary"
          type="button"
          onClick={handleSubmit}
          disabled={submitting || Boolean(result)}
        >
          {submitting ? 'Submitting...' : result ? 'Submitted ✓' : 'Submit quiz'}
        </button>
      </div>
    </section>
  );
}
