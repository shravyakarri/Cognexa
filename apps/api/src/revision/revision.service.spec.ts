import { ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { RevisionService } from './revision.service';

describe('RevisionService', () => {
  it('rejects rating before answering with 409', async () => {
    const prisma = {
      reviewItem: { findFirst: vi.fn().mockResolvedValue({ id: 'item-1', userId: 'u1' }) },
    } as any;
    const service = new RevisionService(prisma);

    await expect(service.rateItem('u1', 'item-1', 'GOOD')).rejects.toThrow(ConflictException);
  });

  it('throws NotFoundException when accessing another user item', async () => {
    const prisma = {
      reviewItem: { findFirst: vi.fn().mockResolvedValue(null) },
    } as any;
    const service = new RevisionService(prisma);

    await expect(service.suspendItem('u1', 'other-item')).rejects.toThrow(NotFoundException);
  });

  it('enqueues items idempotently via upsert', async () => {
    const upsert = vi.fn().mockResolvedValue({ id: 'r1' });
    const prisma = { reviewItem: { upsert } } as any;
    const service = new RevisionService(prisma);

    await service.enqueueItem('u1', 'q1', 't1', 'WRONG_ANSWER');
    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId_questionId: { userId: 'u1', questionId: 'q1' } },
      }),
    );
  });
});
