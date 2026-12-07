import { Citation, parseCitations } from './citations';
import {
  isNonEmptyString,
  isOptionalBoolean,
  isOptionalString,
  isRecord,
} from './validators';

export type MessageRole = 'USER' | 'ASSISTANT' | 'SYSTEM';

const VALID_ROLES = new Set<MessageRole>(['USER', 'ASSISTANT', 'SYSTEM']);

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  citations?: Citation[];
  isUncertain?: boolean;
  isPartial?: boolean;
  createdAt?: string;
  metadata?: Record<string, unknown>;
}

export function parseChatMessage(raw: unknown): ChatMessage | null {
  if (!isRecord(raw)) return null;
  if (!isNonEmptyString(raw.id)) return null;
  if (typeof raw.role !== 'string' || !VALID_ROLES.has(raw.role as MessageRole)) return null;
  if (typeof raw.content !== 'string') return null;
  if (!isOptionalBoolean(raw.isUncertain) || !isOptionalBoolean(raw.isPartial)) return null;
  if (!isOptionalString(raw.createdAt)) return null;
  if (raw.metadata !== undefined && !isRecord(raw.metadata)) return null;

  let citations: Citation[] | undefined;
  if (raw.citations !== undefined && raw.citations !== null) {
    const parsed = parseCitations(raw.citations);
    if (!parsed) return null;
    citations = parsed;
  }

  return {
    id: raw.id.trim(),
    role: raw.role as MessageRole,
    content: raw.content,
    ...(citations !== undefined ? { citations } : {}),
    ...(raw.isUncertain !== undefined ? { isUncertain: raw.isUncertain } : {}),
    ...(raw.isPartial !== undefined ? { isPartial: raw.isPartial } : {}),
    ...(raw.createdAt !== undefined ? { createdAt: raw.createdAt } : {}),
    ...(raw.metadata !== undefined ? { metadata: raw.metadata } : {}),
  };
}
