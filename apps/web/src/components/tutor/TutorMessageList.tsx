import { ReactNode, useEffect, useRef, useState } from 'react';
import { CognexaLoader } from '../index';
import { MarkdownMessage } from './MarkdownMessage';
import { StreamCitation } from './useTutorStream';

export interface TutorChatMessage {
  id: string;
  role: 'USER' | 'ASSISTANT' | 'SYSTEM';
  content: string;
  citations?: StreamCitation[] | null;
  isUncertain?: boolean;
  isPartial?: boolean | null;
}

interface TutorMessageListProps {
  messages: TutorChatMessage[];
  isBusy: boolean;
  streamText: string;
  emptyState: ReactNode;
  afterMessages?: ReactNode;
  hintLabel: string;
  onHint: () => void;
  onShowSolution: () => void;
  onExplainSimpler: () => void;
  onCheckReasoning: () => void;
}

export function TutorMessageList({
  messages,
  isBusy,
  streamText,
  emptyState,
  afterMessages,
  hintLabel,
  onHint,
  onShowSolution,
  onExplainSimpler,
  onCheckReasoning,
}: TutorMessageListProps) {
  const logRef = useRef<HTMLDivElement | null>(null);
  const [userScrolledUp, setUserScrolledUp] = useState(false);

  useEffect(() => {
    if (messages[messages.length - 1]?.role === 'USER' && userScrolledUp) {
      setUserScrolledUp(false);
      return;
    }
    if (!userScrolledUp && logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [messages, streamText, userScrolledUp]);

  const lastAssistantIndex = messages.reduce(
    (lastIndex, message, index) => (message.role === 'ASSISTANT' ? index : lastIndex),
    -1,
  );

  return (
    <div className="tutor-message-area">
      <div
        ref={logRef}
        className="tutor-message-log"
        role="log"
        aria-live="polite"
        onScroll={() => {
          const element = logRef.current;
          if (!element) return;
          setUserScrolledUp(element.scrollHeight - element.scrollTop - element.clientHeight > 40);
        }}
      >
        {messages.length === 0 && !isBusy ? (
          emptyState
        ) : (
          messages.map((message, index) => {
            const isAssistant = message.role === 'ASSISTANT';

            return (
              <article
                key={message.id}
                className={`tutor-message-card${isAssistant ? ' tutor-message-card--assistant' : ' tutor-message-card--user'}`}
              >
                <div className={`tutor-message-author${isAssistant ? ' tutor-message-author--assistant' : ''}`}>
                  {isAssistant ? '✧ Cognexa AI Companion' : 'You'}
                  {message.isPartial && <span className="tutor-partial-tag">Partial</span>}
                </div>
                {message.isUncertain && (
                  <p className="tutor-uncertain-note">
                    Limited evidence: No matching knowledge-base sources were found for this query.
                  </p>
                )}
                {isAssistant ? (
                  <MarkdownMessage content={message.content} />
                ) : (
                  <p className="tutor-user-message">{message.content}</p>
                )}
                {message.citations && message.citations.length > 0 && (
                  <div className="tutor-citations">
                    {message.citations.map((citation) => (
                      <span key={citation.source_id} className="tutor-citation">
                        {citation.title}
                      </span>
                    ))}
                  </div>
                )}
                {isAssistant && index === lastAssistantIndex && !isBusy && (
                  <div className="tutor-message-actions">
                    <button type="button" className="btn ghost" onClick={onHint}>{hintLabel}</button>
                    <button type="button" className="btn ghost" onClick={onShowSolution}>Show full solution</button>
                    <button type="button" className="btn ghost" onClick={onExplainSimpler}>Explain simpler</button>
                    <button type="button" className="btn ghost" onClick={onCheckReasoning}>Check my reasoning</button>
                  </div>
                )}
              </article>
            );
          })
        )}

        {isBusy && (
          <article className="tutor-message-card tutor-message-card--assistant">
            <div className="tutor-message-author tutor-message-author--assistant">✧ Cognexa AI Companion</div>
            {streamText ? (
              <MarkdownMessage content={streamText} />
            ) : (
              <CognexaLoader size={24} variant="ai" label="Thinking..." />
            )}
          </article>
        )}
        {afterMessages}
      </div>
      {userScrolledUp && (
        <button
          type="button"
          className="tutor-jump-latest"
          onClick={() => {
            setUserScrolledUp(false);
            if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
          }}
        >
          ↓ Jump to latest
        </button>
      )}
    </div>
  );
}
