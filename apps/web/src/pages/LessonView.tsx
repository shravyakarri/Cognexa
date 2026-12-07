import { lazy, Suspense, useEffect, useState } from 'react';
import { CognexaLoader } from '../components';

const ExplainerHost = lazy(() =>
  import('../components/explainers/ExplainerHost').then((m) => ({ default: m.ExplainerHost })),
);

interface ExplainerSummary {
  id: string;
  slug: string;
  title: string;
  kind: string;
}

interface LessonTopic {
  id: string;
  name: string;
  unit: {
    name: string;
    subject: { name: string };
  };
  concepts: Array<{
    id: string;
    title: string;
    summary: string;
    resources: Array<{
      id: string;
      title: string;
      content: string;
      source?: { title: string } | null;
    }>;
    explainers?: ExplainerSummary[];
  }>;
}

interface TopicSummary {
  id: string;
  name: string;
}

interface LessonViewProps {
  apiUrl: string;
  token: string;
  topicId: string | null;
  subjectName?: string;
  topics: TopicSummary[];
  onSelectTopic: (topicId: string) => void;
  onBackToSubjects: () => void;
  onAskTutor: (prompt?: string) => void;
  onPracticePyq?: (topicId: string) => void;
}

export function LessonView({
  apiUrl,
  token,
  topicId,
  subjectName,
  topics,
  onSelectTopic,
  onBackToSubjects,
  onAskTutor,
  onPracticePyq,
}: LessonViewProps) {
  const [lesson, setLesson] = useState<LessonTopic | null>(null);
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const [explainerCache, setExplainerCache] = useState<Record<string, { kind: string; config: unknown }>>({});
  const [explainerLoading, setExplainerLoading] = useState(false);
  const [explainerError, setExplainerError] = useState<string | null>(null);

  async function toggleExplainer(slug: string) {
    if (openSlug === slug) {
      setOpenSlug(null);
      return;
    }
    setOpenSlug(slug);
    if (explainerCache[slug]) return;
    setExplainerLoading(true);
    setExplainerError(null);
    try {
      const res = await fetch(`${apiUrl}/content/explainers/${slug}`);
      if (!res.ok) throw new Error('Failed to load explainer');
      const data = await res.json();
      setExplainerCache((prev) => ({ ...prev, [slug]: { kind: data.kind, config: data.config } }));
    } catch {
      setExplainerError('Unable to load this interactive explainer.');
    } finally {
      setExplainerLoading(false);
    }
  }

  const activeTopicId = topicId ?? topics[0]?.id ?? null;

  useEffect(() => {
    if (!activeTopicId) return;
    let active = true;
    setLoading(true);
    setCompleted(false);
    fetch(`${apiUrl}/content/topics/${activeTopicId}/lesson`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active) setLesson(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiUrl, activeTopicId]);

  async function markComplete() {
    if (!activeTopicId) return;
    setSaving(true);
    try {
      const res = await fetch(`${apiUrl}/learning/progress`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          topicId: activeTopicId,
          masteryScore: 100,
          isCompleted: true,
        }),
      });
      if (res.ok) setCompleted(true);
    } finally {
      setSaving(false);
    }
  }

  if (!activeTopicId) {
    return (
      <section className="card">
        <h2 style={{ marginTop: 0 }}>Select a subject to start learning</h2>
        <p style={{ color: 'var(--color-text-secondary)' }}>
          Choose any GATE CSE subject from Explore subjects to view its topics and concept notes.
        </p>
        <button className="btn primary" type="button" onClick={onBackToSubjects}>
          Explore subjects →
        </button>
      </section>
    );
  }

  if (loading) {
    return (
      <div className="card">
        <CognexaLoader size={36} label="Loading lesson..." />
      </div>
    );
  }

  return (
    <section>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, marginBottom: 20 }}>
        <div>
          <div style={{ color: 'var(--color-action-primary)', fontSize: 11, fontWeight: 750, letterSpacing: '1.3px', textTransform: 'uppercase' }}>
            {lesson?.unit.subject.name ?? subjectName ?? 'GATE CSE'} / {lesson?.unit.name ?? 'Core'}
          </div>
          <h1 style={{ margin: '4px 0 4px', fontSize: 28 }}>{lesson?.name ?? 'Lesson'}</h1>
          <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
            Understand the core concept, review examples, and mark your progress.
          </p>
        </div>
      </div>

      <div className="dashboard-grid">
        <article className="card">
          <span className={`tag ${completed ? 'progress' : ''}`}>
            {completed ? '✓ Completed · 100%' : '● In progress'}
          </span>

          {lesson?.concepts.length ? (
            lesson.concepts.map((c) => (
              <div key={c.id} style={{ marginTop: 18 }}>
                <h2 style={{ fontSize: 20, margin: '0 0 8px' }}>{c.title}</h2>
                <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.75 }}>{c.summary}</p>
                {c.resources.map((r) => (
                  <div
                    key={r.id}
                    style={{
                      borderLeft: '3px solid var(--color-action-primary)',
                      background: 'var(--color-action-secondary-bg)',
                      color: 'var(--color-action-secondary-text)',
                      padding: '12px 14px',
                      borderRadius: '0 10px 10px 0',
                      margin: '12px 0',
                      fontSize: 13,
                    }}
                  >
                    <strong>{r.title}</strong>
                    <p style={{ margin: '6px 0 0', whiteSpace: 'pre-wrap' }}>{r.content}</p>
                  </div>
                ))}
                {c.explainers && c.explainers.length > 0 && (
                  <div style={{ marginTop: 14 }}>
                    {c.explainers.map((ex) => (
                      <div key={ex.id} className="card" style={{ padding: 14, marginTop: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                          <div>
                            <span className="tag ai">Interactive explainer</span>
                            <strong style={{ display: 'block', marginTop: 4 }}>{ex.title}</strong>
                          </div>
                          <button type="button" className="btn secondary" onClick={() => toggleExplainer(ex.slug)}>
                            {openSlug === ex.slug ? 'Hide explainer' : 'Open explainer'}
                          </button>
                        </div>
                        {openSlug === ex.slug && (
                          <div style={{ marginTop: 12 }}>
                            {explainerLoading && <CognexaLoader size={28} label="Loading explainer..." />}
                            {explainerError && (
                              <div style={{ color: 'var(--color-error-fg)', fontSize: 13 }}>
                                {explainerError}{' '}
                                <button type="button" className="btn ghost" onClick={() => toggleExplainer(ex.slug)}>
                                  Retry
                                </button>
                              </div>
                            )}
                            {explainerCache[ex.slug] && (
                              <Suspense fallback={<CognexaLoader size={28} label="Preparing simulation..." />}>
                                <ExplainerHost
                                  kind={explainerCache[ex.slug].kind}
                                  config={explainerCache[ex.slug].config}
                                  onAskTutor={(prompt) => onAskTutor(prompt)}
                                />
                              </Suspense>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          ) : (
            <div style={{ marginTop: 18 }}>
              <h2 style={{ fontSize: 20, margin: '0 0 8px' }}>Overview: {lesson?.name}</h2>
              <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.75 }}>
                Curated concept notes for <strong>{lesson?.name}</strong> can be added by curators. In the meantime,
                you can ask the AI Tutor for a step-by-step explanation or worked examples.
              </p>
              <div
                style={{
                  borderLeft: '3px solid var(--color-action-primary)',
                  background: 'var(--color-action-secondary-bg)',
                  color: 'var(--color-action-secondary-text)',
                  padding: '12px 14px',
                  borderRadius: '0 10px 10px 0',
                  margin: '16px 0',
                  fontSize: 13,
                }}
              >
                <strong>Study tip:</strong> Focus on understanding why each rule works before attempting timed PYQs.
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginTop: 24, flexWrap: 'wrap' }}>
            <button className="btn ghost" type="button" onClick={onBackToSubjects}>
              ← All subjects
            </button>
            <div style={{ display: 'flex', gap: 8 }}>
              {onPracticePyq && (
                <button className="btn secondary" type="button" onClick={() => onPracticePyq(activeTopicId)}>
                  Practice PYQs for this topic
                </button>
              )}
              <button
                className="btn primary"
                type="button"
                onClick={markComplete}
                disabled={saving || completed}
              >
                {completed ? 'Completed ✓' : saving ? 'Saving...' : 'Mark lesson complete ✓'}
              </button>
            </div>
          </div>
        </article>

        <aside className="card">
          <h3 style={{ fontSize: 14, margin: '0 0 10px' }}>Topics in this subject</h3>
          <div style={{ display: 'grid', gap: 6 }}>
            {topics.map((t) => {
              const isCurrent = t.id === activeTopicId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectTopic(t.id)}
                  style={{
                    textAlign: 'left',
                    padding: '9px 10px',
                    borderRadius: 9,
                    border: 0,
                    cursor: 'pointer',
                    fontSize: 13,
                    background: isCurrent ? 'var(--color-action-secondary-bg)' : 'transparent',
                    color: isCurrent ? 'var(--color-action-secondary-text)' : 'var(--color-text-secondary)',
                    fontWeight: isCurrent ? 700 : 500,
                  }}
                >
                  {isCurrent ? '◉ ' : '○ '}
                  {t.name}
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </section>
  );
}
