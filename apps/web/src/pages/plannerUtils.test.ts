import { describe, expect, it } from 'vitest';
import { buildIcsCalendar, groupItemsByDate } from './plannerUtils';

describe('plannerUtils', () => {
  it('groups items by YYYY-MM-DD date safely', () => {
    const grouped = groupItemsByDate([
      { id: '1', date: '2026-12-05T00:00:00.000Z', type: 'LEARN', title: 'OS', plannedMinutes: 45, status: 'PLANNED' },
      { id: '2', date: '2026-12-05T00:00:00.000Z', type: 'REVISE', title: 'Rev', plannedMinutes: 15, status: 'PLANNED' },
    ]);
    expect(Object.keys(grouped)).toEqual(['2026-12-05']);
    expect(grouped['2026-12-05']).toHaveLength(2);
  });

  it('generates valid iCalendar (.ics) format', () => {
    const ics = buildIcsCalendar([
      { id: '1', date: '2026-12-05T00:00:00.000Z', type: 'LEARN', title: 'CPU Scheduling', plannedMinutes: 45, status: 'PLANNED' },
    ]);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('DTSTART;VALUE=DATE:20261205');
    expect(ics).toContain('SUMMARY:[LEARN] CPU Scheduling (45 min)');
    expect(ics).toContain('END:VCALENDAR');
  });
});
