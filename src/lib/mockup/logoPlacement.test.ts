import { describe, expect, it } from 'vitest';
import { directionFromKey, nudgeLogoArea, placementLabel, resizeLogoArea } from './logoPlacement';
import type { LogoArea } from './compose';

const area: LogoArea = { x: 40, y: 40, w: 20, h: 20 };

describe('posição do logo por teclado (Z-258)', () => {
  it('seta move 1% e Shift+seta move 5%', () => {
    expect(nudgeLogoArea(area, 'right').x).toBe(41);
    expect(nudgeLogoArea(area, 'right', true).x).toBe(45);
    expect(nudgeLogoArea(area, 'up').y).toBe(39);
    expect(nudgeLogoArea(area, 'down', true).y).toBe(45);
  });

  it('o logo nunca sai da foto', () => {
    const right = nudgeLogoArea({ ...area, x: 79 }, 'right');
    expect(right.x).toBe(80);
    expect(nudgeLogoArea({ ...area, x: 0 }, 'left').x).toBe(0);
    expect(nudgeLogoArea({ ...area, y: 81 }, 'down').y).toBe(80);
  });

  it('o retângulo não encolhe nem cresce além da foto', () => {
    expect(resizeLogoArea({ x: 0, y: 0, w: 100, h: 100 }, 5).w).toBe(100);
    expect(resizeLogoArea(area, -50).w).toBe(1);
    const maior = resizeLogoArea(area, 10);
    expect(maior).toMatchObject({ w: 30, h: 30, x: 35, y: 35 });
  });

  it('mapeia apenas as quatro setas', () => {
    expect(directionFromKey('ArrowLeft')).toBe('left');
    expect(directionFromKey('Tab')).toBeNull();
    expect(directionFromKey('Enter')).toBeNull();
  });

  it('descreve a posição para o leitor de tela', () => {
    expect(placementLabel({ x: 40, y: 40, w: 20, h: 20 })).toContain('40.0%');
  });
});
