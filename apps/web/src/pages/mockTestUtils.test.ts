import { describe, expect, it } from 'vitest';
import { formatCountdown, getPaletteState } from './mockTestUtils';

describe('mockTestUtils', () => {
  it('computes palette states accurately', () => {
    expect(getPaletteState(undefined)).toBe('not-visited');
    expect(getPaletteState({ visited: true })).toBe('not-answered');
    expect(getPaletteState({ visited: true, selectedOption: 'A' })).toBe('answered');
    expect(getPaletteState({ visited: true, markedForReview: true })).toBe('marked');
    expect(getPaletteState({ visited: true, selectedOption: 'B', markedForReview: true })).toBe('answered-marked');
  });

  it('formats countdown timers', () => {
    expect(formatCountdown(0)).toBe('00:00');
    expect(formatCountdown(65)).toBe('01:05');
    expect(formatCountdown(3661)).toBe('01:01:01');
  });
});
