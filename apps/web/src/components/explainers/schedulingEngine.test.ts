import { describe, expect, it } from 'vitest';
import { simulate } from './schedulingEngine';

describe('schedulingEngine', () => {
  it('simulates FCFS with an idle CPU gap', () => {
    const res = simulate('FCFS', [
      { pid: 'P1', arrivalTime: 0, burstTime: 2 },
      { pid: 'P2', arrivalTime: 4, burstTime: 3 },
    ]);
    expect(res.steps.map((s) => s.running)).toEqual(['P1', 'P1', null, null, 'P2', 'P2', 'P2']);
    expect(res.avgWaitingTime).toBe(0);
    expect(res.avgTurnaroundTime).toBe(2.5);
  });

  it('simulates SJF (non-preemptive) with ties broken by arrival', () => {
    const res = simulate('SJF', [
      { pid: 'P1', arrivalTime: 0, burstTime: 6 },
      { pid: 'P2', arrivalTime: 1, burstTime: 2 },
      { pid: 'P3', arrivalTime: 2, burstTime: 2 },
    ]);
    expect(res.steps.map((s) => s.running)).toEqual([
      'P1', 'P1', 'P1', 'P1', 'P1', 'P1', 'P2', 'P2', 'P3', 'P3',
    ]);
    expect(res.avgWaitingTime).toBe(3.67);
  });

  it('simulates SRTF with preemption', () => {
    const res = simulate('SRTF', [
      { pid: 'P1', arrivalTime: 0, burstTime: 5 },
      { pid: 'P2', arrivalTime: 1, burstTime: 2 },
    ]);
    expect(res.steps.map((s) => s.running)).toEqual(['P1', 'P2', 'P2', 'P1', 'P1', 'P1', 'P1']);
    expect(res.avgWaitingTime).toBe(1);
  });

  it('simulates Round Robin with quantum expiry', () => {
    const res = simulate(
      'RR',
      [
        { pid: 'P1', arrivalTime: 0, burstTime: 5 },
        { pid: 'P2', arrivalTime: 1, burstTime: 3 },
      ],
      2,
    );
    expect(res.steps.map((s) => s.running)).toEqual(['P1', 'P1', 'P2', 'P2', 'P1', 'P1', 'P2', 'P1']);
    expect(res.avgWaitingTime).toBe(3);
  });

  it('simulates Priority scheduling (lower number = higher priority)', () => {
    const res = simulate('PRIORITY', [
      { pid: 'P1', arrivalTime: 0, burstTime: 3, priority: 3 },
      { pid: 'P2', arrivalTime: 0, burstTime: 2, priority: 1 },
    ]);
    expect(res.steps.map((s) => s.running)).toEqual(['P2', 'P2', 'P1', 'P1', 'P1']);
    expect(res.avgWaitingTime).toBe(1);
  });
});
