import { useState } from 'react';
import { CognexaLoader } from '../components';

interface PreviewResult {
  summary: { totalDays: number; studyDays: number; totalPlannedMinutes: number; phases: { learnDays: number; practiceDays: number; mockDays: number } };
  feasibility: { ok: boolean; requiredMinutes: number; availableMinutes: number; shortfallMinutes: number; suggestions: string[]; deferredTopics: string[] };
}

interface PlannerSetupViewProps {
  apiUrl: string;
  token: string;
  onCreated: () => void;
  onCancel?: () => void;
}

const WEEKDAYS = [
  { key: '1', label: 'Monday' },
  { key: '2', label: 'Tuesday' },
  { key: '3', label: 'Wednesday' },
  { key: '4', label: 'Thursday' },
  { key: '5', label: 'Friday' },
  { key: '6', label: 'Saturday' },
  { key: '0', label: 'Sunday' },
];

export function PlannerSetupView({ apiUrl, token, onCreated, onCancel }: PlannerSetupViewProps) {
  const defaultExam = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [examDate, setExamDate] = useState(defaultExam);
  const [availability, setAvailability] = useState<Record<string, number>>({
    '1': 60, '2': 60, '3': 60, '4': 60, '5': 60, '6': 90, '0': 0,
  });
  const [blockedDatesText, setBlockedDatesText] = useState('');
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const daysToGo = Math.max(0, Math.ceil((new Date(examDate).getTime() - Date.now()) / 86_400_000));
  const blockedDates = blockedDatesText
    .split(',')
    .map((s) => s.trim())
    .filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s));

  async function loadPreview(availOverride?: Record<string, number>) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${apiUrl}/planner/preview`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ examDate, availability: availOverride ?? availability, blockedDates }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? 'Could not generate preview');
        return;
      }
      setPreview(data);
      setStep(3);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${apiUrl}/planner/plans`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ examDate, availability, blockedDates }),
      });
      if (res.ok) {
        onCreated();
      } else {
        const data = await res.json();
        setError(data.message ?? 'Could not save plan');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="card" style={{ maxWidth: 680 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <span className="tag ai">Step {step} of 3</span>
        {onCancel && (
          <button type="button" className="btn ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>

      {error && (
        <div role="alert" style={{ padding: 10, borderRadius: 8, background: 'var(--color-error-bg)', color: 'var(--color-error-fg)', marginBottom: 14, fontSize: 13 }}>
          {error}
        </div>
      )}

      {step === 1 && (
        <div>
          <h2 style={{ marginTop: 0 }}>When is your GATE exam?</h2>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: 13 }}>
            We&apos;ll pace your topics, practice, and mock tests calmly up to this date.
          </p>
          <input
            type="date"
            aria-label="Exam date"
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
            className="explainer-select"
            style={{ fontSize: 15, padding: '10px 12px' }}
          />
          <p style={{ fontSize: 13, color: 'var(--color-progress-accent)', fontWeight: 600 }}>
            {daysToGo} days to go
          </p>
          <button type="button" className="btn primary" onClick={() => setStep(2)}>
            Next: Weekly availability →
          </button>
        </div>
      )}

      {step === 2 && (
        <div>
          <h2 style={{ marginTop: 0 }}>Weekly availability</h2>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: 13 }}>
            Set 0 minutes for rest days. We automatically keep a 15% buffer so your week stays breathable.
          </p>
          <div style={{ display: 'grid', gap: 10, marginBottom: 16 }}>
            {WEEKDAYS.map((d) => (
              <div key={d.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <span style={{ minWidth: 100, fontSize: 13, fontWeight: 600 }}>{d.label}</span>
                <input
                  type="range"
                  min={0}
                  max={360}
                  step={15}
                  value={availability[d.key] ?? 0}
                  onChange={(e) => setAvailability((prev) => ({ ...prev, [d.key]: Number(e.target.value) }))}
                  style={{ flex: 1 }}
                />
                <span style={{ minWidth: 70, textAlign: 'right', fontSize: 12 }}>
                  {availability[d.key] === 0 ? 'Rest day' : `${availability[d.key]} min`}
                </span>
              </div>
            ))}
          </div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 12 }}>
            Optional blocked dates (comma-separated YYYY-MM-DD):
            <input
              type="text"
              placeholder="2026-12-25, 2027-01-01"
              value={blockedDatesText}
              onChange={(e) => setBlockedDatesText(e.target.value)}
              className="explainer-select"
              style={{ width: '100%', marginTop: 6 }}
            />
          </label>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="btn ghost" onClick={() => setStep(1)}>
              ← Back
            </button>
            <button type="button" className="btn primary" onClick={() => loadPreview()} disabled={loading}>
              {loading ? 'Generating...' : 'Preview my plan →'}
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div>
          <h2 style={{ marginTop: 0 }}>Your study plan preview</h2>
          {loading || !preview ? (
            <CognexaLoader size={32} label="Building preview..." />
          ) : (
            <div>
              <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
                <strong>{preview.summary.studyDays}</strong> study days ·{' '}
                <strong>{Math.round(preview.feasibility.requiredMinutes / 60)}h</strong> needed vs{' '}
                <strong>{Math.round(preview.feasibility.availableMinutes / 60)}h</strong> available
              </p>

              <div style={{ display: 'flex', gap: 8, margin: '12px 0' }}>
                <span className="tag">Learn: {preview.summary.phases.learnDays}d</span>
                <span className="tag progress">Practice: {preview.summary.phases.practiceDays}d</span>
                <span className="tag ai">Mocks: {preview.summary.phases.mockDays}d</span>
              </div>

              {!preview.feasibility.ok && (
                <div style={{ padding: 12, borderRadius: 10, background: 'var(--color-warning-bg)', color: 'var(--color-warning-fg)', fontSize: 13, marginBottom: 14 }}>
                  <strong>Gentle heads-up:</strong> You have a shortfall of {Math.round(preview.feasibility.shortfallMinutes / 60)}h.
                  Try one of these:
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                    {preview.feasibility.suggestions.map((s) => (
                      <span key={s} className="tag">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                <button type="button" className="btn ghost" onClick={() => setStep(2)}>
                  ← Back
                </button>
                <button type="button" className="btn primary" onClick={handleCreate} disabled={loading}>
                  Create my plan ✓
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
