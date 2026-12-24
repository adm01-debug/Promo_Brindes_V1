import { describe, expect, it, vi } from 'vitest';
import { productSeo } from './productSeo';
import type { CatalogProduct } from '../types';

vi.mock('./siteOrigin', () => ({ publicSiteOrigin: () => 'https://promobrindes.com.br' }));

const produto = {
  id: 'p1',
  slug: 'copo-350',
  sku: '03006',
  name: 'Copo de 350 ml',
  shortDescription: 'Copo de 350 ml para o escritorio',
  description: 'Copo de 350 ml personalizado com a sua marca.',
  images: ['/images/copo.jpg'],
} as unknown as CatalogProduct;

describe('productSeo (Z-165)', () => {
  it('sem ficha usa o texto do catalogo e deixa o titulo para a pagina', () => {
    const seo = productSeo(produto);
    expect(seo.title).toBeUndefined();
    expect(seo.description).toContain('Copo de 350 ml');
  });

  it('titulo e descricao da ficha de conteudo vencem o catalogo', () => {
    const seo = productSeo(produto, { seo: { titulo: 'Copo personalizado de 350 ml', descricao: 'Copo de 350 ml personalizado' } });
    expect(seo.title).toBe('Copo personalizado de 350 ml');
    expect(seo.description).toContain('Copo de 350 ml personalizado');
    expect(seo.description).not.toContain('para o escritorio');
  });

  it('ficha com seo vazio nao apaga o texto do catalogo', () => {
    const seo = productSeo(produto, { seo: { titulo: '   ', descricao: '' } });
    expect(seo.title).toBeUndefined();
    expect(seo.description).toContain('Copo de 350 ml');
  });

  it('o dado estruturado continua completo e sem preco (ZD-03 nao publica preco no JSON-LD)', () => {
    const seo = productSeo(produto, { seo: { descricao: 'Copo de 350 ml personalizado' } });
    const texto = JSON.stringify(seo.jsonLd);
    expect(texto).toContain('03006');
    expect(texto).toContain('https://promobrindes.com.br/produto/copo-350');
    expect(texto).not.toContain('offers');
    expect(texto).not.toContain('price');
  });
});
