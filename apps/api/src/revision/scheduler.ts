export type Rating = 'AGAIN' | 'HARD' | 'GOOD' | 'EASY';

export interface SchedulableItem {
  easeFactor: number;
  intervalDays: number;
  reps: number;
  lapses: number;
}

export interface ScheduleResult {
  dueAt: Date;
  intervalDays: number;
  easeFactor: number;
  reps: number;
  lapses: number;
}

const MAX_INTERVAL_DAYS = 180;
const MIN_EASE = 1.3;

export function getEndOfTodayUtc(now: Date, timezone = 'UTC'): Date {
  try {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const dateStr = fmt.format(now); // YYYY-MM-DD
    return new Date(`${dateStr}T23:59:59.999Z`);
  } catch {
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999));
  }
}

export function getStartOfDayPlusDays(now: Date, days: number, timezone = 'UTC'): Date {
  let dateStr: string;
  try {
    dateStr = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
  } catch {
    dateStr = now.toISOString().slice(0, 10);
  }
  const base = new Date(`${dateStr}T00:00:00.000Z`);
  base.setUTCDate(base.getUTCDate() + days);
  if (base.getTime() <= now.getTime()) {
    return new Date(now.getTime() + days * 86_400_000);
  }
  return base;
}

export function schedule(
  item: SchedulableItem,
  rating: Rating,
  now: Date = new Date(),
  timezone = 'UTC',
): ScheduleResult {
  let ease = item.easeFactor || 2.5;
  let interval = item.intervalDays || 0;
  let reps = item.reps || 0;
  let lapses = item.lapses || 0;

  if (rating === 'AGAIN') {
    reps = 0;
    lapses += 1;
    interval = 1;
    ease = Math.max(MIN_EASE, Number((ease - 0.2).toFixed(2)));
  } else if (rating === 'HARD') {
    interval = Math.max(1, Math.round(interval * 1.2));
    ease = Math.max(MIN_EASE, Number((ease - 0.15).toFixed(2)));
  } else if (rating === 'GOOD') {
    interval = reps === 0 ? 1 : reps === 1 ? 3 : Math.round(interval * ease);
    reps += 1;
  } else {
    // EASY
    const goodBase = reps === 0 ? 1 : reps === 1 ? 3 : Math.round(interval * ease);
    interval = Math.max(1, Math.round(goodBase * 1.3));
    ease = Number((ease + 0.15).toFixed(2));
    reps += 1;
  }

  interval = Math.min(MAX_INTERVAL_DAYS, Math.max(1, interval));
  const dueAt = getStartOfDayPlusDays(now, interval, timezone);

  return {
    dueAt,
    intervalDays: interval,
    easeFactor: ease,
    reps,
    lapses,
  };
}
