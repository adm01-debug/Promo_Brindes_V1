import { describe, expect, it } from 'vitest';
import { USAGE_BADGE_MINIMO, isCatalogKit, isWithinNoveltyWindow, productBadgeConfig, resolveProductBadge } from './productBadges';

describe('badges de produto', () => {
  const now = Date.parse('2026-09-09T12:00:00.000Z');

  it('replica a janela de 30 dias do Promo Gifts sem aceitar datas futuras', () => {
    expect(productBadgeConfig.noveltyWindowDays).toBe(30);
    expect(isWithinNoveltyWindow('2026-09-09T12:00:00.000Z', now)).toBe(true);
    expect(isWithinNoveltyWindow('2026-08-10T12:00:00.000Z', now)).toBe(true);
    expect(isWithinNoveltyWindow('2026-08-09T11:59:59.000Z', now)).toBe(false);
    expect(isWithinNoveltyWindow('2026-09-10T12:00:00.000Z', now)).toBe(false);
    expect(isWithinNoveltyWindow('data-invalida', now)).toBe(false);
  });

  it('prioriza is_kit e usa categoria ou prefixo somente como fallback legado', () => {
    expect(isCatalogKit({ isKit: true, name: 'Mochila' }, 'Bolsas')).toBe(true);
    expect(isCatalogKit({ isKit: false, name: 'Conjunto churrasco' }, 'Kits | Churrasco')).toBe(true);
    expect(isCatalogKit({ isKit: false, name: 'Kit boas-vindas' }, 'Presentes')).toBe(true);
    expect(isCatalogKit({ isKit: false, name: 'Kitten decorativo' }, 'Casa')).toBe(false);
    expect(isCatalogKit({ isKit: false, name: 'Caneca' }, 'Cozinha')).toBe(false);
  });

  // Z-124: o índice de uso entra na badge única, mas só no degrau que já
  // significa "vive na rotina" e sempre abaixo da novidade (que expira sozinha).
  it('índice de uso vira badge a partir do degrau de rotina e perde para a novidade', () => {
    const caneca = { isNew: false, isKit: false, name: 'Caneca térmica', allowsPersonalization: true };
    expect(USAGE_BADGE_MINIMO).toBe(4);
    expect(resolveProductBadge(caneca, 'Cozinha', { valor: 5 })).toBe('usage');
    expect(resolveProductBadge(caneca, 'Cozinha', { valor: 4 })).toBe('usage');
    // 3 = "fica no primeiro dia": não é prova de rotina, então a badge não aparece.
    expect(resolveProductBadge(caneca, 'Cozinha', { valor: 3 })).toBe('personalizable');
    expect(resolveProductBadge(caneca, 'Cozinha', null)).toBe('personalizable');
    // Novidade é dado temporal e continua na frente; uso não a derruba.
    expect(resolveProductBadge({ ...caneca, isNew: true }, 'Cozinha', { valor: 5 })).toBe('new');
    // Uso ganha do kit: a prova de que o brinde vive na rotina vale mais que a composição.
    expect(resolveProductBadge({ ...caneca, isKit: true }, 'Kits', { valor: 5 })).toBe('usage');
  });

  it('resolve exatamente um badge na ordem Novidade, Kit e Sua marca aqui', () => {
    const baseProduct = {
      isNew: false,
      isKit: false,
      name: 'Caneca térmica',
      allowsPersonalization: false,
    };

    expect(resolveProductBadge({ ...baseProduct, isNew: true, isKit: true, allowsPersonalization: true })).toBe('new');
    expect(resolveProductBadge({ ...baseProduct, isKit: true, allowsPersonalization: true })).toBe('kit');
    expect(resolveProductBadge({ ...baseProduct, allowsPersonalization: true })).toBe('personalizable');
    expect(resolveProductBadge({ ...baseProduct, allowsPersonalization: true }, 'Kits executivos')).toBe('kit');
    expect(resolveProductBadge(baseProduct)).toBeNull();
  });
});
