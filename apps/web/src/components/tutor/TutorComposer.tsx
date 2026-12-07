import { KeyboardEvent, Ref, useEffect, useRef } from 'react';

interface TutorComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  isStreaming: boolean;
  focusOnOpen?: boolean;
  inputRef?: Ref<HTMLTextAreaElement>;
}

export function TutorComposer({
  value,
  onChange,
  onSubmit,
  onStop,
  isStreaming,
  focusOnOpen = false,
  inputRef,
}: TutorComposerProps) {
  const localInputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const textarea = localInputRef.current;
    if (!textarea) return;

    textarea.style.height = 'auto';
    const styles = window.getComputedStyle(textarea);
    const lineHeight = Number.parseFloat(styles.lineHeight) || 21;
    const verticalPadding =
      (Number.parseFloat(styles.paddingTop) || 8) +
      (Number.parseFloat(styles.paddingBottom) || 8);
    const maxHeight = lineHeight * 5 + verticalPadding;
    textarea.style.height = `${Math.min(textarea.scrollHeight, maxHeight)}px`;
    textarea.style.overflowY = textarea.scrollHeight > maxHeight ? 'auto' : 'hidden';
  }, [value]);

  useEffect(() => {
    if (focusOnOpen) localInputRef.current?.focus();
  }, [focusOnOpen]);

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (!isStreaming && value.trim()) onSubmit();
    }
  }

  return (
    <footer className="tutor-composer">
      <div className="tutor-composer-input">
        <textarea
          ref={(element) => {
            localInputRef.current = element;
            if (typeof inputRef === 'function') inputRef(element);
            else if (inputRef) inputRef.current = element;
          }}
          rows={1}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask a GATE CSE question..."
          aria-label="Assistant message input"
        />
        {isStreaming ? (
          <button type="button" className="tutor-send-button" aria-label="Stop" onClick={onStop}>
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <rect x="7" y="7" width="10" height="10" rx="1" />
            </svg>
          </button>
        ) : (
          <button
            type="button"
            className="tutor-send-button"
            aria-label="Send"
            disabled={!value.trim()}
            onClick={onSubmit}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="M5 12h14m-6-6 6 6-6 6" />
            </svg>
          </button>
        )}
      </div>
      <p className="tutor-composer-helper">Enter to send, Shift+Enter for a new line</p>
    </footer>
  );
}
