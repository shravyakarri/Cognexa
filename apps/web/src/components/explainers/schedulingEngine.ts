export type SchedulingAlgorithm = 'FCFS' | 'SJF' | 'SRTF' | 'RR' | 'PRIORITY';

export interface ProcessInput {
  pid: string;
  arrivalTime: number;
  burstTime: number;
  priority?: number;
}

export interface Step {
  time: number;
  running: string | null;
  queue: string[];
  completed: string[];
  note: string;
}

export interface ProcessMetric {
  pid: string;
  arrivalTime: number;
  burstTime: number;
  priority: number;
  completionTime: number;
  turnaroundTime: number;
  waitingTime: number;
}

export interface SimulationResult {
  steps: Step[];
  metrics: ProcessMetric[];
  avgWaitingTime: number;
  avgTurnaroundTime: number;
}

interface SimState {
  pid: string;
  arrivalTime: number;
  burstTime: number;
  priority: number;
  remaining: number;
  completionTime: number;
  order: number;
}

export function simulate(
  algorithm: SchedulingAlgorithm,
  processes: ProcessInput[],
  quantum = 2,
): SimulationResult {
  if (processes.length === 0) {
    return { steps: [], metrics: [], avgWaitingTime: 0, avgTurnaroundTime: 0 };
  }

  const states: SimState[] = processes.map((p, idx) => ({
    pid: p.pid,
    arrivalTime: Math.max(0, Math.floor(p.arrivalTime)),
    burstTime: Math.max(1, Math.floor(p.burstTime)),
    priority: Math.max(1, Math.floor(p.priority ?? 1)),
    remaining: Math.max(1, Math.floor(p.burstTime)),
    completionTime: 0,
    order: idx,
  }));

  const q = Math.max(1, Math.floor(quantum));
  const steps: Step[] = [];
  const readyQueue: SimState[] = [];
  const completedPids: string[] = [];
  let current: SimState | null = null;
  let quantumUsed = 0;
  let time = 0;

  const byArrival = [...states].sort((a, b) => a.arrivalTime - b.arrivalTime || a.order - b.order);
  let arrivalIdx = 0;

  const pickNext = (): SimState | null => {
    if (readyQueue.length === 0) return null;
    if (algorithm === 'FCFS' || algorithm === 'RR') {
      return readyQueue.shift() ?? null;
    }
    if (algorithm === 'SJF' || algorithm === 'SRTF') {
      readyQueue.sort((a, b) => a.remaining - b.remaining || a.arrivalTime - b.arrivalTime || a.order - b.order);
      return readyQueue.shift() ?? null;
    }
    // PRIORITY (lower number = higher priority)
    readyQueue.sort((a, b) => a.priority - b.priority || a.arrivalTime - b.arrivalTime || a.order - b.order);
    return readyQueue.shift() ?? null;
  };

  while (completedPids.length < states.length && time < 1000) {
    const arrivedNow: string[] = [];
    while (arrivalIdx < byArrival.length && byArrival[arrivalIdx].arrivalTime === time) {
      readyQueue.push(byArrival[arrivalIdx]);
      arrivedNow.push(byArrival[arrivalIdx].pid);
      arrivalIdx += 1;
    }

    let noteParts: string[] = [];
    if (arrivedNow.length > 0) {
      noteParts.push(`${arrivedNow.join(', ')} arrived and joined the ready queue.`);
    }

    // Preemption check for SRTF
    if (algorithm === 'SRTF' && current && readyQueue.length > 0) {
      readyQueue.sort((a, b) => a.remaining - b.remaining || a.arrivalTime - b.arrivalTime || a.order - b.order);
      if (readyQueue[0].remaining < current.remaining) {
        const preempted = current;
        readyQueue.push(preempted);
        current = readyQueue.shift() ?? null;
        noteParts.push(`${current?.pid} preempted ${preempted.pid} (shorter remaining time).`);
      }
    }

    if (!current) {
      current = pickNext();
      quantumUsed = 0;
      if (current) {
        noteParts.push(`${current.pid} started running on the CPU.`);
      } else {
        noteParts.push('CPU is idle waiting for the next process.');
      }
    } else if (noteParts.length === 0) {
      noteParts.push(`${current.pid} continues running (${current.remaining} left).`);
    }

    steps.push({
      time,
      running: current ? current.pid : null,
      queue: readyQueue.map((p) => p.pid),
      completed: [...completedPids],
      note: noteParts.join(' '),
    });

    if (current) {
      current.remaining -= 1;
      quantumUsed += 1;
      if (current.remaining === 0) {
        current.completionTime = time + 1;
        completedPids.push(current.pid);
        current = null;
        quantumUsed = 0;
      } else if (algorithm === 'RR' && quantumUsed >= q) {
        // Push any arrivals at time + 1 before re-queuing current? Standard RR: current goes to back
        readyQueue.push(current);
        current = null;
        quantumUsed = 0;
      }
    }

    time += 1;
  }

  const metrics: ProcessMetric[] = states.map((s) => {
    const turnaroundTime = s.completionTime - s.arrivalTime;
    const waitingTime = turnaroundTime - s.burstTime;
    return {
      pid: s.pid,
      arrivalTime: s.arrivalTime,
      burstTime: s.burstTime,
      priority: s.priority,
      completionTime: s.completionTime,
      turnaroundTime,
      waitingTime,
    };
  });

  const avgWaitingTime = Number(
    (metrics.reduce((sum, m) => sum + m.waitingTime, 0) / metrics.length).toFixed(2),
  );
  const avgTurnaroundTime = Number(
    (metrics.reduce((sum, m) => sum + m.turnaroundTime, 0) / metrics.length).toFixed(2),
  );

  return { steps, metrics, avgWaitingTime, avgTurnaroundTime };
}
