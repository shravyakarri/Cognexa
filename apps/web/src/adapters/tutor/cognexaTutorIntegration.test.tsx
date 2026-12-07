import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AssistantProvider, useAssistantContext } from '@cognexa/assistant-ui';
import { MarkdownMessage } from '../../components/tutor/MarkdownMessage';
import { parseValidTutorAction } from './cognexaTutorActions';
import { COGNEXA_TUTOR_ENDPOINTS, createCognexaAssistantConfig } from './cognexaTutorConfig';

function ConfigProbe() {
  const { config } = useAssistantContext();
  return <div data-app={config.app.appId}>{config.branding.name}</div>;
}

describe('Cognexa Frontend Assistant Integration', () => {
  it('initializes AssistantProvider with Cognexa config and endpoints', () => {
    const config = createCognexaAssistantConfig('http://localhost:3000');
    const html = renderToStaticMarkup(
      <AssistantProvider
        config={config}
        endpoints={COGNEXA_TUTOR_ENDPOINTS}
        getAuthHeaders={() => ({ Authorization: 'Bearer test-token' })}
      >
        <ConfigProbe />
      </AssistantProvider>,
    );

    expect(html).toContain('data-app="cognexa"');
    expect(html).toContain('Ask Cognexa');
  });

  it('preserves MarkdownMessage re-export for AdminStudio and TutorView', () => {
    const html = renderToStaticMarkup(
      <MarkdownMessage content={'**GATE CSE** <script>alert(1)</script>'} />,
    );
    expect(html).toContain('<strong>GATE CSE</strong>');
    expect(html).not.toContain('<script>');
  });

  it('validates all 6 Cognexa tutor actions via adapter', () => {
    expect(parseValidTutorAction({ type: 'OPEN_SYLLABUS_TOPIC', topicQuery: 'Paging' })?.type).toBe(
      'OPEN_SYLLABUS_TOPIC',
    );
    expect(parseValidTutorAction({ type: 'OPEN_PYQ', subjectCode: 'OS' })?.type).toBe('OPEN_PYQ');
    expect(parseValidTutorAction({ type: 'OPEN_MISTAKES' })?.type).toBe('OPEN_MISTAKES');
    expect(parseValidTutorAction({ type: 'OPEN_PLANNER' })?.type).toBe('OPEN_PLANNER');
    expect(parseValidTutorAction({ type: 'OPEN_INSIGHTS', subjectCode: 'DBMS' })?.type).toBe(
      'OPEN_INSIGHTS',
    );
    expect(parseValidTutorAction({ type: 'PROPOSE_MOCK', durationMinutes: 30 })?.type).toBe(
      'PROPOSE_MOCK',
    );
  });
});
