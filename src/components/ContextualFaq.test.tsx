import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ContextualFaq } from './ContextualFaq';

vi.mock('../lib/analytics', () => ({ trackFunnelEvent: vi.fn() }));

describe('FAQ contextual de minimos (CA 049)', () => {
  it('responde sobre pedido minimo no catalogo', () => {
    render(<ContextualFaq scope="catalog" />);
    expect(screen.getByText('Existe pedido minimo para cada produto?')).toBeInTheDocument();
  });

  it('explica o que acontece quando a quantidade fica abaixo do minimo', () => {
    render(<ContextualFaq scope="quote" />);
    expect(screen.getByText('O que acontece se a minha quantidade ficar abaixo do minimo?')).toBeInTheDocument();
  });

  it('nao abre a resposta de amostra com um "Sim." seco', () => {
    render(<ContextualFaq scope="product" />);
    const answer = screen.getByText(/Posso consultar amostra, outras cores ou embalagem\?/).closest('details')?.textContent ?? '';
    expect(answer).not.toMatch(/Sim\.\s/);
  });
});
