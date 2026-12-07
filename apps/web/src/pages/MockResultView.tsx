import { useEffect, useState } from 'react';
import { CognexaLoader } from '../components';

interface ResultData {
  attemptId: string;
  quizTitle: string;
  scoreMarks: number;
  totalMarks: number;
  accuracy: number;
  sections: Array<{ name: string; marks: number; totalMarks: number; correct: number; total: number }>;
  topics: Array<{ topicId: string; name: string; correct: number; total: number }>;
  review: Array<{
    questionId: string;
    section: string;
    topicName: string;
    stem: string;
    type: string;
    marks: number;
    userAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
    marksAwarded: number;
    explanation: string;
  }>;
}

interface MockResultViewProps {
  apiUrl: string;
  token: string;
  attemptId: string;
  onBack: () => void;
  onAskTutor: (prompt: string, context?: { stem: string; studentAnswer: string; questionId: string }) => void;
}

export function MockResultView({ apiUrl, token, attemptId, onBack, onAskTutor }: MockResultViewProps) {
  const [data, setData] = useState<ResultData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(`${apiUrl}/learning/attempts/${attemptId}/result`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (active) setData(json);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiUrl, token, attemptId]);

  if (loading || !data) {
    return (
      <div className="card">
        <CognexaLoader size={36} label="Preparing your review..." />
      </div>
    );
  }

  return (
    <section>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <span className="tag progress">Mock Test Review</span>
          <h1 style={{ margin: '6px 0 4px', fontSize: 28 }}>{data.quizTitle}</h1>
          <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
            Every attempt helps you spot what clicked and where a little more practice will help.
          </p>
        </div>
        <button type="button" className="btn ghost" onClick={onBack}>
          ← All mock tests
        </button>
      </div>

      <div className="stats-grid">
        <article className="card">
          <div className="stat-top">Score</div>
          <div className="stat-value">
            {data.scoreMarks} / {data.totalMarks}
          </div>
        </article>
        <article className="card">
          <div className="stat-top">Accuracy</div>
          <div className="stat-value">{data.accuracy}%</div>
        </article>
        {data.sections.map((s) => (
          <article key={s.name} className="card">
            <div className="stat-top">{s.name}</div>
            <div className="stat-value">
              {s.marks} / {s.totalMarks}
            </div>
            <div className="stat-note">
              {s.correct}/{s.total} correct
            </div>
          </article>
        ))}
      </div>

      <h2 style={{ fontSize: 18, margin: '20px 0 12px' }}>Question-by-question review</h2>
      <div style={{ display: 'grid', gap: 14 }}>
        {data.review.map((r, idx) => (
          <article key={r.questionId} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
              <span className="tag">
                Q{idx + 1} · {r.topicName} · {r.type} ({r.marks}M)
              </span>
              <span className={`tag ${r.isCorrect ? 'progress' : ''}`}>
                {r.isCorrect ? `✓ +${r.marksAwarded}` : `${r.marksAwarded} marks`}
              </span>
            </div>
            <h3 style={{ margin: '6px 0 10px', fontSize: 16 }}>{r.stem}</h3>
            <p style={{ margin: '0 0 8px', fontSize: 13 }}>
              <strong>Your answer:</strong> {r.userAnswer || 'Unattempted'} · <strong>Correct:</strong>{' '}
              {r.correctAnswer}
            </p>
            {r.explanation && (
              <p style={{ margin: '0 0 10px', fontSize: 13, color: 'var(--color-text-secondary)' }}>
                {r.explanation}
              </p>
            )}
            <button
              type="button"
              className="btn secondary"
              onClick={() =>
                onAskTutor(
                  `Help me understand this question: "${r.stem}"`,
                  {
                    stem: r.stem,
                    studentAnswer: r.userAnswer || 'Unattempted',
                    questionId: r.questionId,
                  },
                )
              }
            >
              ✧ Ask the tutor to explain this
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
