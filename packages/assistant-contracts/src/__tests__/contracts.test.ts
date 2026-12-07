import { describe, expect, it } from 'vitest';
import sseFixture from '../../fixtures/sse-events.json';
import {
  parseApplicationIdentity,
  parseAssistantAction,
  parseAssistantConfig,
  parseChatMessage,
  parseCitation,
  parseConversation,
  parseConversationSummary,
  parseSseEvent,
} from '../index';

describe('assistant-contracts runtime validation', () => {
  it('validates ApplicationIdentity and rejects invalid payloads', () => {
    expect(
      parseApplicationIdentity({
        appId: 'cognexa',
        appName: 'Cognexa',
        environment: 'production',
      }),
    ).toEqual({
      appId: 'cognexa',
      appName: 'Cognexa',
      environment: 'production',
    });

    expect(parseApplicationIdentity(null)).toBeNull();
    expect(parseApplicationIdentity({ appId: '', appName: 'Cognexa' })).toBeNull();
    expect(
      parseApplicationIdentity({ appId: 'app', appName: 'App', environment: 'invalid' }),
    ).toBeNull();
  });

  it('validates Citation and rejects missing fields', () => {
    expect(parseCitation({ source_id: 's1', title: 'OS Notes' })).toEqual({
      source_id: 's1',
      title: 'OS Notes',
    });
    expect(parseCitation({ source_id: 's1' })).toBeNull();
    expect(parseCitation({ source_id: '', title: 'OS Notes' })).toBeNull();
  });

  it('validates ChatMessage and rejects invalid roles or citations', () => {
    const valid = parseChatMessage({
      id: 'm1',
      role: 'ASSISTANT',
      content: 'Answer',
      citations: [{ source_id: 's1', title: 'Notes' }],
      isUncertain: false,
      isPartial: false,
    });
    expect(valid?.role).toBe('ASSISTANT');
    expect(valid?.citations).toHaveLength(1);

    expect(parseChatMessage({ id: 'm1', role: 'BOT', content: 'Hi' })).toBeNull();
    expect(
      parseChatMessage({
        id: 'm1',
        role: 'USER',
        content: 'Hi',
        citations: [{ bad: true }],
      }),
    ).toBeNull();
  });

  it('validates ConversationSummary and Conversation', () => {
    const summary = parseConversationSummary({
      id: 'c1',
      title: null,
      createdAt: '2026-12-05T00:00:00Z',
      updatedAt: '2026-12-05T00:00:00Z',
    });
    expect(summary?.id).toBe('c1');

    const conv = parseConversation({
      id: 'c1',
      title: 'Test',
      createdAt: '2026-12-05T00:00:00Z',
      updatedAt: '2026-12-05T00:00:00Z',
      messages: [{ id: 'm1', role: 'USER', content: 'Hello' }],
    });
    expect(conv?.messages).toHaveLength(1);

    expect(
      parseConversation({
        id: 'c1',
        title: 'Test',
        createdAt: '2026-12-05T00:00:00Z',
        updatedAt: '2026-12-05T00:00:00Z',
        messages: [{ id: '', role: 'USER', content: 'Bad' }],
      }),
    ).toBeNull();
  });

  it('validates generic AssistantAction and SSE events including shared fixture', () => {
    expect(parseAssistantAction({ type: 'OPEN_RESOURCE', payload: { id: '1' } })).toEqual({
      type: 'OPEN_RESOURCE',
      payload: { id: '1' },
    });
    expect(parseAssistantAction({ type: '' })).toBeNull();
    expect(parseAssistantAction({ type: 'OPEN', payload: 'not-an-object' })).toBeNull();

    expect(parseSseEvent('meta', sseFixture.meta)?.event).toBe('meta');
    expect(parseSseEvent('token', sseFixture.token)).toEqual({
      event: 'token',
      data: { text: 'Hello ' },
    });
    expect(parseSseEvent('done', sseFixture.done)?.event).toBe('done');
    expect(parseSseEvent('error', sseFixture.error)).toEqual({
      event: 'error',
      data: { message: 'Unable to complete response right now.' },
    });

    expect(parseSseEvent('meta', { is_uncertain: 'yes' })).toBeNull();
    expect(parseSseEvent('token', { text: 123 })).toBeNull();
    expect(parseSseEvent('error', { message: '' })).toBeNull();
    expect(parseSseEvent('unknown', {})).toBeNull();
  });

  it('validates AssistantConfig and rejects invalid auth/branding', () => {
    const config = parseAssistantConfig({
      app: { appId: 'cognexa', appName: 'Cognexa' },
      apiBaseUrl: 'http://localhost:3000',
      branding: {
        name: 'Ask Cognexa',
        fabLabel: '✦ Ask Cognexa',
        samplePrompts: ['Explain Round Robin'],
      },
      auth: { mode: 'bearer' },
    });
    expect(config?.branding.name).toBe('Ask Cognexa');

    expect(
      parseAssistantConfig({
        app: { appId: 'cognexa', appName: 'Cognexa' },
        apiBaseUrl: '',
        branding: { name: 'Ask' },
        auth: { mode: 'bearer' },
      }),
    ).toBeNull();

    expect(
      parseAssistantConfig({
        app: { appId: 'cognexa', appName: 'Cognexa' },
        apiBaseUrl: 'http://localhost:3000',
        branding: { name: 'Ask' },
        auth: { mode: 'oauth-magic' },
      }),
    ).toBeNull();
  });
});
