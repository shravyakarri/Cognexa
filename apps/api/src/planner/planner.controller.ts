import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { PlanItemStatus } from '@prisma/client';
import { JwtPayload } from '../auth/auth.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreatePlanInput, PlannerService } from './planner.service';

@UseGuards(JwtAuthGuard)
@Controller('planner')
export class PlannerController {
  constructor(private readonly plannerService: PlannerService) {}

  @Post('preview')
  preview(@Req() req: { user: JwtPayload }, @Body() body: CreatePlanInput) {
    return this.plannerService.preview(req.user.sub, body);
  }

  @Post('plans')
  createPlan(@Req() req: { user: JwtPayload }, @Body() body: CreatePlanInput) {
    return this.plannerService.createPlan(req.user.sub, body);
  }

  @Get('plans/active')
  getActivePlan(@Req() req: { user: JwtPayload }) {
    return this.plannerService.getActivePlan(req.user.sub);
  }

  @Get('today')
  getToday(@Req() req: { user: JwtPayload }) {
    return this.plannerService.getToday(req.user.sub);
  }

  @Patch('items/:id')
  updateItemStatus(
    @Req() req: { user: JwtPayload },
    @Param('id') id: string,
    @Body() body: { status: PlanItemStatus },
  ) {
    return this.plannerService.updateItemStatus(req.user.sub, id, body.status);
  }

  @Post('plans/active/refresh-preview')
  refreshPreview(@Req() req: { user: JwtPayload }) {
    return this.plannerService.refreshPreview(req.user.sub);
  }

  @Post('plans/active/refresh-apply')
  refreshApply(@Req() req: { user: JwtPayload }, @Body() body: { diffHash: string }) {
    return this.plannerService.refreshApply(req.user.sub, body.diffHash);
  }

  @Post('plans/active/archive')
  archiveActivePlan(@Req() req: { user: JwtPayload }) {
    return this.plannerService.archiveActivePlan(req.user.sub);
  }
}
