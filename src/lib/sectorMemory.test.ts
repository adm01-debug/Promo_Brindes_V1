import { beforeEach, describe, expect, it, vi } from 'vitest';
import { forgetSector, rememberSector, rememberedSector } from './sectorMemory';

beforeEach(() => {
  window.localStorage.clear();
});

describe('sectorMemory', () => {
  it('guarda o setor entre visitas', () => {
    rememberSector('  Cosméticos ');
    expect(rememberedSector()).toBe('Cosméticos');
  });

  it('ignora setor curto demais', () => {
    rememberSector('a');
    expect(rememberedSector()).toBe('');
  });

  it('esquece quando a pessoa limpa', () => {
    rememberSector('Cosméticos');
    forgetSector();
    expect(rememberedSector()).toBe('');
  });

  it('corta em 120 caracteres', () => {
    rememberSector('x'.repeat(200));
    expect(rememberedSector()).toHaveLength(120);
  });
});
