import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { AssistantService } from '../modules/assistant/services/assistant.service';
import { TutorController } from './tutor.controller';

describe('TutorController', () => {
  it('rejects empty query on POST /tutor/ask', () => {
    const assistantMock = { ask: vi.fn() } as unknown as AssistantService;
    const controller = new TutorController(assistantMock);

    expect(() =>
      controller.ask(
        { user: { sub: 'u1', email: 'u1@example.com', role: 'STUDENT' } },
        { query: '   ' },
      ),
    ).toThrow(BadRequestException);
  });

  it('delegates POST /tutor/ask to AssistantService with server userId', async () => {
    const ask = vi.fn().mockResolvedValue({
      conversationId: 'c1',
      answer: 'Paging divides memory',
      citations: [],
      is_uncertain: false,
    });
    const controller = new TutorController({ ask } as unknown as AssistantService);

    const res = await controller.ask(
      { user: { sub: 'u1', email: 'u1@example.com', role: 'STUDENT' } },
      { query: '  Explain paging  ', conversationId: 'c1' },
    );

    expect(ask).toHaveBeenCalledWith('u1', 'Explain paging', 'c1', expect.any(String));
    expect(res.conversationId).toBe('c1');
  });

  it('delegates POST /tutor/ask/stream to AssistantService.proxyStream', async () => {
    const proxyStream = vi.fn().mockResolvedValue(undefined);
    const controller = new TutorController({ proxyStream } as unknown as AssistantService);
    const req = {
      user: { sub: 'u1', email: 'u1@example.com', role: 'STUDENT' as const },
      on: vi.fn(),
    };
    const res = {
      setHeader: vi.fn(),
      write: vi.fn(),
      end: vi.fn(),
    };

    await controller.askStream(req, res, {
      query: 'Explain deadlocks',
      mode: 'hint',
      hintLevel: 1,
    });

    expect(proxyStream).toHaveBeenCalledWith(
      req,
      res,
      'u1',
      expect.objectContaining({
        query: 'Explain deadlocks',
        mode: 'hint',
        hintLevel: 1,
      }),
      expect.any(String),
    );
  });
});
