import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { JwtPayload } from '../auth/auth.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { InsightsService } from './insights.service';

@UseGuards(JwtAuthGuard)
@Controller()
export class InsightsController {
  constructor(private readonly insightsService: InsightsService) {}

  @Get('insights/weekly')
  getWeekly(@Req() req: { user: JwtPayload }, @Query('weekStart') weekStart?: string) {
    return this.insightsService.getWeekly(req.user.sub, weekStart);
  }

  @Get('insights/trend')
  getTrend(@Req() req: { user: JwtPayload }, @Query('weeks') weeks?: string) {
    return this.insightsService.getTrend(req.user.sub, weeks ? Number(weeks) : 8);
  }

  @Get('milestones')
  getMilestones(@Req() req: { user: JwtPayload }) {
    return this.insightsService.getMilestones(req.user.sub);
  }

  @Post('milestones/:id/seen')
  markSeen(@Req() req: { user: JwtPayload }, @Param('id') id: string) {
    return this.insightsService.markSeen(req.user.sub, id);
  }

  @Patch('me/preferences')
  updatePreferences(
    @Req() req: { user: JwtPayload },
    @Body() body: { showMilestones?: boolean; weeklySummaryEnabled?: boolean },
  ) {
    return this.insightsService.updatePreferences(req.user.sub, body);
  }
}
