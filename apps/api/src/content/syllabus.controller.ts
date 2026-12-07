import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { SyllabusService } from './syllabus.service';

@Controller('syllabus')
export class SyllabusController {
  constructor(private readonly syllabusService: SyllabusService) {}

  @Get('branches')
  listBranches() {
    return this.syllabusService.listBranches();
  }

  @Get('branches/:code/tree')
  getBranchTree(@Param('code') code: string) {
    return this.syllabusService.getBranchTree(code);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CURATOR', 'ADMIN')
  @Post('branches')
  createBranch(@Body() body: { code: string; name: string }) {
    return this.syllabusService.createBranch(body.code, body.name);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CURATOR', 'ADMIN')
  @Post('versions')
  createVersion(@Body() body: { branchId: string; year: number }) {
    return this.syllabusService.createSyllabusVersion(body.branchId, body.year);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CURATOR', 'ADMIN')
  @Post('subjects')
  createSubject(@Body() body: { syllabusVersionId: string; code: string; name: string; orderIndex?: number }) {
    return this.syllabusService.createSubject(body.syllabusVersionId, body.code, body.name, body.orderIndex);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CURATOR', 'ADMIN')
  @Post('units')
  createUnit(@Body() body: { subjectId: string; name: string; orderIndex?: number }) {
    return this.syllabusService.createUnit(body.subjectId, body.name, body.orderIndex);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CURATOR', 'ADMIN')
  @Post('topics')
  createTopic(@Body() body: { unitId: string; name: string; slug: string; orderIndex?: number }) {
    return this.syllabusService.createTopic(body.unitId, body.name, body.slug, body.orderIndex);
  }
}
