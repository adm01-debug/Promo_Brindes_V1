import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ProductGallery } from '../../src/components/ProductGallery';

/** N-135/N-136: a galeria da página tem foco e troca de foto pelo teclado. */
describe('galeria de fotos por teclado', () => {
  it('a faixa de miniaturas tem nome e o teclado chega pelas próprias miniaturas', () => {
    render(<ProductGallery images={['/a.webp', '/b.webp']} name="Mochila" />);
    const strip = screen.getByRole('group', { name: 'Escolher foto' });
    expect(strip).not.toHaveAttribute('tabindex');
    const thumbs = screen.getAllByRole('button', { name: /^Ver foto/ });
    thumbs.forEach((thumb) => expect(thumb).toBeEnabled());
  });

  it('as setas trocam a foto ativa dentro da faixa', () => {
    render(<ProductGallery images={['/a.webp', '/b.webp']} name="Mochila" />);
    const thumbs = screen.getAllByRole('button', { name: /^Ver foto/ });
    expect(thumbs[0]).toHaveAttribute('aria-pressed', 'true');
    fireEvent.keyDown(thumbs[0], { key: 'ArrowRight' });
    expect(thumbs[1]).toHaveAttribute('aria-pressed', 'true');
    fireEvent.keyDown(thumbs[1], { key: 'ArrowLeft' });
    expect(thumbs[0]).toHaveAttribute('aria-pressed', 'true');
  });

  it('outras teclas não mexem na seleção', () => {
    render(<ProductGallery images={['/a.webp', '/b.webp']} name="Mochila" />);
    const thumbs = screen.getAllByRole('button', { name: /^Ver foto/ });
    const prevent = vi.fn();
    fireEvent.keyDown(thumbs[0], { key: 'Enter', preventDefault: prevent });
    expect(prevent).not.toHaveBeenCalled();
    expect(thumbs[0]).toHaveAttribute('aria-pressed', 'true');
  });
});
