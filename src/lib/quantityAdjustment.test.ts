import { describe, expect, it } from 'vitest';
import { minimumQuantityNotice } from './quantityAdjustment';

describe('minimumQuantityNotice (E-150)', () => {
  it('avisa quando o valor digitado foi elevado ao mínimo', () => {
    expect(minimumQuantityNotice(5, 50)).toBe('Ajustamos para o mínimo de 50 un.');
    expect(minimumQuantityNotice(0, 1200)).toBe('Ajustamos para o mínimo de 1.200 un.');
    expect(minimumQuantityNotice(1, 3, 'kits')).toBe('Ajustamos para o mínimo de 3 kits');
  });

  it('não avisa quando o valor respeita o mínimo ou não há mínimo real', () => {
    expect(minimumQuantityNotice(50, 50)).toBeNull();
    expect(minimumQuantityNotice(80, 50)).toBeNull();
    expect(minimumQuantityNotice(0, 1)).toBeNull();
    expect(minimumQuantityNotice(Number.NaN, 50)).toBeNull();
  });
});
