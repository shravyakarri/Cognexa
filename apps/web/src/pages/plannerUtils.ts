export interface PlanItemDto {
  id: string;
  date: string;
  type: 'LEARN' | 'PRACTICE' | 'REVISE' | 'MOCK' | 'MOCK_REVIEW' | 'REST';
  topicId?: string | null;
  quizId?: string | null;
  title: string;
  plannedMinutes: number;
  status: 'PLANNED' | 'DONE' | 'SKIPPED';
}

export function groupItemsByDate(items: PlanItemDto[]): Record<string, PlanItemDto[]> {
  const map: Record<string, PlanItemDto[]> = {};
  for (const it of items) {
    const key = it.date.slice(0, 10);
    if (!map[key]) map[key] = [];
    map[key].push(it);
  }
  return map;
}

export function buildIcsCalendar(items: PlanItemDto[]): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cognexa//Study Planner//EN'];
  for (const it of items) {
    const d = it.date.slice(0, 10).replace(/-/g, '');
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${it.id}@cognexa`);
    lines.push(`DTSTART;VALUE=DATE:${d}`);
    lines.push(`SUMMARY:[${it.type}] ${it.title} (${it.plannedMinutes} min)`);
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
