import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { SyllabusService } from './syllabus.service';

describe('SyllabusService', () => {
  it('uppercases branch code when creating a branch', async () => {
    const create = vi.fn().mockResolvedValue({ id: '1', code: 'CS', name: 'CSE' });
    const service = new SyllabusService({ gATEBranch: { create } } as any);

    await service.createBranch('cs', 'CSE');
    expect(create).toHaveBeenCalledWith({ data: { code: 'CS', name: 'CSE' } });
  });

  it('throws NotFoundException when branch tree is missing', async () => {
    const findUnique = vi.fn().mockResolvedValue(null);
    const service = new SyllabusService({ gATEBranch: { findUnique } } as any);

    await expect(service.getBranchTree('cs')).rejects.toThrow(NotFoundException);
  });
});
