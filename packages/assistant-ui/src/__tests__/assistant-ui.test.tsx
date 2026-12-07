import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  AssistantClient,
  AssistantFloating,
  AssistantProvider,
  MarkdownMessage,
  parseSseBuffer,
} from '../index';

const TEST_CONFIG = {
  app: { appId: 'test-app', appName: 'Test App' },
  apiBaseUrl: 'http://localhost:3000',
  branding: { name: 'Test Assistant', fabLabel: '✦ Ask Test' },
  auth: { mode: 'bearer' as const },
};

function createSseStream(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
}

describe('assistant-ui', () => {
  it('handles streaming success with meta, token, and done events', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        createSseStream([
          'event: meta\ndata: {"conversationId":"c1","citations":[{"source_id":"s1","title":"Doc"}],"is_uncertain":false}\n\n',
          'event: token\ndata: {"text":"Hello "}\n\n',
          'event: token\ndata: {"text":"world"}\n\n',
          'event: done\ndata: {}\n\n',
        ]),
        { status: 200 },
      ),
    );

    const client = new AssistantClient({
      apiBaseUrl: 'http://localhost:3000',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const onComplete = vi.fn();
    const onMeta = vi.fn();
    await client.streamAsk({ query: 'Hi' }, { onMeta, onComplete });

    expect(onMeta).toHaveBeenCalledWith('c1', null, expect.any(Object));
    expect(onComplete).toHaveBeenCalledWith(
      'Hello world',
      [{ source_id: 's1', title: 'Doc' }],
      false,
    );
  });

  it('handles HTTP 401 authentication failure and HTTP 429 rate limit', async () => {
    const onError401 = vi.fn();
    const client401 = new AssistantClient({
      apiBaseUrl: 'http://localhost:3000',
      fetchImpl: vi.fn().mockResolvedValue(new Response(null, { status: 401 })) as unknown as typeof fetch,
    });
    await client401.streamAsk({ query: 'Hi' }, { onError: onError401 });
    expect(onError401).toHaveBeenCalledWith('Authentication required. Please sign in again.', 401);

    const onError429 = vi.fn();
    const client429 = new AssistantClient({
      apiBaseUrl: 'http://localhost:3000',
      fetchImpl: vi.fn().mockResolvedValue(new Response(null, { status: 429 })) as unknown as typeof fetch,
    });
    await client429.streamAsk({ query: 'Hi' }, { onError: onError429 });
    expect(onError429).toHaveBeenCalledWith(
      "Let's take a short breather, try again in a minute.",
      429,
    );
  });

  it('handles streaming errors and malformed SSE payloads gracefully', async () => {
    const parsed = parseSseBuffer('event: token\ndata: {bad json\n\nevent: token\ndata: {"text":"ok"}\n\n');
    expect(parsed.events).toEqual([{ event: 'token', data: { text: 'ok' } }]);

    const onError = vi.fn();
    const client = new AssistantClient({
      apiBaseUrl: 'http://localhost:3000',
      fetchImpl: vi.fn().mockRejectedValue(new Error('Network down')) as unknown as typeof fetch,
    });
    await client.streamAsk({ query: 'Hi' }, { onError });
    expect(onError).toHaveBeenCalledWith('Connection interrupted. Please try again.');
  });

  it('handles AbortController cancellation without reporting error', async () => {
    const controller = new AbortController();
    const abortErr = new Error('Aborted');
    abortErr.name = 'AbortError';

    const onComplete = vi.fn();
    const onError = vi.fn();
    const client = new AssistantClient({
      apiBaseUrl: 'http://localhost:3000',
      fetchImpl: vi.fn().mockRejectedValue(abortErr) as unknown as typeof fetch,
    });

    await client.streamAsk({ query: 'Hi' }, { onComplete, onError }, controller.signal);
    expect(onError).not.toHaveBeenCalled();
    expect(onComplete).toHaveBeenCalledWith('', [], false);
  });

  it('loads and switches conversations via AssistantClient', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              id: 'c1',
              title: 'First',
              createdAt: '2026-12-05T00:00:00Z',
              updatedAt: '2026-12-05T00:00:00Z',
            },
          ]),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 'c1',
            title: 'First',
            createdAt: '2026-12-05T00:00:00Z',
            updatedAt: '2026-12-05T00:00:00Z',
            messages: [{ id: 'm1', role: 'USER', content: 'Hello' }],
          }),
          { status: 200 },
        ),
      );

    const client = new AssistantClient({
      apiBaseUrl: 'http://localhost:3000',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const list = await client.listConversations();
    expect(list).toHaveLength(1);
    const conv = await client.getConversation('c1');
    expect(conv?.messages[0]?.content).toBe('Hello');
  });

  it('preserves mounted children when AssistantFloating is closed', () => {
    const html = renderToStaticMarkup(
      <AssistantProvider config={TEST_CONFIG}>
        <AssistantFloating isOpen={false} onOpen={() => {}} onClose={() => {}}>
          <div>Mounted Child Content</div>
        </AssistantFloating>
      </AssistantProvider>,
    );

    expect(html).toContain('assistant-popup--hidden');
    expect(html).toContain('Mounted Child Content');
    expect(html).toContain('✦ Ask Test');
  });

  it('renders MarkdownMessage safely without executing raw script tags', () => {
    const html = renderToStaticMarkup(
      <MarkdownMessage content={'Hello <script>alert("xss")</script> and $T_{avg} = 2$'} />,
    );
    expect(html).not.toContain('<script>');
    expect(html).toContain('katex');
  });
});
