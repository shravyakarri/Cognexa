import { describe, expect, it } from 'vitest';
import { sanitizeAction } from './action-validator';

describe('sanitizeAction', () => {
  it('accepts valid actions and trims strings', () => {
    expect(sanitizeAction({ type: 'OPEN_SYLLABUS_TOPIC', topicQuery: ' deadlocks ' })).toEqual({
      type: 'OPEN_SYLLABUS_TOPIC',
      topicQuery: 'deadlocks',
    });
    expect(sanitizeAction({ type: 'PROPOSE_MOCK', durationMinutes: 30 })).toEqual({
      type: 'PROPOSE_MOCK',
      durationMinutes: 30,
    });
    expect(sanitizeAction({ type: 'OPEN_MISTAKES' })).toEqual({ type: 'OPEN_MISTAKES' });
  });

  it('rejects unexpected fields, empty subjectCode, invalid durations, and unknown types', () => {
    expect(sanitizeAction({ type: 'OPEN_MISTAKES', extra: 1 })).toBeNull();
    expect(sanitizeAction({ type: 'OPEN_PYQ', subjectCode: '   ' })).toBeNull();
    expect(sanitizeAction({ type: 'PROPOSE_MOCK', durationMinutes: -5 })).toBeNull();
    expect(sanitizeAction({ type: 'PROPOSE_MOCK', durationMinutes: 999 })).toBeNull();
    expect(sanitizeAction({ type: 'PROPOSE_MOCK', durationMinutes: 12.5 })).toBeNull();
    expect(sanitizeAction({ type: 'ADMIN_DELETE' })).toBeNull();
  });
});
