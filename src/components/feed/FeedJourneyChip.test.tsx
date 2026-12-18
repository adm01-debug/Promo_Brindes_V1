import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { FeedJourneyChip } from './FeedJourneyChip';

describe('FeedJourneyChip (Z-058)', () => {
  it('nao aparece antes de uma escolha', () => {
    const { container } = render(<MemoryRouter><FeedJourneyChip onChange={vi.fn()} /></MemoryRouter>);
    expect(container).toBeEmptyDOMElement();
  });

  it('mostra o nome da jornada escolhida', () => {
    render(<MemoryRouter><FeedJourneyChip campaign={{ source: 'feed', audience: 'publico-evento' }} onChange={vi.fn()} /></MemoryRouter>);
    expect(screen.getByText('seu evento')).toBeTruthy();
  });

  it('Z-102: oferece continuar o quiz sem repetir a pergunta do feed', () => {
    render(<MemoryRouter><FeedJourneyChip campaign={{ source: 'feed', audience: 'clientes' }} onChange={vi.fn()} /></MemoryRouter>);
    expect(screen.getByRole('link', { name: 'Continuar o quiz' })).toHaveAttribute('href', '/quiz');
  });

  it('trocar devolve a pergunta', () => {
    const onChange = vi.fn();
    render(<MemoryRouter><FeedJourneyChip campaign={{ source: 'feed', audience: 'clientes' }} onChange={onChange} /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: /Trocar/ }));
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
