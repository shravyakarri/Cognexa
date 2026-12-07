export function formatDelta(current: number, previous: number | null | undefined, unit: string): string {
  if (previous === null || previous === undefined) return 'First week tracked';
  const diff = current - previous;
  if (diff === 0) return `Same as last week (${unit})`;
  if (diff > 0) return `▲ ${diff} ${unit} more than last week`;
  return `▼ ${Math.abs(diff)} ${unit} less than last week`;
}

export function canNavigateNextWeek(weekStart: string, currentMonday: string): boolean {
  return weekStart < currentMonday;
}
