import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ProductGallery } from '../../src/components/ProductGallery';

/** N-135/N-136: a galeria da página tem foco e troca de foto pelo teclado. */
describe('galeria de fotos por teclado', () => {
  it('a faixa de miniaturas recebe foco e nome', () => {
    render(<ProductGallery images={['/a.webp', '/b.webp']} name="Mochila" />);
    const strip = screen.getByRole('group', { name: 'Escolher foto' });
    expect(strip).toHaveAttribute('tabindex', '0');
  });

  it('as setas trocam a foto ativa dentro da faixa', () => {
    render(<ProductGallery images={['/a.webp', '/b.webp']} name="Mochila" />);
    const strip = screen.getByRole('group', { name: 'Escolher foto' });
    const thumbs = screen.getAllByRole('button', { name: /^Ver foto/ });
    expect(thumbs[0]).toHaveAttribute('aria-pressed', 'true');
    fireEvent.keyDown(strip, { key: 'ArrowRight' });
    expect(thumbs[1]).toHaveAttribute('aria-pressed', 'true');
    fireEvent.keyDown(strip, { key: 'ArrowLeft' });
    expect(thumbs[0]).toHaveAttribute('aria-pressed', 'true');
  });

  it('outras teclas não mexem na seleção', () => {
    render(<ProductGallery images={['/a.webp', '/b.webp']} name="Mochila" />);
    const strip = screen.getByRole('group', { name: 'Escolher foto' });
    const prevent = vi.fn();
    fireEvent.keyDown(strip, { key: 'Enter', preventDefault: prevent });
    expect(prevent).not.toHaveBeenCalled();
    expect(screen.getAllByRole('button', { name: /^Ver foto/ })[0]).toHaveAttribute('aria-pressed', 'true');
  });
});
