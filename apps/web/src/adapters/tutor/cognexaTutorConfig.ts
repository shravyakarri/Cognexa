import { AssistantConfig } from '@cognexa/assistant-contracts';
import type { AssistantEndpoints } from '@cognexa/assistant-ui';

export const COGNEXA_TUTOR_ENDPOINTS: AssistantEndpoints = {
  streamPath: '/tutor/ask/stream',
  conversationsPath: '/learning/conversations',
};

export function createCognexaAssistantConfig(apiBaseUrl: string): AssistantConfig {
  return {
    app: {
      appId: 'cognexa',
      appName: 'Cognexa',
    },
    apiBaseUrl,
    branding: {
      name: 'Ask Cognexa',
      subtitle: 'GATE CSE AI Learning Companion',
      fabLabel: '✦ Ask Cognexa',
      placeholder: 'Ask a GATE CSE question or request a hint...',
      samplePrompts: [
        'Explain Round Robin CPU scheduling with quantum 2',
        'What is the difference between B+ Tree and B Tree?',
        'When is a grammar ambiguous in TOC?',
      ],
    },
    auth: {
      mode: 'bearer',
    },
  };
}
