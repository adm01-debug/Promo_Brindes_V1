import { describe, expect, it } from 'vitest';
import {
  activeTrends,
  nextOccurrence,
  parseTrendCards,
  parseTrendDate,
  trendCatalogHref,
  trendDateLabel,
  type TrendCard,
} from './trends';

const base: TrendCard = {
  id: 'cartao',
  titulo: 'Cartao de teste',
  publicadoEm: '2026-12-01',
  fonte: { url: 'https://example.com/calendario', nome: 'Fonte', data: '2026-12-01' },
};

const today = new Date(Date.UTC(2026, 11, 14));

describe('parseTrendDate', () => {
  it('aceita AAAA-MM-DD e recusa o dia que nao existe', () => {
    expect(parseTrendDate('2026-09-15')?.toISOString()).toBe('2026-09-15T00:00:00.000Z');
    expect(parseTrendDate('2026-02-31')).toBeNull();
    expect(parseTrendDate('15/09/2026')).toBeNull();
  });
});

describe('parseTrendCards', () => {
  it('ignora JSON invalido e cartao sem campo obrigatorio', () => {
    const cards = parseTrendCards({
      '../../content/tendencias/2026-12-01-a.json': JSON.stringify(base),
      '../../content/tendencias/2026-12-01-b.json': '{ nao e json',
      '../../content/tendencias/2026-12-01-c.json': JSON.stringify({ titulo: 'Sem fonte' }),
    });
    expect(cards).toHaveLength(1);
    expect(cards[0]?.id).toBe('cartao');
    const semId = parseTrendCards({ '../../content/tendencias/2026-12-01-a.json': JSON.stringify({ ...base, id: '' }) });
    expect(semId[0]?.id).toBe('2026-12-01-a');
  });
});

describe('nextOccurrence', () => {
  it('usa este ano quando a data ainda nao passou', () => {
    expect(nextOccurrence({ mes: 12, dia: 25 }, today)?.toISOString()).toBe('2026-12-25T00:00:00.000Z');
  });
  it('pula para o ano seguinte depois da data', () => {
    expect(nextOccurrence({ mes: 9, dia: 15 }, today)?.toISOString()).toBe('2027-09-15T00:00:00.000Z');
  });
  it('recusa dia inexistente', () => {
    expect(nextOccurrence({ mes: 2, dia: 31 }, today)).toBeNull();
  });
});

describe('activeTrends', () => {
  it('esconde o publicado no futuro e o vencido, e mantem o recorrente', () => {
    const future: TrendCard = { ...base, id: 'futuro', titulo: 'Futuro', publicadoEm: '2026-12-20' };
    const expired: TrendCard = { ...base, id: 'vencido', titulo: 'Vencido', expiraEm: '2026-12-01' };
    const valid: TrendCard = { ...base, id: 'valido', titulo: 'Valido', expiraEm: '2026-12-31' };
    const recurring: TrendCard = {
      ...base,
      id: 'recorrente',
      titulo: 'Recorrente',
      recorrente: { mes: 9, dia: 15 },
    };
    const active = activeTrends([future, expired, valid, recurring], today);
    expect(active.map((trend) => trend.card.id)).toEqual(['valido', 'recorrente']);
    expect(active[1]?.data.toISOString()).toBe('2027-09-15T00:00:00.000Z');
  });

  it('ordena pela data mais proxima', () => {
    const near: TrendCard = { ...base, id: 'perto', titulo: 'Perto', expiraEm: '2026-12-20' };
    const far: TrendCard = { ...base, id: 'longe', titulo: 'Longe', expiraEm: '2027-03-01' };
    expect(activeTrends([far, near], today).map((trend) => trend.card.id)).toEqual(['perto', 'longe']);
  });
});

describe('rotulos', () => {
  it('mostra a recorrencia sem ano e a validade com ano', () => {
    const recurring = activeTrends([{ ...base, recorrente: { mes: 12, dia: 25 } }], today)[0]!;
    const valid = activeTrends([{ ...base, expiraEm: '2026-12-31' }], today)[0]!;
    expect(trendDateLabel(recurring)).toBe('Todo ano em 25/12');
    expect(trendDateLabel(valid)).toBe('Vale até 31/12/2026');
  });

  it('leva a categoria para a busca do catalogo', () => {
    expect(trendCatalogHref({ ...base, categoria: 'Kits' })).toBe('/catalogo?q=Kits');
    expect(trendCatalogHref(base)).toBe('/catalogo');
  });

  it('G09: cartao de bastidor muda so o tipo; SKU citado vira busca exata', () => {
    const cards = parseTrendCards({
      '../../content/tendencias/b.json': JSON.stringify({ ...base, tipo: 'bastidores', skus: ['CC-87708'] }),
      '../../content/tendencias/c.json': JSON.stringify({ ...base, tipo: 'outro' }),
    });
    expect(cards.find((card) => card.titulo === base.titulo)?.tipo).toBe('bastidores');
    expect(cards.every((card) => card.tipo === 'bastidores' || card.tipo === 'tendencia')).toBe(true);
    expect(trendCatalogHref({ ...base, skus: ['CC-87708'] })).toBe('/catalogo?sku=CC-87708');
    expect(trendCatalogHref({ ...base, skus: ['CC-87708'], categoria: 'Kits' })).toBe('/catalogo?sku=CC-87708');
  });
});
