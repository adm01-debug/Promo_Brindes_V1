import { describe, expect, it } from 'vitest';
import { ideaFeedItem, kitFeedItem, pickIdeaProducts } from './feedEditorial';
import { ideaLandings } from './ideaLandings';
import { kitTemplates } from './kitBuilder';
import type { CatalogProduct } from '../types';

function product(id: string, name: string, extra: Partial<CatalogProduct> = {}): CatalogProduct {
  return { id, name, imageUrl: `/${id}.png`, materials: [], mainCategoryId: null, ...extra } as unknown as CatalogProduct;
}

const caneca = product('caneca', 'Caneca de cerâmica');
const caderno = product('caderno', 'Caderno de capa dura');
const garrafa = product('garrafa', 'Garrafa térmica');
const semFoto = product('sem-foto', 'Caneca sem foto', { imageUrl: '' });

describe('pickIdeaProducts (Z-059)', () => {
  it('traz no maximo tres pecas e nunca uma sem imagem', () => {
    const picked = pickIdeaProducts([caneca, semFoto, caderno, garrafa], ideaLandings[0]!);
    expect(picked.map((item) => item.id)).toEqual(['caneca', 'caderno', 'garrafa']);
  });

  it('coloca na frente a peca que casa com o termo da ideia', () => {
    const landing = { ...ideaLandings[0]!, catalogQuery: { search: 'garrafa' } };
    const picked = pickIdeaProducts([caneca, caderno, garrafa], landing);
    expect(picked[0]!.id).toBe('garrafa');
  });

  it('sem termo correspondente mantem a curadoria ja carregada pelo feed', () => {
    const landing = { ...ideaLandings[0]!, catalogQuery: { search: 'onboarding' } };
    const picked = pickIdeaProducts([caneca, caderno, garrafa], landing);
    expect(picked.map((item) => item.id)).toEqual(['caneca', 'caderno', 'garrafa']);
  });

  it('feed vazio nao quebra a ideia', () => {
    expect(pickIdeaProducts([], ideaLandings[0]!)).toEqual([]);
  });
});

describe('itens editoriais do feed (Z-059)', () => {
  it('a ideia sai com pagina propria e catalogo no contexto dela', () => {
    const item = ideaFeedItem(ideaLandings[0]!, [caneca, caderno, garrafa]);
    expect(item).toMatchObject({ kind: 'ideia', href: `/ideias/${ideaLandings[0]!.id}` });
    expect(item.products).toHaveLength(3);
    expect(item.catalogHref).toContain(`origem=${encodeURIComponent(`ideia:${ideaLandings[0]!.id}`)}`);
  });

  it('o kit sai com o modelo escolhido, os itens e o catalogo como saida', () => {
    const template = kitTemplates.find((candidate) => candidate.id === 'completo')!;
    const item = kitFeedItem(template);
    expect(item).toMatchObject({
      kind: 'kit',
      name: template.name,
      itemCount: template.slots.length,
      href: `/montar-kit?modelo=${template.id}`,
      catalogHref: '/catalogo',
    });
    expect(item.slotLabels).toHaveLength(template.slots.length);
    expect(item.slotLabels!.some((label) => label.includes('(opcional)'))).toBe(true);
  });
});