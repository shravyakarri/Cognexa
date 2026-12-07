import { KeyboardEvent, useRef } from 'react';

export interface AssistantInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onStop?: () => void;
  isStreaming: boolean;
  placeholder?: string;
}

export function AssistantInput({
  value,
  onChange,
  onSubmit,
  onStop,
  isStreaming,
  placeholder = 'Ask a question...',
}: AssistantInputProps) {
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isStreaming && value.trim()) {
        onSubmit();
      }
    }
  }

  return (
    <div
      style={{
        display: 'flex',
        gap: 8,
        padding: '10px 16px',
        borderTop: '1px solid var(--color-border-default, #e2e8f0)',
        background: 'var(--color-bg-surface, #ffffff)',
      }}
    >
      <textarea
        ref={inputRef}
        rows={2}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-label="Assistant message input"
        style={{
          flex: 1,
          resize: 'none',
          borderRadius: 8,
          border: '1px solid var(--color-border-default, #cbd5e1)',
          padding: '8px 10px',
          fontSize: 14,
          fontFamily: 'inherit',
        }}
      />
      {isStreaming ? (
        <button type="button" className="btn ghost" onClick={onStop}>
          Stop
        </button>
      ) : (
        <button
          type="button"
          className="btn primary"
          disabled={!value.trim()}
          onClick={onSubmit}
        >
          Send
        </button>
      )}
    </div>
  );
}
