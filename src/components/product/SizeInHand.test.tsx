import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SizeInHand } from './SizeInHand';
import type { ProductContent } from '../../lib/productContent';

const comFoto = { tamanhoNaMao: { foto: 'https://cdn.exemplo/escala.jpg' } } as ProductContent;

describe('SizeInHand (Z-146)', () => {
  it('sem foto de escala a secao nao aparece', () => {
    const { container } = render(<SizeInHand content={null} medidas={{ heightCm: 12 }} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('foto de escala aparece mesmo sem medidas na ficha', () => {
    render(<SizeInHand content={comFoto} medidas={undefined} />);
    expect(screen.getByRole('heading', { name: /Tamanho na mão/i })).toBeInTheDocument();
    expect(screen.getByAltText(/celular e de uma folha A4/i)).toBeInTheDocument();
  });

  it('medidas preenchidas aparecem e as vazias ficam de fora', () => {
    render(<SizeInHand content={comFoto} medidas={{ heightCm: 12, widthCm: 8, lengthCm: null }} />);
    expect(screen.getByText(/Altura: 12 cm/i)).toBeInTheDocument();
    expect(screen.getByText(/Largura: 8 cm/i)).toBeInTheDocument();
    expect(screen.queryByText(/Comprimento/i)).not.toBeInTheDocument();
  });
});
