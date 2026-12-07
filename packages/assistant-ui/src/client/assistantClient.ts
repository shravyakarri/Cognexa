import {
  AssistantAction,
  Citation,
  Conversation,
  ConversationSummary,
  parseConversation,
  parseConversationSummary,
  parseSseEvent,
} from '@cognexa/assistant-contracts';

export interface ParsedSseEvent {
  event: string;
  data: Record<string, unknown>;
}

export function parseSseBuffer(buffer: string): {
  events: ParsedSseEvent[];
  remainder: string;
} {
  const parts = buffer.split('\n\n');
  const remainder = parts.pop() ?? '';
  const events: ParsedSseEvent[] = [];

  for (const raw of parts) {
    const eventMatch = raw.match(/^event:\s*(.+)$/m);
    const dataMatch = raw.match(/^data:\s*(.+)$/m);
    if (!eventMatch || !dataMatch) continue;
    try {
      const parsed: unknown = JSON.parse(dataMatch[1]);
      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
        events.push({
          event: eventMatch[1].trim(),
          data: parsed as Record<string, unknown>,
        });
      }
    } catch {
      // Ignore malformed JSON chunks
    }
  }

  return { events, remainder };
}

export interface AssistantEndpoints {
  streamPath?: string;
  conversationsPath?: string;
}

export interface AssistantClientOptions {
  apiBaseUrl: string;
  getAuthHeaders?: () => Record<string, string> | Promise<Record<string, string>>;
  endpoints?: AssistantEndpoints;
  fetchImpl?: typeof fetch;
}

export interface StreamAskRequest {
  query: string;
  conversationId?: string;
  payload?: Record<string, unknown>;
}

export interface StreamAskCallbacks {
  onMeta?: (conversationId: string | undefined, action: AssistantAction | null, raw: Record<string, unknown>) => void;
  onToken?: (delta: string, accumulated: string) => void;
  onCitations?: (citations: Citation[], isUncertain: boolean) => void;
  onComplete?: (fullText: string, citations: Citation[], isUncertain: boolean) => void;
  onError?: (message: string, status?: number) => void;
  onStatusChange?: (status: 'connecting' | 'streaming' | 'done' | 'error') => void;
}

export class AssistantClient {
  private readonly apiBaseUrl: string;
  private readonly getAuthHeaders: () => Record<string, string> | Promise<Record<string, string>>;
  private readonly streamPath: string;
  private readonly conversationsPath: string;
  private readonly fetchFn: typeof fetch;

  constructor(options: AssistantClientOptions) {
    this.apiBaseUrl = options.apiBaseUrl.replace(/\/+$/, '');
    this.getAuthHeaders = options.getAuthHeaders ?? (() => ({}));
    this.streamPath = options.endpoints?.streamPath ?? '/assistant/ask/stream';
    this.conversationsPath = options.endpoints?.conversationsPath ?? '/assistant/conversations';
    this.fetchFn = options.fetchImpl ?? fetch;
  }

  async listConversations(): Promise<ConversationSummary[]> {
    const headers = await this.getAuthHeaders();
    const res = await this.fetchFn(`${this.apiBaseUrl}${this.conversationsPath}`, {
      headers,
    });
    if (!res.ok) return [];
    const data: unknown = await res.json();
    if (!Array.isArray(data)) return [];
    return data
      .map((item) => parseConversationSummary(item))
      .filter((item): item is ConversationSummary => item !== null);
  }

  async getConversation(id: string): Promise<Conversation | null> {
    const headers = await this.getAuthHeaders();
    const res = await this.fetchFn(`${this.apiBaseUrl}${this.conversationsPath}/${id}`, {
      headers,
    });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    return parseConversation(data);
  }

  async streamAsk(
    request: StreamAskRequest,
    callbacks: StreamAskCallbacks,
    signal?: AbortSignal,
  ): Promise<void> {
    callbacks.onStatusChange?.('connecting');
    let accumulated = '';
    let finalCitations: Citation[] = [];
    let finalUncertain = false;

    try {
      const authHeaders = await this.getAuthHeaders();
      const res = await this.fetchFn(`${this.apiBaseUrl}${this.streamPath}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          query: request.query,
          ...(request.conversationId ? { conversationId: request.conversationId } : {}),
          ...(request.payload ?? {}),
        }),
        signal,
      });

      if (res.status === 401 || res.status === 403) {
        callbacks.onStatusChange?.('error');
        callbacks.onError?.('Authentication required. Please sign in again.', res.status);
        return;
      }

      if (res.status === 429) {
        callbacks.onStatusChange?.('error');
        callbacks.onError?.("Let's take a short breather, try again in a minute.", 429);
        return;
      }

      if (!res.ok || !res.body) {
        callbacks.onStatusChange?.('error');
        callbacks.onError?.('Unable to reach the assistant right now.', res.status);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const { events, remainder } = parseSseBuffer(buffer);
        buffer = remainder;

        for (const ev of events) {
          const validated = parseSseEvent(ev.event, ev.data);
          if (!validated) continue;

          if (validated.event === 'meta') {
            finalCitations = validated.data.citations;
            finalUncertain = validated.data.is_uncertain;
            callbacks.onCitations?.(finalCitations, finalUncertain);
            callbacks.onMeta?.(
              validated.data.conversationId,
              validated.data.action ?? null,
              ev.data,
            );
          } else if (validated.event === 'token') {
            callbacks.onStatusChange?.('streaming');
            accumulated += validated.data.text;
            callbacks.onToken?.(validated.data.text, accumulated);
          } else if (validated.event === 'done') {
            callbacks.onStatusChange?.('done');
            callbacks.onComplete?.(accumulated, finalCitations, finalUncertain);
          } else if (validated.event === 'error') {
            callbacks.onStatusChange?.('error');
            callbacks.onError?.(validated.data.message);
          }
        }
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        callbacks.onStatusChange?.('done');
        callbacks.onComplete?.(accumulated, finalCitations, finalUncertain);
        return;
      }
      callbacks.onStatusChange?.('error');
      callbacks.onError?.('Connection interrupted. Please try again.');
    }
  }
}
