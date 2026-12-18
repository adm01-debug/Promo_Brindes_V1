import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Uma classe cujas unicas regras moram dentro de @media nao tem estado base:
 * fora daquela faixa de tela o elemento vai para producao sem estilo nenhum.
 *
 * Foi assim que o teaser de catalogos da home passou treze dias no ar sem
 * cartao, sem fundo e sem as tres capas: E-113 (f1ef5e8b) moveu o bloco para
 * src/pages/catalogs.css, levou so os ajustes responsivos e deixou as dez
 * regras-base para tras — e ainda anunciou "Nenhuma regra removida" no commit.
 * O arquivo de destino nem e carregado pela HomePage, unica que renderiza o
 * teaser, entao nem os ajustes que sobraram chegavam ao visitante.
 *
 * O override denuncia a base que sumiu: "grid-template-columns: minmax(0,1fr)"
 * so existe para desfazer um grid de duas colunas; "transform: none" so existe
 * para desfazer uma rotacao. Esta guarda cobra que a base exista.
 */

const RAIZ = join(process.cwd(), 'src');

/** Classes que legitimamente so mudam em uma faixa de tela: o estado base
 *  delas e o do elemento ou da classe-pai, e nada falta fora do @media. */
const SO_RESPONSIVAS = [
  '.compare-tray__body', // esconde o corpo da bandeja recolhida em tela estreita
  '.is-expanded', // modificador de estado, usado junto da classe do bloco
  '.quiz-products', // entra num grupo de ajuste de espacamento em tela estreita
  '.selection-button--empty', // so reduz o botao sem rotulo em tela estreita
  '.selection-button__label', // esconde o rotulo "Minha selecao" em tela estreita
].sort();

function arquivosCss(dir: string, achados: string[] = []): string[] {
  for (const entrada of readdirSync(dir, { withFileTypes: true })) {
    const caminho = join(dir, entrada.name);
    if (entrada.isDirectory()) arquivosCss(caminho, achados);
    else if (caminho.endsWith('.css')) achados.push(caminho);
  }
  return achados;
}

function classesPorContexto() {
  const base = new Set<string>();
  const soDentro = new Set<string>();
  for (const arquivo of arquivosCss(RAIZ)) {
    const css = readFileSync(arquivo, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    let cabecalho = '';
    const pilha: boolean[] = [];
    for (const ch of css) {
      if (ch === '{') {
        const seletor = cabecalho.trim().replace(/\s+/g, ' ');
        const regraArroba = seletor.startsWith('@');
        const dentroDeArroba = pilha.some(Boolean);
        if (!regraArroba) {
          for (const classe of seletor.match(/\.[A-Za-z0-9_-]+/g) ?? []) {
            if (dentroDeArroba) soDentro.add(classe);
            else base.add(classe);
          }
        }
        pilha.push(regraArroba);
        cabecalho = '';
      } else if (ch === '}') {
        pilha.pop();
        cabecalho = '';
      } else cabecalho += ch;
    }
  }
  return { base, soDentro };
}

describe('nenhuma classe pode existir so dentro de @media', () => {
  it('toda classe com regra responsiva tem tambem regra-base', () => {
    const { base, soDentro } = classesPorContexto();
    const semBase = [...soDentro].filter((c) => !base.has(c)).sort();
    expect(semBase).toEqual(SO_RESPONSIVAS);
  });

  it('o teaser da home tem as regras-base, no CSS que a HomePage carrega', () => {
    const home = readFileSync(join(RAIZ, 'pages/home.css'), 'utf8');
    for (const regra of [
      '.catalog-shelf-teaser__inner',
      '.catalog-shelf-teaser__copy h2',
      '.catalog-shelf-teaser__covers',
      '.catalog-shelf-teaser__covers > div',
    ]) {
      // a regra-base aparece antes da primeira @media do arquivo
      const corte = home.indexOf('@media');
      expect(home.slice(0, corte === -1 ? home.length : corte)).toContain(regra);
    }
    expect(readFileSync(join(RAIZ, 'pages/HomePage.tsx'), 'utf8')).toContain("import './home.css'");
  });
});
