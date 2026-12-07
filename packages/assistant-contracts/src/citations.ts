import { isNonEmptyString, isOptionalString, isRecord } from './validators';

export interface Citation {
  source_id: string;
  title: string;
  url?: string;
  snippet?: string;
}

export function parseCitation(raw: unknown): Citation | null {
  if (!isRecord(raw)) return null;
  if (!isNonEmptyString(raw.source_id) || !isNonEmptyString(raw.title)) return null;
  if (!isOptionalString(raw.url) || !isOptionalString(raw.snippet)) return null;

  return {
    source_id: raw.source_id.trim(),
    title: raw.title.trim(),
    ...(raw.url !== undefined ? { url: raw.url } : {}),
    ...(raw.snippet !== undefined ? { snippet: raw.snippet } : {}),
  };
}

export function parseCitations(raw: unknown): Citation[] | null {
  if (!Array.isArray(raw)) return null;
  const result: Citation[] = [];
  for (const item of raw) {
    const parsed = parseCitation(item);
    if (!parsed) return null;
    result.push(parsed);
  }
  return result;
}
