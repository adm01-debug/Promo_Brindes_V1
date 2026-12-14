import { describe, expect, it } from 'vitest';
import { USAGE_INDEX_SOURCE, rotuloDoValor, usageIndex, usageIndexLinha } from './usageIndex';

describe('indice de uso com fonte (Z-121)', () => {
  it('o SKU que traz indiceDeUso manda, com a propria fonte', () => {
    const indice = usageIndex({
      indiceDeUso: { valor: 4, fonte: 'cliente' },
      vidaDoBrinde: { umDia: 'Some no primeiro dia.', resumo: 'Garrafa que acompanha a mesa.' },
    });
    expect(indice).toEqual({
      valor: 4,
      fonte: 'cliente',
      rotulo: 'volta a aparecer na semana',
      porque: 'Garrafa que acompanha a mesa.',
    });
  });

  it('sem dado proprio, o indice sai do tempo de vida declarado, nunca inventado', () => {
    expect(usageIndex({ vidaDoBrinde: { umMes: 'Continua na mesa depois de um mes.' } }))
      .toMatchObject({ valor: 5, fonte: 'interno', rotulo: 'vive na rotina' });
    expect(usageIndex({ vidaDoBrinde: { umaSemana: 'Aparece na semana seguinte.' } }))
      .toMatchObject({ valor: 4, fonte: 'interno' });
    expect(usageIndex({ vidaDoBrinde: { umDia: 'Vive o dia do evento.' } }))
      .toMatchObject({ valor: 3, fonte: 'interno', rotulo: 'fica no primeiro dia' });
    expect(usageIndex({ vidaDoBrinde: { resumo: 'Curadoria descreveu, nao mediu tempo.' } }))
      .toMatchObject({ valor: 2, fonte: 'interno', rotulo: 'precisa de contexto' });
  });

  it('o degrau mais longo vence quando o conteudo declara varios', () => {
    const indice = usageIndex({
      vidaDoBrinde: { umDia: 'Dia do evento.', umaSemana: 'Ainda na mesa.', umMes: 'Virou item de rotina.' },
    });
    expect(indice?.valor).toBe(5);
    expect(indice?.porque).toBe('Virou item de rotina.');
  });

  it('sem conteudo ou sem vida declarada nao existe indice', () => {
    expect(usageIndex(null)).toBeNull();
    expect(usageIndex(undefined)).toBeNull();
    expect(usageIndex({})).toBeNull();
    expect(usageIndex({ vidaDoBrinde: { resumo: '   ' } })).toBeNull();
    expect(usageIndex({ indiceDeUso: { valor: 9, fonte: 'asi' } })).toBeNull();
    expect(usageIndex({ indiceDeUso: { valor: 0, fonte: 'asi' } })).toBeNull();
  });

  it('a fonte da tese esta registrada com data e com a revisao anual marcada (Q19)', () => {
    expect(USAGE_INDEX_SOURCE.id).toBe('asi-2026');
    expect(USAGE_INDEX_SOURCE.publicadoEm).toBe('2026');
    expect(USAGE_INDEX_SOURCE.revisarEm).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(USAGE_INDEX_SOURCE.afirmacoes).toHaveLength(2);
    // A tabela de retencao por categoria nao esta no repositorio: a regra le o
    // que o produto declara, e o texto da regra precisa dizer isso.
    expect(USAGE_INDEX_SOURCE.aRegra).toContain('vidaDoBrinde');
  });

  it('a linha da ficha fala de uso e cita de onde veio o numero', () => {
    const indice = usageIndex({ vidaDoBrinde: { umMes: 'Fica na mesa.' } });
    expect(indice).not.toBeNull();
    expect(usageIndexLinha(indice!)).toBe('5 de 5 — vive na rotina (tempo de uso declarado pela curadoria)');
    expect(rotuloDoValor(1)).toBe('precisa de contexto');
    expect(rotuloDoValor(5)).toBe('vive na rotina');
  });
});
