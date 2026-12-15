import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const styles = readFileSync(join(process.cwd(), 'src/styles.css'), 'utf8');

function blocosRaiz() {
  return [...styles.matchAll(/:root \{([\s\S]*?)\n\}/g)].map((m) => {
    const tokens = new Map<string, string>();
    for (const [, nome, valor] of m[1].matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)) tokens.set(nome!, valor!.trim());
    return tokens;
  });
}

/**
 * N-103: variáveis, botão e chamada final estavam definidos duas vezes no mesmo
 * arquivo com valores diferentes e a segunda definição vencia por ordem.
 */
describe('N-103 · camada de design sem duplicata', () => {
  it('cada token de cor é declarado em um único bloco :root', () => {
    const [base, camada] = blocosRaiz();
    expect(base && camada).toBeTruthy();
    // Só a cor/peso visual é única; --header-height muda de valor no breakpoint de propósito.
    const repetidos = [...(base?.keys() ?? [])].filter((token) => camada?.has(token));
    expect(repetidos).toEqual(['--header-height']);
  });

  it('a chamada final é definida uma vez', () => {
    const definicoes = [...styles.matchAll(/^\.final-cta \{([^}]*)\}/gm)].map((m) => m[1] ?? '');
    // Base define cor/fundo; a camada Gen Z completa com posicionamento e borda.
    expect(definicoes).toHaveLength(2);
    expect(definicoes[0]).toContain('background: var(--blue)');
    expect(definicoes[1]).not.toContain('background');
    const pesos = [...styles.matchAll(/^\.final-cta h2 \{([^}]*)\}/gm)].map((m) => m[1] ?? '');
    expect(pesos.filter((bloco) => bloco.includes('font-weight'))).toHaveLength(1);
  });
});

/**
 * N-102: dez variantes sem regra de uso passam a quatro papéis declarados,
 * mantendo os nomes antigos como apelido.
 */
describe('N-102 · quatro papéis de botão', () => {
  it.each(['primary', 'secondary', 'tertiary', 'quiet'])('declara .button--%s', (papel) => {
    expect(styles).toContain(`.button--${papel} {`);
  });

  it('os apelidos antigos continuam existindo', () => {
    for (const apelido of ['green', 'dark', 'outline', 'light', 'glass', 'ghost-light', 'selected', 'wide']) {
      expect(styles).toContain(`.button--${apelido}`);
    }
  });
});
