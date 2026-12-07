import { ForbiddenException, ServiceUnavailableException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { PrismaConversationStore } from '../modules/assistant/adapters/prisma-conversation.store';
import { AssistantService } from '../modules/assistant/services/assistant.service';
import { PrismaService } from '../prisma/prisma.service';
import { CognexaActionValidator } from './cognexa-action.validator';
import { CognexaContextResolver } from './cognexa-context.resolver';
import { TutorService } from './tutor.service';

function createTutorService(prismaMock: unknown): TutorService {
  const prisma = prismaMock as PrismaService;
  const assistant = new AssistantService(
    new PrismaConversationStore(prisma),
    new CognexaActionValidator(),
    new CognexaContextResolver(prisma),
  );
  return new TutorService(assistant);
}

describe('TutorService', () => {
  it('throws ServiceUnavailableException when AI service is unreachable', async () => {
    const service = createTutorService({
      conversation: { create: vi.fn().mockResolvedValue({ id: 'conv-1' }) },
      message: { create: vi.fn().mockResolvedValue({ id: 'msg-1' }) },
    });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('ECONNREFUSED')));

    await expect(service.ask('user-1', 'Explain paging')).rejects.toThrow(
      ServiceUnavailableException,
    );
    vi.unstubAllGlobals();
  });

  it('enforces ownership on conversationId in prepareStream', async () => {
    const service = createTutorService({
      conversation: {
        findUnique: vi.fn().mockResolvedValue({ id: 'c1', userId: 'other-user' }),
      },
    });

    await expect(
      service.prepareStream('user-1', { query: 'Help', conversationId: 'c1', mode: 'explain' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('saves partial assistant message when isPartial is true', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'm1', isPartial: true });
    const service = createTutorService({ message: { create } });

    await service.saveAssistantMessage('c1', 'Partial text', [], false, true);
    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        conversationId: 'c1',
        content: 'Partial text',
        isPartial: true,
      }),
    });
  });
});
