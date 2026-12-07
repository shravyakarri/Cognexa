export type PaletteState =
  | 'not-visited'
  | 'not-answered'
  | 'answered'
  | 'marked'
  | 'answered-marked';

export interface AnswerDraft {
  selectedOption?: string | null;
  selectedOptions?: string[];
  numericAnswer?: string;
  markedForReview?: boolean;
  visited?: boolean;
}

export function hasResponse(draft?: AnswerDraft): boolean {
  if (!draft) return false;
  if (draft.selectedOption && draft.selectedOption.trim() !== '') return true;
  if (draft.selectedOptions && draft.selectedOptions.length > 0) return true;
  if (draft.numericAnswer !== undefined && draft.numericAnswer.trim() !== '') return true;
  return false;
}

export function getPaletteState(draft?: AnswerDraft): PaletteState {
  if (!draft || !draft.visited) return 'not-visited';
  const answered = hasResponse(draft);
  const marked = Boolean(draft.markedForReview);
  if (answered && marked) return 'answered-marked';
  if (marked) return 'marked';
  if (answered) return 'answered';
  return 'not-answered';
}

export function formatCountdown(secondsLeft: number): string {
  const s = Math.max(0, Math.floor(secondsLeft));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}
