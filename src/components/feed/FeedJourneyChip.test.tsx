import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FeedJourneyChip } from './FeedJourneyChip';

describe('FeedJourneyChip (Z-058)', () => {
  it('nao aparece antes de uma escolha', () => {
    const { container } = render(<FeedJourneyChip onChange={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('mostra o nome da jornada escolhida', () => {
    render(<FeedJourneyChip campaign={{ source: 'feed', audience: 'publico-evento' }} onChange={vi.fn()} />);
    expect(screen.getByText('seu evento')).toBeTruthy();
  });

  it('trocar devolve a pergunta', () => {
    const onChange = vi.fn();
    render(<FeedJourneyChip campaign={{ source: 'feed', audience: 'clientes' }} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: /Trocar/ }));
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
