import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { InsightsService } from './insights.service';
import { MilestoneService } from './milestone.service';

describe('InsightsService & MilestoneService', () => {
  it('rejects future weeks with 400', async () => {
    const service = new InsightsService({
      userPreference: { findUnique: vi.fn().mockResolvedValue(null) },
    } as any);
    await expect(service.getWeekly('u1', '2099-01-04')).rejects.toThrow(BadRequestException);
  });

  it('never throws from MilestoneService.evaluate even if DB fails', async () => {
    const service = new MilestoneService({
      studentTopicProgress: { count: vi.fn().mockRejectedValue(new Error('DB down')) },
    } as any);
    const res = await service.evaluate('u1', 'topic');
    expect(res).toEqual([]);
  });
});
