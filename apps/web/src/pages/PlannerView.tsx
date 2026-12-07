import { useEffect, useMemo, useState } from 'react';
import { CognexaLoader } from '../components';
import { PlannerSetupView } from './PlannerSetupView';
import { buildIcsCalendar, groupItemsByDate, PlanItemDto } from './plannerUtils';

interface ActivePlan {
  id: string;
  examDate: string;
  progress: { doneCount: number; totalCount: number; pct: number };
  items: PlanItemDto[];
}

interface RefreshDiff {
  added: string[];
  moved: string[];
  removed: string[];
  diffHash: string;
}

interface PlannerViewProps {
  apiUrl: string;
  token: string;
  onNavigateItem: (item: PlanItemDto) => void;
}

export function PlannerView({ apiUrl, token, onNavigateItem }: PlannerViewProps) {
  const [plan, setPlan] = useState<ActivePlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [diff, setDiff] = useState<RefreshDiff | null>(null);
  const [dismissBanner, setDismissBanner] = useState(false);

  async function loadPlan() {
    setLoading(true);
    try {
      const res = await fetch(`${apiUrl}/planner/plans/active`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const text = await res.text();
        setPlan(text ? JSON.parse(text) : null);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPlan();
  }, [apiUrl, token]);

  async function updateStatus(itemId: string, status: 'DONE' | 'SKIPPED' | 'PLANNED') {
    const res = await fetch(`${apiUrl}/planner/items/${itemId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setPlan((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((it) => (it.id === itemId ? { ...it, status } : it)),
            }
          : prev,
      );
    }
  }

  async function openRefreshPreview() {
    const res = await fetch(`${apiUrl}/planner/plans/active/refresh-preview`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) setDiff(await res.json());
  }

  async function applyRefresh() {
    if (!diff) return;
    const res = await fetch(`${apiUrl}/planner/plans/active/refresh-apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ diffHash: diff.diffHash }),
    });
    if (res.ok) {
      setDiff(null);
      loadPlan();
    }
  }

  function downloadIcs() {
    if (!plan) return;
    const blob = new Blob([buildIcsCalendar(plan.items)], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cognexa-study-plan.ics';
    a.click();
    URL.revokeObjectURL(url);
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const grouped = useMemo(() => groupItemsByDate(plan?.items ?? []), [plan]);
  const hasPastUnfinished = useMemo(
    () => (plan?.items ?? []).some((i) => i.date.slice(0, 10) < todayStr && i.status === 'PLANNED'),
    [plan, todayStr],
  );

  if (loading) {
    return (
      <div className="card">
        <CognexaLoader size={36} label="Loading your study plan..." />
      </div>
    );
  }

  if (!plan || editing) {
    return (
      <PlannerSetupView
        apiUrl={apiUrl}
        token={token}
        onCreated={() => {
          setEditing(false);
          loadPlan();
        }}
        onCancel={plan ? () => setEditing(false) : undefined}
      />
    );
  }

  return (
    <section>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div>
          <div style={{ color: 'var(--color-action-primary)', fontSize: 11, fontWeight: 750, letterSpacing: '1.3px', textTransform: 'uppercase' }}>
            Gentle Study Planner
          </div>
          <h1 style={{ margin: '4px 0 4px', fontSize: 28 }}>Your Study Plan</h1>
          <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
            {plan.progress.doneCount} of {plan.progress.totalCount} items completed ({plan.progress.pct}%)
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn ghost" onClick={downloadIcs}>
            Download calendar (.ics)
          </button>
          <button type="button" className="btn secondary" onClick={() => setEditing(true)}>
            Edit availability
          </button>
        </div>
      </div>

      {hasPastUnfinished && !dismissBanner && (
        <div className="card" style={{ background: 'var(--color-bg-surface-subtle)', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <span style={{ fontSize: 13 }}>
            Some tasks slipped. That&apos;s normal. Want a refreshed plan from today?
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn ghost" onClick={() => setDismissBanner(true)}>
              Not now
            </button>
            <button type="button" className="btn primary" onClick={openRefreshPreview}>
              Show me the changes
            </button>
          </div>
        </div>
      )}

      {diff && (
        <div className="card" style={{ marginBottom: 16, borderColor: 'var(--color-action-primary)' }}>
          <h3 style={{ marginTop: 0 }}>Proposed plan refresh</h3>
          <p style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
            Added: {diff.added.length} · Moved: {diff.moved.length} · Removed: {diff.removed.length}
          </p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn ghost" onClick={() => setDiff(null)}>
              Cancel
            </button>
            <button type="button" className="btn primary" onClick={applyRefresh}>
              Apply changes
            </button>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gap: 12 }}>
        {Object.entries(grouped)
          .slice(0, 14)
          .map(([date, items]) => (
            <article key={date} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <strong style={{ fontSize: 14 }}>{date}</strong>
                {date === todayStr && <span className="tag progress">Today</span>}
              </div>
              <div style={{ display: 'grid', gap: 8 }}>
                {items.map((it) => (
                  <div
                    key={it.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: 'var(--color-bg-surface-subtle)',
                    }}
                  >
                    <input
                      type="checkbox"
                      aria-label={`Mark ${it.title} done`}
                      checked={it.status === 'DONE'}
                      onChange={(e) => updateStatus(it.id, e.target.checked ? 'DONE' : 'PLANNED')}
                    />
                    <span className="tag">{it.type}</span>
                    <button
                      type="button"
                      onClick={() => onNavigateItem(it)}
                      style={{
                        border: 0,
                        background: 'transparent',
                        color: 'var(--color-text-primary)',
                        textAlign: 'left',
                        cursor: 'pointer',
                        fontWeight: 600,
                        textDecoration: it.status === 'DONE' ? 'line-through' : 'none',
                      }}
                    >
                      {it.title}
                    </button>
                    <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--color-text-secondary)' }}>
                      {it.plannedMinutes} min
                    </span>
                    {it.status === 'PLANNED' && (
                      <button
                        type="button"
                        className="btn ghost"
                        style={{ padding: '3px 8px', fontSize: 11 }}
                        onClick={() => updateStatus(it.id, 'SKIPPED')}
                      >
                        Skip
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </article>
          ))}
      </div>
    </section>
  );
}
