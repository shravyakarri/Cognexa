import { useEffect, useState } from 'react';
import { CognexaLoader } from '../components';
import { MarkdownMessage } from '../components/tutor/MarkdownMessage';
import { checkPublishReadiness, getStatusBadge } from './adminUtils';

export type AdminTab = 'admin-structure' | 'admin-content' | 'admin-questions' | 'admin-review';

interface AdminStudioProps {
  apiUrl: string;
  token: string;
  userRole: string;
  activeTab: AdminTab;
}

export function AdminStudio({ apiUrl, token, userRole, activeTab }: AdminStudioProps) {
  const [loading, setLoading] = useState(false);
  const [queue, setQueue] = useState<{ resources: any[]; questions: any[]; explainers: any[] }>({
    resources: [],
    questions: [],
    explainers: [],
  });
  const [structure, setStructure] = useState<any[]>([]);
  const [mdDraft, setMdDraft] = useState('# Concept Title\n\nWrite Markdown with KaTeX ($E=mc^2$)...');
  const [importJson, setImportJson] = useState('');
  const [dryRunResult, setDryRunResult] = useState<any>(null);

  useEffect(() => {
    setLoading(true);
    const endpoint = activeTab === 'admin-review' ? '/admin/review-queue' : '/admin/structure';
    fetch(`${apiUrl}${endpoint}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        if (activeTab === 'admin-review') setQueue(data);
        else if (Array.isArray(data)) setStructure(data);
      })
      .finally(() => setLoading(false));
  }, [apiUrl, token, activeTab]);

  if (loading) {
    return (
      <div className="card">
        <CognexaLoader size={36} label="Loading Admin Content Studio..." />
      </div>
    );
  }

  const checklist = checkPublishReadiness({ title: 'Draft', content: mdDraft, hasLicensedSource: false });

  return (
    <section>
      <div style={{ marginBottom: 18 }}>
        <span className="tag ai">Admin Content Studio · {userRole}</span>
        <h1 style={{ margin: '6px 0 4px', fontSize: 28 }}>
          {activeTab === 'admin-structure' && 'Syllabus Structure'}
          {activeTab === 'admin-content' && 'Content & Explainer Editor'}
          {activeTab === 'admin-questions' && 'Question Bank & Import'}
          {activeTab === 'admin-review' && 'Review Queue'}
        </h1>
      </div>

      {activeTab === 'admin-structure' && (
        <div style={{ display: 'grid', gap: 12 }}>
          {structure.map((sub) => (
            <article key={sub.id} className="card">
              <strong>{sub.code} — {sub.name}</strong>
              <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 4 }}>
                {sub.units?.length ?? 0} unit(s)
              </div>
            </article>
          ))}
        </div>
      )}

      {activeTab === 'admin-content' && (
        <div className="dashboard-grid">
          <div className="card">
            <h2 style={{ fontSize: 15, marginTop: 0 }}>Markdown + KaTeX Editor</h2>
            <textarea
              rows={12}
              value={mdDraft}
              onChange={(e) => setMdDraft(e.target.value)}
              style={{
                width: '100%',
                fontFamily: 'var(--font-mono)',
                padding: 10,
                borderRadius: 8,
                border: '1px solid var(--color-border-default)',
              }}
            />
            <div style={{ marginTop: 12 }}>
              <strong style={{ fontSize: 12 }}>Ready to publish?</strong>
              <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 12, color: 'var(--color-warning-fg)' }}>
                {checklist.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="card">
            <h2 style={{ fontSize: 15, marginTop: 0 }}>Live Student Preview</h2>
            <MarkdownMessage content={mdDraft} />
          </div>
        </div>
      )}

      {activeTab === 'admin-questions' && (
        <div className="card">
          <h2 style={{ fontSize: 16, marginTop: 0 }}>Bulk JSON Import (Dry Run)</h2>
          <textarea
            rows={5}
            placeholder='[{"topicId":"...","stem":"...","type":"MCQ","marks":1}]'
            value={importJson}
            onChange={(e) => setImportJson(e.target.value)}
            style={{ width: '100%', fontFamily: 'var(--font-mono)', padding: 10, borderRadius: 8, border: '1px solid var(--color-border-default)' }}
          />
          <button
            type="button"
            className="btn secondary"
            style={{ marginTop: 10 }}
            onClick={async () => {
              try {
                const rows = JSON.parse(importJson || '[]');
                const res = await fetch(`${apiUrl}/admin/questions/import?dryRun=true`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                  body: JSON.stringify({ sourceId: 'sample-source', rows }),
                });
                if (res.ok) setDryRunResult(await res.json());
              } catch {
                // Invalid JSON
              }
            }}
          >
            Run dry-run validation
          </button>
          {dryRunResult && (
            <pre style={{ marginTop: 12, fontSize: 12 }}>{JSON.stringify(dryRunResult, null, 2)}</pre>
          )}
        </div>
      )}

      {activeTab === 'admin-review' && (
        <div style={{ display: 'grid', gap: 12 }}>
          {queue.questions.length === 0 && queue.resources.length === 0 && queue.explainers.length === 0 ? (
            <div className="card">
              <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>No items currently in review.</p>
            </div>
          ) : (
            queue.questions.map((q) => {
              const badge = getStatusBadge(q.status);
              return (
                <article key={q.id} className="card">
                  <span className="tag">{badge.icon} {badge.label}</span>
                  <h3 style={{ margin: '8px 0 0', fontSize: 15 }}>{q.stem}</h3>
                </article>
              );
            })
          )}
        </div>
      )}
    </section>
  );
}
