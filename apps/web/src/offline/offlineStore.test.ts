import { describe, expect, it } from 'vitest';
import { ThemeProvider } from '../theme/ThemeProvider';

describe('Theme & Offline PWA', () => {
  it('exports ThemeProvider', () => {
    expect(typeof ThemeProvider).toBe('function');
  });
});
