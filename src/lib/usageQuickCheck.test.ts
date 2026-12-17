import { describe, expect, it } from 'vitest';
import { fraseDoUso, PERGUNTAS_USO, toquesFaltando } from './usageQuickCheck';

describe('pergunta rápida de uso', () => {
  it('tem 3 perguntas e no máximo 4 opções por pergunta', () => {
    expect(PERGUNTAS_USO).toHaveLength(3);
    for (const pergunta of PERGUNTAS_USO) expect(pergunta.opcoes.length).toBeLessThanOrEqual(4);
  });

  it('conta quantos toques faltam', () => {
    expect(toquesFaltando({})).toBe(3);
    expect(toquesFaltando({ onde: 'mesa' })).toBe(2);
    expect(toquesFaltando({ onde: 'mesa', frequencia: 'todo-dia', visivel: 'sim' })).toBe(0);
  });

  it('a frase descreve a rotina e não dá nota', () => {
    const frase = fraseDoUso({ onde: 'mesa', frequencia: 'todo-dia', visivel: 'sim' });
    expect(frase).toBe('Aqui, ele fica na mesa e volta todo dia. A marca fica à vista de quem passa.');
    expect(frase).not.toMatch(/gaveta|\d\s*de\s*5|nota/i);
  });

  it('só quem usa não fala de marca à vista', () => {
    const frase = fraseDoUso({ onde: 'casa', frequencia: 'as-vezes', visivel: 'so-quem-usa' });
    expect(frase).not.toContain('à vista');
  });
});
