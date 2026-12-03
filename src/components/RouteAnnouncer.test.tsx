// N-055: a troca de rota não era anunciada a leitor de tela. Estes casos
// cobrem o que a etapa pede e, principalmente, as duas armadilhas: anunciar na
// carga inicial (o navegador já anuncia, viraria leitura dobrada) e anunciar
// antes de o título ser aplicado (sairia o título da rota anterior).
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RouteAnnouncer } from './RouteAnnouncer';
import { Seo } from './Seo';
import { TITLE_APPLIED_EVENT, TITLE_FALLBACK_MS } from '../lib/routeAnnouncement';

function Navegador() {
  const navigate = useNavigate();
  return (
    <>
      <button type="button" onClick={() => { void navigate('/contato'); }}>ir para contato</button>
      <button type="button" onClick={() => { void navigate('/sobre'); }}>ir para sobre</button>
    </>
  );
}

/** Imita o que o `Seo` faz: grava o título e avisa que ele já existe. */
function aplicaTitulo(titulo: string) {
  document.title = titulo;
  window.dispatchEvent(new CustomEvent(TITLE_APPLIED_EVENT, { detail: { title: titulo } }));
}

/** Exato: `toHaveTextContent` casa por substring e deixaria passar um anúncio
 *  trocado por outro que contenha este texto. */
function anunciado(): string {
  return screen.getByRole('status').textContent ?? '';
}

function montar() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <RouteAnnouncer />
      <Navegador />
      <Routes>
        <Route path="*" element={<p>conteúdo</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

// A ponta do `Seo`: sem este caso, o anunciador poderia ficar correto e o
// título continuar sendo gravado sem avisar ninguém — o anúncio real só sairia
// pelo tempo de reserva, 1,2 s depois da troca.
describe('Seo avisa quando aplicou o título (N-055)', () => {
  it('dispara o evento com o título completo que gravou', () => {
    const recebidos: string[] = [];
    const ouvinte = (event: Event) => {
      recebidos.push(((event as CustomEvent<{ title?: string }>).detail?.title) || '');
    };
    window.addEventListener(TITLE_APPLIED_EVENT, ouvinte);
    try {
      render(<Seo title="Contato" path="/contato" />);
      expect(recebidos).toEqual(['Contato | Promo Brindes']);
      expect(document.title).toBe('Contato | Promo Brindes');
    } finally {
      window.removeEventListener(TITLE_APPLIED_EVENT, ouvinte);
    }
  });
});

describe('RouteAnnouncer (N-055)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    document.title = 'Promo Brindes | Brindes corporativos personalizados';
  });
  afterEach(() => { vi.useRealTimers(); });

  it('é uma região de status invisível, não um texto na tela', () => {
    montar();
    const regiao = screen.getByRole('status');
    expect(regiao).toHaveClass('sr-only');
    expect(regiao).toHaveAttribute('aria-live', 'polite');
    expect(regiao).toHaveAttribute('aria-atomic', 'true');
  });

  it('não anuncia na carga inicial: o navegador já faz isso', () => {
    montar();
    act(() => { vi.advanceTimersByTime(TITLE_FALLBACK_MS + 100); });
    expect(anunciado()).toBe('');
  });

  it('anuncia o título da rota nova depois de ele ser aplicado', () => {
    montar();
    act(() => { screen.getByRole('button', { name: 'ir para contato' }).click(); });
    // Antes de o título existir, nada é anunciado.
    expect(anunciado()).toBe('');
    act(() => { aplicaTitulo('Contato | Promo Brindes'); });
    expect(anunciado()).toBe('Contato | Promo Brindes');
  });

  it('anuncia o título do documento quando a rota não tem Seo', () => {
    montar();
    document.title = 'Rota sem Seo | Promo Brindes';
    act(() => { screen.getByRole('button', { name: 'ir para contato' }).click(); });
    expect(anunciado()).toBe('');
    act(() => { vi.advanceTimersByTime(TITLE_FALLBACK_MS + 1); });
    expect(anunciado()).toBe('Rota sem Seo | Promo Brindes');
  });

  it('não anuncia duas vezes a mesma rota quando o Seo reaplica o título', () => {
    montar();
    act(() => { screen.getByRole('button', { name: 'ir para contato' }).click(); });
    act(() => { aplicaTitulo('Contato | Promo Brindes'); });
    act(() => { aplicaTitulo('Contato | Promo Brindes (reaplicado)'); });
    expect(anunciado()).toBe('Contato | Promo Brindes');
  });

  it('reanuncia quando a rota nova tem o mesmo título da anterior', () => {
    montar();
    act(() => { screen.getByRole('button', { name: 'ir para contato' }).click(); });
    act(() => { aplicaTitulo('Mesmo título | Promo Brindes'); });
    expect(anunciado()).toBe('Mesmo título | Promo Brindes');
    // A região é limpa na troca: região de status com o mesmo texto de antes
    // não é reanunciada pelo leitor de tela.
    act(() => { screen.getByRole('button', { name: 'ir para sobre' }).click(); });
    expect(anunciado()).toBe('');
    act(() => { aplicaTitulo('Mesmo título | Promo Brindes'); });
    expect(anunciado()).toBe('Mesmo título | Promo Brindes');
  });
});
