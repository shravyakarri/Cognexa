import { useEffect, useRef, useState } from 'react';
import { TutorConversationExtras, ProposedTutorMock } from '../components/tutor/TutorConversationExtras';
import { TutorChatPanel } from '../components/tutor/TutorChatPanel';
import { TutorHistoryPanel, TutorConversationSummary } from '../components/tutor/TutorHistoryPanel';
import { TutorChatMessage } from '../components/tutor/TutorMessageList';
import { TutorPopupHeader } from '../components/tutor/TutorPopupHeader';
import { TutorAction } from '../components/tutor/tutorActions';
import { TutorMode, useTutorStream } from '../components/tutor/useTutorStream';

export interface TutorQuestionContext {
  stem?: string;
  studentAnswer?: string;
  questionId?: string;
}

interface TutorViewProps {
  apiUrl: string;
  token: string;
  initialPrompt?: string;
  initialContext?: TutorQuestionContext;
  onAction?: (action: TutorAction) => void;
  onStartMock?: (quizId: string) => void;
  popupOpen: boolean;
  popupMinimized: boolean;
  popupExpanded: boolean;
  onToggleMinimized: () => void;
  onToggleExpanded: () => void;
  onClose: () => void;
}

const SAMPLE_PROMPTS = [
  'Explain Round Robin CPU scheduling with quantum 2',
  'What is the difference between B+ Tree and B Tree?',
  'When is a grammar ambiguous in TOC?',
];

export function TutorView({
  apiUrl,
  token,
  initialPrompt,
  initialContext,
  onAction,
  onStartMock,
  popupOpen,
  popupMinimized,
  popupExpanded,
  onToggleMinimized,
  onToggleExpanded,
  onClose,
}: TutorViewProps) {
  const [query, setQuery] = useState(initialPrompt ?? '');
  const [proposedMock, setProposedMock] = useState<ProposedTutorMock | null>(null);
  const [mode, setMode] = useState<TutorMode>(initialContext ? 'hint' : 'explain');
  const [hintLevel, setHintLevel] = useState(1);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<TutorChatMessage[]>([]);
  const [history, setHistory] = useState<TutorConversationSummary[]>([]);
  const [firstUserMessages, setFirstUserMessages] = useState<Record<string, string>>({});
  const [historyOpen, setHistoryOpen] = useState(false);
  const [showSolutionConfirm, setShowSolutionConfirm] = useState(false);
  const [checkOpen, setCheckOpen] = useState(false);
  const [attemptText, setAttemptText] = useState('');
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const stream = useTutorStream();

  useEffect(() => {
    if (initialPrompt) setQuery(initialPrompt);
    if (initialContext) {
      setMode('hint');
      setHintLevel(1);
    }
  }, [initialPrompt, initialContext]);

  useEffect(() => {
    fetch(`${apiUrl}/learning/conversations`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((response) => (response.ok ? response.json() : []))
      .then((list) => {
        if (Array.isArray(list)) setHistory(list);
      })
      .catch(() => {});
  }, [apiUrl, token, conversationId]);

  useEffect(() => {
    if (popupExpanded) setHistoryOpen(true);
    else setHistoryOpen(false);
  }, [popupExpanded]);

  useEffect(() => {
    if (!popupOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      if (historyOpen) setHistoryOpen(false);
      else onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [historyOpen, onClose, popupOpen]);

  async function loadConversation(id: string) {
    const response = await fetch(`${apiUrl}/learning/conversations/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (response.ok) {
      const conversation = await response.json();
      const conversationMessages: TutorChatMessage[] = conversation.messages ?? [];
      setConversationId(conversation.id);
      setMessages(conversationMessages);
      const firstUserMessage = conversationMessages.find((message) => message.role === 'USER')?.content;
      if (firstUserMessage) {
        setFirstUserMessages((previous) => ({ ...previous, [id]: firstUserMessage }));
      }
      setHistoryOpen(false);
    }
  }

  async function sendMessage(
    text: string,
    overrideMode: TutorMode = mode,
    overrideHintLevel: number = hintLevel,
    studentAttempt?: string,
  ) {
    if (!text.trim() || stream.status === 'streaming' || stream.status === 'connecting') return;
    setMessages((previous) => [...previous, { id: `u-${Date.now()}`, role: 'USER', content: text }]);
    setQuery('');

    await stream.start(
      {
        apiUrl,
        token,
        query: text,
        mode: overrideMode,
        hintLevel: overrideHintLevel,
        conversationId,
        questionContext: studentAttempt
          ? { ...initialContext, studentAnswer: studentAttempt }
          : initialContext,
      },
      (convId, action) => {
        setConversationId(convId);
        if (action?.type === 'PROPOSE_MOCK') {
          fetch(`${apiUrl}/learning/mocks`, { headers: { Authorization: `Bearer ${token}` } })
            .then((response) => (response.ok ? response.json() : []))
            .then((mocks: ProposedTutorMock[]) => {
              if (Array.isArray(mocks) && mocks.length > 0) {
                const match = action.durationMinutes
                  ? mocks.find((mock) => mock.durationMinutes === action.durationMinutes) ?? mocks[0]
                  : mocks[0];
                setProposedMock(match);
              }
            })
            .catch(() => {});
        } else if (action) {
          onAction?.(action);
        }
      },
      (finalText, finalCitations, uncertain) => {
        if (finalText.trim()) {
          setMessages((previous) => [
            ...previous,
            {
              id: `a-${Date.now()}`,
              role: 'ASSISTANT',
              content: finalText,
              citations: finalCitations,
              isUncertain: uncertain,
            },
          ]);
        }
        inputRef.current?.focus();
      },
    );
  }

  function startNewChat() {
    setConversationId(undefined);
    setMessages([]);
    setHistoryOpen(false);
  }

  function requestHint() {
    const nextLevel = mode === 'hint' ? Math.min(3, hintLevel + 1) : 1;
    setMode('hint');
    setHintLevel(nextLevel);
    sendMessage(
      nextLevel === 1 ? 'Give me a hint for this.' : `Show hint ${nextLevel} of 3.`,
      'hint',
      nextLevel,
    );
  }

  function tryHintInstead() {
    setShowSolutionConfirm(false);
    const nextLevel = Math.min(3, hintLevel + 1);
    setMode('hint');
    setHintLevel(nextLevel);
    sendMessage(`Give me hint ${nextLevel} of 3.`, 'hint', nextLevel);
  }

  function showFullSolution() {
    setShowSolutionConfirm(false);
    setMode('solution');
    sendMessage('Show the full worked solution.', 'solution', 1);
  }

  function checkAttempt() {
    if (!attemptText.trim()) return;
    setCheckOpen(false);
    sendMessage(`Please check my reasoning: ${attemptText}`, 'check', 1, attemptText);
    setAttemptText('');
  }

  function startProposedMock() {
    if (!proposedMock) return;
    const id = proposedMock.id;
    setProposedMock(null);
    onStartMock?.(id);
  }

  const isBusy = stream.status === 'connecting' || stream.status === 'streaming';

  return (
    <>
      <TutorPopupHeader
        historyExpanded={historyOpen}
        minimized={popupMinimized}
        expanded={popupExpanded}
        onHistory={() => setHistoryOpen((open) => !open)}
        onNewChat={startNewChat}
        onToggleMinimized={onToggleMinimized}
        onToggleExpanded={onToggleExpanded}
        onClose={onClose}
      />
      {!popupMinimized && (
        <main className={`tutor-popup-main${historyOpen ? ' tutor-popup-main--history-open' : ''}`}>
          <TutorHistoryPanel
            conversations={history}
            activeConversationId={conversationId}
            firstUserMessages={firstUserMessages}
            hidden={!historyOpen}
            onBack={() => setHistoryOpen(false)}
            onNewChat={startNewChat}
            onSelect={(id) => void loadConversation(id)}
          />
          <TutorChatPanel
            modeControl={initialContext ? (
              <div className="tutor-mode-control">
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => setMode((currentMode) => (currentMode === 'hint' ? 'explain' : 'hint'))}
                >
                  Mode: {mode === 'hint' ? `Hint (${hintLevel}/3)` : 'Full explanation'}
                </button>
              </div>
            ) : undefined}
            messages={messages}
            isBusy={isBusy}
            streamText={stream.text}
            emptySuggestions={SAMPLE_PROMPTS}
            onSelectSuggestion={(prompt) => void sendMessage(prompt)}
            hintLabel={mode === 'hint' ? `Show next hint (Hint ${hintLevel} of 3)` : 'Give me a hint'}
            onHint={requestHint}
            onShowSolution={() => setShowSolutionConfirm(true)}
            onExplainSimpler={() => sendMessage('Explain that simpler with an analogy.', 'simpler', 1)}
            onCheckReasoning={() => setCheckOpen((open) => !open)}
            afterMessages={
              <TutorConversationExtras
                showSolutionConfirm={showSolutionConfirm}
                onTryHint={tryHintInstead}
                onShowSolution={showFullSolution}
                checkOpen={checkOpen}
                attemptText={attemptText}
                onAttemptTextChange={setAttemptText}
                onCheckAttempt={checkAttempt}
                proposedMock={proposedMock}
                onCancelMock={() => setProposedMock(null)}
                onStartMock={startProposedMock}
                errorMessage={stream.status === 'error' ? stream.errorMessage : null}
              />
            }
            query={query}
            onQueryChange={setQuery}
            onSubmit={() => void sendMessage(query)}
            onStop={stream.stop}
            focusOnOpen={popupOpen}
            inputRef={inputRef}
          />
        </main>
      )}
    </>
  );
}
