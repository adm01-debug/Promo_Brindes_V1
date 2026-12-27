import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import IdeaAiPage from './IdeaAiPage';

vi.mock('../context/quoteCart', () => ({ useQuoteCart: () => ({ setSelectionTitle: vi.fn(), setDrawerOpen: vi.fn() }) }));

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
