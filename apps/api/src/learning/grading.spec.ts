import { describe, expect, it } from 'vitest';
import { gradeAnswer } from './grading';

describe('gradeAnswer (GATE rules)', () => {
  const mcq1 = {
    type: 'MCQ' as const,
    marks: 1,
    options: [
      { label: 'A', isCorrect: false },
      { label: 'B', isCorrect: true },
    ],
  };

  const mcq2 = { ...mcq1, marks: 2 };

  it('grades 1-mark MCQ right, wrong (-1/3), and skipped (0)', () => {
    expect(gradeAnswer(mcq1, { selectedOption: 'B' })).toEqual({ isCorrect: true, marksAwarded: 1, attempted: true });
    expect(gradeAnswer(mcq1, { selectedOption: 'A' })).toEqual({
      isCorrect: false,
      marksAwarded: -0.3333,
      attempted: true,
    });
    expect(gradeAnswer(mcq1, {})).toEqual({ isCorrect: false, marksAwarded: 0, attempted: false });
  });

  it('grades 2-mark MCQ wrong (-2/3)', () => {
    expect(gradeAnswer(mcq2, { selectedOption: 'A' })).toEqual({
      isCorrect: false,
      marksAwarded: -0.6667,
      attempted: true,
    });
  });

  it('grades MSQ all-or-nothing (partial = 0, no negative)', () => {
    const msq = {
      type: 'MSQ' as const,
      marks: 2,
      options: [
        { label: 'A', isCorrect: true },
        { label: 'B', isCorrect: true },
        { label: 'C', isCorrect: false },
      ],
    };
    expect(gradeAnswer(msq, { selectedOptions: ['A', 'B'] })).toEqual({
      isCorrect: true,
      marksAwarded: 2,
      attempted: true,
    });
    expect(gradeAnswer(msq, { selectedOptions: ['A'] })).toEqual({
      isCorrect: false,
      marksAwarded: 0,
      attempted: true,
    });
    expect(gradeAnswer(msq, { selectedOptions: ['A', 'B', 'C'] })).toEqual({
      isCorrect: false,
      marksAwarded: 0,
      attempted: true,
    });
  });

  it('grades NAT inside and outside range with no negative', () => {
    const nat = { type: 'NAT' as const, marks: 2, natMin: 3.9, natMax: 4.1, options: [] };
    expect(gradeAnswer(nat, { numericAnswer: 4.0 })).toEqual({ isCorrect: true, marksAwarded: 2, attempted: true });
    expect(gradeAnswer(nat, { numericAnswer: 5.0 })).toEqual({ isCorrect: false, marksAwarded: 0, attempted: true });
    expect(gradeAnswer(nat, {})).toEqual({ isCorrect: false, marksAwarded: 0, attempted: false });
  });
});
