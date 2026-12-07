import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MILESTONE_DEFINITIONS } from './milestones.config';
import { buildWeeklySummary, getMondayStr } from './weeklySummary';

@Injectable()
export class InsightsService {
  constructor(private readonly prisma: PrismaService) {}

  async getWeekly(userId: string, weekStartParam?: string) {
    const pref = await this.prisma.userPreference.findUnique({ where: { userId } });
    const tz = pref?.timezone ?? 'UTC';
    const currentMonday = getMondayStr(new Date(), tz);
    const weekStart = weekStartParam ? weekStartParam.slice(0, 10) : currentMonday;

    if (weekStart > currentMonday) {
      throw new BadRequestException('Cannot request insights for a future week.');
    }

    const isCompletedWeek = weekStart < currentMonday;
    if (isCompletedWeek) {
      const cached = await this.prisma.weeklySummary.findUnique({
        where: { userId_weekStart: { userId, weekStart: new Date(`${weekStart}T00:00:00.000Z`) } },
      });
      if (cached) return cached.data;
    }

    const [sessions, completedTopics, answers, reviews, mocks, mistakeNotes] = await Promise.all([
      this.prisma.learningSession.findMany({ where: { userId }, select: { startedAt: true, endedAt: true } }),
      this.prisma.studentTopicProgress.findMany({ where: { userId, isCompleted: true }, select: { lastStudied: true } }),
      this.prisma.quizAttemptAnswer.findMany({
        where: { attempt: { userId } },
        select: {
          isCorrect: true,
          attempt: { select: { startedAt: true } },
          question: { select: { topic: { select: { unit: { select: { subject: { select: { id: true, name: true } } } } } } } },
        },
      }),
      this.prisma.reviewLog.findMany({ where: { reviewItem: { userId } }, select: { reviewedAt: true, rating: true } }),
      this.prisma.quizAttempt.findMany({
        where: { userId, status: { in: ['SUBMITTED', 'EXPIRED'] }, quiz: { kind: 'MOCK_TEST' } },
        select: { submittedAt: true, startedAt: true },
      }),
      this.prisma.mistakeNote.findMany({ where: { userId }, select: { reason: true } }),
    ]);

    const summary = buildWeeklySummary(
      {
        sessions,
        completedTopics,
        answers: answers.map((a) => ({
          answeredAt: a.attempt.startedAt,
          isCorrect: a.isCorrect,
          subjectId: a.question.topic.unit.subject.id,
          subjectName: a.question.topic.unit.subject.name,
        })),
        reviews,
        mocks: mocks.map((m) => ({ submittedAt: m.submittedAt ?? m.startedAt })),
        mistakeNotes,
      },
      weekStart,
      tz,
    );

    if (isCompletedWeek) {
      await this.prisma.weeklySummary.upsert({
        where: { userId_weekStart: { userId, weekStart: new Date(`${weekStart}T00:00:00.000Z`) } },
        update: { data: summary as any },
        create: { userId, weekStart: new Date(`${weekStart}T00:00:00.000Z`), data: summary as any },
      });
    }

    return summary;
  }

  async getTrend(userId: string, weeks = 8) {
    const count = Math.min(26, Math.max(1, weeks));
    const currentMonday = getMondayStr(new Date(), 'UTC');
    const points: Array<{ weekStart: string; accuracyPct: number; minutesStudied: number; questionsAttempted: number }> = [];

    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(`${currentMonday}T00:00:00.000Z`);
      d.setUTCDate(d.getUTCDate() - i * 7);
      const ws = d.toISOString().slice(0, 10);
      const summary: any = await this.getWeekly(userId, ws);
      points.push({
        weekStart: ws,
        accuracyPct: summary.thisWeek.accuracyPct,
        minutesStudied: summary.thisWeek.minutesStudied,
        questionsAttempted: summary.thisWeek.questionsAttempted,
      });
    }
    return points;
  }

  async getMilestones(userId: string) {
    const earned = await this.prisma.userMilestone.findMany({
      where: { userId },
      include: { milestone: true },
    });
    const earnedByCode = new Map(earned.map((e) => [e.milestone.code, e]));

    return MILESTONE_DEFINITIONS.map((def) => {
      const hit = earnedByCode.get(def.code);
      return {
        id: hit?.id ?? def.code,
        code: def.code,
        title: def.title,
        description: def.description,
        icon: def.icon,
        earned: Boolean(hit),
        earnedAt: hit?.earnedAt ?? null,
        seenAt: hit?.seenAt ?? null,
        evidence: hit?.evidence ?? null,
      };
    });
  }

  async markSeen(userId: string, id: string) {
    const existing = await this.prisma.userMilestone.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundException('Milestone not found');
    return this.prisma.userMilestone.update({
      where: { id },
      data: { seenAt: new Date() },
    });
  }

  updatePreferences(userId: string, body: { showMilestones?: boolean; weeklySummaryEnabled?: boolean }) {
    return this.prisma.userPreference.upsert({
      where: { userId },
      update: {
        ...(body.showMilestones !== undefined ? { showMilestones: body.showMilestones } : {}),
        ...(body.weeklySummaryEnabled !== undefined ? { weeklySummaryEnabled: body.weeklySummaryEnabled } : {}),
      },
      create: {
        userId,
        showMilestones: body.showMilestones ?? true,
        weeklySummaryEnabled: body.weeklySummaryEnabled ?? true,
      },
    });
  }
}
