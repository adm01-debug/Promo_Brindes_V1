import { act, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';

vi.mock('../lib/hooks', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/hooks')>()),
  useCategories: () => ({ data: [], loading: false, error: null }),
}));

import { Layout } from './Layout';
import { QuoteCartProvider } from '../context/QuoteCartContext';

// Z-250: a gaveta e o feed leem a sessao para saber o nome de quem esta aqui.
vi.mock('../context/customerAuth', () => ({ useCustomerAuth: () => ({ user: null }) }));

// N-182: o teclado virtual não encolhe a janela de layout; a altura da janela
// visual vira variável de estilo para o painel de seleção manter o rodapé à vista.
describe('Layout — altura da janela visual (N-182)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.style.removeProperty('--app-viewport-height');
  });

  it('publica a altura da janela visual e acompanha o teclado', () => {
    const listeners = new Map<string, () => void>();
    const visualViewport = {
      height: 520,
      addEventListener: (type: string, handler: () => void) => { listeners.set(type, handler); },
      removeEventListener: (type: string) => { listeners.delete(type); },
    };
    vi.stubGlobal('visualViewport', visualViewport);

    const { unmount } = render(<MemoryRouter><QuoteCartProvider><Layout><p>conteúdo</p></Layout></QuoteCartProvider></MemoryRouter>);
    expect(document.documentElement.style.getPropertyValue('--app-viewport-height')).toBe('520px');

    visualViewport.height = 318;
    act(() => { listeners.get('resize')?.(); });
    expect(document.documentElement.style.getPropertyValue('--app-viewport-height')).toBe('318px');

    unmount();
    expect(listeners.has('resize')).toBe(false);
    vi.unstubAllGlobals();
  });
});
