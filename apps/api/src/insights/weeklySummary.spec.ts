import { describe, expect, it } from 'vitest';
import { buildWeeklySummary, getMondayStr } from './weeklySummary';

describe('weeklySummary', () => {
  it('computes Monday week boundaries in user timezone (Asia/Kolkata)', () => {
    // 2026-12-06 is Sunday; 18:00 UTC = 23:30 IST on Sunday -> still belongs to week of 2026-11-30
    const sundayNightUtc = new Date('2026-12-06T18:00:00.000Z');
    expect(getMondayStr(sundayNightUtc, 'Asia/Kolkata')).toBe('2026-11-30');
  });

  it('returns QUIET_WEEK with supportive wording when nothing was studied', () => {
    const res = buildWeeklySummary(
      { sessions: [], completedTopics: [], answers: [], reviews: [], mocks: [], mistakeNotes: [] },
      '2026-11-30',
      'UTC',
    );
    expect(res.insights).toHaveLength(1);
    expect(res.insights[0].code).toBe('QUIET_WEEK');
    expect(res.insights[0].text.toLowerCase()).not.toContain('missed');
    expect(res.insights[0].text.toLowerCase()).not.toContain('behind');
  });

  it('labels subjects with < 5 questions as Not enough practice yet and caps insights at 3', () => {
    const answers = [
      ...Array.from({ length: 10 }, (_, i) => ({
        answeredAt: new Date(`2026-12-01T10:0${i % 9}:00.000Z`),
        isCorrect: true,
        subjectId: 'os',
        subjectName: 'Operating Systems',
      })),
      ...Array.from({ length: 3 }, () => ({
        answeredAt: new Date('2026-12-02T10:00:00.000Z'),
        isCorrect: false,
        subjectId: 'cn',
        subjectName: 'Computer Networks',
      })),
    ];

    const res = buildWeeklySummary(
      { sessions: [], completedTopics: [], answers, reviews: [], mocks: [], mistakeNotes: [] },
      '2026-11-30',
      'UTC',
    );
    const cn = res.subjects.find((s) => s.subjectId === 'cn');
    expect(cn?.accuracyPct).toBeNull();
    expect(cn?.statusLabel).toBe('Not enough practice yet');
    expect(res.insights.length).toBeLessThanOrEqual(3);
  });
});
