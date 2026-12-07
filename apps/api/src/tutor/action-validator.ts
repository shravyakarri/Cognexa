export type ValidatedTutorAction =
  | { type: 'OPEN_SYLLABUS_TOPIC'; topicQuery: string }
  | { type: 'OPEN_PYQ'; subjectCode?: string | null }
  | { type: 'OPEN_MISTAKES' }
  | { type: 'OPEN_PLANNER' }
  | { type: 'OPEN_INSIGHTS'; subjectCode?: string | null }
  | { type: 'PROPOSE_MOCK'; durationMinutes?: number | null };

function hasOnlyKeys(obj: Record<string, unknown>, allowed: string[]): boolean {
  const set = new Set(allowed);
  return Object.keys(obj).every((k) => set.has(k));
}

function isValidOptionalCode(val: unknown): val is string | null | undefined {
  if (val === undefined || val === null) return true;
  return typeof val === 'string' && val.trim().length > 0 && val.trim().length <= 32;
}

export function sanitizeAction(raw: unknown): ValidatedTutorAction | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.type !== 'string') return null;

  switch (obj.type) {
    case 'OPEN_SYLLABUS_TOPIC': {
      if (!hasOnlyKeys(obj, ['type', 'topicQuery'])) return null;
      if (typeof obj.topicQuery !== 'string') return null;
      const q = obj.topicQuery.trim();
      if (q.length === 0 || q.length > 200) return null;
      return { type: 'OPEN_SYLLABUS_TOPIC', topicQuery: q };
    }
    case 'OPEN_PYQ': {
      if (!hasOnlyKeys(obj, ['type', 'subjectCode'])) return null;
      if (!isValidOptionalCode(obj.subjectCode)) return null;
      return { type: 'OPEN_PYQ', subjectCode: obj.subjectCode ? obj.subjectCode.trim() : null };
    }
    case 'OPEN_MISTAKES':
      return hasOnlyKeys(obj, ['type']) ? { type: 'OPEN_MISTAKES' } : null;
    case 'OPEN_PLANNER':
      return hasOnlyKeys(obj, ['type']) ? { type: 'OPEN_PLANNER' } : null;
    case 'OPEN_INSIGHTS': {
      if (!hasOnlyKeys(obj, ['type', 'subjectCode'])) return null;
      if (!isValidOptionalCode(obj.subjectCode)) return null;
      return { type: 'OPEN_INSIGHTS', subjectCode: obj.subjectCode ? obj.subjectCode.trim() : null };
    }
    case 'PROPOSE_MOCK': {
      if (!hasOnlyKeys(obj, ['type', 'durationMinutes'])) return null;
      const d = obj.durationMinutes;
      if (d !== undefined && d !== null) {
        if (typeof d !== 'number' || !Number.isInteger(d) || d < 1 || d > 300) return null;
      }
      return { type: 'PROPOSE_MOCK', durationMinutes: d ?? null };
    }
    default:
      return null;
  }
}
