import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, ReviewStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ContentService {
  constructor(private readonly prisma: PrismaService) {}

  createSource(data: { title: string; author?: string; license?: string; url?: string }) {
    return this.prisma.contentSource.create({ data });
  }

  listSources() {
    return this.prisma.contentSource.findMany({ orderBy: { createdAt: 'desc' } });
  }

  createResource(data: { conceptId: string; sourceId?: string; title: string; content: string }) {
    return this.prisma.learningResource.create({ data });
  }

  updateResourceStatus(id: string, status: ReviewStatus) {
    return this.prisma.learningResource.update({
      where: { id },
      data: { status },
    });
  }

  createQuestion(data: {
    topicId: string;
    sourceId?: string;
    stem: string;
    year?: number;
    isAiGenerated?: boolean;
    options: Array<{ label: string; text: string; isCorrect: boolean }>;
    explanation?: string;
  }) {
    return this.prisma.question.create({
      data: {
        topicId: data.topicId,
        sourceId: data.sourceId,
        stem: data.stem,
        year: data.year,
        isAiGenerated: data.isAiGenerated ?? false,
        options: { create: data.options },
        ...(data.explanation ? { solution: { create: { explanation: data.explanation } } } : {}),
      },
      include: { options: true, solution: true },
    });
  }

  listPublishedQuestionsByTopic(topicId: string) {
    return this.prisma.question.findMany({
      where: { topicId, status: 'PUBLISHED' },
      include: { options: true, solution: true, source: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  updateQuestionStatus(id: string, status: ReviewStatus) {
    return this.prisma.question.update({
      where: { id },
      data: { status },
    });
  }

  getTopicLesson(topicId: string) {
    return this.prisma.topic.findUniqueOrThrow({
      where: { id: topicId },
      include: {
        unit: { include: { subject: true } },
        concepts: {
          include: {
            resources: {
              where: { status: 'PUBLISHED' },
              include: { source: true },
            },
            explainers: {
              where: { status: 'PUBLISHED' },
              orderBy: { orderIndex: 'asc' },
              select: { id: true, slug: true, title: true, kind: true },
            },
          },
        },
      },
    });
  }

  listPublishedExplainersByConcept(conceptId: string) {
    return this.prisma.explainer.findMany({
      where: { conceptId, status: 'PUBLISHED' },
      orderBy: { orderIndex: 'asc' },
    });
  }

  async getPublishedExplainerBySlug(slug: string) {
    const explainer = await this.prisma.explainer.findFirst({
      where: { slug, status: 'PUBLISHED' },
    });
    if (!explainer) {
      throw new NotFoundException(`Explainer ${slug} not found`);
    }
    return explainer;
  }

  createExplainer(data: {
    conceptId: string;
    slug: string;
    title: string;
    kind: string;
    config: Prisma.InputJsonValue;
    orderIndex?: number;
  }) {
    return this.prisma.explainer.create({ data });
  }

  updateExplainerStatus(id: string, status: ReviewStatus) {
    return this.prisma.explainer.update({
      where: { id },
      data: { status },
    });
  }
}
