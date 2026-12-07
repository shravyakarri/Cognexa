export function getStatusBadge(status: string): { label: string; icon: string } {
  switch (status) {
    case 'PUBLISHED':
      return { label: 'Published', icon: '✓' };
    case 'IN_REVIEW':
      return { label: 'In review', icon: '◔' };
    case 'ARCHIVED':
      return { label: 'Archived', icon: '▣' };
    default:
      return { label: 'Draft', icon: '✎' };
  }
}

export function checkPublishReadiness(item: {
  title?: string;
  content?: string;
  hasLicensedSource?: boolean;
}): string[] {
  const missing: string[] = [];
  if (!item.title?.trim()) missing.push('Title is required');
  if (!item.content?.trim()) missing.push('Content cannot be empty');
  if (!item.hasLicensedSource) missing.push('A licensed ContentSource must be linked');
  return missing;
}
