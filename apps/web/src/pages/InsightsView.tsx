import { useEffect, useState } from 'react';
import { CognexaLoader } from '../components';
import { formatDelta } from './insightsUtils';
import { ProgressView } from './ProgressView';

interface WeeklyData {
  weekStart: string;
  thisWeek: {
    minutesStudied: number;
    topicsCompleted: number;
    questionsAttempted: number;
    accuracyPct: number;
    revisionsReviewed: number;
    mocksTaken: number;
  };
  previousWeek: {
    minutesStudied: number;
    topicsCompleted: number;
    questionsAttempted: number;
    accuracyPct: number;
    revisionsReviewed: number;
    mocksTaken: number;
  };
  subjects: Array<{ subjectId: string; subjectName: string; attempted: number; accuracyPct: number | null; statusLabel: string }>;
  insights: Array<{ code: string; text: string; evidence: Record<string, number | string> }>;
}

interface TrendPoint {
  weekStart: string;
  accuracyPct: number;
  minutesStudied: number;
  questionsAttempted: number;
}

interface MilestoneRow {
  id: string;
  code: string;
  title: string;
  description: string;
  icon: string;
  earned: boolean;
  earnedAt: string | null;
}

export function InsightsView({
  apiUrl,
  token,
  initialSubjectCode,
}: {
  apiUrl: string;
  token: string;
  initialSubjectCode?: string | null;
}) {
  const [tab, setTab] = useState<'week' | 'trends' | 'milestones' | 'overview'>('week');
  const [weekly, setWeekly] = useState<WeeklyData | null>(null);
  const [trend, setTrend] = useState<TrendPoint[]>([]);
  const [milestones, setMilestones] = useState<MilestoneRow[]>([]);
  const [showMilestones, setShowMilestones] = useState(true);
  const [weeklyEnabled, setWeeklyEnabled] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`${apiUrl}/insights/weekly`, { headers: { Authorization: `Bearer ${token}` } }).then((r) => (r.ok ? r.json() : null)),
      fetch(`${apiUrl}/insights/trend?weeks=8`, { headers: { Authorization: `Bearer ${token}` } }).then((r) => (r.ok ? r.json() : [])),
      fetch(`${apiUrl}/milestones`, { headers: { Authorization: `Bearer ${token}` } }).then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([w, t, m]) => {
        if (!active) return;
        setWeekly(w);
        setTrend(Array.isArray(t) ? t : []);
        setMilestones(Array.isArray(m) ? m : []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiUrl, token]);

  async function savePref(patch: { showMilestones?: boolean; weeklySummaryEnabled?: boolean }) {
    await fetch(`${apiUrl}/me/preferences`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(patch),
    });
  }

  if (loading) {
    return (
      <div className="card">
        <CognexaLoader size={36} label="Loading your insights..." />
      </div>
    );
  }

  return (
    <section>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div>
          <div style={{ color: 'var(--color-action-primary)', fontSize: 11, fontWeight: 750, letterSpacing: '1.3px', textTransform: 'uppercase' }}>
            Learning Insights
          </div>
          <h1 style={{ margin: '4px 0 4px', fontSize: 28 }}>Progress &amp; Milestones</h1>
          <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
            Compare with your own previous week and celebrate steady understanding.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {(['week', 'trends', 'milestones', 'overview'] as const).map((t) => (
            <button key={t} type="button" className={`btn ${tab === t ? 'primary' : 'ghost'}`} onClick={() => setTab(t)}>
              {t === 'week' ? 'This week' : t === 'trends' ? 'Trends' : t === 'milestones' ? 'Milestones' : 'Overview'}
            </button>
          ))}
        </div>
      </div>

      {tab === 'week' && weekly && (
        <div style={{ display: 'grid', gap: 16 }}>
          <div className="stats-grid">
            <article className="card">
              <div className="stat-top">Minutes studied</div>
              <div className="stat-value">{weekly.thisWeek.minutesStudied}</div>
              <div className="stat-note">{formatDelta(weekly.thisWeek.minutesStudied, weekly.previousWeek.minutesStudied, 'min')}</div>
            </article>
            <article className="card">
              <div className="stat-top">Topics completed</div>
              <div className="stat-value">{weekly.thisWeek.topicsCompleted}</div>
              <div className="stat-note">{formatDelta(weekly.thisWeek.topicsCompleted, weekly.previousWeek.topicsCompleted, 'topics')}</div>
            </article>
            <article className="card">
              <div className="stat-top">Questions attempted</div>
              <div className="stat-value">{weekly.thisWeek.questionsAttempted}</div>
              <div className="stat-note">{formatDelta(weekly.thisWeek.questionsAttempted, weekly.previousWeek.questionsAttempted, 'questions')}</div>
            </article>
            <article className="card">
              <div className="stat-top">Accuracy</div>
              <div className="stat-value">{weekly.thisWeek.accuracyPct}%</div>
              <div className="stat-note">{formatDelta(weekly.thisWeek.accuracyPct, weekly.previousWeek.accuracyPct, '%')}</div>
            </article>
          </div>

          <article className="card">
            <h2 style={{ fontSize: 16, margin: '0 0 12px' }}>Gentle insights</h2>
            <div style={{ display: 'grid', gap: 10 }}>
              {weekly.insights.map((ins) => (
                <div key={ins.code} style={{ padding: 12, borderRadius: 10, background: 'var(--color-bg-surface-subtle)' }}>
                  <p style={{ margin: 0, fontSize: 14 }}>{ins.text}</p>
                </div>
              ))}
            </div>
          </article>

          {weekly.subjects.length > 0 && (
            <article className="card">
              <h2 style={{ fontSize: 16, margin: '0 0 12px' }}>Subject breakdown</h2>
              <div style={{ display: 'grid', gap: 8 }}>
                {weekly.subjects.map((sub) => {
                  const isHighlighted =
                    Boolean(initialSubjectCode) &&
                    sub.subjectName.toLowerCase().includes(initialSubjectCode!.toLowerCase());
                  return (
                    <div
                      key={sub.subjectId}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: '8px 12px',
                        borderRadius: 8,
                        background: isHighlighted ? 'var(--color-ai-surface)' : 'var(--color-bg-surface-subtle)',
                        border: isHighlighted ? '1px solid var(--color-ai-accent)' : '1px solid transparent',
                      }}
                    >
                      <span>{sub.subjectName}</span>
                      <strong>{sub.statusLabel}</strong>
                    </div>
                  );
                })}
              </div>
            </article>
          )}
        </div>
      )}

      {tab === 'trends' && (
        <article className="card">
          <h2 style={{ fontSize: 16, margin: '0 0 14px' }}>8-week learning trend</h2>
          {trend.length === 0 ? (
            <p style={{ color: 'var(--color-text-secondary)' }}>Start studying to see your weekly trends here.</p>
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {trend.map((p) => (
                <div key={p.weekStart} className="bar-row">
                  <span>{p.weekStart}</span>
                  <div className="progress-line">
                    <span style={{ width: `${p.accuracyPct}%` }} />
                  </div>
                  <b>{p.accuracyPct}%</b>
                </div>
              ))}
            </div>
          )}
        </article>
      )}

      {tab === 'milestones' && (
        <div style={{ display: 'grid', gap: 16 }}>
          <div className="card" style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
            <label style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                type="checkbox"
                checked={showMilestones}
                onChange={(e) => {
                  setShowMilestones(e.target.checked);
                  savePref({ showMilestones: e.target.checked });
                }}
              />
              Show milestone celebrations
            </label>
            <label style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                type="checkbox"
                checked={weeklyEnabled}
                onChange={(e) => {
                  setWeeklyEnabled(e.target.checked);
                  savePref({ weeklySummaryEnabled: e.target.checked });
                }}
              />
              Show weekly summary on my dashboard
            </label>
          </div>

          <div className="subject-grid">
            {milestones.map((m) => (
              <article key={m.code} className="card" style={{ opacity: m.earned ? 1 : 0.78 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 20 }}>{m.icon}</span>
                  <span className={`tag ${m.earned ? 'progress' : ''}`}>{m.earned ? 'Earned' : 'Not yet'}</span>
                </div>
                <h3 style={{ margin: '10px 0 4px', fontSize: 15 }}>{m.title}</h3>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--color-text-secondary)' }}>{m.description}</p>
                {m.earnedAt && (
                  <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 8 }}>
                    Earned {new Date(m.earnedAt).toLocaleDateString()}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === 'overview' && <ProgressView apiUrl={apiUrl} token={token} />}
    </section>
  );
}
