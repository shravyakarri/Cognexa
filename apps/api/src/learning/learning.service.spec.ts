import { ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { LearningService } from './learning.service';

describe('LearningService', () => {
  it('scores a quiz attempt accurately', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'att-1', score: 50 });
    const prisma = {
      quiz: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'quiz-1',
          questions: [
            { questionId: 'q1', question: { options: [{ label: 'A', isCorrect: true }, { label: 'B', isCorrect: false }] } },
            { questionId: 'q2', question: { options: [{ label: 'A', isCorrect: false }, { label: 'B', isCorrect: true }] } },
          ],
        }),
      },
      quizAttempt: { create },
    } as any;

    const service = new LearningService(prisma);
    await service.submitQuizAttempt('u1', 'quiz-1', [
      { questionId: 'q1', selectedOption: 'A' },
      { questionId: 'q2', selectedOption: 'A' },
    ]);

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ score: 50 }),
      }),
    );
  });

  it('throws NotFoundException when conversation is missing', async () => {
    const prisma = {
      conversation: { findFirst: vi.fn().mockResolvedValue(null) },
    } as any;

    const service = new LearningService(prisma);
    await expect(service.getConversation('u1', 'missing')).rejects.toThrow(NotFoundException);
  });

  it('rejects saving an answer with 409 if attempt is expired', async () => {
    const prisma = {
      quizAttempt: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'att-1',
          userId: 'u1',
          status: 'IN_PROGRESS',
          expiresAt: new Date(Date.now() - 60_000),
          answers: [],
          quiz: { questions: [] },
        }),
        update: vi.fn().mockResolvedValue({ id: 'att-1', status: 'EXPIRED' }),
      },
    } as any;

    const service = new LearningService(prisma);
    await expect(service.saveAttemptAnswer('u1', 'att-1', 'q1', { selectedOption: 'A' })).rejects.toThrow(
      ConflictException,
    );
  });

  it('resumes an existing IN_PROGRESS mock attempt without leaking answers', async () => {
    const prisma = {
      quiz: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'quiz-1',
          title: 'Mock 1',
          durationMinutes: 30,
          totalMarks: 15,
          questions: [
            {
              section: 'Core CS',
              question: {
                id: 'q1',
                stem: 'Question?',
                type: 'MCQ',
                marks: 1,
                options: [{ id: 'o1', label: 'A', text: 'Opt A' }],
              },
            },
          ],
        }),
      },
      quizAttempt: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'att-resume',
          expiresAt: new Date(Date.now() + 600_000),
          answers: [],
        }),
      },
    } as any;

    const service = new LearningService(prisma);
    const res = await service.startMock('u1', 'quiz-1');
    expect(res.attemptId).toBe('att-resume');
    const q = res.sections[0].questions[0] as any;
    expect(q.options[0].isCorrect).toBeUndefined();
    expect(q.natMin).toBeUndefined();
    expect(q.solution).toBeUndefined();
  });
});
