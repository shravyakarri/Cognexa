export interface ProposedTutorMock {
  id: string;
  title: string;
  durationMinutes: number;
  totalMarks: number;
}

interface TutorConversationExtrasProps {
  showSolutionConfirm: boolean;
  onTryHint: () => void;
  onShowSolution: () => void;
  checkOpen: boolean;
  attemptText: string;
  onAttemptTextChange: (value: string) => void;
  onCheckAttempt: () => void;
  proposedMock: ProposedTutorMock | null;
  onCancelMock: () => void;
  onStartMock: () => void;
  errorMessage?: string | null;
}

export function TutorConversationExtras({
  showSolutionConfirm,
  onTryHint,
  onShowSolution,
  checkOpen,
  attemptText,
  onAttemptTextChange,
  onCheckAttempt,
  proposedMock,
  onCancelMock,
  onStartMock,
  errorMessage,
}: TutorConversationExtrasProps) {
  return (
    <>
      {showSolutionConfirm && (
        <section className="tutor-extra-card">
          <p>Want to try one more hint first?</p>
          <div className="tutor-extra-actions">
            <button type="button" className="btn secondary" onClick={onTryHint}>Try a hint</button>
            <button type="button" className="btn primary" onClick={onShowSolution}>Yes, show solution</button>
          </div>
        </section>
      )}

      {checkOpen && (
        <section className="tutor-extra-card">
          <label htmlFor="attempt-box">Share your reasoning or attempt:</label>
          <textarea
            id="attempt-box"
            rows={3}
            value={attemptText}
            onChange={(event) => onAttemptTextChange(event.target.value)}
            placeholder="Write your steps..."
          />
          <button type="button" className="btn primary" onClick={onCheckAttempt}>
            Check my reasoning
          </button>
        </section>
      )}

      {proposedMock && (
        <section className="tutor-extra-card tutor-extra-card--mock">
          <strong>Start {proposedMock.title}?</strong>
          <p>
            {proposedMock.durationMinutes} min · {proposedMock.totalMarks} marks. Confirm to begin the timed test.
          </p>
          <div className="tutor-extra-actions">
            <button type="button" className="btn ghost" onClick={onCancelMock}>Cancel</button>
            <button type="button" className="btn primary" onClick={onStartMock}>Confirm &amp; Start</button>
          </div>
        </section>
      )}

      {errorMessage && (
        <div role="alert" className="tutor-stream-error">
          {errorMessage}
        </div>
      )}
    </>
  );
}
