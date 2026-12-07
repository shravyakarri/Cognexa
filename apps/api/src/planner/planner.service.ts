import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PlanItemStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { computePlanDiff, generatePlan } from './planEngine';

export interface CreatePlanInput {
  examDate: string;
  availability: Record<string, number>;
  blockedDates?: string[];
  options?: Record<string, unknown>;
}

@Injectable()
export class PlannerService {
  constructor(private readonly prisma: PrismaService) {}

  private validateInput(input: CreatePlanInput) {
    const exam = new Date(input.examDate);
    if (Number.isNaN(exam.getTime())) {
      throw new BadRequestException('Please provide a valid exam date.');
    }
    const minDate = new Date(Date.now() + 7 * 86_400_000);
    if (exam.getTime() < minDate.getTime()) {
      throw new BadRequestException('Exam date must be at least 7 days from today so we can build a helpful plan.');
    }
    if ((input.blockedDates?.length ?? 0) > 60) {
      throw new BadRequestException('You can block at most 60 dates.');
    }
    for (const mins of Object.values(input.availability ?? {})) {
      if (typeof mins !== 'number' || mins < 0 || mins > 720) {
        throw new BadRequestException('Daily availability must be between 0 and 720 minutes.');
      }
    }
  }

  private async buildEngineInput(userId: string, input: CreatePlanInput) {
    const [topics, prerequisites, progress, dueReviewCount, mocks] = await Promise.all([
      this.prisma.topic.findMany({
        orderBy: { orderIndex: 'asc' },
        include: { unit: { select: { subjectId: true } } },
      }),
      this.prisma.topicPrerequisite.findMany(),
      this.prisma.studentTopicProgress.findMany({ where: { userId, isCompleted: true }, select: { topicId: true } }),
      this.prisma.reviewItem.count({ where: { userId, suspended: false, dueAt: { lte: new Date() } } }),
      this.prisma.quiz.findMany({
        where: { kind: 'MOCK_TEST' },
        select: { id: true, title: true, durationMinutes: true },
        take: 3,
      }),
    ]);

    return {
      topics: topics.map((t) => ({
        id: t.id,
        name: t.name,
        subjectId: t.unit.subjectId,
        estimatedMinutes: t.estimatedMinutes,
        examWeightage: t.examWeightage,
        orderIndex: t.orderIndex,
      })),
      prerequisites,
      completedTopicIds: progress.map((p) => p.topicId),
      dueReviewCount,
      mockQuizzes: mocks.map((m) => ({
        id: m.id,
        title: m.title,
        durationMinutes: m.durationMinutes ?? 180,
      })),
      today: new Date().toISOString().slice(0, 10),
      examDate: input.examDate.slice(0, 10),
      availability: input.availability,
      blockedDates: input.blockedDates ?? [],
    };
  }

  async preview(userId: string, input: CreatePlanInput) {
    this.validateInput(input);
    const engineInput = await this.buildEngineInput(userId, input);
    return generatePlan(engineInput);
  }

  async createPlan(userId: string, input: CreatePlanInput) {
    this.validateInput(input);
    const engineInput = await this.buildEngineInput(userId, input);
    const generated = generatePlan(engineInput);

    await this.prisma.studyPlan.updateMany({
      where: { userId, status: 'ACTIVE' },
      data: { status: 'ARCHIVED' },
    });

    const plan = await this.prisma.studyPlan.create({
      data: {
        userId,
        examDate: new Date(input.examDate),
        status: 'ACTIVE',
        availability: input.availability,
        blockedDates: input.blockedDates ?? [],
        options: (input.options ?? {}) as any,
        items: {
          create: generated.items.map((it) => ({
            date: new Date(`${it.date}T00:00:00.000Z`),
            type: it.type,
            topicId: it.topicId ?? null,
            quizId: it.quizId ?? null,
            title: it.title,
            plannedMinutes: it.plannedMinutes,
            orderIndex: it.orderIndex,
          })),
        },
      },
      include: { items: { orderBy: [{ date: 'asc' }, { orderIndex: 'asc' }] } },
    });

    return { plan, summary: generated.summary, feasibility: generated.feasibility };
  }

  async getActivePlan(userId: string) {
    const plan = await this.prisma.studyPlan.findFirst({
      where: { userId, status: 'ACTIVE' },
      include: { items: { orderBy: [{ date: 'asc' }, { orderIndex: 'asc' }] } },
    });
    if (!plan) return null;

    const doneCount = plan.items.filter((i) => i.status === 'DONE').length;
    return {
      ...plan,
      progress: {
        doneCount,
        totalCount: plan.items.length,
        pct: plan.items.length > 0 ? Math.round((doneCount / plan.items.length) * 100) : 0,
      },
    };
  }

  async getToday(userId: string) {
    const plan = await this.prisma.studyPlan.findFirst({
      where: { userId, status: 'ACTIVE' },
      include: { items: { orderBy: [{ date: 'asc' }, { orderIndex: 'asc' }] } },
    });
    if (!plan) return { hasPlan: false, items: [] };

    const todayStr = new Date().toISOString().slice(0, 10);
    const items = plan.items.filter((i) => i.date.toISOString().slice(0, 10) === todayStr);
    const pastUnfinished = plan.items.filter(
      (i) => i.date.toISOString().slice(0, 10) < todayStr && i.status === 'PLANNED',
    ).length;

    return {
      hasPlan: true,
      planId: plan.id,
      items,
      hasPastUnfinished: pastUnfinished > 0,
    };
  }

  async updateItemStatus(userId: string, itemId: string, status: PlanItemStatus) {
    const item = await this.prisma.studyPlanItem.findFirst({
      where: { id: itemId, plan: { userId } },
    });
    if (!item) throw new NotFoundException('Plan item not found');

    return this.prisma.studyPlanItem.update({
      where: { id: itemId },
      data: {
        status,
        completedAt: status === 'DONE' ? new Date() : null,
      },
    });
  }

  async refreshPreview(userId: string) {
    const plan = await this.prisma.studyPlan.findFirst({
      where: { userId, status: 'ACTIVE' },
      include: { items: true },
    });
    if (!plan) throw new NotFoundException('No active study plan found');

    const todayStr = new Date().toISOString().slice(0, 10);
    const engineInput = await this.buildEngineInput(userId, {
      examDate: plan.examDate.toISOString().slice(0, 10),
      availability: plan.availability as Record<string, number>,
      blockedDates: (plan.blockedDates as string[]) ?? [],
    });

    const generated = generatePlan(engineInput);
    const oldFuture = plan.items
      .filter((i) => i.date.toISOString().slice(0, 10) >= todayStr && i.status !== 'DONE')
      .map((i) => ({ date: i.date.toISOString().slice(0, 10), type: i.type, title: i.title }));

    const diff = computePlanDiff(oldFuture, generated.items);
    return { ...diff, feasibility: generated.feasibility, newItems: generated.items };
  }

  async refreshApply(userId: string, diffHash: string) {
    const preview = await this.refreshPreview(userId);
    if (preview.diffHash !== diffHash) {
      throw new ConflictException('Your plan changed since this preview. Please refresh the preview.');
    }

    const plan = await this.prisma.studyPlan.findFirstOrThrow({
      where: { userId, status: 'ACTIVE' },
    });
    const todayDate = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);

    await this.prisma.studyPlanItem.deleteMany({
      where: { planId: plan.id, status: { not: 'DONE' }, date: { gte: todayDate } },
    });

    await this.prisma.studyPlanItem.createMany({
      data: preview.newItems.map((it) => ({
        planId: plan.id,
        date: new Date(`${it.date}T00:00:00.000Z`),
        type: it.type,
        topicId: it.topicId ?? null,
        quizId: it.quizId ?? null,
        title: it.title,
        plannedMinutes: it.plannedMinutes,
        orderIndex: it.orderIndex,
      })),
    });

    return this.prisma.studyPlan.update({
      where: { id: plan.id },
      data: { lastRefreshedAt: new Date() },
      include: { items: { orderBy: [{ date: 'asc' }, { orderIndex: 'asc' }] } },
    });
  }

  archiveActivePlan(userId: string) {
    return this.prisma.studyPlan.updateMany({
      where: { userId, status: 'ACTIVE' },
      data: { status: 'ARCHIVED' },
    });
  }

  async autoCompleteTopic(userId: string, topicId: string) {
    const plan = await this.prisma.studyPlan.findFirst({ where: { userId, status: 'ACTIVE' } });
    if (!plan) return;
    await this.prisma.studyPlanItem.updateMany({
      where: { planId: plan.id, type: 'LEARN', topicId, status: 'PLANNED' },
      data: { status: 'DONE', completedAt: new Date(), autoCompleted: true },
    });
  }
}
