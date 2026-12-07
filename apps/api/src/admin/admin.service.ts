import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { sanitizeMarkdown } from './sanitize';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  private fourEyesEnabled(): boolean {
    return (process.env.CONTENT_FOUR_EYES ?? 'true') !== 'false';
  }

  private reviewOnEdit(): boolean {
    return (process.env.CONTENT_REVIEW_ON_EDIT ?? 'true') !== 'false';
  }

  private async audit(
    entityType: string,
    entityId: string,
    action: 'CREATE' | 'UPDATE' | 'STATUS_CHANGE' | 'DELETE' | 'IMPORT',
    actorId: string,
    extra?: { fromStatus?: string; toStatus?: string; comment?: string; diff?: unknown },
  ) {
    return this.prisma.contentAudit.create({
      data: {
        entityType,
        entityId,
        action,
        actorId,
        fromStatus: extra?.fromStatus,
        toStatus: extra?.toStatus,
        comment: extra?.comment,
        diff: (extra?.diff ?? undefined) as any,
      },
    });
  }

  // Syllabus structure
  getStructure() {
    return this.prisma.subject.findMany({
      orderBy: { orderIndex: 'asc' },
      include: {
        units: {
          orderBy: { orderIndex: 'asc' },
          include: {
            topics: {
              orderBy: { orderIndex: 'asc' },
              include: { prerequisites: true },
            },
          },
        },
      },
    });
  }

  async setTopicPrerequisites(topicId: string, prerequisiteIds: string[], actorId: string) {
    if (prerequisiteIds.includes(topicId)) {
      throw new UnprocessableEntityException(['A topic cannot be a prerequisite of itself.']);
    }

    const allEdges = await this.prisma.topicPrerequisite.findMany({
      where: { topicId: { not: topicId } },
    });
    const adj = new Map<string, string[]>();
    for (const e of allEdges) {
      if (!adj.has(e.topicId)) adj.set(e.topicId, []);
      adj.get(e.topicId)!.push(e.prerequisiteId);
    }
    adj.set(topicId, prerequisiteIds);

    // DFS cycle check
    const visited = new Set<string>();
    const stack = new Set<string>();
    const hasCycle = (node: string): boolean => {
      if (stack.has(node)) return true;
      if (visited.has(node)) return false;
      visited.add(node);
      stack.add(node);
      for (const next of adj.get(node) ?? []) {
        if (hasCycle(next)) return true;
      }
      stack.delete(node);
      return false;
    };

    if (hasCycle(topicId)) {
      throw new UnprocessableEntityException(['Prerequisite selection creates a circular dependency.']);
    }

    await this.prisma.topicPrerequisite.deleteMany({ where: { topicId } });
    if (prerequisiteIds.length > 0) {
      await this.prisma.topicPrerequisite.createMany({
        data: prerequisiteIds.map((prerequisiteId) => ({ topicId, prerequisiteId })),
      });
    }
    await this.audit('Topic', topicId, 'UPDATE', actorId, { diff: { prerequisiteIds } });
    return { topicId, prerequisiteIds };
  }

  // Resources with optimistic locking & sanitization
  async updateResource(
    id: string,
    actorId: string,
    data: { title?: string; content?: string; sourceId?: string; version: number },
  ) {
    const existing = await this.prisma.learningResource.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Resource not found');
    if (existing.version !== data.version) {
      throw new ConflictException({
        message: 'Someone else edited this resource.',
        currentVersion: existing.version,
      });
    }

    const sanitized = data.content !== undefined ? sanitizeMarkdown(data.content) : existing.content;
    const nextStatus =
      existing.status === 'PUBLISHED' && this.reviewOnEdit() ? 'IN_REVIEW' : existing.status;

    const updated = await this.prisma.learningResource.update({
      where: { id },
      data: {
        title: data.title ?? existing.title,
        content: sanitized,
        sourceId: data.sourceId !== undefined ? data.sourceId : existing.sourceId,
        status: nextStatus,
        updatedById: actorId,
        version: { increment: 1 },
      },
    });
    await this.audit('LearningResource', id, 'UPDATE', actorId, {
      fromStatus: existing.status,
      toStatus: nextStatus,
    });
    return updated;
  }

  // Explainer kinds
  getExplainerKinds() {
    return [
      {
        kind: 'cpu-scheduling',
        label: 'CPU Scheduling',
        defaultConfig: {
          defaultAlgorithm: 'RR',
          defaultQuantum: 2,
          processes: [{ pid: 'P1', arrivalTime: 0, burstTime: 5, priority: 1 }],
        },
      },
    ];
  }

  // Workflow: submit, request-changes, publish
  async submitForReview(entity: 'resource' | 'question' | 'explainer', id: string, actorId: string) {
    if (entity === 'resource') {
      const updated = await this.prisma.learningResource.update({
        where: { id },
        data: { status: 'IN_REVIEW' },
      });
      await this.audit('LearningResource', id, 'STATUS_CHANGE', actorId, { toStatus: 'IN_REVIEW' });
      return updated;
    }
    if (entity === 'explainer') {
      const updated = await this.prisma.explainer.update({
        where: { id },
        data: { status: 'IN_REVIEW' },
      });
      await this.audit('Explainer', id, 'STATUS_CHANGE', actorId, { toStatus: 'IN_REVIEW' });
      return updated;
    }
    const updated = await this.prisma.question.update({
      where: { id },
      data: { status: 'IN_REVIEW' },
    });
    await this.audit('Question', id, 'STATUS_CHANGE', actorId, { toStatus: 'IN_REVIEW' });
    return updated;
  }

  async requestChanges(entity: string, id: string, actorId: string, comment: string) {
    if (!comment?.trim()) {
      throw new BadRequestException('A comment is required when requesting changes.');
    }
    await this.prisma.reviewComment.create({
      data: { entityType: entity, entityId: id, authorId: actorId, body: comment.trim() },
    });
    if (entity === 'resource') {
      await this.prisma.learningResource.update({ where: { id }, data: { status: 'DRAFT' } });
    } else if (entity === 'question') {
      await this.prisma.question.update({ where: { id }, data: { status: 'DRAFT' } });
    } else if (entity === 'explainer') {
      await this.prisma.explainer.update({ where: { id }, data: { status: 'DRAFT' } });
    }
    await this.audit(entity, id, 'STATUS_CHANGE', actorId, { toStatus: 'DRAFT', comment });
    return { id, status: 'DRAFT' };
  }

  async publishQuestion(id: string, actorId: string, overrideReason?: string) {
    const q = await this.prisma.question.findUnique({
      where: { id },
      include: { source: true, options: true, solution: true },
    });
    if (!q) throw new NotFoundException('Question not found');

    const failures: string[] = [];
    if (!q.source || !q.source.license?.trim()) {
      failures.push('A ContentSource with a non-empty licence must be linked.');
    }
    if (!q.stem.trim()) failures.push('Question stem cannot be empty.');
    if (q.type === 'MCQ' && q.options.filter((o) => o.isCorrect).length !== 1) {
      failures.push('MCQ must have exactly 1 correct option.');
    }
    if (q.type === 'MSQ' && q.options.filter((o) => o.isCorrect).length < 1) {
      failures.push('MSQ must have at least 1 correct option.');
    }
    if (q.type === 'NAT' && (q.natMin === null || q.natMax === null || Number(q.natMin) > Number(q.natMax))) {
      failures.push('NAT must have natMin <= natMax.');
    }
    if (q.type !== 'NAT' && !q.solution?.explanation?.trim()) {
      failures.push('Explanation is required for non-NAT questions.');
    }
    if (this.fourEyesEnabled() && q.createdById && q.createdById === actorId && !overrideReason?.trim()) {
      failures.push('Four-eyes rule: author cannot publish their own content without an override reason.');
    }

    if (failures.length > 0) {
      throw new UnprocessableEntityException(failures);
    }

    const updated = await this.prisma.question.update({
      where: { id },
      data: { status: 'PUBLISHED', updatedById: actorId },
    });
    await this.audit('Question', id, 'STATUS_CHANGE', actorId, {
      fromStatus: q.status,
      toStatus: 'PUBLISHED',
      comment: overrideReason,
    });
    return updated;
  }

  async importQuestions(
    actorId: string,
    sourceId: string,
    rows: Array<{ topicId: string; stem: string; type?: 'MCQ' | 'MSQ' | 'NAT'; marks?: number }>,
    dryRun: boolean,
  ) {
    if (rows.length > 500) {
      throw new BadRequestException('Maximum 500 rows per import.');
    }
    const results = rows.map((r, idx) => {
      const errors: string[] = [];
      if (!r.topicId) errors.push('topicId is required');
      if (!r.stem?.trim()) errors.push('stem is required');
      return { row: idx + 1, valid: errors.length === 0, errors };
    });

    if (dryRun) {
      return { dryRun: true, total: rows.length, results };
    }

    let created = 0;
    for (const r of rows) {
      if (!r.topicId || !r.stem?.trim()) continue;
      await this.prisma.question.create({
        data: {
          topicId: r.topicId,
          sourceId,
          stem: r.stem.trim(),
          type: r.type ?? 'MCQ',
          marks: r.marks ?? 1,
          status: 'DRAFT',
          createdById: actorId,
        },
      });
      created += 1;
    }
    await this.audit('Question', sourceId, 'IMPORT', actorId, { diff: { created } });
    return { dryRun: false, created };
  }

  async getReviewQueue() {
    const [resources, questions, explainers] = await Promise.all([
      this.prisma.learningResource.findMany({ where: { status: 'IN_REVIEW' } }),
      this.prisma.question.findMany({ where: { status: 'IN_REVIEW' } }),
      this.prisma.explainer.findMany({ where: { status: 'IN_REVIEW' } }),
    ]);
    return { resources, questions, explainers };
  }

  async getReindexStatus() {
    const [resourcesNeedingReindex, conceptsNeedingReindex] = await Promise.all([
      this.prisma.learningResource.count({ where: { needsReindex: true } }),
      this.prisma.concept.count({ where: { needsReindex: true } }),
    ]);
    return { resourcesNeedingReindex, conceptsNeedingReindex };
  }

  async updateUserRole(targetUserId: string, role: 'STUDENT' | 'CURATOR', actorId: string) {
    if (targetUserId === actorId) {
      throw new ForbiddenException('An admin cannot change their own role.');
    }
    const target = await this.prisma.user.findUnique({ where: { id: targetUserId } });
    if (!target) throw new NotFoundException('User not found');
    if (target.role === 'ADMIN') {
      throw new ForbiddenException('Cannot change another ADMIN role.');
    }
    const updated = await this.prisma.user.update({
      where: { id: targetUserId },
      data: { role },
      select: { id: true, email: true, fullName: true, role: true },
    });
    await this.audit('User', targetUserId, 'UPDATE', actorId, { diff: { role } });
    return updated;
  }
}
