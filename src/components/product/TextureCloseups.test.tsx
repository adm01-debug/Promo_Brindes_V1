import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TextureCloseups } from './TextureCloseups';
import type { ProductContent } from '../../lib/productContent';

describe('TextureCloseups (Z-147)', () => {
  it('sem textura a secao nao aparece', () => {
    const { container } = render(<TextureCloseups content={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('close valido aparece com o alt do schema', () => {
    render(<TextureCloseups content={{
      texturas: [{ foto: 'https://cdn.exemplo/t1.jpg', origem: 'promo', alt: 'costura dupla na borda' }],
    } as ProductContent} />);
    expect(screen.getByRole('heading', { name: /Textura e acabamento/i })).toBeInTheDocument();
    expect(screen.getByAltText('costura dupla na borda')).toBeInTheDocument();
  });

  it('todos os closes invalidos deixam a secao fora', () => {
    const { container } = render(<TextureCloseups content={{
      texturas: [{ foto: 'https://cdn.exemplo/t1.jpg', origem: 'promo', alt: 'ab' }],
    } as ProductContent} />);
    expect(container).toBeEmptyDOMElement();
  });
});
