import { describe, expect, it, vi } from 'vitest';
import {
  ActionValidator,
  ContextResolver,
  ConversationStore,
} from './interfaces/assistant.interfaces';
import { AssistantService } from './services/assistant.service';

function createInMemoryStore(): ConversationStore & { events: string[] } {
  const events: string[] = [];
  const store: ConversationStore & { events: string[] } = {
    events,
    createConversation: vi.fn(async () => ({ id: 'conv-new' })),
    verifyOwnership: vi.fn(async () => {}),
    getRecentHistory: vi.fn(async (convId: string) => {
      events.push(`history:${convId}`);
      return [];
    }),
    appendUserMessage: vi.fn(async (convId: string, content: string) => {
      events.push(`user:${convId}:${content}`);
    }),
    appendAssistantMessage: vi.fn(async (convId: string, content: string, _c, _u, isPartial) => {
      events.push(`assistant:${convId}:${content}:partial=${Boolean(isPartial)}`);
    }),
    listConversations: vi.fn(async () => []),
    getConversation: vi.fn(async () => ({
      id: 'conv-1',
      title: 'Test',
      createdAt: new Date(),
      updatedAt: new Date(),
      messages: [],
    })),
  };
  return store;
}

const noopValidator: ActionValidator = { sanitize: (raw) => raw };
const noopResolver: ContextResolver = { resolveContext: async () => undefined };

describe('AssistantService Reliability Hardening', () => {
  it('serializes concurrent requests on the same conversationId', async () => {
    const store = createInMemoryStore();
    let releaseFirst!: () => void;
    const firstGate = new Promise<void>((r) => {
      releaseFirst = r;
    });

    (store.getRecentHistory as ReturnType<typeof vi.fn>).mockImplementationOnce(async () => {
      store.events.push('history:c1:1');
      await firstGate;
      return [];
    });

    const service = new AssistantService(store, noopValidator, noopResolver);
    const p1 = service.prepareStream('u1', { query: 'q1', conversationId: 'c1' });
    const p2 = service.prepareStream('u1', { query: 'q2', conversationId: 'c1' });

    await vi.waitFor(() => {
      expect(store.events).toEqual(['history:c1:1']);
    });

    releaseFirst();
    await Promise.all([p1, p2]);

    expect(store.events).toEqual([
      'history:c1:1',
      'user:c1:q1',
      'history:c1',
      'user:c1:q2',
    ]);
  });

  it('allows concurrent requests on different conversations without blocking', async () => {
    const store = createInMemoryStore();
    let releaseC1!: () => void;
    const c1Gate = new Promise<void>((r) => {
      releaseC1 = r;
    });

    (store.getRecentHistory as ReturnType<typeof vi.fn>).mockImplementation(async (convId: string) => {
      store.events.push(`history:${convId}`);
      if (convId === 'c1') await c1Gate;
      return [];
    });

    const service = new AssistantService(store, noopValidator, noopResolver);
    const p1 = service.prepareStream('u1', { query: 'q1', conversationId: 'c1' });
    const p2 = service.prepareStream('u1', { query: 'q2', conversationId: 'c2' });

    await p2;
    expect(store.events).toContain('user:c2:q2');

    releaseC1();
    await p1;
  });

  it('releases conversation lock after a persistence failure', async () => {
    const store = createInMemoryStore();
    (store.appendUserMessage as ReturnType<typeof vi.fn>)
      .mockRejectedValueOnce(new Error('DB write failed'))
      .mockResolvedValueOnce(undefined);

    const service = new AssistantService(store, noopValidator, noopResolver);

    await expect(
      service.prepareStream('u1', { query: 'q1', conversationId: 'c1' }),
    ).rejects.toThrow('DB write failed');

    const res = await service.prepareStream('u1', { query: 'q2', conversationId: 'c1' });
    expect(res.conversationId).toBe('c1');
  });

  it('aborts upstream stream on timeout and emits timeout error', async () => {
    const store = createInMemoryStore();
    const service = new AssistantService(store, noopValidator, noopResolver);
    process.env.AI_STREAM_TIMEOUT_MS = '25';

    vi.stubGlobal(
      'fetch',
      vi.fn((_url: string, init?: { signal?: AbortSignal }) => {
        return new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            const err = new Error('Aborted');
            err.name = 'AbortError';
            reject(err);
          });
        });
      }),
    );

    const written: string[] = [];
    const req = { on: vi.fn() };
    const res = {
      setHeader: vi.fn(),
      write: vi.fn((chunk: string) => written.push(chunk)),
      end: vi.fn(),
    };

    await service.proxyStream(req, res, 'u1', { query: 'hello', conversationId: 'c1' });

    expect(written.some((w) => w.includes('Response timed out. Please try again.'))).toBe(true);
    expect(res.end).toHaveBeenCalled();

    delete process.env.AI_STREAM_TIMEOUT_MS;
    vi.unstubAllGlobals();
  });
});
