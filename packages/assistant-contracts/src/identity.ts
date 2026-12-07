import { isNonEmptyString, isOptionalString, isRecord } from './validators';

export interface ApplicationIdentity {
  appId: string;
  appName: string;
  tenantId?: string;
  environment?: 'development' | 'staging' | 'production';
}

const VALID_ENVIRONMENTS = new Set(['development', 'staging', 'production']);

export function parseApplicationIdentity(raw: unknown): ApplicationIdentity | null {
  if (!isRecord(raw)) return null;
  if (!isNonEmptyString(raw.appId) || !isNonEmptyString(raw.appName)) return null;
  if (!isOptionalString(raw.tenantId)) return null;
  if (
    raw.environment !== undefined &&
    (typeof raw.environment !== 'string' || !VALID_ENVIRONMENTS.has(raw.environment))
  ) {
    return null;
  }

  return {
    appId: raw.appId.trim(),
    appName: raw.appName.trim(),
    ...(raw.tenantId !== undefined ? { tenantId: raw.tenantId } : {}),
    ...(raw.environment !== undefined
      ? { environment: raw.environment as ApplicationIdentity['environment'] }
      : {}),
  };
}
