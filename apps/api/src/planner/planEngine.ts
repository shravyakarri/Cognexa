import { createHash } from 'crypto';

export const PHASE_PROPORTIONS = {
  LEARN: 0.6,
  PRACTICE_REVISE: 0.25,
  MOCK_REVIEW: 0.15,
  BUFFER_RATIO: 0.15,
  REST_END_DAYS: 2,
} as const;

export interface PlanTopicInput {
  id: string;
  name: string;
  subjectId: string;
  estimatedMinutes: number;
  examWeightage?: number | null;
  orderIndex?: number;
}

export interface PrerequisiteEdge {
  topicId: string;
  prerequisiteId: string;
}

export interface PlanInput {
  topics: PlanTopicInput[];
  prerequisites: PrerequisiteEdge[];
  completedTopicIds: string[];
  dueReviewCount?: number;
  mockQuizzes?: Array<{ id: string; title: string; durationMinutes: number }>;
  today: string; // YYYY-MM-DD
  examDate: string; // YYYY-MM-DD
  availability: Record<string, number>; // "0".."6" (Sun..Sat) -> minutes
  blockedDates?: string[]; // YYYY-MM-DD
}

export interface GeneratedPlanItem {
  date: string; // YYYY-MM-DD
  type: 'LEARN' | 'PRACTICE' | 'REVISE' | 'MOCK' | 'MOCK_REVIEW' | 'REST';
  topicId?: string;
  quizId?: string;
  title: string;
  plannedMinutes: number;
  orderIndex: number;
}

export interface PlanFeasibility {
  ok: boolean;
  requiredMinutes: number;
  availableMinutes: number;
  shortfallMinutes: number;
  suggestions: string[];
  deferredTopics: string[];
}

export interface GeneratedPlan {
  items: GeneratedPlanItem[];
  summary: {
    totalDays: number;
    studyDays: number;
    totalPlannedMinutes: number;
    phases: { learnDays: number; practiceDays: number; mockDays: number };
  };
  feasibility: PlanFeasibility;
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function topologicalOrder(topics: PlanTopicInput[], edges: PrerequisiteEdge[]): PlanTopicInput[] {
  const byId = new Map(topics.map((t) => [t.id, t]));
  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();

  for (const t of topics) {
    inDegree.set(t.id, 0);
    adj.set(t.id, []);
  }

  for (const e of edges) {
    if (!byId.has(e.topicId) || !byId.has(e.prerequisiteId)) continue;
    adj.get(e.prerequisiteId)!.push(e.topicId);
    inDegree.set(e.topicId, (inDegree.get(e.topicId) ?? 0) + 1);
  }

  const ready: PlanTopicInput[] = topics.filter((t) => (inDegree.get(t.id) ?? 0) === 0);
  const sortReady = () =>
    ready.sort((a, b) => {
      const wa = a.examWeightage ?? -1;
      const wb = b.examWeightage ?? -1;
      if (wa !== wb) return wb - wa;
      return (a.orderIndex ?? 0) - (b.orderIndex ?? 0);
    });

  sortReady();
  const result: PlanTopicInput[] = [];
  while (ready.length > 0) {
    const cur = ready.shift()!;
    result.push(cur);
    for (const dep of adj.get(cur.id) ?? []) {
      const nextDeg = (inDegree.get(dep) ?? 1) - 1;
      inDegree.set(dep, nextDeg);
      if (nextDeg === 0) {
        ready.push(byId.get(dep)!);
        sortReady();
      }
    }
  }
  return result;
}

export function generatePlan(input: PlanInput): GeneratedPlan {
  const blocked = new Set(input.blockedDates ?? []);
  const completed = new Set(input.completedTopicIds);
  const studyDays: Array<{ date: string; capacity: number }> = [];

  let cursor = input.today;
  while (cursor < input.examDate) {
    const dow = String(new Date(`${cursor}T00:00:00.000Z`).getUTCDay());
    const rawCap = Math.max(0, input.availability[dow] ?? 0);
    const effectiveCap = blocked.has(cursor) || rawCap === 0 ? 0 : Math.floor(rawCap * (1 - PHASE_PROPORTIONS.BUFFER_RATIO));
    if (effectiveCap > 0) {
      studyDays.push({ date: cursor, capacity: effectiveCap });
    }
    cursor = addDays(cursor, 1);
  }

  const totalStudyDays = studyDays.length;
  const restEnd = Math.min(PHASE_PROPORTIONS.REST_END_DAYS, Math.max(0, totalStudyDays - 1));
  const activeDays = studyDays.slice(0, totalStudyDays - restEnd);
  const restDays = studyDays.slice(totalStudyDays - restEnd);

  const mockDaysCount = activeDays.length >= 14 ? Math.max(2, Math.round(activeDays.length * PHASE_PROPORTIONS.MOCK_REVIEW)) : Math.max(1, Math.round(activeDays.length * PHASE_PROPORTIONS.MOCK_REVIEW));
  const practiceDaysCount = Math.round(activeDays.length * PHASE_PROPORTIONS.PRACTICE_REVISE);
  const learnDaysCount = Math.max(1, activeDays.length - mockDaysCount - practiceDaysCount);

  const orderedTopics = topologicalOrder(input.topics, input.prerequisites).filter((t) => !completed.has(t.id));
  const items: GeneratedPlanItem[] = [];
  const usedPerDay = new Map<string, number>();
  const addItem = (item: Omit<GeneratedPlanItem, 'orderIndex'>) => {
    const dayItems = items.filter((i) => i.date === item.date).length;
    items.push({ ...item, orderIndex: dayItems + 1 });
    usedPerDay.set(item.date, (usedPerDay.get(item.date) ?? 0) + item.plannedMinutes);
  };

  let dayIdx = 0;
  const deferredTopics: string[] = [];
  const topicFinishDayIdx = new Map<string, number>();

  for (const topic of orderedTopics) {
    let remaining = topic.estimatedMinutes || 60;
    while (remaining > 0 && dayIdx < activeDays.length) {
      const day = activeDays[dayIdx];
      const used = usedPerDay.get(day.date) ?? 0;
      const free = day.capacity - used;
      if (free <= 0) {
        dayIdx += 1;
        continue;
      }
      const chunk = Math.min(remaining, free);
      addItem({
        date: day.date,
        type: 'LEARN',
        topicId: topic.id,
        title: remaining < topic.estimatedMinutes ? `${topic.name} (cont.)` : topic.name,
        plannedMinutes: chunk,
      });
      remaining -= chunk;
      if (remaining === 0) {
        topicFinishDayIdx.set(topic.id, dayIdx);
      } else {
        dayIdx += 1;
      }
    }
    if (remaining > 0) {
      deferredTopics.push(topic.name);
    }
  }

  // Schedule PRACTICE 1-3 days after each learned topic
  for (const [topicId, finishIdx] of topicFinishDayIdx.entries()) {
    const topic = orderedTopics.find((t) => t.id === topicId);
    if (!topic) continue;
    for (let offset = 1; offset <= 3; offset++) {
      const target = activeDays[finishIdx + offset];
      if (!target) break;
      const free = target.capacity - (usedPerDay.get(target.date) ?? 0);
      if (free >= 20) {
        addItem({
          date: target.date,
          type: 'PRACTICE',
          topicId,
          title: `PYQ Practice: ${topic.name}`,
          plannedMinutes: Math.min(30, free),
        });
        break;
      }
    }
  }

  // Schedule REVISE session if dueReviewCount > 0
  if ((input.dueReviewCount ?? 0) > 0 && activeDays.length > 0) {
    const d0 = activeDays[0];
    const free = d0.capacity - (usedPerDay.get(d0.date) ?? 0);
    if (free >= 15) {
      addItem({
        date: d0.date,
        type: 'REVISE',
        title: `Revision session (${input.dueReviewCount} due)`,
        plannedMinutes: Math.min(20, free),
      });
    }
  }

  // Schedule MOCK + MOCK_REVIEW in final phase
  const mockStartIdx = Math.max(0, activeDays.length - mockDaysCount);
  const mocks = input.mockQuizzes ?? [];
  if (mocks.length > 0 && mockStartIdx < activeDays.length) {
    const mockDay = activeDays[mockStartIdx];
    const mock = mocks[0];
    addItem({
      date: mockDay.date,
      type: 'MOCK',
      quizId: mock.id,
      title: mock.title,
      plannedMinutes: Math.min(mock.durationMinutes, mockDay.capacity),
    });
    const reviewDay = activeDays[Math.min(activeDays.length - 1, mockStartIdx + 1)];
    if (reviewDay && reviewDay.date !== mockDay.date) {
      addItem({
        date: reviewDay.date,
        type: 'MOCK_REVIEW',
        quizId: mock.id,
        title: `Review mock results: ${mock.title}`,
        plannedMinutes: Math.min(45, reviewDay.capacity),
      });
    }
  }

  // Light rest / revision on final 2 days
  for (const rd of restDays) {
    addItem({
      date: rd.date,
      type: 'REST',
      title: 'Light revision & rest before exam',
      plannedMinutes: Math.min(30, rd.capacity),
    });
  }

  const availableMinutes = activeDays.reduce((s, d) => s + d.capacity, 0);
  const requiredMinutes = orderedTopics.reduce((s, t) => s + (t.estimatedMinutes || 60), 0);
  const shortfallMinutes = Math.max(0, requiredMinutes - availableMinutes);
  const ok = shortfallMinutes === 0 && deferredTopics.length === 0;

  const suggestions: string[] = [];
  if (!ok && activeDays.length > 0) {
    const extraPerDay = Math.ceil(shortfallMinutes / activeDays.length);
    suggestions.push(`+${extraPerDay} min/day`);
    suggestions.push('Focus on highest weightage topics first');
    suggestions.push('Move the exam date if you have flexibility');
  }

  return {
    items,
    summary: {
      totalDays: totalStudyDays,
      studyDays: activeDays.length,
      totalPlannedMinutes: items.reduce((s, i) => s + i.plannedMinutes, 0),
      phases: { learnDays: learnDaysCount, practiceDays: practiceDaysCount, mockDays: mockDaysCount },
    },
    feasibility: {
      ok,
      requiredMinutes,
      availableMinutes,
      shortfallMinutes,
      suggestions,
      deferredTopics,
    },
  };
}

export function computePlanDiff(
  oldFuture: Array<{ date: string; type: string; title: string }>,
  newFuture: Array<{ date: string; type: string; title: string }>,
) {
  const oldByTitle = new Map(oldFuture.map((i) => [`${i.type}:${i.title}`, i.date]));
  const newByTitle = new Map(newFuture.map((i) => [`${i.type}:${i.title}`, i.date]));

  const added: string[] = [];
  const moved: string[] = [];
  const removed: string[] = [];

  for (const [k, date] of newByTitle.entries()) {
    const prevDate = oldByTitle.get(k);
    if (!prevDate) added.push(`${k} on ${date}`);
    else if (prevDate !== date) moved.push(`${k}: ${prevDate} → ${date}`);
  }
  for (const [k, date] of oldByTitle.entries()) {
    if (!newByTitle.has(k)) removed.push(`${k} (was ${date})`);
  }

  const diffHash = createHash('sha256')
    .update(JSON.stringify({ added, moved, removed }))
    .digest('hex')
    .slice(0, 16);

  return { added, moved, removed, diffHash };
}
