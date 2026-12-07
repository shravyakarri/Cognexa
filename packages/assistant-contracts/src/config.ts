import { ApplicationIdentity, parseApplicationIdentity } from './identity';
import { isNonEmptyString, isOptionalString, isRecord } from './validators';

export interface AssistantThemeConfig {
  accentColor?: string;
  surfaceColor?: string;
  textColor?: string;
  borderRadius?: string;
}

export interface AssistantBrandingConfig {
  name: string;
  subtitle?: string;
  fabLabel?: string;
  placeholder?: string;
  samplePrompts?: string[];
}

export interface AssistantAuthConfig {
  mode: 'bearer' | 'cookie' | 'custom' | 'none';
  headerName?: string;
}

export interface AssistantConfig {
  app: ApplicationIdentity;
  apiBaseUrl: string;
  branding: AssistantBrandingConfig;
  theme?: AssistantThemeConfig;
  auth: AssistantAuthConfig;
}

const VALID_AUTH_MODES = new Set<AssistantAuthConfig['mode']>([
  'bearer',
  'cookie',
  'custom',
  'none',
]);

export function parseAssistantConfig(raw: unknown): AssistantConfig | null {
  if (!isRecord(raw)) return null;
  const app = parseApplicationIdentity(raw.app);
  if (!app) return null;
  if (!isNonEmptyString(raw.apiBaseUrl)) return null;

  if (!isRecord(raw.branding) || !isNonEmptyString(raw.branding.name)) return null;
  if (!isOptionalString(raw.branding.subtitle) || !isOptionalString(raw.branding.fabLabel)) {
    return null;
  }
  if (!isOptionalString(raw.branding.placeholder)) return null;
  if (
    raw.branding.samplePrompts !== undefined &&
    (!Array.isArray(raw.branding.samplePrompts) ||
      !raw.branding.samplePrompts.every((p) => typeof p === 'string'))
  ) {
    return null;
  }

  if (
    !isRecord(raw.auth) ||
    typeof raw.auth.mode !== 'string' ||
    !VALID_AUTH_MODES.has(raw.auth.mode as AssistantAuthConfig['mode'])
  ) {
    return null;
  }
  if (!isOptionalString(raw.auth.headerName)) return null;

  if (raw.theme !== undefined && !isRecord(raw.theme)) return null;

  return {
    app,
    apiBaseUrl: raw.apiBaseUrl.trim(),
    branding: {
      name: raw.branding.name.trim(),
      ...(raw.branding.subtitle !== undefined ? { subtitle: raw.branding.subtitle } : {}),
      ...(raw.branding.fabLabel !== undefined ? { fabLabel: raw.branding.fabLabel } : {}),
      ...(raw.branding.placeholder !== undefined ? { placeholder: raw.branding.placeholder } : {}),
      ...(raw.branding.samplePrompts !== undefined
        ? { samplePrompts: raw.branding.samplePrompts }
        : {}),
    },
    ...(raw.theme !== undefined ? { theme: raw.theme as AssistantThemeConfig } : {}),
    auth: {
      mode: raw.auth.mode as AssistantAuthConfig['mode'],
      ...(raw.auth.headerName !== undefined ? { headerName: raw.auth.headerName } : {}),
    },
  };
}
