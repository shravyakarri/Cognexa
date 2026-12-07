import { ChatMessage, parseChatMessage } from './messages';
import {
  isNonEmptyString,
  isOptionalNullableString,
  isOptionalString,
  isRecord,
} from './validators';

export interface ConversationSummary {
  id: string;
  title: string | null;
  createdAt: string;
  updatedAt: string;
  appId?: string;
}

export interface Conversation extends ConversationSummary {
  messages: ChatMessage[];
}

export function parseConversationSummary(raw: unknown): ConversationSummary | null {
  if (!isRecord(raw)) return null;
  if (!isNonEmptyString(raw.id)) return null;
  if (!isOptionalNullableString(raw.title)) return null;
  if (!isNonEmptyString(raw.createdAt) || !isNonEmptyString(raw.updatedAt)) return null;
  if (!isOptionalString(raw.appId)) return null;

  return {
    id: raw.id.trim(),
    title: raw.title ?? null,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    ...(raw.appId !== undefined ? { appId: raw.appId } : {}),
  };
}

export function parseConversation(raw: unknown): Conversation | null {
  const summary = parseConversationSummary(raw);
  if (!summary || !isRecord(raw)) return null;
  if (!Array.isArray(raw.messages)) return null;

  const messages: ChatMessage[] = [];
  for (const item of raw.messages) {
    const parsed = parseChatMessage(item);
    if (!parsed) return null;
    messages.push(parsed);
  }

  return {
    ...summary,
    messages,
  };
}
