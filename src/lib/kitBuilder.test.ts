import { describe, expect, it } from 'vitest';
import type { CatalogProduct } from '../types';
import { buildKitQuoteItems, kitBoxEstimate, kitPackagingAdvice, kitTemplates, kitTemplateIdForBrief, kitTotalUnits, mergeKitIntoSelection, minimumKitQuantity, missingRequiredKitSlots, type KitComponent } from './kitBuilder';

function product(id: string, name: string, minimum: number): CatalogProduct {
  return { id, name, sku: name, slug: name.toLowerCase(), description: '', shortDescription: '', imageUrl: '/x.png', images: [], categoryId: null, mainCategoryId: null, brand: null, minQuantity: minimum, isNew: false, isFeatured: false, isBestseller: false, isKit: false, allowsPersonalization: true, hasCommercialPackaging: false, engravingType: null, engravingDescription: null, packagingInfo: null, leadTimeDays: null, colors: [], materials: [], dimensions: {} };
}

const components: KitComponent[] = [
  { slotId: 'a', slotLabel: 'A', product: product('11111111-1111-4111-8111-111111111111', 'A', 100), unitsPerKit: 2 },
  { slotId: 'b', slotLabel: 'B', product: product('22222222-2222-4222-8222-222222222222', 'B', 60), unitsPerKit: 1 },
];

describe('composição de kits', () => {
  it('permite omitir extras, mas exige os dois componentes obrigatórios', () => {
    const template = kitTemplates.find((item) => item.id === 'completo')!;
    expect(missingRequiredKitSlots(template, [])).toHaveLength(2);
    expect(missingRequiredKitSlots(template, [{ ...components[0]!, slotId: 'apoio' }, { ...components[1]!, slotId: 'surpresa' }])).toHaveLength(2);
    expect(missingRequiredKitSlots(template, [{ ...components[0]!, slotId: 'principal' }, { ...components[1]!, slotId: 'rotina' }])).toEqual([]);
  });

  it('recusa estouro de unidades sem degradar o kit para itens avulsos', () => {
    expect(buildKitQuoteItems({ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', name: 'Kit', quantity: 500_000, components })).toEqual([]);
    const boundary = buildKitQuoteItems({ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', name: 'Kit', quantity: 499_999, components });
    expect(boundary).toHaveLength(2);
    expect(boundary[0]).toMatchObject({ quantity: 999_998, kitQuantity: 499_999, unitsPerKit: 2 });
  });
  it('calcula o mínimo pelo componente mais restritivo', () => {
    expect(minimumKitQuantity(components)).toBe(60);
    expect(kitTotalUnits(60, components)).toBe(180);
  });

  it('preserva kits × unidades por componente no item do orçamento', () => {
    const items = buildKitQuoteItems({ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', name: 'Kit boas-vindas', quantity: 60, components });
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ quantity: 120, kitQuantity: 60, unitsPerKit: 2, kitName: 'Kit boas-vindas' });
    expect(items[1]).toMatchObject({ quantity: 60, kitQuantity: 60, unitsPerKit: 1 });
    expect(mergeKitIntoSelection([], items)).toHaveLength(2);
  });

  it('recusa mínimo insuficiente, produto duplicado e composição incompleta', () => {
    expect(buildKitQuoteItems({ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', name: 'Kit', quantity: 59, components })).toEqual([]);
    expect(buildKitQuoteItems({ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', name: 'Kit', quantity: 60, components: [components[0]!, components[0]!] })).toEqual([]);
    expect(buildKitQuoteItems({ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', name: 'Kit', quantity: 100, components: [components[0]!] })).toEqual([]);
  });

  it('Z-174: leva caixa, recado cortado em 140 e embalagem personalizada para cada componente', () => {
    const items = buildKitQuoteItems({
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', name: 'Kit boas-vindas', quantity: 60, components,
      boxName: 'Caixa padrão', message: `  ${'a'.repeat(160)}  `, customPackaging: true,
    });
    expect(items).toHaveLength(2);
    for (const item of items) {
      expect(item.kitBoxName).toBe('Caixa padrão');
      expect(item.kitMessage).toHaveLength(140);
      expect(item.kitCustomPackaging).toBe(true);
    }
  });

  it('Z-174: sem caixa, recado ou embalagem os campos ficam ausentes, nunca vazios', () => {
    const items = buildKitQuoteItems({
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', name: 'Kit boas-vindas', quantity: 60, components,
      boxName: '   ', message: '', customPackaging: false,
    });
    expect(items).toHaveLength(2);
    for (const item of items) {
      expect(item).not.toHaveProperty('kitBoxName');
      expect(item).not.toHaveProperty('kitMessage');
      expect(item).not.toHaveProperty('kitCustomPackaging');
    }
  });

  it('não mistura silenciosamente componente de kit com item avulso existente', () => {
    const items = buildKitQuoteItems({ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', name: 'Kit boas-vindas', quantity: 60, components });
    const existing = { ...items[0]!, kitGroupId: undefined, kitName: undefined, kitQuantity: undefined, unitsPerKit: undefined };

    expect(mergeKitIntoSelection([existing], items)).toBeNull();
  });
});

describe('kitPackagingAdvice', () => {
  const components: KitComponent[] = [
    { slotId: 'principal', slotLabel: 'Item principal', product: product('a', 'Garrafa', 10), unitsPerKit: 1 },
    { slotId: 'apoio', slotLabel: 'Item complementar', product: product('b', 'Caderno', 25), unitsPerKit: 2 },
  ];

  it('uma embalagem por kit, nunca uma por peca', () => {
    const advice = kitPackagingAdvice(30, components);
    expect(advice.individualPackages).toBe(30);
    expect(advice.piecesNeeded).toBe(90);
    expect(advice.roundsToWholeKits).toBe(true);
  });

  it('separa quem tem embalagem propria de quem ainda depende do time', () => {
    const misto: KitComponent[] = components.map((component, index) => ({
      ...component,
      product: { ...component.product, hasCommercialPackaging: index === 0 },
    }));
    const advice = kitPackagingAdvice(10, misto);
    expect(advice.packagedComponents).toEqual(['Item principal']);
    expect(advice.unpackagedComponents).toEqual(['Item complementar']);
  });

  it('quantidade invalida nao vira numero negativo na tela', () => {
    expect(kitPackagingAdvice(Number.NaN, components).individualPackages).toBe(0);
    expect(kitPackagingAdvice(-5, components).piecesNeeded).toBe(0);
  });

  it('sem componentes nao inventa embalagem', () => {
    const advice = kitPackagingAdvice(10, []);
    expect(advice.piecesNeeded).toBe(0);
    expect(advice.individualPackages).toBe(10);
    expect(advice.roundsToWholeKits).toBe(true);
  });
});

// Z-172/Z-173: a caixa deixa de ser suposicao. O volume dos itens vem das medidas
// do catalogo; sem medida o item nao conta e a resposta e "sem-medida".
describe('kitBoxEstimate', () => {
  function measured(id: string, name: string, widthCm: number, heightCm: number, lengthCm: number, unitsPerKit = 1): KitComponent {
    return { slotId: id, slotLabel: name, unitsPerKit, product: { ...product(id, name, 1), dimensions: { widthCm, heightCm, lengthCm } } };
  }

  it('caixa pequena e sobra grande: cabe', () => {
    const estimate = kitBoxEstimate([measured('a', 'Caneca', 8, 9, 8)]);
    expect(estimate.fit).toBe('cabe');
    expect(estimate.usedLiters).toBeCloseTo(0.58, 2);
    // A caneca tem 8 cm no menor lado e o envelope, 4 cm de altura: so a compacta serve.
    expect(estimate.smallest?.id).toBe('compacta');
  });

  it('volume cabe mas o lado nao: item comprido passa para a caixa em que entra', () => {
    const estimate = kitBoxEstimate([measured('a', 'Guarda-chuva curto', 4, 4, 45)]);
    expect(estimate.smallest?.id).toBe('kit-corporativo');
    expect(kitBoxEstimate([measured('a', 'Guarda-chuva', 5, 5, 60)])).toMatchObject({ fit: 'nao-cabe', smallest: null });
  });

  it('o item pode entrar deitado: a ordem das medidas nao muda o encaixe', () => {
    expect(kitBoxEstimate([measured('a', 'Caderno', 30, 21, 2)]).smallest?.id).toBe('envelope');
    expect(kitBoxEstimate([measured('a', 'Caderno', 2, 30, 21)]).smallest?.id).toBe('envelope');
  });

  it('volume quase no limite da caixa: apertado', () => {
    const estimate = kitBoxEstimate([measured('a', 'Kit amplo', 23, 14, 33)]);
    expect(estimate.fit).toBe('apertado');
    expect(estimate.smallest?.id).toBe('padrao');
  });

  it('volume acima da maior caixa: nao cabe e sem caixa sugerida', () => {
    const estimate = kitBoxEstimate([measured('a', 'Item grande', 40, 30, 40)]);
    expect(estimate.fit).toBe('nao-cabe');
    expect(estimate.smallest).toBeNull();
    expect(estimate.spareLiters).toBeNull();
  });

  it('item sem medida nao conta no volume e aparece na lista', () => {
    const estimate = kitBoxEstimate([measured('a', 'Caneca', 8, 9, 8), components[1]!]);
    expect(estimate.fit).toBe('cabe');
    expect(estimate.unmeasured).toEqual(['B']);
    expect(estimate.usedLiters).toBeCloseTo(0.58, 2);
  });

  it('nenhum item medido: sem-medida em vez de afirmar que nao cabe', () => {
    const estimate = kitBoxEstimate([components[0]!]);
    expect(estimate.fit).toBe('sem-medida');
    expect(estimate.usedLiters).toBe(0);
    expect(estimate.unmeasured).toEqual(['A']);
  });

  it('unidades por kit multiplicam o volume', () => {
    const single = kitBoxEstimate([measured('a', 'Caneca', 10, 10, 10)]);
    const triple = kitBoxEstimate([measured('a', 'Caneca', 10, 10, 10, 3)]);
    expect(triple.usedLiters).toBeCloseTo(single.usedLiters * 3, 2);
  });
});

// Z-171: cada modelo diz para que ocasiao serve e sugere CATEGORIAS por espaco, nunca SKUs.
describe('modelos de kit por ocasiao (Z-171)', () => {
  it('todo modelo declara ocasiao e uma categoria para cada espaco obrigatorio', () => {
    for (const template of kitTemplates) {
      expect(template.occasion?.length).toBeGreaterThan(0);
      for (const slot of template.slots) {
        expect(template.suggests?.[slot.id]?.length ?? 0).toBeGreaterThan(0);
      }
    }
  });

  it('as sugestoes sao categorias de catalogo, nao ids de produto', () => {
    const categories = kitTemplates.flatMap((template) => Object.values(template.suggests ?? {}).flat());
    expect(categories.every((value) => /^[a-z-]+$/.test(value))).toBe(true);
    expect(categories).not.toContain('11111111-1111-4111-8111-111111111111');
  });

  it('os tres modelos continuam com id, nome e descricao unicos', () => {
    expect(new Set(kitTemplates.map((template) => template.id)).size).toBe(kitTemplates.length);
    expect(kitTemplates.every((template) => template.name.length > 0 && template.description.length > 0)).toBe(true);
  });
});

// Z-091: o momento respondido no quiz escolhe a estrutura do kit.
describe('kitTemplateIdForBrief', () => {
  it('boas-vindas e evento pedem o trio de experiencia', () => {
    expect(kitTemplateIdForBrief({ source: 'finder', moment: 'onboarding' })).toBe('experiencia');
    expect(kitTemplateIdForBrief({ source: 'finder', moment: 'evento' })).toBe('experiencia');
  });

  it('reconhecimento e data especial pedem a composicao flexivel', () => {
    expect(kitTemplateIdForBrief({ source: 'finder', moment: 'reconhecimento' })).toBe('completo');
    expect(kitTemplateIdForBrief({ source: 'finder', moment: 'sazonal' })).toBe('completo');
  });

  it('relacionamento fica na dupla essencial e sem briefing nao sugere nada', () => {
    expect(kitTemplateIdForBrief({ source: 'finder', moment: 'relacionamento' })).toBe('essencial');
    expect(kitTemplateIdForBrief(undefined)).toBeUndefined();
    expect(kitTemplateIdForBrief({ source: 'finder', audience: 'clientes' })).toBeUndefined();
  });

  it('todo id sugerido existe na lista de modelos', () => {
    const ids = kitTemplates.map((template) => template.id);
    for (const moment of ['onboarding', 'evento', 'relacionamento', 'reconhecimento', 'sazonal'] as const) {
      expect(ids).toContain(kitTemplateIdForBrief({ source: 'finder', moment }));
    }
  });
});
