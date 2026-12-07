import { Body, Controller, Get, Param, Patch, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { JwtPayload } from '../auth/auth.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { AdminService } from './admin.service';

@UseGuards(JwtAuthGuard, RolesGuard, ThrottlerGuard)
@Roles('CURATOR', 'ADMIN')
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('structure')
  getStructure() {
    return this.adminService.getStructure();
  }

  @Put('topics/:id/prerequisites')
  setPrerequisites(
    @Req() req: { user: JwtPayload },
    @Param('id') id: string,
    @Body() body: { prerequisiteIds: string[] },
  ) {
    return this.adminService.setTopicPrerequisites(id, body.prerequisiteIds ?? [], req.user.sub);
  }

  @Patch('resources/:id')
  updateResource(
    @Req() req: { user: JwtPayload },
    @Param('id') id: string,
    @Body() body: { title?: string; content?: string; sourceId?: string; version: number },
  ) {
    return this.adminService.updateResource(id, req.user.sub, body);
  }

  @Get('explainer-kinds')
  getExplainerKinds() {
    return this.adminService.getExplainerKinds();
  }

  @Post(':entity/:id/submit')
  submit(
    @Req() req: { user: JwtPayload },
    @Param('entity') entity: 'resource' | 'question' | 'explainer',
    @Param('id') id: string,
  ) {
    return this.adminService.submitForReview(entity, id, req.user.sub);
  }

  @Post(':entity/:id/request-changes')
  requestChanges(
    @Req() req: { user: JwtPayload },
    @Param('entity') entity: string,
    @Param('id') id: string,
    @Body() body: { comment: string },
  ) {
    return this.adminService.requestChanges(entity, id, req.user.sub, body.comment);
  }

  @Roles('ADMIN')
  @Post('questions/:id/publish')
  publishQuestion(
    @Req() req: { user: JwtPayload },
    @Param('id') id: string,
    @Body() body: { overrideReason?: string },
  ) {
    return this.adminService.publishQuestion(id, req.user.sub, body?.overrideReason);
  }

  @Post('questions/import')
  importQuestions(
    @Req() req: { user: JwtPayload },
    @Query('dryRun') dryRun: string,
    @Body() body: { sourceId: string; rows: Array<{ topicId: string; stem: string; type?: 'MCQ' | 'MSQ' | 'NAT'; marks?: number }> },
  ) {
    return this.adminService.importQuestions(req.user.sub, body.sourceId, body.rows ?? [], dryRun === 'true');
  }

  @Get('review-queue')
  getReviewQueue() {
    return this.adminService.getReviewQueue();
  }

  @Get('reindex-status')
  getReindexStatus() {
    return this.adminService.getReindexStatus();
  }

  @Roles('ADMIN')
  @Patch('users/:id/role')
  updateUserRole(
    @Req() req: { user: JwtPayload },
    @Param('id') id: string,
    @Body() body: { role: 'STUDENT' | 'CURATOR' },
  ) {
    return this.adminService.updateUserRole(id, body.role, req.user.sub);
  }
}
