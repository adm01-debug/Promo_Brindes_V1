import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FeedPriceLine } from './FeedPriceLine';

const rest = vi.hoisted(() => vi.fn());

vi.mock('../../lib/catalogTransport', () => ({ rest }));

afterEach(() => {
  vi.clearAllMocks();
});

describe('FeedPriceLine (Z-156)', () => {
  it('sem faixa publicada para o SKU nada e renderizado', async () => {
    rest.mockResolvedValue({ data: [], total: 0 });
    const { container } = render(<FeedPriceLine sku="03006" />);
    await waitFor(() => expect(rest).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it('erro de leitura nunca quebra o card', async () => {
    rest.mockRejectedValue(new Error('view fora do ar'));
    const { container } = render(<FeedPriceLine sku="01988" />);
    await waitFor(() => expect(rest).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it('mostra a menor faixa como referencia de volume, com a quantidade', async () => {
    rest.mockResolvedValue({
      data: [{ a_partir_de_100: 12.9, a_partir_de_300: 10.4, a_partir_de_500: 9.2, moeda: 'BRL', valid_until: null }],
      total: 1,
    });
    render(<FeedPriceLine sku="03006" className="feed-product__price" />);
    const linha = await screen.findByText(/a partir de/i);
    expect(linha).toHaveClass('price-hint', 'feed-product__price');
    expect(linha).toHaveTextContent('100 un.');
    expect(linha.textContent).not.toContain('9,20');
  });

  it('faz uma unica leitura por SKU, mesmo com varios cards', async () => {
    rest.mockResolvedValue({ data: [{ a_partir_de_100: 5, moeda: 'BRL' }], total: 1 });
    render(
      <>
        <FeedPriceLine sku="04001" />
        <FeedPriceLine sku="04001" />
      </>,
    );
    await screen.findAllByText(/a partir de/i);
    expect(rest).toHaveBeenCalledTimes(1);
  });

  it('SKU ausente nao consulta a view', () => {
    const { container } = render(<FeedPriceLine sku={null} />);
    expect(container).toBeEmptyDOMElement();
    expect(rest).not.toHaveBeenCalled();
  });
});
