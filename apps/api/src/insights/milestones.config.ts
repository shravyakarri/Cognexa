export interface MilestoneDefinition {
  code: string;
  title: string;
  description: string;
  kind: 'topic' | 'subject' | 'mock' | 'tutor' | 'revision' | 'planner';
  threshold: number;
  icon: string;
}

export const MILESTONE_DEFINITIONS: MilestoneDefinition[] = [
  {
    code: 'FIRST_TOPIC',
    title: 'First concept unlocked',
    description: 'Completed your first GATE CSE topic.',
    kind: 'topic',
    threshold: 1,
    icon: '✦',
  },
  {
    code: 'SUBJECT_HALF',
    title: 'Halfway through a subject',
    description: 'Completed 50% of a subject’s topics.',
    kind: 'subject',
    threshold: 50,
    icon: '◐',
  },
  {
    code: 'SUBJECT_COMPLETE',
    title: 'Subject foundation complete',
    description: 'Completed 100% of a subject’s topics.',
    kind: 'subject',
    threshold: 100,
    icon: '●',
  },
  {
    code: 'FIRST_MOCK',
    title: 'First mock test completed',
    description: 'Submitted your first GATE-style mock test.',
    kind: 'mock',
    threshold: 1,
    icon: '⏱',
  },
  {
    code: 'MOCK_IMPROVED',
    title: 'Steady growth',
    description: 'Scored at least 10% higher than your previous mock test.',
    kind: 'mock',
    threshold: 10,
    icon: '▲',
  },
  {
    code: 'FIRST_HINT_SOLVE',
    title: 'Solved with guidance',
    description: 'Answered a question correctly after using a tutor hint.',
    kind: 'tutor',
    threshold: 1,
    icon: '✧',
  },
  {
    code: 'MISTAKE_TURNED',
    title: 'Mistake turned into strength',
    description: 'Rated a previously missed question as Good or Easy on its third review.',
    kind: 'revision',
    threshold: 3,
    icon: '↻',
  },
  {
    code: 'REVISION_30',
    title: 'Thoughtful reviewer',
    description: 'Completed 30 spaced-repetition reviews.',
    kind: 'revision',
    threshold: 30,
    icon: '◎',
  },
  {
    code: 'PLAN_ON_TRACK',
    title: 'Consistent planner',
    description: 'Completed at least one study plan item across 4 different weeks.',
    kind: 'planner',
    threshold: 4,
    icon: '◫',
  },
];
