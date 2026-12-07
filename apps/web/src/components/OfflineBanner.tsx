import { useEffect, useState } from 'react';

export function OfflineBanner({ pendingCount }: { pendingCount: number }) {
  const [online, setOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (online && pendingCount === 0) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        padding: '8px 16px',
        background: online ? 'var(--color-progress-surface)' : 'var(--color-warning-bg)',
        color: online ? 'var(--color-progress-text)' : 'var(--color-warning-fg)',
        fontSize: 12,
        fontWeight: 600,
        textAlign: 'center',
      }}
    >
      {!online
        ? "You're offline. Lessons and revision still work. Your answers will sync when you're back online."
        : `Syncing ${pendingCount} pending change(s)...`}
    </div>
  );
}
