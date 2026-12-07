import { describe, expect, it } from 'vitest';
import { getEndOfTodayUtc, schedule } from './scheduler';

describe('scheduler (simplified SM-2)', () => {
  const fixedNow = new Date('2026-12-05T10:00:00.000Z');
  const fresh = { easeFactor: 2.5, intervalDays: 0, reps: 0, lapses: 0 };

  it('schedules GOOD progression: 1 -> 3 -> ~8 days', () => {
    const r1 = schedule(fresh, 'GOOD', fixedNow);
    expect(r1.intervalDays).toBe(1);
    expect(r1.reps).toBe(1);
    expect(r1.dueAt.toISOString()).toBe('2026-12-06T00:00:00.000Z');

    const r2 = schedule(r1, 'GOOD', fixedNow);
    expect(r2.intervalDays).toBe(3);
    expect(r2.reps).toBe(2);

    const r3 = schedule(r2, 'GOOD', fixedNow);
    expect(r3.intervalDays).toBe(8);
    expect(r3.reps).toBe(3);
  });

  it('resets reps and increments lapses on AGAIN with ease floor 1.3', () => {
    const lowEase = { easeFactor: 1.35, intervalDays: 10, reps: 3, lapses: 1 };
    const r = schedule(lowEase, 'AGAIN', fixedNow);
    expect(r.reps).toBe(0);
    expect(r.lapses).toBe(2);
    expect(r.intervalDays).toBe(1);
    expect(r.easeFactor).toBe(1.3);
  });

  it('handles HARD and EASY and caps interval at 180 days', () => {
    const high = { easeFactor: 2.5, intervalDays: 150, reps: 5, lapses: 0 };
    expect(schedule(high, 'EASY', fixedNow).intervalDays).toBe(180);
    expect(schedule({ easeFactor: 2.5, intervalDays: 10, reps: 2, lapses: 0 }, 'HARD', fixedNow).intervalDays).toBe(12);
  });

  it('never produces a past dueAt and respects timezone day boundary', () => {
    const r = schedule(fresh, 'GOOD', fixedNow, 'Asia/Kolkata');
    expect(r.dueAt.getTime()).toBeGreaterThan(fixedNow.getTime());
    expect(getEndOfTodayUtc(fixedNow, 'UTC').toISOString()).toBe('2026-12-05T23:59:59.999Z');
  });
});
