import { describe, expect, it } from 'vitest';
import { categoryLabel, demandSentence, SECTOR_DEMAND_MIN_ORDERS } from './sectorDemand';

const row = (orders: number, category = 'caneca-termica') => ({ sector: 'cosmeticos', category, orders, windowDays: 90 });

describe('demandSentence', () => {
  it('monta a frase com setor, categoria e fonte', () => {
    expect(demandSentence('Cosméticos', [row(9)])).toBe('Empresas de Cosméticos pediram mais Caneca termica nos últimos 90 dias (fonte: pedidos da Promo).');
  });

  it('abaixo do piso de pedidos não gera frase', () => {
    expect(demandSentence('Cosméticos', [row(SECTOR_DEMAND_MIN_ORDERS - 1)])).toBeNull();
  });

  it('sem linha não gera frase', () => {
    expect(demandSentence('Cosméticos', [])).toBeNull();
  });
});

describe('categoryLabel', () => {
  it('troca hífen por espaço e capitaliza', () => {
    expect(categoryLabel('bolsa-de-algodao')).toBe('Bolsa de algodao');
  });
});
