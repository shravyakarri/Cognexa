import { useRef, useState } from 'react';
import { AssistantAction, Citation, StreamStatus } from '@cognexa/assistant-contracts';
import { AssistantClient, StreamAskRequest } from '../client/assistantClient';

export function useAssistantStream(client: AssistantClient) {
  const [text, setText] = useState('');
  const [citations, setCitations] = useState<Citation[]>([]);
  const [isUncertain, setIsUncertain] = useState(false);
  const [status, setStatus] = useState<StreamStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  function stop() {
    abortRef.current?.abort();
    abortRef.current = null;
    setStatus('done');
  }

  async function start(
    request: StreamAskRequest,
    onMeta?: (conversationId: string | undefined, action: AssistantAction | null, raw: Record<string, unknown>) => void,
    onComplete?: (fullText: string, finalCitations: Citation[], finalUncertain: boolean) => void,
  ) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setText('');
    setCitations([]);
    setIsUncertain(false);
    setErrorMessage(null);

    await client.streamAsk(
      request,
      {
        onStatusChange: (next) => setStatus(next),
        onCitations: (nextCitations, uncertain) => {
          setCitations(nextCitations);
          setIsUncertain(uncertain);
        },
        onMeta,
        onToken: (_delta, accumulated) => {
          setText(accumulated);
        },
        onComplete,
        onError: (msg) => {
          setErrorMessage(msg);
        },
      },
      controller.signal,
    );
  }

  return {
    text,
    citations,
    isUncertain,
    status,
    errorMessage,
    start,
    stop,
  };
}
