import { describe, expect, it } from 'vitest';
import { generatePlan } from './planEngine';

describe('planEngine (generatePlan)', () => {
  const baseAvail = { '0': 0, '1': 60, '2': 60, '3': 60, '4': 60, '5': 60, '6': 60 };

  it('orders prerequisites before dependents and skips completed topics', () => {
    const plan = generatePlan({
      topics: [
        { id: 't2', name: 'Deadlock', subjectId: 'os', estimatedMinutes: 40, orderIndex: 2 },
        { id: 't1', name: 'CPU Scheduling', subjectId: 'os', estimatedMinutes: 40, orderIndex: 1 },
        { id: 't0', name: 'Intro', subjectId: 'os', estimatedMinutes: 30, orderIndex: 0 },
      ],
      prerequisites: [{ topicId: 't2', prerequisiteId: 't1' }],
      completedTopicIds: ['t0'],
      today: '2026-12-01',
      examDate: '2026-12-20',
      availability: baseAvail,
    });

    const learnTitles = plan.items.filter((i) => i.type === 'LEARN').map((i) => i.topicId);
    expect(learnTitles).not.toContain('t0');
    expect(learnTitles.indexOf('t1')).toBeLessThan(learnTitles.indexOf('t2'));
  });

  it('schedules nothing on rest days (Sunday=0) or blockedDates and respects 15% buffer', () => {
    const plan = generatePlan({
      topics: [{ id: 't1', name: 'OS', subjectId: 'os', estimatedMinutes: 100 }],
      prerequisites: [],
      completedTopicIds: [],
      today: '2026-12-05', // Saturday
      examDate: '2026-12-15',
      availability: baseAvail,
      blockedDates: ['2026-12-07'],
    });

    expect(plan.items.some((i) => i.date === '2026-12-06')).toBe(false); // Sunday
    expect(plan.items.some((i) => i.date === '2026-12-07')).toBe(false); // Blocked
    const perDay = new Map<string, number>();
    for (const it of plan.items) {
      perDay.set(it.date, (perDay.get(it.date) ?? 0) + it.plannedMinutes);
    }
    for (const mins of perDay.values()) {
      expect(mins).toBeLessThanOrEqual(51); // 60 * 0.85 = 51
    }
  });

  it('reports infeasible shortfall and suggestions deterministically', () => {
    const input = {
      topics: [
        { id: 't1', name: 'Big Topic 1', subjectId: 'os', estimatedMinutes: 300 },
        { id: 't2', name: 'Big Topic 2', subjectId: 'os', estimatedMinutes: 300 },
      ],
      prerequisites: [],
      completedTopicIds: [],
      today: '2026-12-01',
      examDate: '2026-12-10',
      availability: baseAvail,
    };
    const p1 = generatePlan(input);
    const p2 = generatePlan(input);
    expect(p1.feasibility.ok).toBe(false);
    expect(p1.feasibility.shortfallMinutes).toBeGreaterThan(0);
    expect(p1.feasibility.suggestions.length).toBeGreaterThan(0);
    expect(p1).toEqual(p2);
  });
});
