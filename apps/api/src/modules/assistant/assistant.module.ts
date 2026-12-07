import { Module } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  ASSISTANT_ACTION_VALIDATOR,
  ASSISTANT_CONTEXT_RESOLVER,
  ASSISTANT_CONVERSATION_STORE,
} from './interfaces/assistant.interfaces';
import { PrismaConversationStore } from './adapters/prisma-conversation.store';
import { AssistantService } from './services/assistant.service';
import { CognexaActionValidator } from '../../tutor/cognexa-action.validator';
import { CognexaContextResolver } from '../../tutor/cognexa-context.resolver';

@Module({
  providers: [
    PrismaService,
    PrismaConversationStore,
    CognexaActionValidator,
    CognexaContextResolver,
    {
      provide: ASSISTANT_CONVERSATION_STORE,
      useExisting: PrismaConversationStore,
    },
    {
      provide: ASSISTANT_ACTION_VALIDATOR,
      useExisting: CognexaActionValidator,
    },
    {
      provide: ASSISTANT_CONTEXT_RESOLVER,
      useExisting: CognexaContextResolver,
    },
    AssistantService,
  ],
  exports: [AssistantService, ASSISTANT_CONVERSATION_STORE],
})
export class AssistantModule {}
