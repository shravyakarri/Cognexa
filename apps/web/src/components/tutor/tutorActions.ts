export type TutorAction =
  | { type: 'OPEN_SYLLABUS_TOPIC'; topicQuery: string }
  | { type: 'OPEN_PYQ'; subjectCode?: string | null }
  | { type: 'OPEN_MISTAKES' }
  | { type: 'OPEN_PLANNER' }
  | { type: 'OPEN_INSIGHTS'; subjectCode?: string | null }
  | { type: 'PROPOSE_MOCK'; durationMinutes?: number | null };

export function parseValidTutorAction(raw: unknown): TutorAction | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  switch (obj.type) {
    case 'OPEN_SYLLABUS_TOPIC':
      return typeof obj.topicQuery === 'string' && obj.topicQuery.trim().length > 0
        ? { type: 'OPEN_SYLLABUS_TOPIC', topicQuery: obj.topicQuery.trim() }
        : null;
    case 'OPEN_PYQ':
      return {
        type: 'OPEN_PYQ',
        subjectCode: typeof obj.subjectCode === 'string' ? obj.subjectCode : null,
      };
    case 'OPEN_MISTAKES':
      return { type: 'OPEN_MISTAKES' };
    case 'OPEN_PLANNER':
      return { type: 'OPEN_PLANNER' };
    case 'OPEN_INSIGHTS':
      return {
        type: 'OPEN_INSIGHTS',
        subjectCode: typeof obj.subjectCode === 'string' ? obj.subjectCode : null,
      };
    case 'PROPOSE_MOCK':
      return {
        type: 'PROPOSE_MOCK',
        durationMinutes: typeof obj.durationMinutes === 'number' ? obj.durationMinutes : null,
      };
    default:
      return null;
  }
}

export interface SubjectLike {
  id: string;
  name: string;
  code: string;
  units: Array<{ id: string; name: string; topics: Array<{ id: string; name: string }> }>;
}

export type TopicResolution =
  | { status: 'found'; subject: SubjectLike; topic: { id: string; name: string } }
  | { status: 'ambiguous'; matches: Array<{ subject: SubjectLike; topic: { id: string; name: string } }> }
  | { status: 'not-found' };

export function resolveTopicFromSubjects(subjects: SubjectLike[], topicQuery: string): TopicResolution {
  const q = topicQuery.trim().toLowerCase();
  if (!q) return { status: 'not-found' };

  const exact: Array<{ subject: SubjectLike; topic: { id: string; name: string } }> = [];
  const partial: Array<{ subject: SubjectLike; topic: { id: string; name: string } }> = [];

  for (const subject of subjects) {
    for (const unit of subject.units) {
      for (const topic of unit.topics) {
        const nameLower = topic.name.toLowerCase();
        if (nameLower === q) exact.push({ subject, topic });
        else if (nameLower.includes(q)) partial.push({ subject, topic });
      }
    }
  }

  const hits = exact.length > 0 ? exact : partial;
  if (hits.length === 0) return { status: 'not-found' };
  if (hits.length === 1) return { status: 'found', subject: hits[0].subject, topic: hits[0].topic };
  return { status: 'ambiguous', matches: hits };
}

export function resolveSubjectIdByCode(subjects: SubjectLike[], code?: string | null): string | null {
  if (!code?.trim()) return null;
  const target = code.trim().toUpperCase();
  const hit = subjects.find((s) => s.code.toUpperCase() === target);
  return hit ? hit.id : null;
}
