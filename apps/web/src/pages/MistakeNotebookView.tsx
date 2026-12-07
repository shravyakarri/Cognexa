import { useEffect, useRef, useState } from 'react';
import { CognexaLoader } from '../components';

interface MistakeRow {
  reviewItemId: string;
  questionId: string;
  stem: string;
  type: string;
  topicName: string;
  subjectName: string;
  reviewedCount: number;
  reason: string | null;
  note: string;
  bookmarked: boolean;
}

const REASONS = [
  { value: 'CONCEPT_GAP', label: 'Concept gap' },
  { value: 'CARELESS', label: 'Careless' },
  { value: 'TIME_PRESSURE', label: 'Time pressure' },
  { value: 'GUESSED', label: 'Guessed' },
  { value: 'MISREAD_QUESTION', label: 'Misread question' },
  { value: 'OTHER', label: 'Other' },
];

export function MistakeNotebookView({ apiUrl, token }: { apiUrl: string; token: string }) {
  const [items, setItems] = useState<MistakeRow[]>([]);
  const [reasonCounts, setReasonCounts] = useState<Record<string, number>>({});
  const [reasonFilter, setReasonFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [savedId, setSavedId] = useState<string | null>(null);
  const timers = useRef<Record<string, number>>({});

  useEffect(() => {
    let active = true;
    setLoading(true);
    const qs = reasonFilter ? `?reason=${reasonFilter}` : '';
    fetch(`${apiUrl}/mistakes${qs}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : { items: [], reasonCounts: {} }))
      .then((data) => {
        if (active) {
          setItems(data.items ?? []);
          setReasonCounts(data.reasonCounts ?? {});
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiUrl, token, reasonFilter]);

  function saveNote(questionId: string, reason: string | null, note: string) {
    if (timers.current[questionId]) window.clearTimeout(timers.current[questionId]);
    timers.current[questionId] = window.setTimeout(async () => {
      const res = await fetch(`${apiUrl}/mistakes/${questionId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ reason, note }),
      });
      if (res.ok) setSavedId(questionId);
    }, 400);
  }

  async function toggleBookmark(row: MistakeRow) {
    const method = row.bookmarked ? 'DELETE' : 'POST';
    const res = await fetch(`${apiUrl}/bookmarks/${row.questionId}`, {
      method,
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setItems((prev) =>
        prev.map((it) => (it.questionId === row.questionId ? { ...it, bookmarked: !it.bookmarked } : it)),
      );
    }
  }

  const topReason = Object.entries(reasonCounts).sort((a, b) => b[1] - a[1])[0];

  return (
    <section>
      <div style={{ marginBottom: 18 }}>
        <div style={{ color: 'var(--color-action-primary)', fontSize: 11, fontWeight: 750, letterSpacing: '1.3px', textTransform: 'uppercase' }}>
          Reflect &amp; Strengthen
        </div>
        <h1 style={{ margin: '4px 0 4px', fontSize: 28 }}>Mistake Notebook</h1>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
          Tag why a question tripped you up and keep personal notes for quick revision.
        </p>
      </div>

      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16, alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {REASONS.map((r) => (
            <span key={r.value} className="tag">
              {r.label}: {reasonCounts[r.value] ?? 0}
            </span>
          ))}
        </div>
        <select
          aria-label="Filter by mistake reason"
          value={reasonFilter}
          onChange={(e) => setReasonFilter(e.target.value)}
          className="explainer-select"
        >
          <option value="">All reasons</option>
          {REASONS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </div>

      {topReason && (
        <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginBottom: 14 }}>
          Insight: Most tagged mistakes are <strong>{REASONS.find((r) => r.value === topReason[0])?.label ?? topReason[0]}</strong> ({topReason[1]}).
        </p>
      )}

      {loading ? (
        <div className="card">
          <CognexaLoader size={36} label="Loading mistake notebook..." />
        </div>
      ) : items.length === 0 ? (
        <div className="card">
          <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
            No mistakes recorded yet. Wrong or bookmarked questions from practice will appear here.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 14 }}>
          {items.map((row) => (
            <article key={row.reviewItemId} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <span className="tag">{row.subjectName}</span>
                  <span className="tag">{row.topicName}</span>
                  <span className="tag">Reviewed {row.reviewedCount} times</span>
                </div>
                <button
                  type="button"
                  className="btn ghost"
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={() => toggleBookmark(row)}
                >
                  {row.bookmarked ? '★ Bookmarked' : '☆ Bookmark'}
                </button>
              </div>
              <h3 style={{ margin: '6px 0 12px', fontSize: 16 }}>{row.stem}</h3>

              <div style={{ display: 'grid', gap: 10 }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>
                    Reason{' '}
                    <select
                      value={row.reason ?? ''}
                      onChange={(e) => {
                        const val = e.target.value || null;
                        setItems((prev) =>
                          prev.map((it) => (it.questionId === row.questionId ? { ...it, reason: val } : it)),
                        );
                        saveNote(row.questionId, val, row.note);
                      }}
                      className="explainer-select"
                    >
                      <option value="">Select reason</option>
                      {REASONS.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  {savedId === row.questionId && (
                    <span style={{ fontSize: 11, color: 'var(--color-progress-accent)' }}>✓ Saved</span>
                  )}
                </div>

                <textarea
                  rows={2}
                  placeholder="Write a quick note to your future self..."
                  value={row.note}
                  onChange={(e) => {
                    const val = e.target.value;
                    setItems((prev) =>
                      prev.map((it) => (it.questionId === row.questionId ? { ...it, note: val } : it)),
                    );
                    saveNote(row.questionId, row.reason, val);
                  }}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1px solid var(--color-border-default)',
                    background: 'var(--color-bg-canvas)',
                    color: 'var(--color-text-primary)',
                  }}
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
