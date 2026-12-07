// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { TutorComposer } from './TutorComposer';
import { TutorEmptyState } from './TutorEmptyState';
import { ConversationListItem } from './TutorHistoryPanel';
import { TutorPopupHeader } from './TutorPopupHeader';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('TutorComposer', () => {
  it('sends on Enter and leaves Shift+Enter available for a newline', () => {
    const onSubmit = vi.fn();
    const onChange = vi.fn();
    render(
      <TutorComposer
        value="Explain trees"
        onChange={onChange}
        onSubmit={onSubmit}
        onStop={vi.fn()}
        isStreaming={false}
      />,
    );
    const textarea = screen.getByRole('textbox', { name: 'Assistant message input' });

    fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(onSubmit).toHaveBeenCalledOnce();

    onSubmit.mockClear();
    const shiftEnter = new KeyboardEvent('keydown', { key: 'Enter', shiftKey: true, bubbles: true, cancelable: true });
    fireEvent(textarea, shiftEnter);
    expect(shiftEnter.defaultPrevented).toBe(false);
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.change(textarea, { target: { value: 'Explain trees\nwith an example' } });
    expect(onChange).toHaveBeenCalledWith('Explain trees\nwith an example');
  });

  it('grows the textarea and caps it at five rows', () => {
    const { rerender } = render(
      <TutorComposer
        value=""
        onChange={vi.fn()}
        onSubmit={vi.fn()}
        onStop={vi.fn()}
        isStreaming={false}
      />,
    );
    const textarea = screen.getByRole('textbox', { name: 'Assistant message input' }) as HTMLTextAreaElement;
    Object.defineProperty(textarea, 'scrollHeight', { configurable: true, value: 42 });
    rerender(
      <TutorComposer
        value="A couple of lines"
        onChange={vi.fn()}
        onSubmit={vi.fn()}
        onStop={vi.fn()}
        isStreaming={false}
      />,
    );
    expect(textarea.style.height).toBe('42px');

    Object.defineProperty(textarea, 'scrollHeight', { configurable: true, value: 300 });
    rerender(
      <TutorComposer
        value={'A long message\n'.repeat(10)}
        onChange={vi.fn()}
        onSubmit={vi.fn()}
        onStop={vi.fn()}
        isStreaming={false}
      />,
    );

    expect(textarea.rows).toBe(1);
    expect(textarea.style.height).toBe('121px');
    expect(textarea.style.overflowY).toBe('auto');
  });

  it('names Send accessibly and replaces it with Stop while streaming', () => {
    const onStop = vi.fn();
    const props = {
      value: 'A question',
      onChange: vi.fn(),
      onSubmit: vi.fn(),
      onStop,
    };
    const { rerender } = render(<TutorComposer {...props} isStreaming={false} />);
    expect(screen.getByRole('button', { name: 'Send' })).toBeTruthy();

    rerender(<TutorComposer {...props} isStreaming />);
    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expect(onStop).toHaveBeenCalledOnce();
  });
});

describe('TutorPopupHeader', () => {
  it('provides accessible names for every popup control', () => {
    render(
      <TutorPopupHeader
        historyExpanded={false}
        minimized={false}
        expanded={false}
        onHistory={vi.fn()}
        onNewChat={vi.fn()}
        onToggleMinimized={vi.fn()}
        onToggleExpanded={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    for (const name of ['History', 'New chat', 'Expand tutor', 'Minimize tutor', 'Close tutor']) {
      expect(screen.getByRole('button', { name })).toBeTruthy();
    }
  });
});

describe('ConversationListItem', () => {
  it('uses the first user message for an empty title and shows a relative date', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-06T12:00:00'));
    render(
      <ConversationListItem
        conversation={{ id: 'conversation-1', title: '', updatedAt: '2026-12-03T09:00:00' }}
        active={false}
        firstUserMessage="Explain deadlocks"
        onSelect={vi.fn()}
      />,
    );

    expect(screen.getByText('Explain deadlocks')).toBeTruthy();
    expect(screen.getByText('3 Dec')).toBeTruthy();
  });
});

describe('TutorEmptyState', () => {
  it('renders suggestions as buttons and forwards the selected prompt', () => {
    const onSelect = vi.fn();
    render(
      <TutorEmptyState
        suggestions={['Explain Round Robin', 'Compare B trees']}
        onSelect={onSelect}
      />,
    );

    const suggestion = screen.getByRole('button', { name: 'Explain Round Robin' });
    fireEvent.click(suggestion);
    expect(onSelect).toHaveBeenCalledWith('Explain Round Robin');
  });
});
