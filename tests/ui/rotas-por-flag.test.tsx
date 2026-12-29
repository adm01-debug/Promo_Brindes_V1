import { render, screen, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/lib/hooks', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/lib/hooks')>()),
  useCategories: () => ({ data: [], loading: false, error: null }),
}));
vi.mock('../../src/context/customerAuth', () => ({ useCustomerAuth: () => ({ user: null }) }));

import { Layout } from '../../src/components/Layout';
import { QuoteCartProvider } from '../../src/context/QuoteCartContext';
import { FEATURE_FLAG_VALUES } from '../../src/lib/featureFlags';
import { FLAG_ROUTES, routePublished } from '../../shared/flagRoutes';

function rodape() {
  render(<MemoryRouter><QuoteCartProvider><Layout><p>conteúdo</p></Layout></QuoteCartProvider></MemoryRouter>);
  return Array.from(within(screen.getByRole('contentinfo')).getAllByRole('link'), (link) => link.getAttribute('href'));
}

function flags(valor: string) {
  for (const nome of Object.values(FLAG_ROUTES)) vi.stubEnv(nome, valor);
}

afterEach(() => vi.unstubAllEnvs());

describe('rotas que dependem de flag (shared/flagRoutes.ts)', () => {
  it('toda rota condicional do App está na tabela, e vice-versa', () => {
    const app = readFileSync(join(process.cwd(), 'src/App.tsx'), 'utf8');
    const condicionais = [...app.matchAll(/\{isRoutePublished\("([^"]+)"\)[^\n]*?<Route path="([^"]+)"/gs)];
    expect(condicionais.filter(([, consultada, montada]) => consultada !== montada)).toEqual([]);
    expect(condicionais.map(([, rota]) => rota).sort()).toEqual(Object.keys(FLAG_ROUTES).sort());
    expect(app).not.toContain('featureFlagEnabled');
  });

  it('usa as mesmas variáveis do registro de flags', () => {
    const registradas: string[] = Object.values(FEATURE_FLAG_VALUES);
    for (const nome of Object.values(FLAG_ROUTES)) expect(registradas).toContain(nome);
  });

  it('query e âncora não escapam da flag; rota fora da tabela está sempre publicada', () => {
    expect(routePublished('/ideia?origem=quiz', {})).toBe(false);
    expect(routePublished('/quiz#topo', { VITE_QUIZ_V2: 'off' })).toBe(false);
    expect(routePublished('/escolher', { VITE_SWIPE: ' On ' })).toBe(true);
    expect(routePublished('/ideias', {})).toBe(true);
    expect(routePublished('/catalogo?perfil=novos', {})).toBe(true);
    expect(routePublished('constructor', {})).toBe(true);
  });

  it('com as flags desligadas o rodapé não oferece página que não existe', () => {
    flags('');
    const hrefs = rodape();
    expect(hrefs).not.toContain('/escolher');
    expect(hrefs).not.toContain('/ideia');
    expect(hrefs).toContain('/ideias');
    expect(hrefs).toContain('/catalogo');
  });

  it('com as flags ligadas o rodapé volta a oferecer as duas', () => {
    flags('on');
    expect(rodape()).toEqual(expect.arrayContaining(['/escolher', '/ideia']));
  });
});
