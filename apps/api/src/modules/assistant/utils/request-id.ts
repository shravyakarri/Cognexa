import { randomUUID } from 'node:crypto';

const VALID_REQUEST_ID = /^[a-zA-Z0-9._-]{8,64}$/;

export function resolveRequestId(raw: unknown): string {
  if (typeof raw === 'string' && VALID_REQUEST_ID.test(raw)) {
    return raw;
  }
  return randomUUID();
}
