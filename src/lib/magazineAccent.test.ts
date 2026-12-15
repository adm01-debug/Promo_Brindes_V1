import { describe, expect, it } from 'vitest';
import { magazineAccentContrast, parseMagazineHex, readableMagazineAccent } from './magazineAccent';

describe('readableMagazineAccent (Z-197)', () => {
  it('devolve null para valor inválido e a folha fica com o acento do CSS', () => {
    expect(readableMagazineAccent(null)).toBeNull();
    expect(readableMagazineAccent(undefined)).toBeNull();
    expect(readableMagazineAccent('')).toBeNull();
    expect(readableMagazineAccent('#12345')).toBeNull();
    expect(readableMagazineAccent('#gggggg')).toBeNull();
    expect(readableMagazineAccent('azul')).toBeNull();
  });

  it('mantém a cor da marca quando ela já passa AA contra o papel', () => {
    expect(readableMagazineAccent('#8A3B12')).toBe('#8a3b12');
    expect(readableMagazineAccent('#0044cc')).toBe('#0044cc');
    expect(readableMagazineAccent('#14110f')).toBe('#14110f');
  });

  it('escurece cor de marca clara até passar AA, preservando a matiz', () => {
    const claro = readableMagazineAccent('#fefefe');
    expect(claro).not.toBeNull();
    expect(claro).toMatch(/^#[0-9a-f]{6}$/);
    expect(claro).not.toBe('#fefefe');
    expect(magazineAccentContrast(claro)).toBeGreaterThanOrEqual(4.5);
  });

  it('continua deterministico: mesma entrada, mesmo resultado', () => {
    expect(readableMagazineAccent('#eeeeee')).toBe(readableMagazineAccent('#eeeeee'));
    expect(readableMagazineAccent('#7fd4a2')).toBe(readableMagazineAccent('#7fd4a2'));
  });

  it('nenhuma cor clara chega na folha abaixo de 4,5:1', () => {
    const claras = ['#ffffff', '#fefefe', '#f0f0f0', '#ffe8a3', '#b9f5d0', '#d7d7ff', '#fbf8f3'];
    for (const cor of claras) {
      const saida = readableMagazineAccent(cor);
      expect(saida, cor).not.toBeNull();
      expect(magazineAccentContrast(saida), cor).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('parseMagazineHex aceita só hex de seis dígitos', () => {
    expect(parseMagazineHex('#0a0b0c')).toEqual([10, 11, 12]);
    expect(parseMagazineHex(' #FFFFFF ')).toEqual([255, 255, 255]);
    expect(parseMagazineHex('#fff')).toBeNull();
  });
});
