import { ReactNode } from 'react';

export interface TutorConversationSummary {
  id: string;
  title: string | null;
  updatedAt: string;
  firstUserMessage?: string;
}

interface ConversationListItemProps {
  conversation: TutorConversationSummary;
  active: boolean;
  firstUserMessage?: string;
  onSelect: () => void;
}

export function formatConversationDate(updatedAt: string, now = new Date()): string {
  const date = new Date(updatedAt);
  if (Number.isNaN(date.getTime())) return '';

  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dateStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const daysAgo = Math.round((dayStart - dateStart) / 86_400_000);

  if (daysAgo === 0) return 'Today';
  if (daysAgo === 1) return 'Yesterday';
  const dateParts = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' }).formatToParts(date);
  const day = dateParts.find((part) => part.type === 'day')?.value;
  const month = dateParts.find((part) => part.type === 'month')?.value;
  return day && month ? `${day} ${month}` : '';
}

export function ConversationListItem({
  conversation,
  active,
  firstUserMessage,
  onSelect,
}: ConversationListItemProps) {
  const title = conversation.title?.trim() || firstUserMessage?.trim() || 'Untitled conversation';

  return (
    <button
      type="button"
      className={`tutor-history-item${active ? ' tutor-history-item--active' : ''}`}
      aria-current={active ? 'true' : undefined}
      onClick={onSelect}
    >
      <span className="tutor-history-title">{title}</span>
      <time className="tutor-history-time" dateTime={conversation.updatedAt}>
        {formatConversationDate(conversation.updatedAt)}
      </time>
    </button>
  );
}

interface TutorHistoryPanelProps {
  conversations: TutorConversationSummary[];
  activeConversationId?: string;
  firstUserMessages: Record<string, string>;
  hidden: boolean;
  onBack: () => void;
  onNewChat: () => void;
  onSelect: (id: string) => void;
}

export function TutorHistoryPanel({
  conversations,
  activeConversationId,
  firstUserMessages,
  hidden,
  onBack,
  onNewChat,
  onSelect,
}: TutorHistoryPanelProps) {
  const backIcon: ReactNode = (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path d="m15 18-6-6 6-6M9 12h11" />
    </svg>
  );

  return (
    <aside
      id="tutor-history-panel"
      className="tutor-history-panel"
      aria-label="Conversation history"
      aria-hidden={hidden}
      inert={hidden}
    >
      <div className="tutor-history-header">
        <button type="button" className="tutor-header-button tutor-history-back" aria-label="Back to chat" onClick={onBack}>
          {backIcon}
        </button>
        <h2>History</h2>
        <button type="button" className="tutor-history-new" onClick={onNewChat}>
          New chat
        </button>
      </div>
      <div className="tutor-history-list">
        {conversations.length ? (
          conversations.map((conversation) => (
            <ConversationListItem
              key={conversation.id}
              conversation={conversation}
              active={conversation.id === activeConversationId}
              firstUserMessage={firstUserMessages[conversation.id] ?? conversation.firstUserMessage}
              onSelect={() => onSelect(conversation.id)}
            />
          ))
        ) : (
          <p className="tutor-history-empty">No saved conversations yet.</p>
        )}
      </div>
    </aside>
  );
}
