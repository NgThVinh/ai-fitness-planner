import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import App from '../src/App';
import { getPlanState, resetPlanStore } from '../src/data/planStore';

describe('Normal application startup', () => {
  it('renders all routes without fixtures or simulated confirmations', () => {
    resetPlanStore();
    getPlanState();
    for (const route of ['/today', '/journey', '/journey?view=overview', '/profile',
      '/session?workout=missing', '/guidance?item=missing', '/concierge', '/chat-history',
      '/plan-preview', '/revision', '/journey/edit', '/session/edit', '/draft-review',
      '/versions', '/version/v2', '/theme']) {
      const html = renderToStaticMarkup(<MemoryRouter initialEntries={[route]}><App /></MemoryRouter>);
      expect(html).toContain('<h1');
      expect(html).not.toContain('Upper Body');
      expect(html).not.toContain('example.com');
      expect(html).not.toContain('from-assistant');
    }
  });
});
