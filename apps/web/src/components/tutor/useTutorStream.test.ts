import { describe, expect, it } from 'vitest';
import { parseSseBuffer } from './useTutorStream';

describe('parseSseBuffer', () => {
  it('parses complete SSE events and keeps partial trailing buffer', () => {
    const chunk1 = 'event: meta\ndata: {"is_uncertain":true}\n\nevent: token\ndata: {"text":"Hi';
    const r1 = parseSseBuffer(chunk1);
    expect(r1.events).toHaveLength(1);
    expect(r1.events[0].event).toBe('meta');
    expect(r1.remainder).toBe('event: token\ndata: {"text":"Hi');

    const chunk2 = `${r1.remainder}"}\n\nevent: done\ndata: {}\n\n`;
    const r2 = parseSseBuffer(chunk2);
    expect(r2.events).toHaveLength(2);
    expect(r2.events[0].data.text).toBe('Hi');
    expect(r2.events[1].event).toBe('done');
    expect(r2.remainder).toBe('');
  });
});
