import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PriceBands } from './PriceBands';

const faixas = [
  { quantidade: 100, moeda: 'BRL', aPartirDe: 12.9, validoAte: null },
  { quantidade: 300, moeda: 'BRL', aPartirDe: 10.4, validoAte: null },
];

describe('PriceBands (Z-154)', () => {
  it('sem faixa publicada a secao nao aparece', () => {
    const { container } = render(<PriceBands sku="03006" faixas={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('mostra as faixas e a quantidade inicial', () => {
    render(<PriceBands sku="03006" faixas={faixas} />);
    expect(screen.getByRole('heading', { name: /Quanto custa, a partir de/i })).toBeInTheDocument();
    expect(screen.getAllByText(/^100 un\.$/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/^300 un\.$/i).length).toBeGreaterThan(0);
  });

  it('so promete valor menor por volume quando o valor publicado cai mesmo', () => {
    const promessa = /menor o valor unit/i;
    const { unmount } = render(<PriceBands sku="03006" faixas={faixas} />);
    expect(screen.getByText(promessa)).toBeInTheDocument();
    unmount();
    render(<PriceBands sku="01988" faixas={faixas.map((faixa) => ({ ...faixa, aPartirDe: 60 }))} />);
    expect(screen.queryByText(promessa)).not.toBeInTheDocument();
    expect(screen.getByText(/São faixas de referência/i)).toBeInTheDocument();
  });

  it('a calculadora usa a maior faixa cabivel', () => {
    render(<PriceBands sku="03006" faixas={faixas} quantidadeInicial={100} />);
    const campo = screen.getByLabelText(/Quantas unidades/i);
    fireEvent.change(campo, { target: { value: '250' } });
    expect(screen.getByText(/por unidade na faixa de 100 un\./i)).toBeInTheDocument();
    fireEvent.change(campo, { target: { value: '400' } });
    expect(screen.getByText(/por unidade na faixa de 300 un\./i)).toBeInTheDocument();
  });

  it('quantidade abaixo da primeira faixa pede conversa em vez de inventar preco', () => {
    render(<PriceBands sku="03006" faixas={faixas} quantidadeInicial={50} />);
    expect(screen.getByText(/a gente monta a faixa certa/i)).toBeInTheDocument();
  });

  it('o aviso de orcamento em 4 h uteis esta sempre presente', () => {
    render(<PriceBands sku="03006" faixas={faixas} />);
    expect(screen.getByText(/4 h úteis/i)).toBeInTheDocument();
  });
});
