import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { MistakeReason, ReviewRating } from '@prisma/client';
import { JwtPayload } from '../auth/auth.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RevisionService } from './revision.service';

@UseGuards(JwtAuthGuard)
@Controller()
export class RevisionController {
  constructor(private readonly revisionService: RevisionService) {}

  @Get('revision/today')
  getToday(@Req() req: { user: JwtPayload }, @Query('limit') limit?: string) {
    return this.revisionService.getToday(req.user.sub, limit ? Number(limit) : undefined);
  }

  @Post('revision/:itemId/answer')
  answerItem(
    @Req() req: { user: JwtPayload },
    @Param('itemId') itemId: string,
    @Body() body: { selectedOption?: string; selectedOptions?: string[]; numericAnswer?: number },
  ) {
    return this.revisionService.answerItem(req.user.sub, itemId, body);
  }

  @Post('revision/:itemId/rate')
  rateItem(
    @Req() req: { user: JwtPayload },
    @Param('itemId') itemId: string,
    @Body() body: { rating: ReviewRating },
  ) {
    return this.revisionService.rateItem(req.user.sub, itemId, body.rating);
  }

  @Get('revision/forecast')
  getForecast(@Req() req: { user: JwtPayload }, @Query('days') days?: string) {
    return this.revisionService.getForecast(req.user.sub, days ? Number(days) : 14);
  }

  @Post('revision/items')
  addManualItem(@Req() req: { user: JwtPayload }, @Body() body: { questionId: string; topicId: string }) {
    return this.revisionService.enqueueItem(req.user.sub, body.questionId, body.topicId, 'MANUAL');
  }

  @Patch('revision/:id/suspend')
  suspendItem(@Req() req: { user: JwtPayload }, @Param('id') id: string) {
    return this.revisionService.suspendItem(req.user.sub, id, true);
  }

  @Get('mistakes')
  listMistakes(
    @Req() req: { user: JwtPayload },
    @Query('topicId') topicId?: string,
    @Query('subjectId') subjectId?: string,
    @Query('reason') reason?: MistakeReason,
    @Query('page') page?: string,
  ) {
    return this.revisionService.listMistakes(req.user.sub, {
      topicId,
      subjectId,
      reason,
      page: page ? Number(page) : 1,
    });
  }

  @Put('mistakes/:questionId')
  upsertMistake(
    @Req() req: { user: JwtPayload },
    @Param('questionId') questionId: string,
    @Body() body: { reason?: MistakeReason | null; note?: string | null },
  ) {
    return this.revisionService.upsertMistakeNote(req.user.sub, questionId, body.reason, body.note);
  }

  @Post('bookmarks/:questionId')
  addBookmark(@Req() req: { user: JwtPayload }, @Param('questionId') questionId: string) {
    return this.revisionService.addBookmark(req.user.sub, questionId);
  }

  @Delete('bookmarks/:questionId')
  removeBookmark(@Req() req: { user: JwtPayload }, @Param('questionId') questionId: string) {
    return this.revisionService.removeBookmark(req.user.sub, questionId);
  }

  @Get('bookmarks')
  listBookmarks(@Req() req: { user: JwtPayload }) {
    return this.revisionService.listBookmarks(req.user.sub);
  }
}
