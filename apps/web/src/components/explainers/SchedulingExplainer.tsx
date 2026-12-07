import { useEffect, useMemo, useState } from 'react';
import { ProcessInput, SchedulingAlgorithm, simulate } from './schedulingEngine';

export interface SchedulingConfig {
  defaultAlgorithm?: SchedulingAlgorithm;
  defaultQuantum?: number;
  processes?: ProcessInput[];
}

interface SchedulingExplainerProps {
  config: SchedulingConfig;
  onAskTutor?: (prompt: string) => void;
}

const DEFAULT_PROCESSES: ProcessInput[] = [
  { pid: 'P1', arrivalTime: 0, burstTime: 5, priority: 2 },
  { pid: 'P2', arrivalTime: 1, burstTime: 3, priority: 1 },
  { pid: 'P3', arrivalTime: 2, burstTime: 8, priority: 4 },
  { pid: 'P4', arrivalTime: 3, burstTime: 6, priority: 3 },
];

const PID_STYLE_CLASSES = [
  'gantt-block--c0',
  'gantt-block--c1',
  'gantt-block--c2',
  'gantt-block--c3',
  'gantt-block--c4',
  'gantt-block--c5',
  'gantt-block--c6',
  'gantt-block--c7',
];

export function SchedulingExplainer({ config, onAskTutor }: SchedulingExplainerProps) {
  const [algorithm, setAlgorithm] = useState<SchedulingAlgorithm>(config.defaultAlgorithm ?? 'RR');
  const [quantum, setQuantum] = useState<number>(config.defaultQuantum ?? 2);
  const [processes, setProcesses] = useState<ProcessInput[]>(
    config.processes && config.processes.length > 0 ? config.processes : DEFAULT_PROCESSES,
  );
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.5 | 1 | 2>(1);
  const [tryMode, setTryMode] = useState(false);
  const [prediction, setPrediction] = useState('');
  const [revealed, setRevealed] = useState(false);

  const result = useMemo(() => simulate(algorithm, processes, quantum), [algorithm, processes, quantum]);
  const totalSteps = result.steps.length;
  const currentStep = result.steps[Math.min(stepIdx, Math.max(0, totalSteps - 1))];

  useEffect(() => {
    setStepIdx(0);
    setPlaying(false);
  }, [algorithm, quantum, processes]);

  useEffect(() => {
    if (!playing || totalSteps === 0) return;
    if (stepIdx >= totalSteps - 1) {
      setPlaying(false);
      return;
    }
    const ms = Math.round(700 / speed);
    const timer = window.setTimeout(() => setStepIdx((i) => Math.min(i + 1, totalSteps - 1)), ms);
    return () => window.clearTimeout(timer);
  }, [playing, stepIdx, totalSteps, speed]);

  function handleKeyDown(e: React.KeyboardEvent) {
    const tag = (e.target as HTMLElement).tagName;
    if (tag === 'INPUT' || tag === 'SELECT') return;
    if (e.code === 'Space') {
      e.preventDefault();
      setPlaying((p) => !p);
    } else if (e.code === 'ArrowRight') {
      e.preventDefault();
      setPlaying(false);
      setStepIdx((i) => Math.min(i + 1, Math.max(0, totalSteps - 1)));
    } else if (e.code === 'ArrowLeft') {
      e.preventDefault();
      setPlaying(false);
      setStepIdx((i) => Math.max(i - 1, 0));
    }
  }

  function updateProcess(idx: number, field: keyof ProcessInput, raw: string) {
    setProcesses((prev) =>
      prev.map((p, i) => {
        if (i !== idx) return p;
        if (field === 'pid') return { ...p, pid: raw || `P${idx + 1}` };
        const num = Math.max(field === 'arrivalTime' ? 0 : 1, Math.min(50, Number(raw) || 0));
        return { ...p, [field]: num };
      }),
    );
  }

  function addProcess() {
    if (processes.length >= 8) return;
    setProcesses((prev) => [
      ...prev,
      { pid: `P${prev.length + 1}`, arrivalTime: 0, burstTime: 4, priority: prev.length + 1 },
    ]);
  }

  function removeProcess(idx: number) {
    if (processes.length <= 1) return;
    setProcesses((prev) => prev.filter((_, i) => i !== idx));
  }

  const pidIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    processes.forEach((p, idx) => map.set(p.pid, idx));
    return map;
  }, [processes]);

  const visibleSteps = result.steps.slice(0, stepIdx + 1);

  return (
    <div
      className="explainer-box"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label="Interactive CPU Scheduling Explainer. Use Space to play or pause, and Left or Right arrows to step."
    >
      <div className="explainer-toolbar">
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <label style={{ fontSize: 12, fontWeight: 600 }}>
            Algorithm{' '}
            <select
              aria-label="Scheduling algorithm"
              value={algorithm}
              onChange={(e) => setAlgorithm(e.target.value as SchedulingAlgorithm)}
              className="explainer-select"
            >
              <option value="FCFS">FCFS</option>
              <option value="SJF">SJF (Non-preemptive)</option>
              <option value="SRTF">SRTF (Preemptive)</option>
              <option value="RR">Round Robin</option>
              <option value="PRIORITY">Priority</option>
            </select>
          </label>

          {algorithm === 'RR' && (
            <label style={{ fontSize: 12, fontWeight: 600 }}>
              Quantum{' '}
              <input
                aria-label="Time quantum"
                type="number"
                min={1}
                max={10}
                value={quantum}
                onChange={(e) => setQuantum(Math.max(1, Math.min(10, Number(e.target.value) || 1)))}
                className="explainer-input-sm"
              />
            </label>
          )}
        </div>

        <label style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={tryMode}
            onChange={(e) => {
              setTryMode(e.target.checked);
              setRevealed(false);
            }}
          />
          Try it yourself
        </label>
      </div>

      {/* Editable Process Table */}
      <div className="explainer-table-wrap">
        <table className="explainer-table">
          <thead>
            <tr>
              <th>PID</th>
              <th>Arrival</th>
              <th>Burst</th>
              <th>Priority</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {processes.map((p, idx) => (
              <tr key={idx}>
                <td>
                  <input
                    aria-label={`Process ${idx + 1} ID`}
                    value={p.pid}
                    onChange={(e) => updateProcess(idx, 'pid', e.target.value)}
                    className="explainer-input-sm"
                  />
                </td>
                <td>
                  <input
                    aria-label={`${p.pid} arrival time`}
                    type="number"
                    min={0}
                    max={50}
                    value={p.arrivalTime}
                    onChange={(e) => updateProcess(idx, 'arrivalTime', e.target.value)}
                    className="explainer-input-sm"
                  />
                </td>
                <td>
                  <input
                    aria-label={`${p.pid} burst time`}
                    type="number"
                    min={1}
                    max={50}
                    value={p.burstTime}
                    onChange={(e) => updateProcess(idx, 'burstTime', e.target.value)}
                    className="explainer-input-sm"
                  />
                </td>
                <td>
                  <input
                    aria-label={`${p.pid} priority`}
                    type="number"
                    min={1}
                    max={20}
                    value={p.priority ?? 1}
                    onChange={(e) => updateProcess(idx, 'priority', e.target.value)}
                    className="explainer-input-sm"
                  />
                </td>
                <td>
                  <button
                    type="button"
                    className="btn ghost"
                    style={{ padding: '4px 8px', fontSize: 11 }}
                    disabled={processes.length <= 1}
                    onClick={() => removeProcess(idx)}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {processes.length < 8 && (
          <button type="button" className="btn secondary" style={{ marginTop: 8, padding: '6px 12px', fontSize: 12 }} onClick={addProcess}>
            + Add process
          </button>
        )}
      </div>

      {/* Controls */}
      <div className="explainer-controls">
        <button
          type="button"
          className="btn primary"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? 'Pause simulation' : 'Play simulation'}
        >
          {playing ? 'Pause' : 'Play'}
        </button>
        <button
          type="button"
          className="btn ghost"
          aria-label="Step back"
          disabled={stepIdx <= 0}
          onClick={() => {
            setPlaying(false);
            setStepIdx((i) => Math.max(0, i - 1));
          }}
        >
          ◀ Step
        </button>
        <button
          type="button"
          className="btn ghost"
          aria-label="Step forward"
          disabled={stepIdx >= totalSteps - 1}
          onClick={() => {
            setPlaying(false);
            setStepIdx((i) => Math.min(totalSteps - 1, i + 1));
          }}
        >
          Step ▶
        </button>
        <button
          type="button"
          className="btn ghost"
          onClick={() => {
            setPlaying(false);
            setStepIdx(0);
          }}
        >
          Reset
        </button>
        <label style={{ fontSize: 12, marginLeft: 'auto' }}>
          Speed{' '}
          <select
            aria-label="Playback speed"
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value) as 0.5 | 1 | 2)}
            className="explainer-select"
          >
            <option value={0.5}>0.5x</option>
            <option value={1}>1x</option>
            <option value={2}>2x</option>
          </select>
        </label>
      </div>

      {/* Gantt Chart */}
      <div className="gantt-scroll" aria-hidden="true">
        <div className="gantt-strip">
          {visibleSteps.map((s) => {
            const pIdx = s.running ? (pidIndexMap.get(s.running) ?? 0) % PID_STYLE_CLASSES.length : -1;
            const cls = s.running ? PID_STYLE_CLASSES[pIdx] : 'gantt-block--idle';
            const isCurrent = s.time === currentStep?.time;
            return (
              <div key={s.time} className={`gantt-block ${cls} ${isCurrent ? 'gantt-block--current' : ''}`}>
                <span>{s.running ?? 'Idle'}</span>
                <small>{s.time}</small>
              </div>
            );
          })}
        </div>
      </div>

      {/* Screen-reader alternative for Gantt */}
      <table className="cognexa-sr-only">
        <caption>Gantt chart timeline</caption>
        <thead>
          <tr>
            <th>Time</th>
            <th>Running</th>
            <th>Ready Queue</th>
          </tr>
        </thead>
        <tbody>
          {visibleSteps.map((s) => (
            <tr key={s.time}>
              <td>{s.time}</td>
              <td>{s.running ?? 'Idle'}</td>
              <td>{s.queue.join(', ') || 'Empty'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Ready Queue & Live Note */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 10 }}>
        <strong style={{ fontSize: 12 }}>Ready queue:</strong>
        {currentStep?.queue.length ? (
          currentStep.queue.map((pid) => (
            <span key={pid} className="tag">
              {pid}
            </span>
          ))
        ) : (
          <span style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>Empty</span>
        )}
      </div>

      <div className="explainer-note" aria-live="polite">
        <strong>What just happened (t = {currentStep?.time ?? 0}):</strong> {currentStep?.note ?? 'Ready.'}
      </div>

      {/* Try it yourself or Results */}
      {tryMode && !revealed ? (
        <div className="explainer-try">
          <label style={{ fontSize: 13, fontWeight: 600 }}>
            Predict Average Waiting Time:{' '}
            <input
              type="number"
              step="0.01"
              value={prediction}
              onChange={(e) => setPrediction(e.target.value)}
              placeholder="e.g. 4.5"
              className="explainer-input-sm"
              style={{ width: 90 }}
            />
          </label>
          <button type="button" className="btn primary" onClick={() => setRevealed(true)}>
            Reveal &amp; compare
          </button>
        </div>
      ) : (
        <div className="explainer-table-wrap" style={{ marginTop: 14 }}>
          {tryMode && revealed && (
            <p style={{ fontSize: 13, margin: '0 0 8px' }}>
              Your prediction: <strong>{prediction || '—'}</strong> · Actual Average Waiting Time:{' '}
              <strong>{result.avgWaitingTime}</strong>
            </p>
          )}
          <table className="explainer-table">
            <thead>
              <tr>
                <th>PID</th>
                <th>Completion</th>
                <th>Turnaround</th>
                <th>Waiting</th>
              </tr>
            </thead>
            <tbody>
              {result.metrics.map((m) => (
                <tr key={m.pid}>
                  <td><strong>{m.pid}</strong></td>
                  <td>{m.completionTime}</td>
                  <td>{m.turnaroundTime}</td>
                  <td>{m.waitingTime}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, flexWrap: 'wrap', gap: 10 }}>
            <div style={{ fontSize: 13 }}>
              <strong>Avg Waiting:</strong> {result.avgWaitingTime} · <strong>Avg Turnaround:</strong>{' '}
              {result.avgTurnaroundTime}
            </div>
            {onAskTutor && (
              <button
                type="button"
                className="btn secondary"
                onClick={() =>
                  onAskTutor(
                    `Explain ${algorithm}${algorithm === 'RR' ? ` (quantum=${quantum})` : ''} on processes ${processes
                      .map((p) => `${p.pid}(A=${p.arrivalTime},B=${p.burstTime})`)
                      .join(', ')}. Why is the average waiting time ${result.avgWaitingTime}?`,
                  )
                }
              >
                ✧ Ask the tutor about this
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
