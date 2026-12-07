// @vitest-environment jsdom

import { afterEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GlobalTutorPopup } from './GlobalTutorPopup';

const streamMocks = vi.hoisted(() => ({
  start: vi.fn(),
  stop: vi.fn(),
}));

vi.mock('./useTutorStream', () => ({
  useTutorStream: () => ({
    text: '',
    citations: [],
    isUncertain: false,
    status: 'idle',
    errorMessage: null,
    start: streamMocks.start,
    stop: streamMocks.stop,
  }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe('GlobalTutorPopup', () => {
  it('renders hidden class when closed while preserving mounted TutorView', () => {
    const html = renderToStaticMarkup(
      <GlobalTutorPopup
        apiUrl="http://localhost:3000"
        token="tok"
        isOpen={false}
        onClose={vi.fn()}
      />,
    );
    expect(html).toContain('tutor-popup--hidden');
    expect(html).toContain('Ask Cognexa');
  });

  it('renders open dialog with minimize, expand, and close controls', () => {
    const html = renderToStaticMarkup(
      <GlobalTutorPopup
        apiUrl="http://localhost:3000"
        token="tok"
        isOpen={true}
        initialPrompt="Explain Deadlocks"
        initialContext={{ stem: 'What is a deadlock?', studentAnswer: 'A', questionId: 'q1' }}
        onClose={vi.fn()}
      />,
    );
    expect(html).not.toContain('tutor-popup--hidden');
    expect(html).toContain('role="dialog"');
    expect(html).toContain('Minimize tutor');
    expect(html).toContain('Expand tutor');
    expect(html).toContain('Close tutor');
    expect(html).toContain('Hint (1/3)');
  });

  it('focuses the composer and closes history before closing the popup on Escape', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => [] }),
    );
    const onClose = vi.fn();
    render(
      <GlobalTutorPopup
        apiUrl="http://localhost:3000"
        token="tok"
        isOpen
        onClose={onClose}
      />,
    );

    const input = screen.getByRole('textbox', { name: 'Assistant message input' });
    expect(document.activeElement).toBe(input);
    for (const name of ['History', 'New chat', 'Expand tutor', 'Minimize tutor', 'Close tutor']) {
      expect(screen.getByRole('button', { name })).toBeTruthy();
    }

    fireEvent.click(screen.getByRole('button', { name: 'History' }));
    const historyPanel = screen.getByRole('complementary', { name: 'Conversation history' });
    expect(historyPanel.getAttribute('aria-hidden')).toBe('false');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    expect(historyPanel.getAttribute('aria-hidden')).toBe('true');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('sends an empty-state suggestion through the existing tutor send handler', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => [] }),
    );
    render(
      <GlobalTutorPopup
        apiUrl="http://localhost:3000"
        token="tok"
        isOpen
        onClose={vi.fn()}
      />,
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Explain Round Robin CPU scheduling with quantum 2' }),
    );
    expect(streamMocks.start).toHaveBeenCalledOnce();
    expect(streamMocks.start.mock.calls[0][0]).toMatchObject({
      query: 'Explain Round Robin CPU scheduling with quantum 2',
      mode: 'explain',
    });
  });
});
