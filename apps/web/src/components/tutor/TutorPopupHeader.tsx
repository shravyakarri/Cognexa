interface TutorPopupHeaderProps {
  historyExpanded: boolean;
  minimized: boolean;
  expanded: boolean;
  onHistory: () => void;
  onNewChat: () => void;
  onToggleMinimized: () => void;
  onToggleExpanded: () => void;
  onClose: () => void;
}

export function TutorPopupHeader({
  historyExpanded,
  minimized,
  expanded,
  onHistory,
  onNewChat,
  onToggleMinimized,
  onToggleExpanded,
  onClose,
}: TutorPopupHeaderProps) {
  return (
    <header className="tutor-popup-header">
      <div className="tutor-popup-brand">
        <span className="tutor-popup-sparkle" aria-hidden="true">✧</span>
        <span>Ask Cognexa</span>
      </div>
      <nav className="tutor-popup-controls" aria-label="Tutor controls">
        <button
          type="button"
          className="tutor-header-button"
          aria-label="History"
          aria-expanded={historyExpanded}
          aria-controls="tutor-history-panel"
          onClick={onHistory}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M3 12a9 9 0 1 0 2.64-6.36L3 8" />
            <path d="M3 3v5h5m4-1v5l3 2" />
          </svg>
        </button>
        <button type="button" className="tutor-header-button" aria-label="New chat" onClick={onNewChat}>
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M12 5v14m-7-7h14" />
          </svg>
        </button>
        <button
          type="button"
          className="tutor-header-button"
          aria-label={expanded ? 'Collapse tutor' : 'Expand tutor'}
          onClick={onToggleExpanded}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d={expanded ? 'M8 16 16 8M9 8h7v7' : 'M14 5h5v5M19 5l-9 9'} />
          </svg>
        </button>
        <button
          type="button"
          className="tutor-header-button"
          aria-label={minimized ? 'Restore tutor' : 'Minimize tutor'}
          onClick={onToggleMinimized}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d={minimized ? 'M5 12h14M12 5v14' : 'M5 12h14'} />
          </svg>
        </button>
        <button type="button" className="tutor-header-button" aria-label="Close tutor" onClick={onClose}>
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </nav>
    </header>
  );
}
