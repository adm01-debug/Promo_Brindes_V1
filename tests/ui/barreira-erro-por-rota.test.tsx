import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppErrorBoundary } from '../../src/components/AppErrorBoundary';

const reportClientError = vi.fn();
vi.mock('../../src/lib/clientObservability', () => ({ reportClientError: (...args: unknown[]) => reportClientError(...args) }));

/** Mesmo recorte de `RouteBoundary` em `src/App.tsx`. */
function RouteBoundary({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  return <AppErrorBoundary key={pathname}>{children}</AppErrorBoundary>;
}

function Broken() {
  throw new Error('falha de render');
}

function Fine() {
  const navigate = useNavigate();
  return <button type="button" onClick={() => navigate('/quebrada')}>ir para a quebrada</button>;
}

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header>
        <a href="/catalogo">Radar de produtos</a>
      </header>
      <main>{children}</main>
    </>
  );
}

/**
 * E-172: a barreira ficava fora do layout, então um erro de rota deixava a
 * pessoa sem cabeçalho e sem navegação. Montada dentro do layout — como em
 * `App.tsx` — ela precisa conter o erro e devolver a navegação ao trocar de rota.
 */
describe('E-172: erro de página não derruba o cabeçalho', () => {
  beforeEach(() => {
    reportClientError.mockClear();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('mantém a navegação visível quando a rota falha', () => {
    render(
      <MemoryRouter initialEntries={['/quebrada']}>
        <Layout>
          <RouteBoundary>
            <Routes>
              <Route path="/quebrada" element={<Broken />} />
            </Routes>
          </RouteBoundary>
        </Layout>
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Radar de produtos' })).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('Essa página não carregou');
    expect(reportClientError).toHaveBeenCalled();
  });

  it('a barreira se refaz quando a rota muda', async () => {
    render(
      <MemoryRouter initialEntries={['/outra']}>
        <Layout>
          <RouteBoundary>
            <Routes>
              <Route path="/quebrada" element={<Broken />} />
              <Route path="/outra" element={<Fine />} />
            </Routes>
          </RouteBoundary>
        </Layout>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'ir para a quebrada' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Radar de produtos' })).toBeTruthy();
  });
});
