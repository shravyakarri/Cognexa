import { describe, expect, it } from 'vitest';
import { checkPublishReadiness, getStatusBadge } from './adminUtils';

describe('adminUtils', () => {
  it('returns text + icon badges for all statuses', () => {
    expect(getStatusBadge('DRAFT').label).toBe('Draft');
    expect(getStatusBadge('IN_REVIEW').label).toBe('In review');
    expect(getStatusBadge('PUBLISHED').label).toBe('Published');
    expect(getStatusBadge('ARCHIVED').label).toBe('Archived');
  });

  it('validates publish readiness checklist', () => {
    expect(checkPublishReadiness({ title: 'OS', content: 'Notes', hasLicensedSource: true })).toEqual([]);
    expect(checkPublishReadiness({ title: '', content: '', hasLicensedSource: false })).toHaveLength(3);
  });
});
