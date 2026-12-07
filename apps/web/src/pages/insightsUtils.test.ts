import { describe, expect, it } from 'vitest';
import { canNavigateNextWeek, formatDelta } from './insightsUtils';

describe('insightsUtils', () => {
  it('formats positive, negative, equal, and missing deltas neutrally', () => {
    expect(formatDelta(30, 18, 'min')).toBe('▲ 12 min more than last week');
    expect(formatDelta(10, 30, 'min')).toBe('▼ 20 min less than last week');
    expect(formatDelta(10, 10, 'min')).toBe('Same as last week (min)');
    expect(formatDelta(10, null, 'min')).toBe('First week tracked');
  });

  it('prevents navigating to future weeks', () => {
    expect(canNavigateNextWeek('2026-11-23', '2026-11-30')).toBe(true);
    expect(canNavigateNextWeek('2026-11-30', '2026-11-30')).toBe(false);
  });
});
