import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ContextualFaq } from './ContextualFaq';

vi.mock('../lib/analytics', () => ({ trackFunnelEvent: vi.fn() }));

describe('FAQ contextual de minimos (CA 049)', () => {
  it('responde sobre pedido minimo no catalogo', () => {
    render(<ContextualFaq scope="catalog" />);
    expect(screen.getByText('Existe pedido mínimo para cada produto?')).toBeInTheDocument();
  });

  it('explica o que acontece quando a quantidade fica abaixo do minimo', () => {
    render(<ContextualFaq scope="quote" />);
    expect(screen.getByText('O que acontece se a minha quantidade ficar abaixo do mínimo?')).toBeInTheDocument();
  });

  it('nao abre a resposta de amostra com um "Sim." seco', () => {
    render(<ContextualFaq scope="product" />);
    const answer = screen.getByText(/Posso consultar amostra, outras cores ou embalagem\?/).closest('details')?.textContent ?? '';
    expect(answer).not.toMatch(/Sim\.\s/);
  });

  it('escreve as respostas de minimos com acentuacao correta', () => {
    const { unmount } = render(<ContextualFaq scope="catalog" />);
    const catalog = screen.getByText('Existe pedido mínimo para cada produto?').closest('details')?.textContent ?? '';
    expect(catalog).toContain('quantidade mínima de produção');
    expect(catalog).toContain('caminho possível antes de qualquer decisão');
    unmount();

    render(<ContextualFaq scope="quote" />);
    const quote = screen.getByText('O que acontece se a minha quantidade ficar abaixo do mínimo?').closest('details')?.textContent ?? '';
    expect(quote).toContain('Nada é bloqueado.');
    expect(quote).toContain('mínimo de produção');
    expect(quote).toContain('ajuste mais viável');
    expect(`${catalog} ${quote}`).not.toMatch(/\b(minim[ao]|producao|possivel|decisao|viavel|Nada e bloqueado)\b/);
  });
});
