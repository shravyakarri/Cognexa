import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SyllabusService {
  constructor(private readonly prisma: PrismaService) {}

  listBranches() {
    return this.prisma.gATEBranch.findMany({
      orderBy: { code: 'asc' },
    });
  }

  async getBranchTree(branchCode: string) {
    const branch = await this.prisma.gATEBranch.findUnique({
      where: { code: branchCode.toUpperCase() },
      include: {
        syllabusVersions: {
          where: { isActive: true },
          include: {
            subjects: {
              orderBy: { orderIndex: 'asc' },
              include: {
                units: {
                  orderBy: { orderIndex: 'asc' },
                  include: {
                    topics: {
                      orderBy: { orderIndex: 'asc' },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!branch) {
      throw new NotFoundException(`Branch ${branchCode} not found`);
    }
    return branch;
  }

  createBranch(code: string, name: string) {
    return this.prisma.gATEBranch.create({
      data: { code: code.toUpperCase(), name },
    });
  }

  createSyllabusVersion(branchId: string, year: number) {
    return this.prisma.syllabusVersion.create({
      data: { branchId, year },
    });
  }

  createSubject(syllabusVersionId: string, code: string, name: string, orderIndex = 0) {
    return this.prisma.subject.create({
      data: { syllabusVersionId, code, name, orderIndex },
    });
  }

  createUnit(subjectId: string, name: string, orderIndex = 0) {
    return this.prisma.syllabusUnit.create({
      data: { subjectId, name, orderIndex },
    });
  }

  createTopic(unitId: string, name: string, slug: string, orderIndex = 0) {
    return this.prisma.topic.create({
      data: { unitId, name, slug, orderIndex },
    });
  }
}
