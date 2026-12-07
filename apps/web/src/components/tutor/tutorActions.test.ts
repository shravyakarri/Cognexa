import { describe, expect, it } from 'vitest';
import { parseValidTutorAction, resolveSubjectIdByCode, resolveTopicFromSubjects } from './tutorActions';

describe('parseValidTutorAction', () => {
  it('accepts supported semantic actions with valid payloads', () => {
    expect(parseValidTutorAction({ type: 'OPEN_SYLLABUS_TOPIC', topicQuery: 'deadlocks' })).toEqual({
      type: 'OPEN_SYLLABUS_TOPIC',
      topicQuery: 'deadlocks',
    });
    expect(parseValidTutorAction({ type: 'OPEN_PYQ', subjectCode: 'DBMS' })).toEqual({
      type: 'OPEN_PYQ',
      subjectCode: 'DBMS',
    });
    expect(parseValidTutorAction({ type: 'OPEN_MISTAKES' })).toEqual({ type: 'OPEN_MISTAKES' });
    expect(parseValidTutorAction({ type: 'PROPOSE_MOCK', durationMinutes: 30 })).toEqual({
      type: 'PROPOSE_MOCK',
      durationMinutes: 30,
    });
  });

  it('rejects unsupported, admin, or malformed actions', () => {
    expect(parseValidTutorAction({ type: 'ADMIN_DELETE' })).toBeNull();
    expect(parseValidTutorAction({ type: 'OPEN_SYLLABUS_TOPIC', topicQuery: '' })).toBeNull();
    expect(parseValidTutorAction(null)).toBeNull();
  });

  it('resolves unique, ambiguous, and missing syllabus topics', () => {
    const subjects = [
      {
        id: 's1',
        name: 'Operating Systems',
        code: 'OS',
        units: [{ id: 'u1', name: 'Core', topics: [{ id: 't1', name: 'Deadlocks' }, { id: 't2', name: 'CPU Scheduling' }, { id: 't3', name: 'Process Scheduling' }] }],
      },
    ];
    expect(resolveTopicFromSubjects(subjects, 'deadlocks').status).toBe('found');
    expect(resolveTopicFromSubjects(subjects, 'scheduling').status).toBe('ambiguous');
    expect(resolveTopicFromSubjects(subjects, 'quantum computing').status).toBe('not-found');
    expect(resolveSubjectIdByCode(subjects, 'os')).toBe('s1');
    expect(resolveSubjectIdByCode(subjects, 'UNKNOWN')).toBeNull();
  });
});
