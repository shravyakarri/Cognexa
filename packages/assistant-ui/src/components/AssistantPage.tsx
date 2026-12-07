import { ReactNode } from 'react';
import { useAssistantContext } from './AssistantProvider';
import { AssistantHeader } from './AssistantHeader';

export interface AssistantPageProps {
  children: ReactNode;
}

export function AssistantPage({ children }: AssistantPageProps) {
  const { config } = useAssistantContext();

  return (
    <section className="assistant-page" aria-label={config.branding.name}>
      <AssistantHeader
        title={`✧ ${config.branding.name}`}
        subtitle={config.branding.subtitle}
      />
      <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>{children}</div>
    </section>
  );
}
