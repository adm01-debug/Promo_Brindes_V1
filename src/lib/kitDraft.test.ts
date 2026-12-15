import { afterEach, describe, expect, it } from 'vitest';
import { clearKitDraft, kitDraftFromState, loadKitDraft, saveKitDraft } from './kitDraft';
import { kitTemplates } from './kitBuilder';
import type { CatalogProduct } from '../types';

const template = kitTemplates[1]!;
const slotId = template.slots[0]!.id;
const product = {
  id: 'p-1', name: 'Caneca', sku: 'CAN-01', slug: 'caneca', description: '', shortDescription: '',
  imageUrl: '/caneca.jpg', images: [], categoryId: null, mainCategoryId: null, brand: null, minQuantity: 50,
  isNew: false, isFeatured: false, isBestseller: false, isKit: false, allowsPersonalization: true,
  hasCommercialPackaging: false,
} as unknown as CatalogProduct;

function draftWithComponent() {
  return kitDraftFromState({
    templateId: template.id,
    activeSlotId: slotId,
    selected: { [slotId]: { product, unitsPerKit: 1 } },
    kitName: 'Kit onboarding',
    kitQuantity: 120,
  }, new Date('2026-12-01T10:00:00.000Z'));
}

describe('rascunho da composição do kit (N-142)', () => {
  afterEach(() => clearKitDraft());

  it('guarda a composição e devolve com idade', () => {
    saveKitDraft(draftWithComponent(), new Date('2026-12-01T10:00:00.000Z'));
    const restored = loadKitDraft(Date.parse('2026-12-01T10:30:00.000Z'));
    expect(restored?.templateId).toBe(template.id);
    expect(restored?.activeSlotId).toBe(slotId);
    expect(restored?.selected[slotId]).toMatchObject({ productId: 'p-1', sku: 'CAN-01', unitsPerKit: 1 });
    expect(restored?.kitName).toBe('Kit onboarding');
    expect(restored?.kitQuantity).toBe(120);
    expect(restored?.ageMs).toBe(30 * 60 * 1000);
  });

  it('composição vazia não vira rascunho', () => {
    saveKitDraft({ ...draftWithComponent(), selected: {} });
    expect(loadKitDraft()).toBeNull();
  });

  it('expira em 24 horas', () => {
    saveKitDraft(draftWithComponent(), new Date('2026-12-01T10:00:00.000Z'));
    expect(loadKitDraft(Date.parse('2026-12-03T10:00:00.000Z'))).toBeNull();
  });

  it('descarta espaço que não existe na estrutura', () => {
    saveKitDraft(draftWithComponent(), new Date('2026-12-01T10:00:00.000Z'));
    const restored = loadKitDraft(Date.parse('2026-12-01T10:10:00.000Z'));
    expect(Object.keys(restored?.selected || {})).toEqual([slotId]);
  });

  it('estrutura desconhecida é descartada em vez de quebrar a tela', () => {
    saveKitDraft({ ...draftWithComponent(), templateId: 'nao-existe' });
    expect(loadKitDraft()).toBeNull();
  });
});

// Z-174: trocar de aba não pode apagar a caixa escolhida nem o recado digitado.
describe('caixa, recado e embalagem no rascunho (Z-174)', () => {
  it('volta com a caixa, o recado cortado em 140 e a embalagem marcada', () => {
    saveKitDraft({
      ...draftWithComponent(),
      kitBoxId: 'padrao', kitMessage: `  ${'r'.repeat(160)}  `, kitCustomPackaging: true,
    }, new Date('2026-12-01T10:00:00.000Z'));
    const restored = loadKitDraft(Date.parse('2026-12-01T10:10:00.000Z'));
    expect(restored).toMatchObject({
      kitBoxId: 'padrao', kitMessage: 'r'.repeat(140), kitCustomPackaging: true,
    });
  });

  it('caixa desconhecida cai em "deixar o time escolher"', () => {
    saveKitDraft({ ...draftWithComponent(), kitBoxId: 'caixa-que-nao-existe' });
    expect(loadKitDraft()?.kitBoxId).toBe('auto');
  });

  it('sem escolha, a caixa é automática e a embalagem desmarcada', () => {
    saveKitDraft(draftWithComponent());
    const restored = loadKitDraft();
    expect(restored?.kitBoxId).toBe('auto');
    expect(restored?.kitMessage).toBe('');
    expect(restored?.kitCustomPackaging).toBe(false);
  });
});
