import { describe, expect, it } from 'vitest';
import { sharedSelectionDescription, sharedSelectionHeadline, sharedSelectionPreview } from './sharedSelectionPreview.js';

function token(payload: unknown, version = 2): string {
  return Buffer.from(JSON.stringify({ v: version, i: payload }), 'utf-8').toString('base64url');
}

describe('preview do link de selecao compartilhada (Z-176)', () => {
  it('le o nome do kit e o recado do token v2', () => {
    const preview = sharedSelectionPreview(token([
      { id: 'p1', q: 10, k: 'g1', kn: 'Boas-vindas', kq: 1, km: 'Bom trabalho!' },
      { id: 'p2', q: 10, k: 'g1', kn: 'Boas-vindas', kq: 2 },
    ]));
    expect(preview).toEqual({ itemCount: 2, kitName: 'Boas-vindas', kitMessage: 'Bom trabalho!' });
  });

  it('le o token v1 em Latin-1', () => {
    const raw = JSON.stringify({ v: 1, i: [{ id: 'p1', q: 5, k: 'g1', kn: 'Onboarding' }] });
    const preview = sharedSelectionPreview(Buffer.from(raw, 'latin1').toString('base64url'));
    expect(preview?.kitName).toBe('Onboarding');
    expect(preview?.kitMessage).toBeUndefined();
  });

  it('ignora token vazio, de versao desconhecida ou quebrado', () => {
    expect(sharedSelectionPreview(null)).toBeNull();
    expect(sharedSelectionPreview('')).toBeNull();
    expect(sharedSelectionPreview('nao-e-base64-!')).toBeNull();
    expect(sharedSelectionPreview(token([], 2))).toBeNull();
    expect(sharedSelectionPreview(Buffer.from(JSON.stringify({ v: 9, i: [] })).toString('base64url'))).toBeNull();
  });

  it('sem kit o titulo e a descricao continuam os padroes', () => {
    expect(sharedSelectionHeadline(undefined)).toBe('Seleção compartilhada');
    expect(sharedSelectionHeadline('   ')).toBe('Seleção compartilhada');
    expect(sharedSelectionDescription(null)).toBe('Referências de brindes compartilhadas pela Promo Brindes.');
  });

  it('com kit o titulo nomeia a caixa e o recado vira a descricao', () => {
    expect(sharedSelectionHeadline('Boas-vindas')).toBe('Kit Boas-vindas — seleção compartilhada');
    expect(sharedSelectionDescription('Bom trabalho!')).toBe('Bom trabalho!');
  });
});