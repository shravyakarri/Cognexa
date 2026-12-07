import { useEffect } from 'react';

export interface MilestoneToastItem {
  id: string;
  code: string;
  title: string;
  description: string;
}

interface MilestoneToastProps {
  item: MilestoneToastItem | null;
  onDismiss: (id: string) => void;
}

export function MilestoneToast({ item, onDismiss }: MilestoneToastProps) {
  useEffect(() => {
    if (!item) return;
    const timer = window.setTimeout(() => onDismiss(item.id), 6000);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss(item.id);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [item, onDismiss]);

  if (!item) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="card"
      style={{
        position: 'fixed',
        right: 24,
        bottom: 24,
        maxWidth: 340,
        zIndex: 60,
        borderColor: 'var(--color-progress-accent)',
        background: 'var(--color-progress-surface)',
        color: 'var(--color-progress-text)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <strong>✦ Milestone earned</strong>
        <button type="button" className="btn ghost" style={{ padding: '2px 8px', fontSize: 11 }} onClick={() => onDismiss(item.id)}>
          Dismiss
        </button>
      </div>
      <div style={{ fontWeight: 700, marginTop: 4 }}>{item.title}</div>
      <div style={{ fontSize: 12, marginTop: 2 }}>{item.description}</div>
    </div>
  );
}
