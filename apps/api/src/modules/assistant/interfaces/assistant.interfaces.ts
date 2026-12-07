export interface AssistantHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

export interface AssistantCitation {
  source_id: string;
  title: string;
}

export interface ConversationSummaryRecord {
  id: string;
  title: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ConversationDetailRecord extends ConversationSummaryRecord {
  messages: unknown[];
}

export interface ConversationStore {
  createConversation(userId: string, title: string): Promise<{ id: string }>;
  verifyOwnership(conversationId: string, userId: string): Promise<void>;
  getRecentHistory(conversationId: string, limit: number): Promise<AssistantHistoryItem[]>;
  appendUserMessage(conversationId: string, content: string): Promise<void>;
  appendAssistantMessage(
    conversationId: string,
    content: string,
    citations: AssistantCitation[],
    isUncertain: boolean,
    isPartial?: boolean,
  ): Promise<void>;
  listConversations(userId: string): Promise<ConversationSummaryRecord[]>;
  getConversation(userId: string, conversationId: string): Promise<ConversationDetailRecord>;
}

export interface ActionValidator {
  sanitize(raw: unknown): unknown | null;
}

export interface ContextResolver {
  resolveContext(input: Record<string, unknown>): Promise<Record<string, unknown> | undefined>;
}

export const ASSISTANT_CONVERSATION_STORE = 'ASSISTANT_CONVERSATION_STORE';
export const ASSISTANT_ACTION_VALIDATOR = 'ASSISTANT_ACTION_VALIDATOR';
export const ASSISTANT_CONTEXT_RESOLVER = 'ASSISTANT_CONTEXT_RESOLVER';
