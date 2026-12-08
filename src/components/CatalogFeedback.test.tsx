import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { CatalogEmpty, CatalogError } from './CatalogFeedback';

describe('estado vazio do catalogo (NOVO-CA-22)', () => {
  it('oferece revisar o briefing quando a busca nao devolveu nada', () => {
    render(<MemoryRouter><CatalogEmpty briefingPath="/orcamento" /></MemoryRouter>);
    expect(screen.getByRole('link', { name: /revise o seu briefing/i })).toHaveAttribute('href', '/orcamento');
  });

  it('nao oferece revisar o briefing sem busca ativa', () => {
    render(<MemoryRouter><CatalogEmpty briefingPath={null} /></MemoryRouter>);
    expect(screen.queryByRole('link', { name: /briefing/i })).toBeNull();
  });
});

describe('falha de carregamento medida (N-096/N-196)', () => {
  function collect() {
    const seen: Array<{ name: string; properties: Record<string, unknown> }> = [];
    const listener = (event: Event) => seen.push((event as CustomEvent).detail);
    window.addEventListener('promo:analytics', listener);
    return { seen, stop: () => window.removeEventListener('promo:analytics', listener) };
  }

  it('registra a falha recuperável e o clique em tentar novamente, sem a mensagem', () => {
    window.history.replaceState({}, '', '/produto/mochila-cliente-x?utm_source=email');
    const events = collect();
    const onRetry = vi.fn();
    render(<CatalogError message="Falha ao falar com cliente@empresa.test" onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: /Tentar novamente/ }));
    events.stop();
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(events.seen).toEqual([
      { name: 'load_failed', properties: { surface: 'product', route: '/produto/:identifier' } },
      { name: 'load_retried', properties: { surface: 'product', route: '/produto/:identifier' } },
    ]);
  });

  it('a superfície explícita da página vence a dedução pela rota', () => {
    window.history.replaceState({}, '', '/');
    const events = collect();
    render(<CatalogError message="x" onRetry={() => undefined} surface="categories" />);
    events.stop();
    expect(events.seen).toEqual([{ name: 'load_failed', properties: { surface: 'categories', route: '/' } }]);
  });

  it('produto não encontrado (sem nova tentativa) não conta como falha de carregamento', () => {
    window.history.replaceState({}, '', '/produto/inexistente');
    const events = collect();
    render(<CatalogError message="Não encontramos este produto." />);
    events.stop();
    expect(events.seen).toEqual([]);
  });
});
