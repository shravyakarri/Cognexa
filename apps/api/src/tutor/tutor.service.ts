import { Injectable } from '@nestjs/common';
import {
  AssistantAskResult,
  AssistantService,
} from '../modules/assistant/services/assistant.service';
import { TutorStreamDto } from './dto/tutor-ask.dto';

export type TutorAskResult = AssistantAskResult;

@Injectable()
export class TutorService {
  constructor(private readonly assistantService: AssistantService) {}

  getAiStreamUrl(): string {
    return this.assistantService.getAiStreamUrl();
  }

  ask(userId: string, query: string, conversationId?: string): Promise<TutorAskResult> {
    return this.assistantService.ask(userId, query, conversationId);
  }

  prepareStream(userId: string, dto: TutorStreamDto) {
    return this.assistantService.prepareStream(userId, {
      query: dto.query,
      conversationId: dto.conversationId,
      mode: dto.mode,
      hintLevel: dto.hintLevel,
      questionContext: dto.questionContext as Record<string, unknown> | undefined,
    });
  }

  saveAssistantMessage(
    conversationId: string,
    content: string,
    citations: Array<{ source_id: string; title: string }>,
    isUncertain: boolean,
    isPartial = false,
  ) {
    return this.assistantService.saveAssistantMessage(
      conversationId,
      content,
      citations,
      isUncertain,
      isPartial,
    );
  }
}
