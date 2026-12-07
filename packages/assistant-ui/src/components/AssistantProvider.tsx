import { createContext, ReactNode, useContext, useMemo } from 'react';
import { AssistantAction, AssistantConfig } from '@cognexa/assistant-contracts';
import { AssistantClient, AssistantEndpoints } from '../client/assistantClient';

export interface AssistantContextValue {
  config: AssistantConfig;
  client: AssistantClient;
  onAction?: (action: AssistantAction) => void;
}

const AssistantContext = createContext<AssistantContextValue | null>(null);

export interface AssistantProviderProps {
  config: AssistantConfig;
  getAuthHeaders?: () => Record<string, string> | Promise<Record<string, string>>;
  endpoints?: AssistantEndpoints;
  onAction?: (action: AssistantAction) => void;
  children: ReactNode;
}

export function AssistantProvider({
  config,
  getAuthHeaders,
  endpoints,
  onAction,
  children,
}: AssistantProviderProps) {
  const client = useMemo(
    () =>
      new AssistantClient({
        apiBaseUrl: config.apiBaseUrl,
        getAuthHeaders,
        endpoints,
      }),
    [config.apiBaseUrl, getAuthHeaders, endpoints],
  );

  const value = useMemo<AssistantContextValue>(
    () => ({ config, client, onAction }),
    [config, client, onAction],
  );

  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>;
}

export function useAssistantContext(): AssistantContextValue {
  const ctx = useContext(AssistantContext);
  if (!ctx) {
    throw new Error('useAssistantContext must be used within an AssistantProvider');
  }
  return ctx;
}
