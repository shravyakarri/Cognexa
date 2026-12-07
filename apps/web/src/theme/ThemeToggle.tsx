import { ThemeMode, useTheme } from './ThemeProvider';

const OPTIONS: Array<{ value: ThemeMode; label: string; icon: string }> = [
  { value: 'light', label: 'Light', icon: '☀' },
  { value: 'dark', label: 'Dark', icon: '☾' },
  { value: 'system', label: 'System', icon: '◐' },
];

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <div
      role="radiogroup"
      aria-label="Theme preference"
      style={{
        display: 'inline-flex',
        padding: 3,
        borderRadius: 10,
        background: 'var(--color-bg-surface-subtle)',
        border: '1px solid var(--color-border-default)',
        gap: 2,
      }}
    >
      {OPTIONS.map((opt) => {
        const checked = theme === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={checked}
            onClick={() => setTheme(opt.value)}
            style={{
              border: 0,
              borderRadius: 8,
              padding: '5px 9px',
              fontSize: 12,
              fontWeight: checked ? 700 : 500,
              background: checked ? 'var(--color-bg-surface)' : 'transparent',
              color: checked ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <span aria-hidden="true">{opt.icon}</span>
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
