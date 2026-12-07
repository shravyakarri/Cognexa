import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { MistakeReason, ReviewRating, ReviewSource } from '@prisma/client';
import { gradeAnswer } from '../learning/grading';
import { PrismaService } from '../prisma/prisma.service';
import { getEndOfTodayUtc, getStartOfDayPlusDays, schedule } from './scheduler';

@Injectable()
export class RevisionService {
  // Tracks items answered in the current day before rating (key: `${userId}:${itemId}:${YYYY-MM-DD}`)
  private readonly answeredToday = new Set<string>();

  constructor(private readonly prisma: PrismaService) {}

  private todayKey(userId: string, itemId: string, now = new Date()): string {
    return `${userId}:${itemId}:${now.toISOString().slice(0, 10)}`;
  }

  async enqueueItem(
    userId: string,
    questionId: string,
    topicId: string,
    source: ReviewSource,
    now = new Date(),
  ) {
    const dueAt = getStartOfDayPlusDays(now, 1, 'UTC');
    return this.prisma.reviewItem.upsert({
      where: { userId_questionId: { userId, questionId } },
      update: {},
      create: {
        userId,
        questionId,
        topicId,
        source,
        dueAt,
      },
    });
  }

  async getToday(userId: string, extraLimit?: number) {
    const pref = await this.prisma.userPreference.findUnique({ where: { userId } });
    const limit = extraLimit ?? pref?.dailyReviewLimit ?? 10;
    const timezone = pref?.timezone ?? 'UTC';
    const now = new Date();
    const endOfToday = getEndOfTodayUtc(now, timezone);
    const startOfToday = new Date(endOfToday.getTime() - 86_400_000 + 1);

    const [dueTotal, items, completedToday, nextItem] = await Promise.all([
      this.prisma.reviewItem.count({
        where: { userId, suspended: false, dueAt: { lte: endOfToday } },
      }),
      this.prisma.reviewItem.findMany({
        where: { userId, suspended: false, dueAt: { lte: endOfToday } },
        orderBy: [{ dueAt: 'asc' }, { easeFactor: 'asc' }],
        take: limit,
        include: {
          topic: { select: { id: true, name: true } },
          question: {
            select: {
              id: true,
              stem: true,
              type: true,
              marks: true,
              options: { select: { id: true, label: true, text: true } },
            },
          },
        },
      }),
      this.prisma.reviewLog.count({
        where: {
          reviewItem: { userId },
          reviewedAt: { gte: startOfToday },
        },
      }),
      this.prisma.reviewItem.findFirst({
        where: { userId, suspended: false, dueAt: { gt: endOfToday } },
        orderBy: { dueAt: 'asc' },
        select: { dueAt: true },
      }),
    ]);

    return {
      dueTotal,
      shownToday: items.length,
      completedToday,
      nextDueAt: nextItem?.dueAt ?? null,
      items,
    };
  }

  async answerItem(
    userId: string,
    itemId: string,
    body: { selectedOption?: string; selectedOptions?: string[]; numericAnswer?: number },
  ) {
    const item = await this.prisma.reviewItem.findFirst({
      where: { id: itemId, userId },
      include: { question: { include: { options: true, solution: true } } },
    });
    if (!item) throw new NotFoundException('Review item not found');

    const q = item.question;
    const graded = gradeAnswer(
      {
        type: q.type,
        marks: q.marks,
        natMin: q.natMin !== null ? Number(q.natMin) : null,
        natMax: q.natMax !== null ? Number(q.natMax) : null,
        options: q.options,
      },
      body,
    );

    this.answeredToday.add(this.todayKey(userId, itemId));

    const correctAnswer =
      q.type === 'NAT'
        ? `${q.natMin ?? ''}${q.natMax && q.natMax !== q.natMin ? ` to ${q.natMax}` : ''}`
        : q.options
            .filter((o) => o.isCorrect)
            .map((o) => o.label)
            .join(', ');

    return {
      isCorrect: graded.isCorrect,
      marksAwarded: graded.marksAwarded,
      correctAnswer,
      explanation: q.solution?.explanation ?? 'Review the concept notes for a detailed breakdown.',
    };
  }

  async rateItem(userId: string, itemId: string, rating: ReviewRating) {
    const item = await this.prisma.reviewItem.findFirst({ where: { id: itemId, userId } });
    if (!item) throw new NotFoundException('Review item not found');

    const key = this.todayKey(userId, itemId);
    if (!this.answeredToday.has(key)) {
      throw new ConflictException('Please answer the question before rating it');
    }

    const pref = await this.prisma.userPreference.findUnique({ where: { userId } });
    const now = new Date();
    const next = schedule(item, rating, now, pref?.timezone ?? 'UTC');

    const updated = await this.prisma.reviewItem.update({
      where: { id: itemId },
      data: {
        dueAt: next.dueAt,
        intervalDays: next.intervalDays,
        easeFactor: next.easeFactor,
        reps: next.reps,
        lapses: next.lapses,
        lastReviewedAt: now,
      },
    });

    await this.prisma.reviewLog.create({
      data: {
        reviewItemId: itemId,
        rating,
        intervalAfter: next.intervalDays,
      },
    });

    this.answeredToday.delete(key);
    return { dueAt: updated.dueAt, intervalDays: updated.intervalDays };
  }

  async getForecast(userId: string, days = 14) {
    const now = new Date();
    const items = await this.prisma.reviewItem.findMany({
      where: { userId, suspended: false },
      select: { dueAt: true },
    });

    const counts = new Map<string, number>();
    for (let i = 0; i < days; i++) {
      const d = new Date(now.getTime() + i * 86_400_000).toISOString().slice(0, 10);
      counts.set(d, 0);
    }

    for (const it of items) {
      const d = it.dueAt.toISOString().slice(0, 10);
      if (counts.has(d)) counts.set(d, (counts.get(d) ?? 0) + 1);
    }

    return Array.from(counts.entries()).map(([date, count]) => ({ date, count }));
  }

  async suspendItem(userId: string, itemId: string, suspended = true) {
    const item = await this.prisma.reviewItem.findFirst({ where: { id: itemId, userId } });
    if (!item) throw new NotFoundException('Review item not found');
    return this.prisma.reviewItem.update({ where: { id: itemId }, data: { suspended } });
  }

  async listMistakes(
    userId: string,
    filters: { topicId?: string; subjectId?: string; reason?: MistakeReason; page?: number },
  ) {
    const page = Math.max(1, filters.page ?? 1);
    const limit = 10;
    const where: Record<string, unknown> = { userId };
    if (filters.topicId) where.topicId = filters.topicId;
    if (filters.subjectId) where.topic = { unit: { subjectId: filters.subjectId } };

    const items = await this.prisma.reviewItem.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        topic: { select: { id: true, name: true, unit: { select: { subject: { select: { name: true } } } } } },
        question: { select: { id: true, stem: true, type: true } },
        _count: { select: { logs: true } },
      },
    });

    const notes = await this.prisma.mistakeNote.findMany({ where: { userId } });
    const noteMap = new Map(notes.map((n) => [n.questionId, n]));
    const bookmarks = await this.prisma.bookmark.findMany({ where: { userId } });
    const bookmarkSet = new Set(bookmarks.map((b) => b.questionId));

    const enriched = items
      .map((it) => {
        const mn = noteMap.get(it.questionId);
        return {
          reviewItemId: it.id,
          questionId: it.questionId,
          stem: it.question.stem,
          type: it.question.type,
          topicName: it.topic.name,
          subjectName: it.topic.unit.subject.name,
          reviewedCount: it._count.logs,
          reason: mn?.reason ?? null,
          note: mn?.note ?? '',
          bookmarked: bookmarkSet.has(it.questionId),
        };
      })
      .filter((row) => !filters.reason || row.reason === filters.reason);

    const reasonCounts: Record<string, number> = {};
    for (const n of notes) {
      if (n.reason) reasonCounts[n.reason] = (reasonCounts[n.reason] ?? 0) + 1;
    }

    return { items: enriched, reasonCounts };
  }

  upsertMistakeNote(userId: string, questionId: string, reason?: MistakeReason | null, note?: string | null) {
    return this.prisma.mistakeNote.upsert({
      where: { userId_questionId: { userId, questionId } },
      update: { reason: reason ?? null, note: note ?? null },
      create: { userId, questionId, reason: reason ?? null, note: note ?? null },
    });
  }

  async addBookmark(userId: string, questionId: string) {
    const q = await this.prisma.question.findUnique({ where: { id: questionId } });
    if (!q) throw new NotFoundException('Question not found');
    await this.enqueueItem(userId, questionId, q.topicId, 'BOOKMARK');
    return this.prisma.bookmark.upsert({
      where: { userId_questionId: { userId, questionId } },
      update: {},
      create: { userId, questionId },
    });
  }

  removeBookmark(userId: string, questionId: string) {
    return this.prisma.bookmark.deleteMany({ where: { userId, questionId } });
  }

  listBookmarks(userId: string) {
    return this.prisma.bookmark.findMany({
      where: { userId },
      include: { question: { select: { id: true, stem: true, type: true } } },
    });
  }
}
