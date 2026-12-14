import { describe, expect, it } from 'vitest';
import { resumirUsoDaSelecao } from './usageIndexSelection';
import { usageIndex } from './usageIndex';

const deVida = (mes: boolean) => usageIndex({ vidaDoBrinde: mes ? { umMes: 'Em uso.' } : { umDia: 'So o dia.' } });

describe('resumo de uso da selecao (Z-122)', () => {
  it('conta quantos vivem na rotina e quantos precisam de contexto', () => {
    const resumo = resumirUsoDaSelecao([deVida(true), deVida(true), deVida(false)]);
    expect(resumo).toEqual({ vivos: 2, contexto: 1, total: 3, frase: '2 de 3 itens vivem na rotina; 1 precisa de contexto' });
  });

  it('so fala de contexto quando nenhum item vive na rotina', () => {
    const resumo = resumirUsoDaSelecao([deVida(false)]);
    expect(resumo?.frase).toBe('1 item precisa de contexto para seguir em uso');
    expect(resumirUsoDaSelecao([deVida(false), deVida(false)])?.frase)
      .toBe('2 itens precisam de contexto para seguir em uso');
  });

  it('singular e plural corretos quando todos vivem na rotina', () => {
    expect(resumirUsoDaSelecao([deVida(true)])?.frase).toBe('1 de 1 item vive na rotina');
    expect(resumirUsoDaSelecao([deVida(true), deVida(true)])?.frase).toBe('2 de 2 itens vivem na rotina');
  });

  it('item sem indice fica fora da conta, e sem indice nenhum nao existe bloco', () => {
    const resumo = resumirUsoDaSelecao([deVida(true), null, undefined]);
    expect(resumo).toMatchObject({ vivos: 1, total: 1, frase: '1 de 1 item vive na rotina' });
    expect(resumirUsoDaSelecao([null, undefined])).toBeNull();
    expect(resumirUsoDaSelecao([])).toBeNull();
  });

  it('a frase nunca diz que o brinde vai para a gaveta (D09)', () => {
    const frases = [
      resumirUsoDaSelecao([deVida(false)])?.frase,
      resumirUsoDaSelecao([deVida(true), deVida(false)])?.frase,
    ].filter(Boolean) as string[];
    for (const frase of frases) expect(frase.toLowerCase()).not.toContain('gaveta');
  });
});
