import { useEffect, useState } from 'react';
import { TutorQuestionContext, TutorView } from '../../pages/TutorView';
import { TutorAction } from './tutorActions';

interface GlobalTutorPopupProps {
  apiUrl: string;
  token: string;
  isOpen: boolean;
  initialPrompt?: string;
  initialContext?: TutorQuestionContext;
  onAction?: (action: TutorAction) => void;
  onStartMock?: (quizId: string) => void;
  onClose: () => void;
}

export function GlobalTutorPopup({
  apiUrl,
  token,
  isOpen,
  initialPrompt,
  initialContext,
  onAction,
  onStartMock,
  onClose,
}: GlobalTutorPopupProps) {
  const [minimized, setMinimized] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (isOpen) setMinimized(false);
  }, [isOpen]);

  const stateClass = !isOpen
    ? 'tutor-popup--hidden'
    : minimized
      ? 'tutor-popup--minimized'
      : expanded
        ? 'tutor-popup--expanded'
        : '';

  return (
    <div
      role="dialog"
      aria-label="Ask Cognexa AI Tutor"
      aria-modal="false"
      className={`tutor-popup ${stateClass}`.trim()}
    >
      <TutorView
        apiUrl={apiUrl}
        token={token}
        initialPrompt={initialPrompt}
        initialContext={initialContext}
        onAction={onAction}
        onStartMock={onStartMock}
        popupOpen={isOpen}
        popupMinimized={minimized}
        popupExpanded={expanded}
        onToggleMinimized={() => setMinimized((value) => !value)}
        onToggleExpanded={() => setExpanded((value) => !value)}
        onClose={onClose}
      />
    </div>
  );
}
