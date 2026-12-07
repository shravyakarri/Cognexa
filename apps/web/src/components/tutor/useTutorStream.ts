import { useRef, useState } from 'react';
import { parseValidTutorAction, TutorAction } from './tutorActions';

export type TutorMode = 'explain' | 'hint' | 'solution' | 'check' | 'simpler';

export interface StreamCitation {
  source_id: string;
  title: string;
}

export interface ParsedSseEvent {
  event: string;
  data: Record<string, unknown>;
}

export function parseSseBuffer(buffer: string): { events: ParsedSseEvent[]; remainder: string } {
  const blocks = buffer.split('\n\n');
  const remainder = blocks.pop() ?? '';
  const events: ParsedSseEvent[] = [];

  for (const block of blocks) {
    const evMatch = block.match(/^event:\s*(.+)$/m);
    const dataMatch = block.match(/^data:\s*(.+)$/m);
    if (!evMatch || !dataMatch) continue;
    try {
      events.push({ event: evMatch[1].trim(), data: JSON.parse(dataMatch[1]) });
    } catch {
      // Ignore malformed JSON chunk
    }
  }
  return { events, remainder };
}

export interface StartStreamParams {
  apiUrl: string;
  token: string;
  query: string;
  mode: TutorMode;
  hintLevel?: number;
  conversationId?: string;
  questionContext?: { stem?: string; studentAnswer?: string; questionId?: string };
}

export function useTutorStream() {
  const [text, setText] = useState('');
  const [citations, setCitations] = useState<StreamCitation[]>([]);
  const [isUncertain, setIsUncertain] = useState(false);
  const [status, setStatus] = useState<'idle' | 'connecting' | 'streaming' | 'done' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  function stop() {
    abortRef.current?.abort();
    abortRef.current = null;
    setStatus('done');
  }

  async function start(
    params: StartStreamParams,
    onMeta?: (convId: string, action: TutorAction | null) => void,
    onComplete?: (finalText: string, finalCitations: StreamCitation[], uncertain: boolean) => void,
  ) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setText('');
    setCitations([]);
    setIsUncertain(false);
    setErrorMessage(null);
    setStatus('connecting');

    let fullText = '';
    let finalCitations: StreamCitation[] = [];
    let finalUncertain = false;

    try {
      const res = await fetch(`${params.apiUrl}/tutor/ask/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${params.token}`,
        },
        body: JSON.stringify({
          query: params.query,
          mode: params.mode,
          hintLevel: params.mode === 'hint' ? (params.hintLevel ?? 1) : undefined,
          conversationId: params.conversationId,
          questionContext: params.questionContext,
        }),
        signal: controller.signal,
      });

      if (res.status === 429) {
        setStatus('error');
        setErrorMessage("Let's take a short breather, try again in a minute.");
        return;
      }
      if (!res.ok || !res.body) {
        setStatus('error');
        setErrorMessage('Unable to reach the AI tutor right now.');
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const { events, remainder } = parseSseBuffer(buffer);
        buffer = remainder;

        for (const ev of events) {
          if (ev.event === 'meta') {
            finalCitations = (ev.data.citations as StreamCitation[]) ?? [];
            finalUncertain = Boolean(ev.data.is_uncertain);
            setCitations(finalCitations);
            setIsUncertain(finalUncertain);
            if (typeof ev.data.conversationId === 'string') {
              const action = parseValidTutorAction(ev.data.action);
              onMeta?.(ev.data.conversationId, action);
            }
          } else if (ev.event === 'token') {
            setStatus('streaming');
            const delta = String(ev.data.text ?? '');
            fullText += delta;
            setText(fullText);
          } else if (ev.event === 'done') {
            setStatus('done');
            onComplete?.(fullText, finalCitations, finalUncertain);
          } else if (ev.event === 'error') {
            setStatus('error');
            setErrorMessage(String(ev.data.message ?? 'Stream error'));
          }
        }
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        setStatus('done');
        onComplete?.(fullText, finalCitations, finalUncertain);
        return;
      }
      setStatus('error');
      setErrorMessage('Connection interrupted. Please try again.');
    }
  }

  return { text, citations, isUncertain, status, errorMessage, start, stop };
}
