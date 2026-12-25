import { describe, expect, it } from 'vitest';
import { legendaAnonima, realLifePhotos } from './realLife';
import type { RealLifePhoto } from './realLife';

const foto = (extra: Partial<RealLifePhoto> = {}): RealLifePhoto => ({
  foto: 'https://cdn.exemplo/vida.jpg',
  origem: 'cliente-autorizado',
  legenda: 'empresa de tecnologia, 300 pessoas',
  autorizacao: { arquivo: 'autorizacao-2026-11.pdf', data: '2026-11-30' },
  ...extra,
});

describe('realLifePhotos (Z-161)', () => {
  it('sem fotos devolve lista vazia', () => {
    expect(realLifePhotos(undefined)).toEqual([]);
    expect(realLifePhotos([])).toEqual([]);
  });

  it('foto com autorizacao registrada aparece', () => {
    expect(realLifePhotos([foto()])).toHaveLength(1);
  });

  it('foto sem arquivo ou sem data de autorizacao nao aparece', () => {
    expect(realLifePhotos([foto({ autorizacao: { arquivo: '', data: '2026-11-30' } })])).toEqual([]);
    expect(realLifePhotos([foto({ autorizacao: { arquivo: 'autorizacao.pdf', data: '' } })])).toEqual([]);
  });
});

describe('legendaAnonima (ZD-11)', () => {
  it('descricao anonima passa', () => {
    expect(legendaAnonima('empresa de tecnologia, 300 pessoas')).toBe(true);
    expect(legendaAnonima('equipe de vendas de uma distribuidora do sul')).toBe(true);
  });

  it('nome proprio de empresa ou pessoa reprova', () => {
    expect(legendaAnonima('Equipe da Acme, 300 pessoas')).toBe(false);
    expect(legendaAnonima('time da Joana no financeiro')).toBe(false);
  });
});
