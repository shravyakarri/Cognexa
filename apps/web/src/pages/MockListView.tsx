import { useEffect, useState } from 'react';
import { CognexaLoader } from '../components';

interface MockSummary {
  id: string;
  title: string;
  durationMinutes: number;
  totalMarks: number;
  questionCount: number;
}

interface PastAttempt {
  id: string;
  status: string;
  scoreMarks: string | number | null;
  startedAt: string;
  quiz: { id: string; title: string; totalMarks: number | null };
}

interface MockListViewProps {
  apiUrl: string;
  token: string;
  onStartMock: (quizId: string) => void;
  onViewResult: (attemptId: string) => void;
}

export function MockListView({ apiUrl, token, onStartMock, onViewResult }: MockListViewProps) {
  const [mocks, setMocks] = useState<MockSummary[]>([]);
  const [attempts, setAttempts] = useState<PastAttempt[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`${apiUrl}/learning/mocks`, { headers: { Authorization: `Bearer ${token}` } }).then((r) =>
        r.ok ? r.json() : [],
      ),
      fetch(`${apiUrl}/learning/attempts?kind=MOCK_TEST`, {
        headers: { Authorization: `Bearer ${token}` },
      }).then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([m, a]) => {
        if (active) {
          setMocks(Array.isArray(m) ? m : []);
          setAttempts(Array.isArray(a) ? a : []);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiUrl, token]);

  if (loading) {
    return (
      <div className="card">
        <CognexaLoader size={36} label="Loading mock tests..." />
      </div>
    );
  }

  return (
    <section>
      <div style={{ marginBottom: 20 }}>
        <div style={{ color: 'var(--color-action-primary)', fontSize: 11, fontWeight: 750, letterSpacing: '1.3px', textTransform: 'uppercase' }}>
          GATE Exam Simulation
        </div>
        <h1 style={{ margin: '4px 0 4px', fontSize: 28 }}>Mock Tests</h1>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
          Timed practice with GATE marking rules, question palette, and encouraging feedback.
        </p>
      </div>

      <div className="subject-grid" style={{ marginBottom: 24 }}>
        {mocks.map((m) => {
          const inProgress = attempts.find((a) => a.quiz.id === m.id && a.status === 'IN_PROGRESS');
          return (
            <article key={m.id} className="card">
              <span className="tag ai">GATE Mock</span>
              <h3 style={{ margin: '10px 0 6px', fontSize: 17 }}>{m.title}</h3>
              <p style={{ margin: '0 0 14px', fontSize: 12, color: 'var(--color-text-secondary)' }}>
                {m.questionCount} questions · {m.totalMarks} marks · {m.durationMinutes} min
              </p>
              <button type="button" className="btn primary" onClick={() => onStartMock(m.id)}>
                {inProgress ? 'Resume mock →' : 'Start mock →'}
              </button>
            </article>
          );
        })}
      </div>

      {attempts.length > 0 && (
        <article className="card">
          <h2 style={{ fontSize: 16, margin: '0 0 12px' }}>Past mock attempts</h2>
          <div style={{ display: 'grid', gap: 10 }}>
            {attempts.map((a) => (
              <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong style={{ display: 'block', fontSize: 13 }}>{a.quiz.title}</strong>
                  <small style={{ color: 'var(--color-text-secondary)' }}>
                    {new Date(a.startedAt).toLocaleString()} · {a.status}
                  </small>
                </div>
                {a.status === 'IN_PROGRESS' ? (
                  <button type="button" className="btn secondary" onClick={() => onStartMock(a.quiz.id)}>
                    Resume
                  </button>
                ) : (
                  <button type="button" className="btn ghost" onClick={() => onViewResult(a.id)}>
                    View review ({a.scoreMarks ?? 0}/{a.quiz.totalMarks ?? 0})
                  </button>
                )}
              </div>
            ))}
          </div>
        </article>
      )}
    </section>
  );
}
