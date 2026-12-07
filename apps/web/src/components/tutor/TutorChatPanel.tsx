import { ReactNode, Ref } from 'react';
import { TutorComposer } from './TutorComposer';
import { TutorEmptyState } from './TutorEmptyState';
import { TutorMessageList, TutorChatMessage } from './TutorMessageList';

interface TutorChatPanelProps {
  modeControl?: ReactNode;
  messages: TutorChatMessage[];
  isBusy: boolean;
  streamText: string;
  emptySuggestions: string[];
  onSelectSuggestion: (prompt: string) => void;
  hintLabel: string;
  onHint: () => void;
  onShowSolution: () => void;
  onExplainSimpler: () => void;
  onCheckReasoning: () => void;
  afterMessages: ReactNode;
  query: string;
  onQueryChange: (value: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  focusOnOpen: boolean;
  inputRef: Ref<HTMLTextAreaElement>;
}

export function TutorChatPanel({
  modeControl,
  messages,
  isBusy,
  streamText,
  emptySuggestions,
  onSelectSuggestion,
  hintLabel,
  onHint,
  onShowSolution,
  onExplainSimpler,
  onCheckReasoning,
  afterMessages,
  query,
  onQueryChange,
  onSubmit,
  onStop,
  focusOnOpen,
  inputRef,
}: TutorChatPanelProps) {
  return (
    <section className="tutor-chat-column" aria-label="Tutor chat">
      {modeControl}
      <TutorMessageList
        messages={messages}
        isBusy={isBusy}
        streamText={streamText}
        hintLabel={hintLabel}
        emptyState={
          <TutorEmptyState
            suggestions={emptySuggestions}
            onSelect={onSelectSuggestion}
          />
        }
        onHint={onHint}
        onShowSolution={onShowSolution}
        onExplainSimpler={onExplainSimpler}
        onCheckReasoning={onCheckReasoning}
        afterMessages={afterMessages}
      />
      <TutorComposer
        value={query}
        onChange={onQueryChange}
        onSubmit={onSubmit}
        onStop={onStop}
        isStreaming={isBusy}
        focusOnOpen={focusOnOpen}
        inputRef={inputRef}
      />
    </section>
  );
}
