import {
  BadRequestException,
  Body,
  Controller,
  Post,
  Req,
  Res,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { JwtPayload } from '../auth/auth.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UserThrottlerGuard } from '../modules/assistant/guards/user-throttler.guard';
import {
  AssistantService,
  SseRequest,
  SseResponse,
} from '../modules/assistant/services/assistant.service';
import { resolveRequestId } from '../modules/assistant/utils/request-id';
import { TutorStreamDto } from './dto/tutor-ask.dto';

@UseGuards(JwtAuthGuard, UserThrottlerGuard)
@Controller('tutor')
export class TutorController {
  constructor(private readonly assistantService: AssistantService) {}

  @Post('ask')
  ask(
    @Req() req: { user: JwtPayload; headers?: Record<string, unknown> },
    @Body() body: { query?: string; conversationId?: string },
  ) {
    if (!body.query?.trim()) {
      throw new BadRequestException('query is required');
    }
    const requestId = resolveRequestId(req.headers?.['x-request-id']);
    return this.assistantService.ask(
      req.user.sub,
      body.query.trim(),
      body.conversationId,
      requestId,
    );
  }

  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  @Post('ask/stream')
  async askStream(
    @Req() req: SseRequest & { user: JwtPayload; headers?: Record<string, unknown> },
    @Res() res: SseResponse,
    @Body() body: TutorStreamDto,
  ) {
    const requestId = resolveRequestId(req.headers?.['x-request-id']);
    await this.assistantService.proxyStream(
      req,
      res,
      req.user.sub,
      {
        query: body.query,
        conversationId: body.conversationId,
        mode: body.mode,
        hintLevel: body.hintLevel,
        questionContext: body.questionContext as Record<string, unknown> | undefined,
      },
      requestId,
    );
  }
}
