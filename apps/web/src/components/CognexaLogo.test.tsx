import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CognexaLoader, CognexaLogo } from './index';

describe('CognexaLogo & CognexaLoader', () => {
  it('renders unique gradient IDs for multiple instances', () => {
    const html = renderToStaticMarkup(
      <div>
        <CognexaLogo size={24} />
        <CognexaLogo size={32} animated={false} />
      </div>,
    );
    const ids = [...html.matchAll(/id="(cognexa-aurora-[^"]+)"/g)].map((m) => m[1]);
    expect(ids.length).toBe(2);
    expect(new Set(ids).size).toBe(2);
  });

  it('renders static logo without animation class when animated={false}', () => {
    const html = renderToStaticMarkup(<CognexaLogo animated={false} size={32} />);
    expect(html).not.toContain('cognexa-logo--animated');
    expect(html).toContain('width="32"');
  });

  it('renders CognexaLoader with accessible status semantics', () => {
    const html = renderToStaticMarkup(<CognexaLoader size={24} variant="ai" label="Thinking..." />);
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('cognexa-loader--ai');
    expect(html).toContain('Thinking...');
  });
});
