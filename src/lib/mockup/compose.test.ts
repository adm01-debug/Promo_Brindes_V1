import { describe, expect, it } from 'vitest';
import { COMPOSE_MAX_SIDE, composeUnavailable, logoRect, mockupFileName } from './compose';

describe('Z-244/Z-245: ver com minha marca', () => {
  it('produto sem area de logo nao oferece a previa', () => {
    expect(composeUnavailable(null)).toBeTruthy();
    expect(composeUnavailable(undefined)).toBeTruthy();
  });

  it('superficie curva avisa que a previa e aproximada e nao compoe', () => {
    const aviso = composeUnavailable({ x: 10, y: 10, w: 20, h: 20, superficie: 'curva' });
    expect(aviso).toContain('aproximada');
  });

  it('superficie plana e composta; area em percentual vira pixel', () => {
    expect(composeUnavailable({ x: 20, y: 30, w: 40, h: 10, superficie: 'plana' })).toBeNull();
    expect(logoRect({ x: 20, y: 30, w: 40, h: 10 }, 1000, 500)).toEqual({ x: 200, y: 150, w: 400, h: 50 });
  });

  it('resultado nunca passa de 1.200 px no lado maior e nome do arquivo nao sobrescreve', () => {
    expect(COMPOSE_MAX_SIDE).toBe(1200);
    expect(mockupFileName('ab-123')).toBe('promo-AB-123-com-minha-marca.png');
  });
});
