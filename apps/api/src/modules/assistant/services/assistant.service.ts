import { Inject, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
export interface SseRequest {
  on(event: 'close', listener: () => void): void;
}

export interface SseResponse {
  setHeader(name: string, value: string): void;
  write(chunk: string): void;
  end(): void;
}
import {
  ASSISTANT_ACTION_VALIDATOR,
  ASSISTANT_CONTEXT_RESOLVER,
  ASSISTANT_CONVERSATION_STORE,
  ActionValidator,
  AssistantCitation,
  ContextResolver,
  ConversationStore,
} from '../interfaces/assistant.interfaces';

export interface AssistantAskResult {
  conversationId: string;
  answer: string;
  citations: AssistantCitation[];
  is_uncertain: boolean;
}

export interface AssistantStreamInput {
  query: string;
  conversationId?: string;
  mode?: string;
  hintLevel?: number;
  questionContext?: Record<string, unknown>;
}

@Injectable()
export class AssistantService {
  private readonly logger = new Logger(AssistantService.name);
  private readonly conversationLocks = new Map<string, Promise<void>>();

  constructor(
    @Inject(ASSISTANT_CONVERSATION_STORE)
    private readonly store: ConversationStore,
    @Inject(ASSISTANT_ACTION_VALIDATOR)
    private readonly actionValidator: ActionValidator,
    @Inject(ASSISTANT_CONTEXT_RESOLVER)
    private readonly contextResolver: ContextResolver,
  ) {}

  private getAiUrl(): string {
    return (process.env.AI_SERVICE_URL ?? 'http://localhost:8000').replace(/\/+$/, '');
  }

  private getStreamTimeoutMs(): number {
    const raw = Number(process.env.AI_STREAM_TIMEOUT_MS ?? 120000);
    return Number.isFinite(raw) && raw > 0 ? raw : 120000;
  }

  private async withConversationLock<T>(
    conversationId: string | undefined,
    fn: () => Promise<T>,
  ): Promise<T> {
    if (!conversationId) {
      return fn();
    }
    const previous = this.conversationLocks.get(conversationId) ?? Promise.resolve();
    let release!: () => void;
    const current = new Promise<void>((resolve) => {
      release = resolve;
    });
    const tail = previous.then(() => current);
    this.conversationLocks.set(conversationId, tail);

    await previous;
    try {
      return await fn();
    } finally {
      release();
      if (this.conversationLocks.get(conversationId) === tail) {
        this.conversationLocks.delete(conversationId);
      }
    }
  }

  getAiStreamUrl(): string {
    return `${this.getAiUrl()}/tutor/ask/stream`;
  }

  sanitizeAction(raw: unknown): unknown | null {
    return this.actionValidator.sanitize(raw);
  }

  async ask(
    userId: string,
    query: string,
    conversationId?: string,
    requestId?: string,
  ): Promise<AssistantAskResult> {
    const startedAt = Date.now();
    return this.withConversationLock(conversationId, async () => {
      let convId: string;
      if (conversationId) {
        await this.store.verifyOwnership(conversationId, userId);
        convId = conversationId;
      } else {
        const created = await this.store.createConversation(userId, query.slice(0, 80));
        convId = created.id;
      }

      await this.store.appendUserMessage(convId, query);

      let aiData: {
        answer: string;
        citations: AssistantCitation[];
        is_uncertain: boolean;
      };

      try {
        const response = await fetch(`${this.getAiUrl()}/tutor/ask`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(requestId ? { 'x-request-id': requestId } : {}),
          },
          body: JSON.stringify({ query, context_chunks: [] }),
          signal: AbortSignal.timeout(15000),
        });

        if (!response.ok) {
          throw new Error(`AI service returned ${response.status}`);
        }
        aiData = (await response.json()) as {
          answer: string;
          citations: AssistantCitation[];
          is_uncertain: boolean;
        };
      } catch {
        throw new ServiceUnavailableException('AI tutor service is temporarily unavailable');
      }

      await this.store.appendAssistantMessage(
        convId,
        aiData.answer,
        aiData.citations,
        aiData.is_uncertain,
      );

      this.logger.log(
        JSON.stringify({
          requestId,
          module: 'assistant',
          operation: 'ask',
          durationMs: Date.now() - startedAt,
          outcome: 'success',
        }),
      );
      return { conversationId: convId, ...aiData };
    });
  }

  async prepareStream(userId: string, input: AssistantStreamInput) {
    return this.withConversationLock(input.conversationId, async () => {
      let convId: string;
      if (input.conversationId) {
        await this.store.verifyOwnership(input.conversationId, userId);
        convId = input.conversationId;
      } else {
        const created = await this.store.createConversation(userId, input.query.slice(0, 80));
        convId = created.id;
      }

      const history = await this.store.getRecentHistory(convId, 8);
      const resolvedContext = await this.contextResolver.resolveContext({
        mode: input.mode,
        questionContext: input.questionContext,
      });

      await this.store.appendUserMessage(convId, input.query);

      return {
        conversationId: convId,
        aiPayload: {
          query: input.query,
          context_chunks: [] as unknown[],
          mode: input.mode ?? 'explain',
          hint_level: input.hintLevel ?? 1,
          history,
          question_context: resolvedContext,
        },
      };
    });
  }

  async saveAssistantMessage(
    conversationId: string,
    content: string,
    citations: AssistantCitation[],
    isUncertain: boolean,
    isPartial = false,
  ): Promise<void> {
    await this.store.appendAssistantMessage(
      conversationId,
      content,
      citations,
      isUncertain,
      isPartial,
    );
  }

  async proxyStream(
    req: SseRequest,
    res: SseResponse,
    userId: string,
    input: AssistantStreamInput,
    requestId?: string,
  ): Promise<void> {
    const startedAt = Date.now();
    const { conversationId, aiPayload } = await this.prepareStream(userId, input);

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    const abortController = new AbortController();
    let clientDisconnected = false;
    let timedOut = false;
    req.on('close', () => {
      clientDisconnected = true;
      abortController.abort();
    });

    const streamTimeout = setTimeout(() => {
      timedOut = true;
      abortController.abort();
    }, this.getStreamTimeoutMs());

    let accumulated = '';
    let citations: AssistantCitation[] = [];
    let isUncertain = false;

    try {
      const upstream = await fetch(this.getAiStreamUrl(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(requestId ? { 'x-request-id': requestId } : {}),
        },
        body: JSON.stringify(aiPayload),
        signal: abortController.signal,
      });

      if (!upstream.ok || !upstream.body) {
        res.write(
          `event: error\ndata: ${JSON.stringify({ message: 'AI service unavailable' })}\n\n`,
        );
        res.end();
        return;
      }

      const reader = upstream.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const parts = buffer.split('\n\n');
        buffer = parts.pop() ?? '';

        for (const raw of parts) {
          const eventMatch = raw.match(/^event:\s*(.+)$/m);
          const dataMatch = raw.match(/^data:\s*(.+)$/m);
          if (!eventMatch || !dataMatch) continue;
          const eventName = eventMatch[1].trim();
          let parsed: Record<string, unknown>;
          try {
            parsed = JSON.parse(dataMatch[1]) as Record<string, unknown>;
          } catch {
            continue;
          }

          if (eventName === 'meta') {
            citations = Array.isArray(parsed.citations)
              ? (parsed.citations as AssistantCitation[])
              : [];
            isUncertain = Boolean(parsed.is_uncertain);
            const action = this.sanitizeAction(parsed.action);
            res.write(
              `event: meta\ndata: ${JSON.stringify({ ...parsed, action, conversationId })}\n\n`,
            );
          } else if (eventName === 'token') {
            const text = typeof parsed.text === 'string' ? parsed.text : '';
            accumulated += text;
            res.write(`event: token\ndata: ${JSON.stringify({ text })}\n\n`);
          } else if (eventName === 'done') {
            await this.saveAssistantMessage(
              conversationId,
              accumulated,
              citations,
              isUncertain,
              false,
            );
            res.write(`event: done\ndata: {}\n\n`);
          } else if (eventName === 'error') {
            res.write(`event: error\ndata: ${JSON.stringify(parsed)}\n\n`);
          }
        }
      }
    } catch {
      if ((clientDisconnected || timedOut) && accumulated.trim()) {
        await this.saveAssistantMessage(
          conversationId,
          accumulated,
          citations,
          isUncertain,
          true,
        );
      }
      if (!clientDisconnected) {
        const message = timedOut
          ? 'Response timed out. Please try again.'
          : 'Stream interrupted';
        res.write(`event: error\ndata: ${JSON.stringify({ message })}\n\n`);
      }
    } finally {
      clearTimeout(streamTimeout);
      this.logger.log(
        JSON.stringify({
          requestId,
          module: 'assistant',
          operation: 'proxyStream',
          durationMs: Date.now() - startedAt,
          outcome: clientDisconnected ? 'cancelled' : timedOut ? 'timeout' : 'completed',
        }),
      );
      res.end();
    }
  }
}
