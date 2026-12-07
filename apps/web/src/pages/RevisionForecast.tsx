import { useEffect, useState } from 'react';

interface ForecastDay {
  date: string;
  count: number;
}

export function RevisionForecast({ apiUrl, token }: { apiUrl: string; token: string }) {
  const [days, setDays] = useState<ForecastDay[]>([]);

  useEffect(() => {
    fetch(`${apiUrl}/revision/forecast?days=14`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => {
        if (Array.isArray(list)) setDays(list);
      })
      .catch(() => {});
  }, [apiUrl, token]);

  const max = Math.max(1, ...days.map((d) => d.count));

  return (
    <article className="card" style={{ marginTop: 16 }}>
      <h2 style={{ fontSize: 16, margin: '0 0 12px' }}>14-day revision forecast</h2>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 110, overflowX: 'auto', paddingBottom: 4 }}>
        {days.map((d) => (
          <div key={d.date} style={{ flex: 1, minWidth: 28, textAlign: 'center' }}>
            <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 4 }}>{d.count}</div>
            <div
              style={{
                height: `${Math.max(6, Math.round((d.count / max) * 64))}px`,
                background: d.count > 0 ? 'var(--color-action-primary)' : 'var(--color-bg-surface-subtle)',
                borderRadius: 6,
              }}
              title={`${d.date}: ${d.count} due`}
            />
            <div style={{ fontSize: 10, color: 'var(--color-text-muted)', marginTop: 4 }}>{d.date.slice(5)}</div>
          </div>
        ))}
      </div>
    </article>
  );
}
