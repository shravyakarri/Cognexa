import { ReactNode } from 'react';

export interface AssistantHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export function AssistantHeader({ title, subtitle, actions }: AssistantHeaderProps) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 8,
        padding: '12px 16px',
        background: 'var(--assistant-surface, var(--color-ai-surface, #f0f9ff))',
        borderBottom: '1px solid var(--color-border-default, #e2e8f0)',
      }}
    >
      <div>
        <div
          style={{
            color: 'var(--assistant-text, var(--color-ai-text, #0369a1))',
            fontWeight: 700,
            fontSize: 14,
          }}
        >
          {title}
        </div>
        {subtitle && (
          <div style={{ fontSize: 12, color: 'var(--color-text-secondary, #64748b)' }}>
            {subtitle}
          </div>
        )}
      </div>
      {actions && <div style={{ display: 'flex', gap: 6 }}>{actions}</div>}
    </div>
  );
}
