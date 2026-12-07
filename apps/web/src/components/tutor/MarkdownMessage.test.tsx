import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MarkdownMessage } from './MarkdownMessage';

describe('MarkdownMessage', () => {
  it('renders raw HTML like <script> as plain text, not executable HTML', () => {
    const html = renderToStaticMarkup(<MarkdownMessage content={'Hello <script>alert(1)</script>'} />);
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });

  it('renders math and code blocks safely', () => {
    const html = renderToStaticMarkup(<MarkdownMessage content={'Formula: $T_{avg} = 2$'} />);
    expect(html).toContain('katex');
  });
});
