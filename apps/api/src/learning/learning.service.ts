import { ConflictException, ForbiddenException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RevisionService } from '../revision/revision.service';
import { CheckPyqDto, SaveAttemptAnswerDto } from './dto/learning.dto';
import { gradeAnswer } from './grading';

@Injectable()
export class LearningService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly revisionService?: RevisionService,
  ) {}

  listConversations(userId: string) {
    return this.prisma.conversation.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      select: { id: true, title: true, createdAt: true, updatedAt: true },
    });
  }

  async getConversation(userId: string, conversationId: string) {
    const conv = await this.prisma.conversation.findFirst({
      where: { id: conversationId, userId },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    if (!conv) {
      throw new NotFoundException('Conversation not found');
    }
    return conv;
  }

  listQuizzes() {
    return this.prisma.quiz.findMany({
      where: { kind: 'TOPIC_QUIZ' },
      include: {
        topic: true,
        questions: {
          orderBy: { orderIndex: 'asc' },
          include: {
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
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async listPyqs(filters: {
    subjectId?: string;
    topicId?: string;
    year?: number;
    type?: 'MCQ' | 'MSQ' | 'NAT';
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(50, Math.max(1, filters.limit ?? 10));
    const where: Record<string, unknown> = {
      status: 'PUBLISHED',
      year: filters.year ? filters.year : { not: null },
    };
    if (filters.topicId) where.topicId = filters.topicId;
    if (filters.type) where.type = filters.type;
    if (filters.subjectId) {
      where.topic = { unit: { subjectId: filters.subjectId } };
    }

    const [items, total] = await Promise.all([
      this.prisma.question.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ year: 'desc' }, { createdAt: 'desc' }],
        select: {
          id: true,
          stem: true,
          type: true,
          marks: true,
          year: true,
          topic: { select: { id: true, name: true, unit: { select: { subject: { select: { id: true, name: true } } } } } },
          options: { select: { id: true, label: true, text: true } },
        },
      }),
      this.prisma.question.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async checkPyq(userId: string, questionId: string, dto: CheckPyqDto) {
    const q = await this.prisma.question.findFirst({
      where: { id: questionId, status: 'PUBLISHED' },
      include: { options: true, solution: true },
    });
    if (!q) {
      throw new NotFoundException('Question not found');
    }

    const graded = gradeAnswer(
      {
        type: q.type,
        marks: q.marks,
        natMin: q.natMin !== null ? Number(q.natMin) : null,
        natMax: q.natMax !== null ? Number(q.natMax) : null,
        options: q.options,
      },
      dto,
    );

    const existing = await this.prisma.studentTopicProgress.findUnique({
      where: { userId_topicId: { userId, topicId: q.topicId } },
    });
    const nextScore = graded.isCorrect
      ? Math.min(100, (existing?.masteryScore ?? 0) + 10)
      : existing?.masteryScore ?? 0;

    await this.prisma.studentTopicProgress.upsert({
      where: { userId_topicId: { userId, topicId: q.topicId } },
      update: { masteryScore: nextScore, lastStudied: new Date() },
      create: { userId, topicId: q.topicId, masteryScore: nextScore, isCompleted: false },
    });

    if (!graded.isCorrect && this.revisionService) {
      await this.revisionService.enqueueItem(userId, q.id, q.topicId, 'WRONG_ANSWER');
    }

    const correctLabels = q.options.filter((o) => o.isCorrect).map((o) => o.label);
    const correctAnswer =
      q.type === 'NAT'
        ? `${q.natMin ?? ''}${q.natMax && q.natMax !== q.natMin ? ` to ${q.natMax}` : ''}`
        : correctLabels.join(', ');

    return {
      isCorrect: graded.isCorrect,
      marksAwarded: graded.marksAwarded,
      correctAnswer,
      explanation: q.solution?.explanation ?? 'Review the concept notes for a detailed breakdown.',
    };
  }

  async listMocks() {
    const mocks = await this.prisma.quiz.findMany({
      where: { kind: 'MOCK_TEST' },
      include: { _count: { select: { questions: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return mocks.map((m) => ({
      id: m.id,
      title: m.title,
      durationMinutes: m.durationMinutes ?? 180,
      totalMarks: m.totalMarks ?? 100,
      questionCount: m._count.questions,
    }));
  }

  async startMock(userId: string, quizId: string) {
    const quiz = await this.prisma.quiz.findUnique({
      where: { id: quizId },
      include: {
        questions: {
          orderBy: { orderIndex: 'asc' },
          include: {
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
        },
      },
    });
    if (!quiz) throw new NotFoundException('Mock test not found');

    let attempt = await this.prisma.quizAttempt.findFirst({
      where: { userId, quizId, status: 'IN_PROGRESS' },
      include: { answers: true },
    });

    if (attempt && attempt.expiresAt && new Date() > attempt.expiresAt) {
      await this.submitAttempt(userId, attempt.id);
      attempt = null;
    }

    if (!attempt) {
      const durationMs = (quiz.durationMinutes ?? 180) * 60 * 1000;
      attempt = await this.prisma.quizAttempt.create({
        data: {
          quizId,
          userId,
          status: 'IN_PROGRESS',
          expiresAt: new Date(Date.now() + durationMs),
        },
        include: { answers: true },
      });
    }

    const sectionsMap = new Map<string, Array<{ id: string; stem: string; type: string; marks: number; options: Array<{ id: string; label: string; text: string }> }>>();
    for (const qq of quiz.questions) {
      const sec = qq.section ?? 'Core';
      if (!sectionsMap.has(sec)) sectionsMap.set(sec, []);
      sectionsMap.get(sec)!.push(qq.question);
    }

    return {
      attemptId: attempt.id,
      quizTitle: quiz.title,
      durationMinutes: quiz.durationMinutes ?? 180,
      totalMarks: quiz.totalMarks ?? 100,
      expiresAt: attempt.expiresAt,
      sections: Array.from(sectionsMap.entries()).map(([name, questions]) => ({ name, questions })),
      savedAnswers: attempt.answers.map((a) => ({
        questionId: a.questionId,
        selectedOption: a.selectedOption,
        selectedOptions: (a.selectedOptions as string[] | null) ?? [],
        numericAnswer: a.numericAnswer !== null ? Number(a.numericAnswer) : null,
        markedForReview: a.markedForReview,
        timeSpentSeconds: a.timeSpentSeconds,
      })),
    };
  }

  async saveAttemptAnswer(userId: string, attemptId: string, questionId: string, dto: SaveAttemptAnswerDto) {
    const attempt = await this.prisma.quizAttempt.findUnique({ where: { id: attemptId } });
    if (!attempt) throw new NotFoundException('Attempt not found');
    if (attempt.userId !== userId) throw new ForbiddenException('Access denied');
    if (attempt.status !== 'IN_PROGRESS') {
      throw new ConflictException('Attempt is already submitted');
    }
    if (attempt.expiresAt && new Date() > attempt.expiresAt) {
      await this.submitAttempt(userId, attemptId);
      throw new ConflictException('Attempt has expired and was auto-submitted');
    }

    const existing = await this.prisma.quizAttemptAnswer.findFirst({
      where: { attemptId, questionId },
    });

    const data = {
      selectedOption: dto.selectedOption ?? null,
      selectedOptions: dto.selectedOptions ?? undefined,
      numericAnswer: dto.numericAnswer ?? null,
      markedForReview: dto.markedForReview ?? false,
      timeSpentSeconds: dto.timeSpentSeconds ?? 0,
    };

    if (existing) {
      return this.prisma.quizAttemptAnswer.update({ where: { id: existing.id }, data });
    }
    return this.prisma.quizAttemptAnswer.create({
      data: { attemptId, questionId, ...data },
    });
  }

  async submitAttempt(userId: string, attemptId: string) {
    const attempt = await this.prisma.quizAttempt.findUnique({
      where: { id: attemptId },
      include: {
        answers: true,
        quiz: {
          include: {
            questions: {
              include: {
                question: { include: { options: true, topic: true } },
              },
            },
          },
        },
      },
    });
    if (!attempt) throw new NotFoundException('Attempt not found');
    if (attempt.userId !== userId) throw new ForbiddenException('Access denied');
    if (attempt.status !== 'IN_PROGRESS') {
      return attempt;
    }

    const answerByQ = new Map(attempt.answers.map((a) => [a.questionId, a]));
    let totalAwarded = 0;
    let totalPossible = 0;
    const topicStats = new Map<string, { name: string; attempted: number; correct: number }>();

    for (const qq of attempt.quiz.questions) {
      const q = qq.question;
      totalPossible += q.marks;
      const ans = answerByQ.get(q.id);
      const graded = gradeAnswer(
        {
          type: q.type,
          marks: q.marks,
          natMin: q.natMin !== null ? Number(q.natMin) : null,
          natMax: q.natMax !== null ? Number(q.natMax) : null,
          options: q.options,
        },
        {
          selectedOption: ans?.selectedOption,
          selectedOptions: (ans?.selectedOptions as string[] | null) ?? undefined,
          numericAnswer: ans?.numericAnswer !== null && ans?.numericAnswer !== undefined ? Number(ans.numericAnswer) : null,
        },
      );
      totalAwarded += graded.marksAwarded;

      if (graded.attempted) {
        const cur = topicStats.get(q.topicId) ?? { name: q.topic.name, attempted: 0, correct: 0 };
        cur.attempted += 1;
        if (graded.isCorrect) cur.correct += 1;
        topicStats.set(q.topicId, cur);
      }

      if (ans) {
        await this.prisma.quizAttemptAnswer.update({
          where: { id: ans.id },
          data: { isCorrect: graded.isCorrect, marksAwarded: graded.marksAwarded },
        });
      } else {
        await this.prisma.quizAttemptAnswer.create({
          data: {
            attemptId,
            questionId: q.id,
            isCorrect: false,
            marksAwarded: 0,
          },
        });
      }

      if (this.revisionService && graded.attempted) {
        if (!graded.isCorrect) {
          await this.revisionService.enqueueItem(userId, q.id, q.topicId, 'WRONG_ANSWER');
        } else if (ans?.markedForReview) {
          await this.revisionService.enqueueItem(userId, q.id, q.topicId, 'UNSURE');
        }
      }
    }

    const isExpired = Boolean(attempt.expiresAt && new Date() > attempt.expiresAt);
    const pct = totalPossible > 0 ? Math.max(0, Math.round((totalAwarded / totalPossible) * 100)) : 0;

    const updated = await this.prisma.quizAttempt.update({
      where: { id: attemptId },
      data: {
        status: isExpired ? 'EXPIRED' : 'SUBMITTED',
        score: pct,
        scoreMarks: Number(totalAwarded.toFixed(2)),
        submittedAt: new Date(),
        completedAt: new Date(),
      },
    });

    for (const [topicId, st] of topicStats.entries()) {
      const acc = Math.round((st.correct / st.attempted) * 100);
      await this.prisma.studentTopicProgress.upsert({
        where: { userId_topicId: { userId, topicId } },
        update: { masteryScore: acc, lastStudied: new Date() },
        create: { userId, topicId, masteryScore: acc, isCompleted: acc >= 80 },
      });
      if (st.attempted >= 2 && acc < 50) {
        await this.prisma.learningRecommendation.create({
          data: {
            userId,
            topicId,
            reason: `A little more practice on ${st.name} will help.`,
          },
        });
      }
    }

    return updated;
  }

  async getAttemptResult(userId: string, attemptId: string) {
    let attempt = await this.prisma.quizAttempt.findUnique({
      where: { id: attemptId },
      include: {
        answers: true,
        quiz: {
          include: {
            questions: {
              orderBy: { orderIndex: 'asc' },
              include: {
                question: { include: { options: true, solution: true, topic: true } },
              },
            },
          },
        },
      },
    });
    if (!attempt) throw new NotFoundException('Attempt not found');
    if (attempt.userId !== userId) throw new ForbiddenException('Access denied');

    if (attempt.status === 'IN_PROGRESS' && attempt.expiresAt && new Date() > attempt.expiresAt) {
      await this.submitAttempt(userId, attemptId);
      attempt = await this.prisma.quizAttempt.findUniqueOrThrow({
        where: { id: attemptId },
        include: {
          answers: true,
          quiz: {
            include: {
              questions: {
                orderBy: { orderIndex: 'asc' },
                include: {
                  question: { include: { options: true, solution: true, topic: true } },
                },
              },
            },
          },
        },
      });
    }

    if (attempt.status === 'IN_PROGRESS') {
      throw new ConflictException('Attempt is still in progress');
    }

    const ansMap = new Map(attempt.answers.map((a) => [a.questionId, a]));
    const sectionMap = new Map<string, { marks: number; totalMarks: number; correct: number; total: number }>();
    const topicMap = new Map<string, { topicId: string; name: string; correct: number; total: number }>();

    const review = attempt.quiz.questions.map((qq) => {
      const q = qq.question;
      const ans = ansMap.get(q.id);
      const sec = qq.section ?? 'Core';
      const marksAwarded = ans?.marksAwarded !== null && ans?.marksAwarded !== undefined ? Number(ans.marksAwarded) : 0;

      const sStat = sectionMap.get(sec) ?? { marks: 0, totalMarks: 0, correct: 0, total: 0 };
      sStat.marks += marksAwarded;
      sStat.totalMarks += q.marks;
      sStat.total += 1;
      if (ans?.isCorrect) sStat.correct += 1;
      sectionMap.set(sec, sStat);

      const tStat = topicMap.get(q.topicId) ?? { topicId: q.topicId, name: q.topic.name, correct: 0, total: 0 };
      tStat.total += 1;
      if (ans?.isCorrect) tStat.correct += 1;
      topicMap.set(q.topicId, tStat);

      const correctAnswer =
        q.type === 'NAT'
          ? `${q.natMin ?? ''}${q.natMax && q.natMax !== q.natMin ? ` to ${q.natMax}` : ''}`
          : q.options.filter((o) => o.isCorrect).map((o) => o.label).join(', ');

      return {
        questionId: q.id,
        section: sec,
        topicName: q.topic.name,
        stem: q.stem,
        type: q.type,
        marks: q.marks,
        userAnswer:
          q.type === 'MSQ'
            ? ((ans?.selectedOptions as string[] | null) ?? []).join(', ')
            : q.type === 'NAT'
              ? (ans?.numericAnswer !== null && ans?.numericAnswer !== undefined ? String(ans.numericAnswer) : '')
              : (ans?.selectedOption ?? ''),
        correctAnswer,
        isCorrect: ans?.isCorrect ?? false,
        marksAwarded,
        timeSpentSeconds: ans?.timeSpentSeconds ?? 0,
        explanation: q.solution?.explanation ?? '',
      };
    });

    const totalCorrect = review.filter((r) => r.isCorrect).length;
    const accuracy = review.length > 0 ? Math.round((totalCorrect / review.length) * 100) : 0;

    return {
      attemptId: attempt.id,
      quizTitle: attempt.quiz.title,
      status: attempt.status,
      scoreMarks: Number(attempt.scoreMarks ?? 0),
      totalMarks: attempt.quiz.totalMarks ?? review.reduce((s, r) => s + r.marks, 0),
      accuracy,
      sections: Array.from(sectionMap.entries()).map(([name, st]) => ({ name, ...st })),
      topics: Array.from(topicMap.values()),
      review,
    };
  }

  listAttempts(userId: string, kind?: 'TOPIC_QUIZ' | 'MOCK_TEST' | 'PYQ_SET') {
    return this.prisma.quizAttempt.findMany({
      where: {
        userId,
        ...(kind ? { quiz: { kind } } : {}),
      },
      include: { quiz: { select: { id: true, title: true, kind: true, totalMarks: true } } },
      orderBy: { startedAt: 'desc' },
      take: 20,
    });
  }

  async submitQuizAttempt(
    userId: string,
    quizId: string,
    answers: Array<{ questionId: string; selectedOption: string }>,
  ) {
    const quiz = await this.prisma.quiz.findUnique({
      where: { id: quizId },
      include: {
        questions: {
          include: { question: { include: { options: true } } },
        },
      },
    });
    if (!quiz) {
      throw new NotFoundException('Quiz not found');
    }

    const answerMap = new Map(answers.map((a) => [a.questionId, a.selectedOption]));
    let correctCount = 0;

    const evaluated = quiz.questions.map((qq) => {
      const selected = answerMap.get(qq.questionId) ?? null;
      const correctOpt = qq.question.options.find((o) => o.isCorrect);
      const isCorrect = Boolean(selected && correctOpt && selected === correctOpt.label);
      if (isCorrect) correctCount += 1;
      return { questionId: qq.questionId, selectedOption: selected, isCorrect };
    });

    const total = quiz.questions.length;
    const score = total > 0 ? Math.round((correctCount / total) * 100) : 0;

    return this.prisma.quizAttempt.create({
      data: {
        quizId,
        userId,
        status: 'SUBMITTED',
        score,
        submittedAt: new Date(),
        completedAt: new Date(),
        answers: { create: evaluated },
      },
      include: { answers: true },
    });
  }

  upsertTopicProgress(userId: string, topicId: string, masteryScore: number, isCompleted: boolean) {
    return this.prisma.studentTopicProgress.upsert({
      where: { userId_topicId: { userId, topicId } },
      update: { masteryScore, isCompleted, lastStudied: new Date() },
      create: { userId, topicId, masteryScore, isCompleted },
    });
  }

  async getDashboard(userId: string) {
    const [recentConversations, topicProgress, recentAttempts, recommendations, totalTopics, totalAttempts, subjects] =
      await Promise.all([
        this.prisma.conversation.findMany({
          where: { userId },
          orderBy: { updatedAt: 'desc' },
          take: 5,
        }),
        this.prisma.studentTopicProgress.findMany({
          where: { userId },
          include: { topic: { include: { unit: { include: { subject: true } } } } },
          orderBy: { lastStudied: 'desc' },
        }),
        this.prisma.quizAttempt.findMany({
          where: { userId },
          include: { quiz: true },
          orderBy: { startedAt: 'desc' },
          take: 5,
        }),
        this.prisma.learningRecommendation.findMany({
          where: { userId },
          include: { topic: true },
          orderBy: { createdAt: 'desc' },
          take: 5,
        }),
        this.prisma.topic.count(),
        this.prisma.quizAttemptAnswer.count({ where: { attempt: { userId } } }),
        this.prisma.subject.findMany({
          orderBy: { orderIndex: 'asc' },
          include: { units: { include: { topics: { select: { id: true } } } } },
        }),
      ]);

    const completedTopics = topicProgress.filter((p) => p.isCompleted).length;
    const overallProgressPct = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;
    const scoredAttempts = recentAttempts.filter((a) => a.score !== null);
    const averageAccuracy =
      scoredAttempts.length > 0
        ? Math.round(scoredAttempts.reduce((sum, a) => sum + (a.score ?? 0), 0) / scoredAttempts.length)
        : 0;

    const completedSet = new Set(topicProgress.filter((p) => p.isCompleted).map((p) => p.topicId));
    const subjectSnapshot = subjects.map((sub) => {
      const topicIds = sub.units.flatMap((u) => u.topics.map((t) => t.id));
      const done = topicIds.filter((id) => completedSet.has(id)).length;
      const pct = topicIds.length > 0 ? Math.round((done / topicIds.length) * 100) : 0;
      return { id: sub.id, name: sub.name, totalTopics: topicIds.length, completedTopics: done, pct };
    });

    return {
      stats: {
        overallProgressPct,
        completedTopics,
        totalTopics,
        questionsAttempted: totalAttempts,
        averageAccuracy,
      },
      subjectSnapshot,
      recentConversations,
      topicProgress,
      recentAttempts,
      recommendations,
    };
  }
}
