import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { PlannerService } from './planner.service';

describe('PlannerService', () => {
  it('rejects examDate less than 7 days away with 400', async () => {
    const service = new PlannerService({} as any);
    const soon = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
    await expect(service.preview('u1', { examDate: soon, availability: { '1': 60 } })).rejects.toThrow(
      BadRequestException,
    );
  });

  it('throws NotFoundException when updating another user item', async () => {
    const service = new PlannerService({
      studyPlanItem: { findFirst: vi.fn().mockResolvedValue(null) },
    } as any);
    await expect(service.updateItemStatus('u1', 'other-item', 'DONE')).rejects.toThrow(NotFoundException);
  });

  it('rejects refreshApply with stale diffHash (409)', async () => {
    const service = new PlannerService({} as any);
    vi.spyOn(service, 'refreshPreview').mockResolvedValue({
      added: [],
      moved: [],
      removed: [],
      diffHash: 'current-hash',
      feasibility: { ok: true, requiredMinutes: 0, availableMinutes: 0, shortfallMinutes: 0, suggestions: [], deferredTopics: [] },
      newItems: [],
    });

    await expect(service.refreshApply('u1', 'stale-hash')).rejects.toThrow(ConflictException);
  });
});
