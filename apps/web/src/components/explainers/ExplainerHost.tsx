import { ComponentType } from 'react';
import { SchedulingConfig, SchedulingExplainer } from './SchedulingExplainer';

interface ExplainerHostProps {
  kind: string;
  config: unknown;
  onAskTutor?: (prompt: string) => void;
}

const EXPLAINER_REGISTRY: Record<string, ComponentType<{ config: SchedulingConfig; onAskTutor?: (p: string) => void }>> = {
  'cpu-scheduling': SchedulingExplainer,
};

export function ExplainerHost({ kind, config, onAskTutor }: ExplainerHostProps) {
  const Component = EXPLAINER_REGISTRY[kind];
  if (!Component) {
    return (
      <div className="card" style={{ marginTop: 12 }}>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
          Interactive explainer type <code>{kind}</code> is not supported in this version.
        </p>
      </div>
    );
  }
  return <Component config={(config as SchedulingConfig) ?? {}} onAskTutor={onAskTutor} />;
}
