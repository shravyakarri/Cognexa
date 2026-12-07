import { useEffect, useState } from 'react';
import { CognexaLoader } from '../components';
import { resolveSubjectIdByCode, SubjectLike } from '../components/tutor/tutorActions';

interface PyqOption {
  id: string;
  label: string;
  text: string;
}

interface PyqItem {
  id: string;
  stem: string;
  type: 'MCQ' | 'MSQ' | 'NAT';
  marks: number;
  year: number;
  topic: { id: string; name: string; unit: { subject: { id: string; name: string } } };
  options: PyqOption[];
}

interface PyqCheckResult {
  isCorrect: boolean;
  marksAwarded: number;
  correctAnswer: string;
  explanation: string;
}

interface PyqViewProps {
  apiUrl: string;
  token: string;
  initialTopicId?: string | null;
  initialSubjectCode?: string | null;
  subjects?: SubjectLike[];
}

export function PyqView({ apiUrl, token, initialTopicId, initialSubjectCode, subjects = [] }: PyqViewProps) {
  const [items, setItems] = useState<PyqItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [typeFilter, setTypeFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [subjectFilter, setSubjectFilter] = useState(initialSubjectCode ?? '');
  const [topicId, setTopicId] = useState(initialTopicId ?? '');

  useEffect(() => {
    if (initialSubjectCode !== undefined) {
      setSubjectFilter(initialSubjectCode ?? '');
      setPage(1);
    }
  }, [initialSubjectCode]);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState<Record<string, { opt?: string; opts?: string[]; num?: string }>>({});
  const [results, setResults] = useState<Record<string, PyqCheckResult>>({});
  const [bookmarks, setBookmarks] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (initialTopicId) setTopicId(initialTopicId);
  }, [initialTopicId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '5' });
    if (topicId) params.set('topicId', topicId);
    const resolvedSubjectId = resolveSubjectIdByCode(subjects, subjectFilter);
    if (resolvedSubjectId) params.set('subjectId', resolvedSubjectId);
    if (typeFilter) params.set('type', typeFilter);
    if (yearFilter) params.set('year', yearFilter);

    fetch(`${apiUrl}/learning/pyq?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : { items: [], total: 0 }))
      .then((data) => {
        if (active) {
          setItems(data.items ?? []);
          setTotal(data.total ?? 0);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiUrl, token, page, topicId, subjectFilter, subjects, typeFilter, yearFilter]);

  async function handleCheck(q: PyqItem) {
    const a = answers[q.id] ?? {};
    const body =
      q.type === 'MSQ'
        ? { selectedOptions: a.opts ?? [] }
        : q.type === 'NAT'
          ? { numericAnswer: a.num !== undefined && a.num !== '' ? Number(a.num) : undefined }
          : { selectedOption: a.opt };

    const res = await fetch(`${apiUrl}/learning/pyq/${q.id}/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      const data = await res.json();
      setResults((prev) => ({ ...prev, [q.id]: data }));
    }
  }

  return (
    <section>
      <div style={{ marginBottom: 18 }}>
        <div style={{ color: 'var(--color-action-primary)', fontSize: 11, fontWeight: 750, letterSpacing: '1.3px', textTransform: 'uppercase' }}>
          Previous-Year Questions
        </div>
        <h1 style={{ margin: '4px 0 4px', fontSize: 28 }}>PYQ Practice</h1>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
          Filter by year or question type, test your understanding, and review explanations.
        </p>
      </div>

      <div className="card" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16, alignItems: 'center' }}>
        <select
          aria-label="Filter by question type"
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(1);
          }}
          className="explainer-select"
        >
          <option value="">All types</option>
          <option value="MCQ">MCQ</option>
          <option value="MSQ">MSQ</option>
          <option value="NAT">NAT</option>
        </select>
        <input
          aria-label="Filter by year"
          type="number"
          placeholder="Year (e.g. 2024)"
          value={yearFilter}
          onChange={(e) => {
            setYearFilter(e.target.value);
            setPage(1);
          }}
          className="explainer-input-sm"
          style={{ width: 130 }}
        />
        {topicId && (
          <button type="button" className="btn ghost" onClick={() => setTopicId('')}>
            Clear topic filter ×
          </button>
        )}
      </div>

      {loading ? (
        <div className="card">
          <CognexaLoader size={36} label="Loading PYQs..." />
        </div>
      ) : items.length === 0 ? (
        <div className="card">
          <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>No PYQs match the selected filters.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 16 }}>
          {items.map((q) => {
            const res = results[q.id];
            const ans = answers[q.id] ?? {};
            return (
              <article key={q.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <span className="tag">{q.topic.unit.subject.name}</span>
                    <span className="tag">{q.year}</span>
                    <span className="tag ai">{q.type} · {q.marks}M</span>
                  </div>
                  <button
                    type="button"
                    className="btn ghost"
                    style={{ padding: '4px 10px', fontSize: 12 }}
                    onClick={() => setBookmarks((b) => ({ ...b, [q.id]: !b[q.id] }))}
                  >
                    {bookmarks[q.id] ? '★ Saved' : '☆ Bookmark'}
                  </button>
                </div>

                <h3 style={{ margin: '6px 0 12px', fontSize: 16 }}>{q.stem}</h3>

                {q.type === 'NAT' ? (
                  <input
                    type="number"
                    step="any"
                    placeholder="Enter numerical answer"
                    value={ans.num ?? ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: { ...ans, num: e.target.value } }))}
                    className="explainer-input-sm"
                    style={{ width: 200 }}
                  />
                ) : (
                  <div style={{ display: 'grid', gap: 8 }}>
                    {q.options.map((opt) => {
                      const checked =
                        q.type === 'MSQ' ? (ans.opts ?? []).includes(opt.label) : ans.opt === opt.label;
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
                            cursor: 'pointer',
                          }}
                        >
                          <input
                            type={q.type === 'MSQ' ? 'checkbox' : 'radio'}
                            name={`pyq-${q.id}`}
                            checked={checked}
                            onChange={() => {
                              if (q.type === 'MSQ') {
                                const cur = ans.opts ?? [];
                                const next = cur.includes(opt.label)
                                  ? cur.filter((x) => x !== opt.label)
                                  : [...cur, opt.label];
                                setAnswers((prev) => ({ ...prev, [q.id]: { ...ans, opts: next } }));
                              } else {
                                setAnswers((prev) => ({ ...prev, [q.id]: { ...ans, opt: opt.label } }));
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

                <div style={{ marginTop: 12 }}>
                  <button type="button" className="btn primary" onClick={() => handleCheck(q)}>
                    Check answer
                  </button>
                </div>

                {res && (
                  <div
                    style={{
                      marginTop: 12,
                      padding: '10px 12px',
                      borderRadius: 8,
                      background: res.isCorrect ? 'var(--color-progress-surface)' : 'var(--color-warning-bg)',
                      color: res.isCorrect ? 'var(--color-progress-text)' : 'var(--color-warning-fg)',
                      fontSize: 13,
                    }}
                  >
                    <strong>{res.isCorrect ? `Correct (+${res.marksAwarded} marks)` : `Answer: ${res.correctAnswer}`}</strong>
                    <p style={{ margin: '4px 0 0' }}>{res.explanation}</p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}>
        <button type="button" className="btn ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
          ← Previous
        </button>
        <span style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
          Page {page} · {total} total
        </span>
        <button type="button" className="btn ghost" disabled={page * 5 >= total} onClick={() => setPage((p) => p + 1)}>
          Next →
        </button>
      </div>
    </section>
  );
}
