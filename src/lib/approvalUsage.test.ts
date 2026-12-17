import { describe, expect, it } from 'vitest';
import { approvalUsageLine, approvalUsageSummary, fonteDoIndice } from './approvalUsage';

const indice = (valor: number, fonte: 'asi' | 'cliente' | 'interno' | 'propria' = 'interno') => ({
  valor,
  fonte,
  rotulo: '',
  porque: '',
});

describe('approvalUsageLine (Z-210)', () => {
  it('mostra o motivo e o índice com a fonte', () => {
    const line = approvalUsageLine(indice(5, 'asi'), 'Fica na mesa o ano todo.');
    expect(line).toEqual({
      motivo: 'Fica na mesa o ano todo.',
      rotulo: '5 de 5 — vive na rotina',
      fonte: 'estudo de uso ASI',
      valor: 5,
    });
  });

  it('sem conteúdo não inventa elogio', () => {
    expect(approvalUsageLine(null, '   ')).toBeNull();
  });

  it('mantém só o motivo quando o conteúdo não declara índice', () => {
    const line = approvalUsageLine(null, 'Serve para o time inteiro.');
    expect(line).toMatchObject({ motivo: 'Serve para o time inteiro.', rotulo: '', valor: null });
  });

  it('dá nome legível a cada fonte', () => {
    expect(fonteDoIndice('cliente')).toBe('dado do próprio cliente');
    expect(fonteDoIndice('propria')).toBe('dado de uso da Promo');
    expect(fonteDoIndice('interno')).toBe('tempo de uso declarado pela curadoria');
  });
});

describe('approvalUsageSummary (Z-210)', () => {
  it('conta quantos itens vivem na rotina e quantos precisam de contexto', () => {
    expect(approvalUsageSummary([5, 4, 2])).toBe('2 de 3 itens vivem na rotina; 1 precisa de contexto');
  });

  it('não aparece quando nenhum item declara índice', () => {
    expect(approvalUsageSummary([null, undefined])).toBeNull();
  });

  it('usa o vocabulário combinado, nunca "gaveta"', () => {
    const frase = approvalUsageSummary([1, 2]) ?? '';
    expect(frase).not.toContain('gaveta');
    expect(frase).toContain('precisam de contexto');
  });
});
