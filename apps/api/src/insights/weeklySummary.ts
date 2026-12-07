export interface WeeklyEventsInput {
  sessions: Array<{ startedAt: Date; endedAt?: Date | null }>;
  completedTopics: Array<{ lastStudied: Date }>;
  answers: Array<{
    answeredAt: Date;
    isCorrect: boolean;
    subjectId: string;
    subjectName: string;
  }>;
  reviews: Array<{ reviewedAt: Date; rating: string; repsBefore?: number }>;
  mocks: Array<{ submittedAt: Date }>;
  mistakeNotes: Array<{ reason: string | null }>;
}

export interface Insight {
  code: string;
  text: string;
  evidence: Record<string, number | string>;
}

export interface WeeklyMetrics {
  minutesStudied: number;
  topicsCompleted: number;
  questionsAttempted: number;
  accuracyPct: number;
  revisionsReviewed: number;
  mocksTaken: number;
}

export interface SubjectAccuracy {
  subjectId: string;
  subjectName: string;
  attempted: number;
  accuracyPct: number | null;
  statusLabel: string;
}

export interface WeeklySummaryResult {
  weekStart: string;
  thisWeek: WeeklyMetrics;
  previousWeek: WeeklyMetrics;
  subjects: SubjectAccuracy[];
  insights: Insight[];
}

export function getMondayStr(date: Date, timezone = 'UTC'): string {
  let localDateStr: string;
  try {
    localDateStr = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    localDateStr = date.toISOString().slice(0, 10);
  }
  const d = new Date(`${localDateStr}T00:00:00.000Z`);
  const dow = d.getUTCDay(); // 0=Sun, 1=Mon...
  const diff = dow === 0 ? -6 : 1 - dow;
  d.setUTCDate(d.getUTCDate() + diff);
  return d.toISOString().slice(0, 10);
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function computeMetricsForRange(events: WeeklyEventsInput, startStr: string, endStr: string, tz: string): WeeklyMetrics {
  const inRange = (dt: Date) => {
    const m = getMondayStr(dt, tz);
    return m >= startStr && m < endStr;
  };

  let minutesStudied = 0;
  for (const s of events.sessions) {
    if (inRange(s.startedAt)) {
      const end = s.endedAt ?? new Date(s.startedAt.getTime() + 15 * 60_000);
      minutesStudied += Math.max(1, Math.round((end.getTime() - s.startedAt.getTime()) / 60_000));
    }
  }

  const topicsCompleted = events.completedTopics.filter((t) => inRange(t.lastStudied)).length;
  const weekAnswers = events.answers.filter((a) => inRange(a.answeredAt));
  const questionsAttempted = weekAnswers.length;
  const correct = weekAnswers.filter((a) => a.isCorrect).length;
  const accuracyPct = questionsAttempted > 0 ? Math.round((correct / questionsAttempted) * 100) : 0;
  const revisionsReviewed = events.reviews.filter((r) => inRange(r.reviewedAt)).length;
  const mocksTaken = events.mocks.filter((m) => inRange(m.submittedAt)).length;

  return { minutesStudied, topicsCompleted, questionsAttempted, accuracyPct, revisionsReviewed, mocksTaken };
}

export function buildWeeklySummary(
  events: WeeklyEventsInput,
  weekStartStr: string,
  timezone = 'UTC',
): WeeklySummaryResult {
  const nextWeekStr = addDays(weekStartStr, 7);
  const prevWeekStr = addDays(weekStartStr, -7);

  const thisWeek = computeMetricsForRange(events, weekStartStr, nextWeekStr, timezone);
  const previousWeek = computeMetricsForRange(events, prevWeekStr, weekStartStr, timezone);

  // Subject breakdown (min 5 questions)
  const subMap = new Map<string, { name: string; total: number; correct: number }>();
  for (const a of events.answers) {
    if (getMondayStr(a.answeredAt, timezone) === weekStartStr) {
      const cur = subMap.get(a.subjectId) ?? { name: a.subjectName, total: 0, correct: 0 };
      cur.total += 1;
      if (a.isCorrect) cur.correct += 1;
      subMap.set(a.subjectId, cur);
    }
  }

  const subjects: SubjectAccuracy[] = Array.from(subMap.entries()).map(([subjectId, st]) => {
    const enough = st.total >= 5;
    return {
      subjectId,
      subjectName: st.name,
      attempted: st.total,
      accuracyPct: enough ? Math.round((st.correct / st.total) * 100) : null,
      statusLabel: enough ? `${Math.round((st.correct / st.total) * 100)}%` : 'Not enough practice yet',
    };
  });

  const insights: Insight[] = [];
  const isQuiet =
    thisWeek.minutesStudied === 0 &&
    thisWeek.topicsCompleted === 0 &&
    thisWeek.questionsAttempted === 0 &&
    thisWeek.revisionsReviewed === 0 &&
    thisWeek.mocksTaken === 0;

  if (isQuiet) {
    insights.push({
      code: 'QUIET_WEEK',
      text: "Whenever you're ready, a 10-minute session is a good restart.",
      evidence: {},
    });
  } else {
    if (
      thisWeek.questionsAttempted >= 10 &&
      previousWeek.questionsAttempted >= 10 &&
      thisWeek.accuracyPct - previousWeek.accuracyPct >= 5
    ) {
      insights.push({
        code: 'ACCURACY_UP',
        text: `Your accuracy rose by ${thisWeek.accuracyPct - previousWeek.accuracyPct}% compared to last week.`,
        evidence: { thisWeekPct: thisWeek.accuracyPct, previousWeekPct: previousWeek.accuracyPct },
      });
    }

    const eligibleSubjects = subjects.filter((s) => s.attempted >= 10 && s.accuracyPct !== null);
    if (eligibleSubjects.length > 0) {
      const sorted = [...eligibleSubjects].sort((a, b) => (b.accuracyPct ?? 0) - (a.accuracyPct ?? 0));
      const best = sorted[0];
      insights.push({
        code: 'STRONG_SUBJECT',
        text: `${best.subjectName} is your strongest subject this week at ${best.accuracyPct}% accuracy.`,
        evidence: { attempted: best.attempted, accuracyPct: best.accuracyPct ?? 0 },
      });
      if (sorted.length > 1) {
        const focus = sorted[sorted.length - 1];
        insights.push({
          code: 'FOCUS_SUBJECT',
          text: `${focus.subjectName} is a good place to spend a bit more time.`,
          evidence: { attempted: focus.attempted, accuracyPct: focus.accuracyPct ?? 0 },
        });
      }
    }

    if (events.reviews.length >= 10) {
      const goodOrEasy = events.reviews.filter((r) => r.rating === 'GOOD' || r.rating === 'EASY').length;
      const pct = Math.round((goodOrEasy / events.reviews.length) * 100);
      if (pct >= 70) {
        insights.push({
          code: 'REVISION_WORKING',
          text: `Your spaced repetition is paying off: ${pct}% of reviewed items felt Good or Easy.`,
          evidence: { totalReviews: events.reviews.length, goodOrEasyPct: pct },
        });
      }
    }

    if (events.mistakeNotes.length >= 5) {
      const careless = events.mistakeNotes.filter(
        (n) => n.reason === 'CARELESS' || n.reason === 'TIME_PRESSURE',
      ).length;
      const pct = Math.round((careless / events.mistakeNotes.length) * 100);
      if (pct >= 40) {
        insights.push({
          code: 'CARELESS_PATTERN',
          text: `${pct}% of your tagged mistakes are from careless slips or time pressure. Slowing down on the first read can help.`,
          evidence: { totalNotes: events.mistakeNotes.length, patternPct: pct },
        });
      }
    }
  }

  return {
    weekStart: weekStartStr,
    thisWeek,
    previousWeek,
    subjects,
    insights: insights.slice(0, 3),
  };
}
