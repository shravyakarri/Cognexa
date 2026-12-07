import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MILESTONE_DEFINITIONS } from './milestones.config';

export type MilestoneTrigger = 'topic' | 'mock' | 'revision' | 'tutor' | 'planner';

@Injectable()
export class MilestoneService {
  constructor(private readonly prisma: PrismaService) {}

  private async grant(userId: string, code: string, subjectId: string | null = null, evidence?: Record<string, unknown>) {
    const def = MILESTONE_DEFINITIONS.find((m) => m.code === code);
    if (!def) return null;

    const milestone = await this.prisma.milestone.upsert({
      where: { code },
      update: {},
      create: { code: def.code, title: def.title, description: def.description },
    });

    const existing = await this.prisma.userMilestone.findFirst({
      where: { userId, milestoneId: milestone.id, subjectId },
    });
    if (existing) return null;

    const created = await this.prisma.userMilestone.create({
      data: { userId, milestoneId: milestone.id, subjectId, evidence: (evidence ?? {}) as any },
      include: { milestone: true },
    });
    return created;
  }

  async evaluate(userId: string, trigger: MilestoneTrigger) {
    try {
      const newlyEarned: Array<{ id: string; code: string; title: string; description: string }> = [];

      if (trigger === 'topic') {
        const completedCount = await this.prisma.studentTopicProgress.count({
          where: { userId, isCompleted: true },
        });
        if (completedCount >= 1) {
          const m = await this.grant(userId, 'FIRST_TOPIC', null, { completedTopics: completedCount });
          if (m) newlyEarned.push({ id: m.id, code: m.milestone.code, title: m.milestone.title, description: m.milestone.description });
        }
      }

      if (trigger === 'mock') {
        const mocks = await this.prisma.quizAttempt.findMany({
          where: { userId, status: { in: ['SUBMITTED', 'EXPIRED'] }, quiz: { kind: 'MOCK_TEST' } },
          orderBy: { submittedAt: 'asc' },
          select: { score: true },
        });
        if (mocks.length >= 1) {
          const m1 = await this.grant(userId, 'FIRST_MOCK', null, { count: mocks.length });
          if (m1) newlyEarned.push({ id: m1.id, code: m1.milestone.code, title: m1.milestone.title, description: m1.milestone.description });
        }
        if (mocks.length >= 2) {
          const prev = mocks[mocks.length - 2].score ?? 0;
          const latest = mocks[mocks.length - 1].score ?? 0;
          if (latest - prev >= 10) {
            const m2 = await this.grant(userId, 'MOCK_IMPROVED', null, { previous: prev, latest });
            if (m2) newlyEarned.push({ id: m2.id, code: m2.milestone.code, title: m2.milestone.title, description: m2.milestone.description });
          }
        }
      }

      if (trigger === 'revision') {
        const revCount = await this.prisma.reviewLog.count({ where: { reviewItem: { userId } } });
        if (revCount >= 30) {
          const m = await this.grant(userId, 'REVISION_30', null, { reviews: revCount });
          if (m) newlyEarned.push({ id: m.id, code: m.milestone.code, title: m.milestone.title, description: m.milestone.description });
        }
      }

      const pref = await this.prisma.userPreference.findUnique({ where: { userId } });
      if (pref && pref.showMilestones === false) {
        // Record silently, never return toasts when showMilestones is false
        return [];
      }
      return newlyEarned;
    } catch {
      // Never break the triggering request
      return [];
    }
  }
}
