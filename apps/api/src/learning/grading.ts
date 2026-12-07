export interface GradableQuestion {
  type: 'MCQ' | 'MSQ' | 'NAT';
  marks: number;
  natMin?: number | null;
  natMax?: number | null;
  options: Array<{ label: string; isCorrect: boolean }>;
}

export interface StudentAnswerInput {
  selectedOption?: string | null;
  selectedOptions?: string[] | null;
  numericAnswer?: number | null;
}

export interface GradeResult {
  isCorrect: boolean;
  marksAwarded: number;
  attempted: boolean;
}

export function gradeAnswer(question: GradableQuestion, answer: StudentAnswerInput): GradeResult {
  if (question.type === 'MCQ') {
    const chosen = answer.selectedOption?.trim();
    if (!chosen) {
      return { isCorrect: false, marksAwarded: 0, attempted: false };
    }
    const correctOpt = question.options.find((o) => o.isCorrect);
    if (correctOpt && chosen === correctOpt.label) {
      return { isCorrect: true, marksAwarded: question.marks, attempted: true };
    }
    const penalty = Number((-question.marks / 3).toFixed(4));
    return { isCorrect: false, marksAwarded: penalty, attempted: true };
  }

  if (question.type === 'MSQ') {
    const chosen = Array.from(new Set((answer.selectedOptions ?? []).map((s) => s.trim()).filter(Boolean))).sort();
    if (chosen.length === 0) {
      return { isCorrect: false, marksAwarded: 0, attempted: false };
    }
    const correct = question.options
      .filter((o) => o.isCorrect)
      .map((o) => o.label)
      .sort();
    const isExactMatch = chosen.length === correct.length && chosen.every((v, i) => v === correct[i]);
    return {
      isCorrect: isExactMatch,
      marksAwarded: isExactMatch ? question.marks : 0,
      attempted: true,
    };
  }

  // NAT
  if (answer.numericAnswer === null || answer.numericAnswer === undefined || Number.isNaN(answer.numericAnswer)) {
    return { isCorrect: false, marksAwarded: 0, attempted: false };
  }
  const min = question.natMin ?? Number.NEGATIVE_INFINITY;
  const max = question.natMax ?? Number.POSITIVE_INFINITY;
  const inRange = answer.numericAnswer >= min && answer.numericAnswer <= max;
  return {
    isCorrect: inRange,
    marksAwarded: inRange ? question.marks : 0,
    attempted: true,
  };
}
