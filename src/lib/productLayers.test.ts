import { describe, expect, it } from 'vitest';
import { tamanhoNaMao, texturas } from './productLayers';
import type { ProductContent } from '../../shared/productContentTypes';

const base = {} as ProductContent;

describe('productLayers (Z-146/Z-147)', () => {
  it('sem conteudo do produto as duas camadas ficam vazias', () => {
    expect(tamanhoNaMao(null)).toBeNull();
    expect(tamanhoNaMao(undefined)).toBeNull();
    expect(texturas(null)).toEqual([]);
  });

  it('tamanho na mao so existe com foto preenchida', () => {
    expect(tamanhoNaMao({ ...base, tamanhoNaMao: { foto: '   ' } })).toBeNull();
    expect(tamanhoNaMao({ ...base, tamanhoNaMao: { foto: 'https://cdn.exemplo/a.jpg', blurhash: 'L6P' } }))
      .toEqual({ foto: 'https://cdn.exemplo/a.jpg', blurhash: 'L6P' });
  });

  it('textura sem alt descritivo fica de fora', () => {
    expect(texturas({ ...base, texturas: [] })).toEqual([]);
    expect(texturas({
      ...base,
      texturas: [
        { foto: 'https://cdn.exemplo/t1.jpg', origem: 'promo', alt: 'ab' },
        { foto: '', origem: 'promo', alt: 'close do tecido' },
        { foto: 'https://cdn.exemplo/t3.jpg', origem: 'promo', alt: 'costura dupla na borda' },
      ],
    })).toEqual([{ foto: 'https://cdn.exemplo/t3.jpg', origem: 'promo', alt: 'costura dupla na borda' }]);
  });
});
