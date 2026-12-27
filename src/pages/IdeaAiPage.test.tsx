import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import IdeaAiPage from './IdeaAiPage';

vi.mock('../context/quoteCart', () => ({ useQuoteCart: () => ({ setSelectionTitle: vi.fn(), setDrawerOpen: vi.fn() }) }));

const trackFunnelEvent = vi.hoisted(() => vi.fn());
vi.mock('../lib/analytics', () => ({ trackFunnelEvent }));

describe('Me dá uma ideia — medição', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('idea_request leva as faixas de verba e quantidade junto da origem (Z-274)', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    render(<MemoryRouter initialEntries={['/ideia?origem=quiz&texto=Evento de fim de ano com clientes']}><IdeaAiPage /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'R$ 2 mil a 10 mil' }));
    fireEvent.click(screen.getByRole('button', { name: '201 a 500 peças' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ver três caminhos' }));

    expect(trackFunnelEvent).toHaveBeenCalledWith('idea_request', { origem: 'quiz', faixa_verba_qtd: '2-a-10-mil/201-500' });
  });
});

describe('Me dá uma ideia — prazo', () => {
  it('tem uma única resposta para "sem prazo", e só ela nasce marcada', () => {
    render(<MemoryRouter><IdeaAiPage /></MemoryRouter>);
    const prazo = within(screen.getByRole('group', { name: 'Prazo (opcional)' }));

    expect(prazo.getAllByRole('button')).toHaveLength(5);
    expect(prazo.getAllByRole('button', { pressed: true })).toHaveLength(1);
    expect(prazo.getByRole('button', { pressed: true })).toHaveTextContent('Sem data definida');

    fireEvent.click(prazo.getByRole('button', { name: 'Até 1 mês' }));
    expect(prazo.getAllByRole('button', { pressed: true })).toHaveLength(1);
  });
});
