import { useEffect, useState } from 'react';
import { CognexaLoader } from '../components';

interface DashboardData {
  stats: {
    overallProgressPct: number;
    completedTopics: number;
    totalTopics: number;
    questionsAttempted: number;
    averageAccuracy: number;
  };
  subjectSnapshot: Array<{ id: string; name: string; totalTopics: number; completedTopics: number; pct: number }>;
  topicProgress: Array<{ id: string; masteryScore: number; isCompleted: boolean; topic: { name: string } }>;
  recommendations: Array<{ id: string; reason: string; topic: { name: string } }>;
}

interface DashboardViewProps {
  apiUrl: string;
  token: string;
  userName: string;
  onNavigate: (page: 'subjects' | 'tutor') => void;
}

export function DashboardView({ apiUrl, token, userName, onNavigate }: DashboardViewProps) {
  const [data, setData] = useState<DashboardData | null>(null);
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
        <CognexaLoader size={40} label="Loading your dashboard..." />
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
  const latestTopic = data?.topicProgress[0];

  return (
    <section>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, marginBottom: 22 }}>
        <div>
          <div style={{ color: 'var(--color-action-primary)', fontSize: 11, fontWeight: 750, letterSpacing: '1.3px', textTransform: 'uppercase' }}>
            GATE CSE Workspace
          </div>
          <h1 style={{ margin: '4px 0 4px', fontSize: 28 }}>Good afternoon, {userName} ✦</h1>
          <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
            A little progress each day adds up. Here&apos;s your learning journey.
          </p>
        </div>
      </div>

      <div className="stats-grid">
        <article className="card">
          <div className="stat-top">Overall progress <span className="stat-icon">◉</span></div>
          <div className="stat-value">{stats.overallProgressPct}%</div>
          <div className="stat-note positive">↑ Live progress</div>
        </article>
        <article className="card">
          <div className="stat-top">Topics completed <span className="stat-icon">▤</span></div>
          <div className="stat-value">
            {stats.completedTopics} <span style={{ fontSize: 13, color: 'var(--color-text-muted)', fontWeight: 500 }}>/ {stats.totalTopics}</span>
          </div>
          <div className="stat-note">Across {data?.subjectSnapshot.length ?? 0} subjects</div>
        </article>
        <article className="card">
          <div className="stat-top">Questions attempted <span className="stat-icon">✎</span></div>
          <div className="stat-value">{stats.questionsAttempted}</div>
          <div className="stat-note positive">Quiz answers recorded</div>
        </article>
        <article className="card">
          <div className="stat-top">Average accuracy <span className="stat-icon">◎</span></div>
          <div className="stat-value">{stats.averageAccuracy}%</div>
          <div className="stat-note">Across quiz attempts</div>
        </article>
      </div>

      <div className="dashboard-grid">
        <div style={{ display: 'grid', gap: 16 }}>
          <article className="card continue-card">
            <div>
              <span className="tag">CONTINUE LEARNING</span>
              <h3 style={{ fontSize: 20, margin: '10px 0 6px' }}>
                {latestTopic ? latestTopic.topic.name : 'Start your first GATE CSE topic'}
              </h3>
              <p style={{ margin: 0, color: 'var(--color-text-secondary)', fontSize: 13 }}>
                {latestTopic
                  ? 'Pick up where you left off and deepen your understanding.'
                  : 'Explore subjects to begin tracking your topic mastery.'}
              </p>
              <div className="progress-line">
                <span style={{ width: `${latestTopic ? Math.round(latestTopic.masteryScore) : 0}%` }} />
              </div>
              <button className="btn primary" type="button" style={{ marginTop: 10 }} onClick={() => onNavigate('subjects')}>
                Explore subjects →
              </button>
            </div>
            <div className="lesson-art" aria-hidden="true">◫</div>
          </article>

          <article className="card">
            <h2 style={{ fontSize: 16, margin: '0 0 12px' }}>Recommended next steps</h2>
            {data?.recommendations.length ? (
              <div style={{ display: 'grid', gap: 12 }}>
                {data.recommendations.map((rec) => (
                  <div key={rec.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong style={{ display: 'block', fontSize: 13 }}>{rec.topic.name}</strong>
                      <small style={{ color: 'var(--color-text-secondary)' }}>{rec.reason}</small>
                    </div>
                    <span className="tag progress">Recommended</span>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--color-text-secondary)' }}>
                Complete a topic or quiz to unlock personalized recommendations.
              </p>
            )}
          </article>
        </div>

        <article className="card">
          <h2 style={{ fontSize: 16, margin: '0 0 14px' }}>Your learning snapshot</h2>
          {data?.subjectSnapshot.length ? (
            <div style={{ display: 'grid', gap: 14 }}>
              {data.subjectSnapshot.map((s) => (
                <div key={s.id} className="bar-row">
                  <span>{s.name}</span>
                  <div className="progress-line">
                    <span style={{ width: `${s.pct}%` }} />
                  </div>
                  <b>{s.pct}%</b>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ margin: 0, fontSize: 13, color: 'var(--color-text-secondary)' }}>
              No subjects found in the database yet.
            </p>
          )}
        </article>
      </div>
    </section>
  );
}
