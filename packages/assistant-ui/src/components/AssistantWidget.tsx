import { ReactNode } from 'react';
import { useAssistantContext } from './AssistantProvider';
import { AssistantHeader } from './AssistantHeader';

export interface AssistantWidgetProps {
  width?: string | number;
  height?: string | number;
  children: ReactNode;
}

export function AssistantWidget({
  width = '100%',
  height = 520,
  children,
}: AssistantWidgetProps) {
  const { config } = useAssistantContext();

  return (
    <div className="assistant-widget" style={{ width, height }}>
      <AssistantHeader
        title={`✧ ${config.branding.name}`}
        subtitle={config.branding.subtitle}
      />
      <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>{children}</div>
    </div>
  );
}
