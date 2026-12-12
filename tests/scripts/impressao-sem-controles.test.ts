// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// UX55: o PDF do orçamento é documento para o cliente. Atalhos de teclado
// ("Pular para o conteúdo" e os atalhos de seção) aparecem na tela quando
// recebem foco e não podem sair impressos.
const css = readFileSync('src/styles.css', 'utf8');

function printBlock() {
  const start = css.indexOf('@media print {');
  expect(start, 'bloco @media print ausente').toBeGreaterThan(-1);
  let depth = 0;
  for (let i = start; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    else if (css[i] === '}') {
      depth -= 1;
      if (depth === 0) return css.slice(start, i + 1);
    }
  }
  throw new Error('bloco @media print sem fechamento');
}

// A lista de seletores pode quebrar em mais de uma linha; interessa a regra
// inteira que a contém.
function regraQueCobre(bloco: string, seletor: string) {
  const at = bloco.indexOf(seletor);
  expect(at, `${seletor} fora do @media print`).toBeGreaterThan(-1);
  const abre = bloco.indexOf('{', at);
  const fecha = bloco.indexOf('}', abre);
  return bloco.slice(at, fecha + 1);
}

describe('impressão do orçamento (UX55)', () => {
  const bloco = printBlock();

  it('esconde o atalho de pular para o conteúdo', () => {
    expect(regraQueCobre(bloco, '.skip-link')).toContain('display: none !important');
  });

  it('esconde os atalhos de seção do catálogo', () => {
    expect(regraQueCobre(bloco, '.section-skip-links')).toContain('display: none !important');
  });
});