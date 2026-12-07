export interface TypingIndicatorProps {
  label?: string;
}

export function TypingIndicator({ label = 'Thinking...' }: TypingIndicatorProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        fontSize: 13,
        color: 'var(--color-text-secondary, #64748b)',
        padding: '6px 0',
      }}
    >
      <span aria-hidden="true">✦</span>
      <span>{label}</span>
    </div>
  );
}
