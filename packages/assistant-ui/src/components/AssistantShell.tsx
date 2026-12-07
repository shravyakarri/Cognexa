import { ReactNode, useEffect, useState } from 'react';
import { AssistantAction, ChatMessage } from '@cognexa/assistant-contracts';
import { useAssistantContext } from './AssistantProvider';
import { useAssistantStream } from '../hooks/useAssistantStream';
import { useConversations } from '../hooks/useConversations';
import { AssistantMessageList } from './AssistantMessageList';
import { AssistantInput } from './AssistantInput';

export interface AssistantShellProps {
  initialPrompt?: string;
  showHistory?: boolean;
  extraPayload?: Record<string, unknown>;
  topSlot?: ReactNode;
  renderMessageFooter?: (
    message: ChatMessage,
    isLatestAssistant: boolean,
    sendFollowUp: (query: string, payload?: Record<string, unknown>) => Promise<void>,
  ) => ReactNode;
  onMetaAction?: (action: AssistantAction | null, raw: Record<string, unknown>) => void;
}

export function AssistantShell({
  initialPrompt,
  showHistory = true,
  extraPayload,
  topSlot,
  renderMessageFooter,
  onMetaAction,
}: AssistantShellProps) {
  const { config, client, onAction } = useAssistantContext();
  const [query, setQuery] = useState(initialPrompt ?? '');
  const stream = useAssistantStream(client);
  const {
    conversations,
    activeConversationId,
    setActiveConversationId,
    messages,
    setMessages,
    refresh,
    selectConversation,
    startNewConversation,
  } = useConversations(client);

  useEffect(() => {
    if (initialPrompt) {
      setQuery(initialPrompt);
    }
  }, [initialPrompt]);

  const isStreaming = stream.status === 'connecting' || stream.status === 'streaming';

  async function sendMessage(textToSend: string, overridePayload?: Record<string, unknown>) {
    const trimmed = textToSend.trim();
    if (!trimmed || isStreaming) return;

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'USER', content: trimmed },
    ]);
    setQuery('');

    await stream.start(
      {
        query: trimmed,
        conversationId: activeConversationId,
        payload: { ...extraPayload, ...overridePayload },
      },
      (convId, action, raw) => {
        if (convId) {
          setActiveConversationId(convId);
          void refresh();
        }
        onMetaAction?.(action, raw);
        if (action) {
          onAction?.(action);
        }
      },
      (fullText, finalCitations, finalUncertain) => {
        if (fullText.trim()) {
          setMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}`,
              role: 'ASSISTANT',
              content: fullText,
              citations: finalCitations,
              isUncertain: finalUncertain,
            },
          ]);
        }
      },
    );
  }

  return (
    <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
      {showHistory && (
        <aside
          aria-label="Conversation history"
          style={{
            width: 210,
            borderRight: '1px solid var(--color-border-default, #e2e8f0)',
            padding: 10,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <button
            type="button"
            className="btn ghost"
            style={{ fontSize: 12, textAlign: 'left', fontWeight: 600 }}
            onClick={startNewConversation}
          >
            + New conversation
          </button>
          {conversations.map((c) => (
            <button
              key={c.id}
              type="button"
              className="btn ghost"
              style={{
                fontSize: 12,
                textAlign: 'left',
                fontWeight: c.id === activeConversationId ? 700 : 400,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
              onClick={() => void selectConversation(c.id)}
            >
              {c.title || 'Untitled conversation'}
            </button>
          ))}
        </aside>
      )}

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        {topSlot}
        {stream.errorMessage && (
          <div
            role="alert"
            style={{
              margin: '8px 16px 0',
              padding: '8px 12px',
              borderRadius: 8,
              fontSize: 13,
              background: '#fef2f2',
              color: '#991b1b',
            }}
          >
            {stream.errorMessage}
          </div>
        )}
        <AssistantMessageList
          messages={messages}
          streamingText={stream.text}
          streamingCitations={stream.citations}
          streamingUncertain={stream.isUncertain}
          isStreaming={stream.status === 'streaming'}
          isConnecting={stream.status === 'connecting'}
          samplePrompts={config.branding.samplePrompts}
          onSelectPrompt={(p) => void sendMessage(p)}
          renderMessageFooter={
            renderMessageFooter
              ? (msg, isLatest) => renderMessageFooter(msg, isLatest, sendMessage)
              : undefined
          }
        />
        <AssistantInput
          value={query}
          onChange={setQuery}
          onSubmit={() => void sendMessage(query)}
          onStop={stream.stop}
          isStreaming={isStreaming}
          placeholder={config.branding.placeholder}
        />
      </div>
    </div>
  );
}
