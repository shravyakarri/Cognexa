import { ReactNode } from 'react';
import { ChatMessage } from '@cognexa/assistant-contracts';
import { MarkdownMessage } from './MarkdownMessage';

export interface AssistantMessageProps {
  message: ChatMessage;
  footerSlot?: ReactNode;
}

export function AssistantMessage({ message, footerSlot }: AssistantMessageProps) {
  const isUser = message.role === 'USER';

  return (
    <div
      style={{
        padding: '10px 12px',
        borderRadius: 10,
        marginBottom: 10,
        background: isUser
          ? 'var(--color-bg-muted, #f1f5f9)'
          : 'var(--color-bg-surface, #ffffff)',
        border: '1px solid var(--color-border-default, #e2e8f0)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: 11,
          fontWeight: 700,
          textTransform: 'uppercase',
          color: 'var(--color-text-secondary, #64748b)',
          marginBottom: 4,
        }}
      >
        <span>{isUser ? 'You' : 'Assistant'}</span>
        {message.isPartial && (
          <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 6, background: '#fef3c7', color: '#92400e' }}>
            Partial
          </span>
        )}
      </div>

      {isUser ? (
        <div style={{ whiteSpace: 'pre-wrap', fontSize: 14 }}>{message.content}</div>
      ) : (
        <MarkdownMessage content={message.content} />
      )}

      {!isUser && message.isUncertain && (
        <div
          style={{
            marginTop: 8,
            padding: '6px 10px',
            borderRadius: 6,
            fontSize: 12,
            background: '#fffbeb',
            color: '#92400e',
            border: '1px solid #fde68a',
          }}
        >
          Limited evidence: No matching knowledge-base sources were found for this query.
        </div>
      )}

      {!isUser && message.citations && message.citations.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
          {message.citations.map((c) => (
            <span
              key={c.source_id}
              style={{
                fontSize: 11,
                padding: '2px 8px',
                borderRadius: 9999,
                background: 'var(--assistant-surface, var(--color-ai-surface, #f0f9ff))',
                color: 'var(--assistant-text, var(--color-ai-text, #0369a1))',
              }}
            >
              {c.title}
            </span>
          ))}
        </div>
      )}

      {footerSlot}
    </div>
  );
}
