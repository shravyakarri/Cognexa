import { ReactNode, useEffect, useRef, useState } from 'react';
import { useAssistantContext } from './AssistantProvider';
import { AssistantHeader } from './AssistantHeader';

export interface AssistantFloatingProps {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  children: ReactNode;
}

export function AssistantFloating({
  isOpen,
  onOpen,
  onClose,
  children,
}: AssistantFloatingProps) {
  const { config } = useAssistantContext();
  const [minimized, setMinimized] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const fabRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMinimized(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
        fabRef.current?.focus();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const popupClass = [
    'assistant-popup',
    minimized ? 'assistant-popup--minimized' : '',
    expanded ? 'assistant-popup--expanded' : '',
    !isOpen ? 'assistant-popup--hidden' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <button
        ref={fabRef}
        type="button"
        className="assistant-fab"
        aria-label={config.branding.name}
        onClick={() => (isOpen ? onClose() : onOpen())}
      >
        {config.branding.fabLabel ?? `✦ ${config.branding.name}`}
      </button>

      <div
        role="dialog"
        aria-label={config.branding.name}
        aria-modal="false"
        className={popupClass}
      >
        <AssistantHeader
          title={`✧ ${config.branding.name}`}
          subtitle={config.branding.subtitle}
          actions={
            <>
              <button
                type="button"
                className="btn ghost"
                aria-label={minimized ? 'Restore assistant' : 'Minimize assistant'}
                onClick={() => setMinimized((v) => !v)}
              >
                {minimized ? '▢' : '—'}
              </button>
              <button
                type="button"
                className="btn ghost"
                aria-label={expanded ? 'Collapse assistant' : 'Expand assistant'}
                onClick={() => setExpanded((v) => !v)}
              >
                {expanded ? '↙' : '↗'}
              </button>
              <button
                type="button"
                className="btn ghost"
                aria-label="Close assistant"
                onClick={() => {
                  onClose();
                  fabRef.current?.focus();
                }}
              >
                ✕
              </button>
            </>
          }
        />
        {!minimized && <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>{children}</div>}
      </div>
    </>
  );
}
