import { useEffect, useState } from 'react';
import { CognexaLoader } from '../components';
import { RevisionForecast } from './RevisionForecast';

interface ProgressData {
  stats: {
    overallProgressPct: number;
    completedTopics: number;
    totalTopics: number;
    questionsAttempted: number;
    averageAccuracy: number;
  };
  subjectSnapshot: Array<{ id: string; name: string; totalTopics: number; completedTopics: number; pct: number }>;
  recentAttempts: Array<{ id: string; score: number | null; startedAt: string; quiz: { title: string } }>;
}

interface ProgressViewProps {
  apiUrl: string;
  token: string;
}

export function ProgressView({ apiUrl, token }: ProgressViewProps) {
  const [data, setData] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(`${apiUrl}/learning/dashboard`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (active && json) setData(json);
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
        <CognexaLoader size={36} label="Loading your progress..." />
      </div>
    );
  }

  const stats = data?.stats ?? {
    overallProgressPct: 0,
    completedTopics: 0,
    totalTopics: 0,
    questionsAttempted: 0,
    averageAccuracy: 0,
  };

  return (
    <section>
      <div style={{ marginBottom: 20 }}>
        <div style={{ color: 'var(--color-action-primary)', fontSize: 11, fontWeight: 750, letterSpacing: '1.3px', textTransform: 'uppercase' }}>
          Learning Analytics
        </div>
        <h1 style={{ margin: '4px 0 4px', fontSize: 28 }}>My progress</h1>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
          Track your GATE CSE mastery and recent quiz attempts.
        </p>
      </div>

      <div className="dashboard-grid">
        <article className="card">
          <h2 style={{ fontSize: 16, margin: '0 0 14px' }}>Subject-wise mastery</h2>
          <div style={{ display: 'grid', gap: 12 }}>
            {data?.subjectSnapshot.map((s) => (
              <div key={s.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span>{s.name}</span>
                  <strong>
                    {s.completedTopics}/{s.totalTopics} ({s.pct}%)
                  </strong>
                </div>
                <div className="progress-line" style={{ margin: '6px 0 0' }}>
                  <span style={{ width: `${s.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </article>

        <div style={{ display: 'grid', gap: 16 }}>
          <article className="card">
            <h2 style={{ fontSize: 16, margin: '0 0 10px' }}>Overall summary</h2>
            <div style={{ fontSize: 32, fontWeight: 750, color: 'var(--color-progress-accent)' }}>
              {stats.overallProgressPct}%
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--color-text-secondary)' }}>
              {stats.completedTopics} of {stats.totalTopics} topics completed · {stats.averageAccuracy}% average quiz accuracy
            </p>
          </article>

          <article className="card">
            <h2 style={{ fontSize: 16, margin: '0 0 12px' }}>Recent quiz attempts</h2>
            {data?.recentAttempts.length ? (
              <div style={{ display: 'grid', gap: 10 }}>
                {data.recentAttempts.map((a) => (
                  <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong style={{ display: 'block', fontSize: 13 }}>{a.quiz.title}</strong>
                      <small style={{ color: 'var(--color-text-secondary)' }}>
                        {new Date(a.startedAt).toLocaleDateString()}
                      </small>
                    </div>
                    <span className="tag progress">{a.score ?? 0}%</span>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--color-text-secondary)' }}>
                No quiz attempts recorded yet.
              </p>
            )}
          </article>
        </div>
      </div>
      <RevisionForecast apiUrl={apiUrl} token={token} />
    </section>
  );
}
