import { describe, expect, it, vi } from 'vitest';
import { UserThrottlerGuard } from '../modules/assistant/guards/user-throttler.guard';
import {
  ActionValidator,
  ContextResolver,
  ConversationStore,
} from '../modules/assistant/interfaces/assistant.interfaces';
import { AssistantService } from '../modules/assistant/services/assistant.service';
import { resolveRequestId } from '../modules/assistant/utils/request-id';

class TestableUserThrottlerGuard extends UserThrottlerGuard {
  public track(req: Record<string, unknown>) {
    return this.getTracker(req);
  }
}

describe('Phase 7.3 Security & Observability', () => {
  it('tracks authenticated users by userId even when sharing an IP', async () => {
    const guard = new TestableUserThrottlerGuard(
      {} as never,
      {} as never,
      {} as never,
    );

    const t1 = await guard.track({ user: { sub: 'user-a' }, ip: '10.0.0.1' });
    const t2 = await guard.track({ user: { sub: 'user-b' }, ip: '10.0.0.1' });
    const tAnon = await guard.track({ ip: '10.0.0.1' });

    expect(t1).toBe('user:user-a');
    expect(t2).toBe('user:user-b');
    expect(t1).not.toBe(t2);
    expect(tAnon).toBe('ip:10.0.0.1');
  });

  it('validates x-request-id and prevents log injection', () => {
    expect(resolveRequestId('req-12345678')).toBe('req-12345678');

    const injected = resolveRequestId('bad\nFAKE_LOG_LINE');
    expect(injected).not.toContain('\n');
    expect(injected).toMatch(/^[0-9a-f-]{36}$/);

    const missing = resolveRequestId(undefined);
    expect(missing).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('propagates x-request-id from AssistantService to apps/ai', async () => {
    const store: ConversationStore = {
      createConversation: vi.fn(async () => ({ id: 'c1' })),
      verifyOwnership: vi.fn(async () => {}),
      getRecentHistory: vi.fn(async () => []),
      appendUserMessage: vi.fn(async () => {}),
      appendAssistantMessage: vi.fn(async () => {}),
      listConversations: vi.fn(async () => []),
      getConversation: vi.fn(),
    };
    const validator: ActionValidator = { sanitize: (r) => r };
    const resolver: ContextResolver = { resolveContext: async () => undefined };

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ answer: 'ok', citations: [], is_uncertain: false }), {
        status: 200,
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const service = new AssistantService(store, validator, resolver);
    await service.ask('u1', 'Explain paging', undefined, 'req-12345678');

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/tutor/ask'),
      expect.objectContaining({
        headers: expect.objectContaining({ 'x-request-id': 'req-12345678' }),
      }),
    );
    vi.unstubAllGlobals();
  });
});
