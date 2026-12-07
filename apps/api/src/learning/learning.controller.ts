import { Body, Controller, Get, Param, Post, Put, Query, Req, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { JwtPayload } from '../auth/auth.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CheckPyqDto, SaveAttemptAnswerDto } from './dto/learning.dto';
import { LearningService } from './learning.service';

@UseGuards(JwtAuthGuard)
@Controller('learning')
export class LearningController {
  constructor(private readonly learningService: LearningService) {}

  @Get('dashboard')
  getDashboard(@Req() req: { user: JwtPayload }) {
    return this.learningService.getDashboard(req.user.sub);
  }

  @Get('conversations')
  listConversations(@Req() req: { user: JwtPayload }) {
    return this.learningService.listConversations(req.user.sub);
  }

  @Get('conversations/:id')
  getConversation(@Req() req: { user: JwtPayload }, @Param('id') id: string) {
    return this.learningService.getConversation(req.user.sub, id);
  }

  @Get('quizzes')
  listQuizzes() {
    return this.learningService.listQuizzes();
  }

  @Get('pyq')
  listPyqs(
    @Query('subjectId') subjectId?: string,
    @Query('topicId') topicId?: string,
    @Query('year') year?: string,
    @Query('type') type?: 'MCQ' | 'MSQ' | 'NAT',
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.learningService.listPyqs({
      subjectId,
      topicId,
      year: year ? Number(year) : undefined,
      type,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  @Post('pyq/:questionId/check')
  checkPyq(
    @Req() req: { user: JwtPayload },
    @Param('questionId') questionId: string,
    @Body() body: CheckPyqDto,
  ) {
    return this.learningService.checkPyq(req.user.sub, questionId, body);
  }

  @Get('mocks')
  listMocks() {
    return this.learningService.listMocks();
  }

  @Post('mocks/:quizId/start')
  startMock(@Req() req: { user: JwtPayload }, @Param('quizId') quizId: string) {
    return this.learningService.startMock(req.user.sub, quizId);
  }

  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  @Put('attempts/:attemptId/answers/:questionId')
  saveAttemptAnswer(
    @Req() req: { user: JwtPayload },
    @Param('attemptId') attemptId: string,
    @Param('questionId') questionId: string,
    @Body() body: SaveAttemptAnswerDto,
  ) {
    return this.learningService.saveAttemptAnswer(req.user.sub, attemptId, questionId, body);
  }

  @Post('attempts/:attemptId/submit')
  submitAttempt(@Req() req: { user: JwtPayload }, @Param('attemptId') attemptId: string) {
    return this.learningService.submitAttempt(req.user.sub, attemptId);
  }

  @Get('attempts/:attemptId/result')
  getAttemptResult(@Req() req: { user: JwtPayload }, @Param('attemptId') attemptId: string) {
    return this.learningService.getAttemptResult(req.user.sub, attemptId);
  }

  @Get('attempts')
  listAttempts(
    @Req() req: { user: JwtPayload },
    @Query('kind') kind?: 'TOPIC_QUIZ' | 'MOCK_TEST' | 'PYQ_SET',
  ) {
    return this.learningService.listAttempts(req.user.sub, kind);
  }

  @Post('quizzes/:id/attempt')
  submitQuizAttempt(
    @Req() req: { user: JwtPayload },
    @Param('id') quizId: string,
    @Body() body: { answers: Array<{ questionId: string; selectedOption: string }> },
  ) {
    return this.learningService.submitQuizAttempt(req.user.sub, quizId, body.answers ?? []);
  }

  @Post('progress')
  upsertProgress(
    @Req() req: { user: JwtPayload },
    @Body() body: { topicId: string; masteryScore: number; isCompleted: boolean },
  ) {
    return this.learningService.upsertTopicProgress(
      req.user.sub,
      body.topicId,
      body.masteryScore,
      body.isCompleted,
    );
  }
}
