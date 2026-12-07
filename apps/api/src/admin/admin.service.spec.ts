import { ConflictException, ForbiddenException, UnprocessableEntityException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { AdminService } from './admin.service';
import { sanitizeMarkdown } from './sanitize';

describe('AdminService & sanitizeMarkdown', () => {
  it('strips <script> and javascript: links from Markdown', () => {
    const clean = sanitizeMarkdown('Hello <script>alert(1)</script> [click](javascript:alert(1))');
    expect(clean).not.toContain('<script>');
    expect(clean).not.toContain('javascript:');
  });

  it('rejects self-referencing topic prerequisites with 422', async () => {
    const service = new AdminService({} as any);
    await expect(service.setTopicPrerequisites('t1', ['t1'], 'u1')).rejects.toThrow(UnprocessableEntityException);
  });

  it('enforces optimistic locking on resource update (409)', async () => {
    const service = new AdminService({
      learningResource: { findUnique: vi.fn().mockResolvedValue({ id: 'r1', version: 3 }) },
    } as any);
    await expect(service.updateResource('r1', 'u1', { version: 2, title: 'New' })).rejects.toThrow(ConflictException);
  });

  it('enforces four-eyes rule on publishQuestion (422)', async () => {
    const service = new AdminService({
      question: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'q1',
          stem: 'Q?',
          type: 'MCQ',
          createdById: 'author-1',
          source: { license: 'CC-BY' },
          options: [{ isCorrect: true }],
          solution: { explanation: 'Exp' },
        }),
      },
    } as any);
    await expect(service.publishQuestion('q1', 'author-1')).rejects.toThrow(UnprocessableEntityException);
  });

  it('prevents admin from demoting themselves', async () => {
    const service = new AdminService({} as any);
    await expect(service.updateUserRole('admin-1', 'CURATOR', 'admin-1')).rejects.toThrow(ForbiddenException);
  });
});
