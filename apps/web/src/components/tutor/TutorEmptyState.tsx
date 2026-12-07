interface TutorEmptyStateProps {
  suggestions: string[];
  onSelect: (suggestion: string) => void;
}

export function TutorEmptyState({ suggestions, onSelect }: TutorEmptyStateProps) {
  return (
    <section className="tutor-empty-state" aria-labelledby="tutor-empty-heading">
      <h2 id="tutor-empty-heading">What are you stuck on?</h2>
      <p>Ask a question or choose a starting point below.</p>
      <div className="tutor-suggestions">
        {suggestions.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            className="tutor-suggestion"
            onClick={() => onSelect(suggestion)}
          >
            {suggestion}
          </button>
        ))}
      </div>
    </section>
  );
}
