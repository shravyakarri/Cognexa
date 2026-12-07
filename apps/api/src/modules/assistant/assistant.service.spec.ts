import { ForbiddenException, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { AssistantService } from './services/assistant.service';
import { PrismaConversationStore } from './adapters/prisma-conversation.store';
import { CognexaActionValidator } from '../../tutor/cognexa-action.validator';
import { CognexaContextResolver } from '../../tutor/cognexa-context.resolver';
import { PrismaService } from '../../prisma/prisma.service';

describe('AssistantService & Cognexa Adapters', () => {
  it('enforces conversation ownership and denies cross-user access', async () => {
    const prismaMock = {
      conversation: {
        findUnique: vi.fn().mockResolvedValue({ userId: 'other-user' }),
      },
    } as unknown as PrismaService;

    const store = new PrismaConversationStore(prismaMock);
    const service = new AssistantService(
      store,
      new CognexaActionValidator(),
      new CognexaContextResolver(prismaMock),
    );

    await expect(
      service.prepareStream('user-1', { query: 'hello', conversationId: 'conv-1' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('throws NotFoundException when conversation does not exist', async () => {
    const prismaMock = {
      conversation: {
        findUnique: vi.fn().mockResolvedValue(null),
      },
    } as unknown as PrismaService;

    const store = new PrismaConversationStore(prismaMock);
    await expect(store.verifyOwnership('missing', 'user-1')).rejects.toThrow(NotFoundException);
  });

  it('throws ServiceUnavailableException when AI service fails', async () => {
    const prismaMock = {
      conversation: {
        create: vi.fn().mockResolvedValue({ id: 'conv-1' }),
      },
      message: {
        create: vi.fn().mockResolvedValue({ id: 'msg-1' }),
      },
    } as unknown as PrismaService;

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('ECONNREFUSED')));

    const store = new PrismaConversationStore(prismaMock);
    const service = new AssistantService(
      store,
      new CognexaActionValidator(),
      new CognexaContextResolver(prismaMock),
    );

    await expect(service.ask('user-1', 'Explain paging')).rejects.toThrow(
      ServiceUnavailableException,
    );
    vi.unstubAllGlobals();
  });

  it('saves partial assistant message when isPartial is true and skips empty content', async () => {
    const createMock = vi.fn().mockResolvedValue({ id: 'msg-1' });
    const prismaMock = {
      message: { create: createMock },
    } as unknown as PrismaService;

    const store = new PrismaConversationStore(prismaMock);
    const service = new AssistantService(
      store,
      new CognexaActionValidator(),
      new CognexaContextResolver(prismaMock),
    );

    await service.saveAssistantMessage('conv-1', '   ', [], false, true);
    expect(createMock).not.toHaveBeenCalled();

    await service.saveAssistantMessage('conv-1', 'Partial text', [], true, true);
    expect(createMock).toHaveBeenCalledWith({
      data: expect.objectContaining({
        conversationId: 'conv-1',
        content: 'Partial text',
        isPartial: true,
        isUncertain: true,
      }),
    });
  });

  it('resolves correctAnswer in hint mode via CognexaContextResolver', async () => {
    const prismaMock = {
      question: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'q1',
          type: 'MCQ',
          natMin: null,
          options: [
            { label: 'A', isCorrect: false },
            { label: 'B', isCorrect: true },
          ],
        }),
      },
    } as unknown as PrismaService;

    const resolver = new CognexaContextResolver(prismaMock);
    const ctx = await resolver.resolveContext({
      mode: 'hint',
      questionContext: { questionId: 'q1', stem: 'What is 1+1?', studentAnswer: 'A' },
    });

    expect(ctx).toEqual({
      stem: 'What is 1+1?',
      student_answer: 'A',
      correct_answer: 'B',
    });
  });

  it('sanitizes valid Cognexa actions and rejects invalid ones', () => {
    const validator = new CognexaActionValidator();
    expect(validator.sanitize({ type: 'OPEN_PYQ', subjectCode: ' OS ' })).toEqual({
      type: 'OPEN_PYQ',
      subjectCode: 'OS',
    });
    expect(validator.sanitize({ type: 'ADMIN_DELETE' })).toBeNull();
  });
});
