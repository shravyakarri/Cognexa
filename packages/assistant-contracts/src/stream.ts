import { Citation, parseCitations } from './citations';
import { isNonEmptyString, isOptionalString, isRecord } from './validators';

export type StreamStatus = 'idle' | 'connecting' | 'streaming' | 'done' | 'error';

export interface AssistantAction<
  TType extends string = string,
  TPayload extends Record<string, unknown> = Record<string, unknown>,
> {
  type: TType;
  payload?: TPayload;
}

export interface SseMetaEvent {
  event: 'meta';
  data: {
    conversationId?: string;
    citations: Citation[];
    is_uncertain: boolean;
    mode?: string;
    action?: AssistantAction | null;
  };
}

export interface SseTokenEvent {
  event: 'token';
  data: {
    text: string;
  };
}

export interface SseDoneEvent {
  event: 'done';
  data: Record<string, unknown>;
}

export interface SseErrorEvent {
  event: 'error';
  data: {
    message: string;
  };
}

export type SseEvent = SseMetaEvent | SseTokenEvent | SseDoneEvent | SseErrorEvent;

export function parseAssistantAction(raw: unknown): AssistantAction | null {
  if (!isRecord(raw)) return null;
  if (!isNonEmptyString(raw.type)) return null;
  if (raw.payload !== undefined && !isRecord(raw.payload)) return null;

  return {
    type: raw.type.trim(),
    ...(raw.payload !== undefined ? { payload: raw.payload } : {}),
  };
}

export function parseSseEvent(eventName: string, rawData: unknown): SseEvent | null {
  if (!isRecord(rawData)) return null;

  if (eventName === 'meta') {
    const citations = rawData.citations === undefined ? [] : parseCitations(rawData.citations);
    if (!citations) return null;
    if (typeof rawData.is_uncertain !== 'boolean') return null;
    if (!isOptionalString(rawData.conversationId) || !isOptionalString(rawData.mode)) return null;

    let action: AssistantAction | null | undefined;
    if (rawData.action === null) {
      action = null;
    } else if (rawData.action !== undefined) {
      const parsedAction = parseAssistantAction(rawData.action);
      if (!parsedAction) return null;
      action = parsedAction;
    }

    return {
      event: 'meta',
      data: {
        ...(rawData.conversationId !== undefined ? { conversationId: rawData.conversationId } : {}),
        citations,
        is_uncertain: rawData.is_uncertain,
        ...(rawData.mode !== undefined ? { mode: rawData.mode } : {}),
        ...(action !== undefined ? { action } : {}),
      },
    };
  }

  if (eventName === 'token') {
    if (typeof rawData.text !== 'string') return null;
    return { event: 'token', data: { text: rawData.text } };
  }

  if (eventName === 'done') {
    return { event: 'done', data: rawData };
  }

  if (eventName === 'error') {
    if (!isNonEmptyString(rawData.message)) return null;
    return { event: 'error', data: { message: rawData.message } };
  }

  return null;
}
