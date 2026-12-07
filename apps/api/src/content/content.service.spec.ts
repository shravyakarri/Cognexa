import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { ContentService } from './content.service';

describe('ContentService (Explainers)', () => {
  it('filters explainers by PUBLISHED status for a concept', async () => {
    const findMany = vi.fn().mockResolvedValue([{ id: 'e1', slug: 'rr', status: 'PUBLISHED' }]);
    const service = new ContentService({ explainer: { findMany } } as any);

    const res = await service.listPublishedExplainersByConcept('c1');
    expect(res).toHaveLength(1);
    expect(findMany).toHaveBeenCalledWith({
      where: { conceptId: 'c1', status: 'PUBLISHED' },
      orderBy: { orderIndex: 'asc' },
    });
  });

  it('throws NotFoundException when explainer slug is draft or missing', async () => {
    const findFirst = vi.fn().mockResolvedValue(null);
    const service = new ContentService({ explainer: { findFirst } } as any);

    await expect(service.getPublishedExplainerBySlug('draft-slug')).rejects.toThrow(NotFoundException);
  });

  it('includes published explainers in getTopicLesson', async () => {
    const findUniqueOrThrow = vi.fn().mockResolvedValue({
      id: 't1',
      concepts: [{ id: 'c1', explainers: [{ id: 'e1', slug: 'rr', title: 'RR', kind: 'cpu-scheduling' }] }],
    });
    const service = new ContentService({ topic: { findUniqueOrThrow } } as any);

    const lesson = await service.getTopicLesson('t1');
    expect(lesson.concepts[0].explainers).toHaveLength(1);
    expect(findUniqueOrThrow).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.objectContaining({
          concepts: expect.objectContaining({
            include: expect.objectContaining({
              explainers: {
                where: { status: 'PUBLISHED' },
                orderBy: { orderIndex: 'asc' },
                select: { id: true, slug: true, title: true, kind: true },
              },
            }),
          }),
        }),
      }),
    );
  });
});
