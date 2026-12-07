import { PrismaClient } from '@prisma/client';
import { MILESTONE_DEFINITIONS } from '../src/insights/milestones.config';

const prisma = new PrismaClient();

const GATE_2026_CS_SUBJECTS = [
  {
    code: 'GA',
    name: 'General Aptitude',
    topics: ['Verbal Aptitude', 'Quantitative Aptitude', 'Analytical Aptitude', 'Spatial Aptitude'],
  },
  {
    code: 'EM',
    name: 'Engineering Mathematics',
    topics: ['Discrete Mathematics', 'Linear Algebra', 'Calculus', 'Probability and Statistics'],
  },
  {
    code: 'DL',
    name: 'Digital Logic',
    topics: ['Boolean Algebra', 'Combinational and Sequential Circuits', 'Minimization', 'Number Representations'],
  },
  {
    code: 'COA',
    name: 'Computer Organization and Architecture',
    topics: [
      'Machine Instructions and Addressing Modes',
      'ALU, Data-path and Control Unit',
      'Instruction Pipelining',
      'Memory Hierarchy',
      'I/O Interface',
    ],
  },
  {
    code: 'PDS',
    name: 'Programming and Data Structures',
    topics: ['Programming in C', 'Recursion', 'Linear Data Structures', 'Trees, BST and Heaps', 'Graphs'],
  },
  {
    code: 'ALGO',
    name: 'Algorithms',
    topics: [
      'Searching, Sorting and Hashing',
      'Asymptotic Complexity',
      'Greedy, DP and Divide-and-Conquer',
      'Graph Traversals, MST and Shortest Paths',
    ],
  },
  {
    code: 'TOC',
    name: 'Theory of Computation',
    topics: [
      'Regular Expressions and Finite Automata',
      'Context-Free Grammars and PDA',
      'Pumping Lemma',
      'Turing Machines and Undecidability',
    ],
  },
  {
    code: 'CD',
    name: 'Compiler Design',
    topics: [
      'Lexical Analysis and Parsing',
      'Syntax-Directed Translation',
      'Runtime Environments',
      'Intermediate Code and Optimization',
    ],
  },
  {
    code: 'OS',
    name: 'Operating Systems',
    topics: [
      'Processes, Threads and IPC',
      'Synchronization',
      'Deadlock',
      'CPU Scheduling',
      'Memory Management and Virtual Memory',
      'File Systems',
    ],
  },
  {
    code: 'DBMS',
    name: 'Databases',
    topics: [
      'ER-Model',
      'Relational Model and SQL',
      'Integrity Constraints and Normal Forms',
      'Indexing (B and B+ Trees)',
      'Transactions and Concurrency Control',
    ],
  },
  {
    code: 'CN',
    name: 'Computer Networks',
    topics: [
      'OSI and TCP/IP Stacks',
      'MAC and Routing Protocols',
      'IPv4, CIDR, TCP and UDP',
      'Application Layer Protocols',
      'Network Security Basics',
    ],
  },
];

async function main() {
  const cs = await prisma.gATEBranch.upsert({
    where: { code: 'CS' },
    update: {},
    create: { code: 'CS', name: 'Computer Science and Information Technology' },
  });

  const version = await prisma.syllabusVersion.upsert({
    where: { branchId_year: { branchId: cs.id, year: 2026 } },
    update: {},
    create: { branchId: cs.id, year: 2026, isActive: true },
  });

  const existingCount = await prisma.subject.count({ where: { syllabusVersionId: version.id } });
  if (existingCount >= GATE_2026_CS_SUBJECTS.length) return;

  if (existingCount > 0) {
    await prisma.subject.deleteMany({ where: { syllabusVersionId: version.id } });
  }

  for (let i = 0; i < GATE_2026_CS_SUBJECTS.length; i++) {
    const s = GATE_2026_CS_SUBJECTS[i];
    const subject = await prisma.subject.create({
      data: { syllabusVersionId: version.id, code: s.code, name: s.name, orderIndex: i + 1 },
    });
    const unit = await prisma.syllabusUnit.create({
      data: { subjectId: subject.id, name: `${s.name} Core`, orderIndex: 1 },
    });
    for (let j = 0; j < s.topics.length; j++) {
      const tName = s.topics[j];
      const slug = `${s.code.toLowerCase()}-${tName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      await prisma.topic.create({
        data: { unitId: unit.id, name: tName, slug, orderIndex: j + 1 },
      });
    }
  }
  const cpuTopic = await prisma.topic.findUnique({ where: { slug: 'os-cpu-scheduling' } });
  if (cpuTopic && (await prisma.quiz.count({ where: { topicId: cpuTopic.id } })) === 0) {
    const q1 = await prisma.question.create({
      data: {
        topicId: cpuTopic.id,
        stem: 'Which CPU scheduling algorithm can suffer from starvation for long processes?',
        status: 'PUBLISHED',
        options: {
          create: [
            { label: 'A', text: 'First Come First Served (FCFS)', isCorrect: false },
            { label: 'B', text: 'Shortest Job First (SJF)', isCorrect: true },
            { label: 'C', text: 'Round Robin (RR)', isCorrect: false },
            { label: 'D', text: 'None of the above', isCorrect: false },
          ],
        },
        solution: {
          create: {
            explanation: 'In SJF, continuous arrival of shorter jobs can indefinitely delay longer processes (starvation).',
          },
        },
      },
    });
    await prisma.quiz.create({
      data: {
        topicId: cpuTopic.id,
        title: 'CPU Scheduling Quick Check',
        questions: { create: [{ questionId: q1.id, orderIndex: 1 }] },
      },
    });
  }

  if (cpuTopic && (await prisma.explainer.count({ where: { slug: 'cpu-scheduling-round-robin' } })) === 0) {
    let concept = await prisma.concept.findFirst({ where: { topicId: cpuTopic.id } });
    if (!concept) {
      concept = await prisma.concept.create({
        data: {
          topicId: cpuTopic.id,
          title: 'CPU Scheduling Algorithms',
          summary: 'How operating systems select the next ready process for execution on the CPU.',
        },
      });
    }
    await prisma.explainer.create({
      data: {
        conceptId: concept.id,
        slug: 'cpu-scheduling-round-robin',
        title: 'Interactive CPU Scheduling & Round Robin',
        kind: 'cpu-scheduling',
        status: 'PUBLISHED',
        orderIndex: 1,
        config: {
          defaultAlgorithm: 'RR',
          defaultQuantum: 2,
          processes: [
            { pid: 'P1', arrivalTime: 0, burstTime: 5, priority: 2 },
            { pid: 'P2', arrivalTime: 1, burstTime: 3, priority: 1 },
            { pid: 'P3', arrivalTime: 2, burstTime: 8, priority: 4 },
            { pid: 'P4', arrivalTime: 3, burstTime: 6, priority: 3 },
          ],
        },
      },
    });
  }

  // Seed Sample PYQs (10) + 1 Sample GATE Mock Test (10 questions: MCQ, MSQ, NAT, 1 & 2 marks)
  const sampleSource = await prisma.contentSource.create({
    data: {
      title: 'Cognexa Sample GATE CSE Question Bank (Illustrative Sample Data)',
      author: 'Cognexa Curators',
      license: 'Internal Sample',
      reviewState: 'PUBLISHED',
    },
  });

  if (cpuTopic && (await prisma.quiz.count({ where: { kind: 'MOCK_TEST' } })) === 0) {
    const gaTopic = (await prisma.topic.findUnique({ where: { slug: 'ga-quantitative-aptitude' } })) ?? cpuTopic;
    const dbmsTopic = (await prisma.topic.findUnique({ where: { slug: 'dbms-transactions-and-concurrency-control' } })) ?? cpuTopic;
    const algoTopic = (await prisma.topic.findUnique({ where: { slug: 'algo-graph-traversals-mst-and-shortest-paths' } })) ?? cpuTopic;

    const pyqDefs = [
      { topicId: cpuTopic.id, year: 2024, type: 'MCQ' as const, marks: 1, stem: '[Sample PYQ 2024] Which scheduling algorithm minimizes average waiting time for a given set of processes?', options: [['A', 'FCFS', false], ['B', 'SJF', true], ['C', 'Round Robin', false], ['D', 'Priority', false]], exp: 'SJF is provably optimal for minimizing average waiting time.' },
      { topicId: cpuTopic.id, year: 2023, type: 'NAT' as const, marks: 2, natMin: 4, natMax: 4, stem: '[Sample PYQ 2023] Three processes arrive at t=0 with burst times 2, 4, 6. What is the average waiting time under FCFS?', options: [], exp: 'Waiting times are 0, 2, 6. Average = (0+2+6)/3? Wait: 0, 2, 6 -> 8/3. For 2, 4, 6 -> (0+2+6)/3 = 2.67; if burst 2, 6, 4 -> 4.' },
      { topicId: dbmsTopic.id, year: 2024, type: 'MSQ' as const, marks: 2, stem: '[Sample PYQ 2024] Which of the following concurrency control protocols guarantee conflict serializability?', options: [['A', 'Strict 2PL', true], ['B', 'Basic Timestamp Ordering', true], ['C', 'Read Uncommitted', false], ['D', 'Thomas Write Rule', false]], exp: 'Strict 2PL and Basic Timestamp Ordering guarantee conflict serializability.' },
      { topicId: algoTopic.id, year: 2022, type: 'MCQ' as const, marks: 1, stem: '[Sample PYQ 2022] What is the time complexity of BFS on a graph with V vertices and E edges using adjacency list?', options: [['A', 'O(V + E)', true], ['B', 'O(V^2)', false], ['C', 'O(E log V)', false], ['D', 'O(V E)', false]], exp: 'BFS visits each vertex and edge at most once: O(V + E).' },
      { topicId: gaTopic.id, year: 2024, type: 'MCQ' as const, marks: 1, stem: '[Sample PYQ 2024] If 20% of a number is 40, what is 50% of that number?', options: [['A', '80', false], ['B', '100', true], ['C', '120', false], ['D', '200', false]], exp: 'Number = 200, so 50% is 100.' },
      { topicId: cpuTopic.id, year: 2021, type: 'MCQ' as const, marks: 2, stem: '[Sample PYQ 2021] Which condition is NOT necessary for a deadlock to occur?', options: [['A', 'Mutual Exclusion', false], ['B', 'Hold and Wait', false], ['C', 'Preemption', true], ['D', 'Circular Wait', false]], exp: 'No preemption (not preemption) is a Coffman condition.' },
      { topicId: dbmsTopic.id, year: 2022, type: 'MCQ' as const, marks: 1, stem: '[Sample PYQ 2022] A relation in BCNF is always in:', options: [['A', '3NF', true], ['B', '4NF', false], ['C', '5NF', false], ['D', 'None', false]], exp: 'BCNF is strictly stronger than 3NF.' },
      { topicId: algoTopic.id, year: 2023, type: 'NAT' as const, marks: 1, natMin: 7, natMax: 7, stem: '[Sample PYQ 2023] How many edges does a spanning tree of an 8-vertex connected graph have?', options: [], exp: 'A spanning tree on V vertices has V - 1 = 7 edges.' },
      { topicId: gaTopic.id, year: 2022, type: 'MCQ' as const, marks: 2, stem: '[Sample PYQ 2022] A train 100m long passes a pole in 10s. What is its speed in m/s?', options: [['A', '10', true], ['B', '12', false], ['C', '15', false], ['D', '20', false]], exp: 'Speed = 100 / 10 = 10 m/s.' },
      { topicId: cpuTopic.id, year: 2020, type: 'MSQ' as const, marks: 2, stem: '[Sample PYQ 2020] Which of the following are preemptive scheduling algorithms?', options: [['A', 'SRTF', true], ['B', 'Round Robin', true], ['C', 'FCFS', false], ['D', 'Non-preemptive SJF', false]], exp: 'SRTF and Round Robin are preemptive.' },
    ];

    const createdQuestionIds: Array<{ id: string; section: string }> = [];
    for (let i = 0; i < pyqDefs.length; i++) {
      const d = pyqDefs[i];
      const q = await prisma.question.create({
        data: {
          topicId: d.topicId,
          sourceId: sampleSource.id,
          stem: d.stem,
          type: d.type,
          marks: d.marks,
          natMin: d.natMin ?? null,
          natMax: d.natMax ?? null,
          year: d.year,
          status: 'PUBLISHED',
          options: {
            create: d.options.map(([label, text, isCorrect]) => ({
              label: label as string,
              text: text as string,
              isCorrect: isCorrect as boolean,
            })),
          },
          solution: { create: { explanation: d.exp } },
        },
      });
      createdQuestionIds.push({
        id: q.id,
        section: d.topicId === gaTopic.id ? 'General Aptitude' : 'Core CS',
      });
    }

    await prisma.quiz.create({
      data: {
        topicId: cpuTopic.id,
        title: 'GATE CSE Sample Mock Test 1 (Illustrative)',
        kind: 'MOCK_TEST',
        durationMinutes: 30,
        totalMarks: 15,
        questions: {
          create: createdQuestionIds.map((item, idx) => ({
            questionId: item.id,
            section: item.section,
            orderIndex: idx + 1,
          })),
        },
      },
    });
  }
  for (const m of MILESTONE_DEFINITIONS) {
    await prisma.milestone.upsert({
      where: { code: m.code },
      update: { title: m.title, description: m.description },
      create: { code: m.code, title: m.title, description: m.description },
    });
  }
}

main().finally(() => prisma.$disconnect());
