import { ReactNode, useEffect, useRef, useState } from 'react';
import { ChatMessage, Citation } from '@cognexa/assistant-contracts';
import { AssistantMessage } from './AssistantMessage';
import { TypingIndicator } from './TypingIndicator';

export interface AssistantMessageListProps {
  messages: ChatMessage[];
  streamingText: string;
  streamingCitations?: Citation[];
  streamingUncertain?: boolean;
  isStreaming: boolean;
  isConnecting: boolean;
  samplePrompts?: string[];
  onSelectPrompt?: (prompt: string) => void;
  renderMessageFooter?: (message: ChatMessage, isLatestAssistant: boolean) => ReactNode;
}

export function AssistantMessageList({
  messages,
  streamingText,
  streamingCitations = [],
  streamingUncertain = false,
  isStreaming,
  isConnecting,
  samplePrompts = [],
  onSelectPrompt,
  renderMessageFooter,
}: AssistantMessageListProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [userScrolledUp, setUserScrolledUp] = useState(false);

  useEffect(() => {
    if (!userScrolledUp && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [messages, streamingText, userScrolledUp]);

  const lastAssistantId = [...messages].reverse().find((m) => m.role === 'ASSISTANT')?.id;

  return (
    <div style={{ position: 'relative', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <div
        ref={containerRef}
        onScroll={() => {
          const el = containerRef.current;
          if (!el) return;
          const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
          setUserScrolledUp(!atBottom);
        }}
        style={{ flex: 1, overflowY: 'auto', padding: '12px 16px' }}
      >
        {messages.length === 0 && !isStreaming && !isConnecting && samplePrompts.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            {samplePrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className="btn ghost"
                style={{ fontSize: 12, textAlign: 'left' }}
                onClick={() => onSelectPrompt?.(prompt)}
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        {messages.map((msg) => (
          <AssistantMessage
            key={msg.id}
            message={msg}
            footerSlot={renderMessageFooter?.(msg, msg.id === lastAssistantId)}
          />
        ))}

        {isConnecting && !streamingText && <TypingIndicator />}

        {streamingText && (
          <AssistantMessage
            message={{
              id: 'streaming-preview',
              role: 'ASSISTANT',
              content: streamingText,
              citations: streamingCitations,
              isUncertain: streamingUncertain,
            }}
          />
        )}
      </div>

      {userScrolledUp && (
        <button
          type="button"
          className="btn ghost"
          style={{
            position: 'absolute',
            bottom: 10,
            right: 16,
            fontSize: 12,
            background: 'var(--color-bg-surface, #ffffff)',
            border: '1px solid var(--color-border-default, #e2e8f0)',
          }}
          onClick={() => {
            setUserScrolledUp(false);
            if (containerRef.current) {
              containerRef.current.scrollTop = containerRef.current.scrollHeight;
            }
          }}
        >
          ↓ Jump to latest
        </button>
      )}
    </div>
  );
}
