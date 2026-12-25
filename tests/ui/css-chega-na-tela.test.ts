import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * As rotas são todas lazy (src/App.tsx), então cada tela baixa só o CSS do seu
 * chunk. Quando a regra mora numa folha que a tela não importa, o elemento vai
 * para o visitante sem estilo — foi o que aconteceu com o teaser de catálogos,
 * treze dias no ar sem cartão nem capas.
 *
 * Estes quatro blocos tinham o mesmo defeito: a folha era importada por uma
 * página que não renderiza o elemento. A correção foi dar a folha a quem
 * renderiza. Esta guarda cobra que o vínculo continue de pé.
 */

const RAIZ = join(process.cwd(), 'src');

const VINCULOS = [
  {
    porque: 'QuoteDrawer está no Layout (toda rota) e não importa CSS; a folha da revista só descia em /revista',
    componente: 'components/magazine/MagazineModelPreview.tsx',
    folha: './magazine.css',
    classe: 'magazine-model-preview',
    arquivoDaRegra: 'components/magazine/magazine.css',
  },
  {
    porque: 'MagazineItemTuning aparece no QuoteDrawer e em MyMagazines, nenhum deles em /revista',
    componente: 'components/magazine/MagazineItemTuning.tsx',
    folha: './magazine.css',
    classe: 'magazine-tuning',
    arquivoDaRegra: 'components/magazine/magazine.css',
  },
  {
    porque: 'PresentQr é renderizado por KitBuilderPage, mas a regra vivia em present.css (de PresentPage)',
    componente: 'components/kit/PresentQr.tsx',
    folha: './present-qr.css',
    classe: 'present-qr',
    arquivoDaRegra: 'components/kit/present-qr.css',
  },
  {
    porque: 'SavedSelections é renderizado por CustomerAccountPage, mas a regra vivia em commemorative.css',
    componente: 'components/SavedSelections.tsx',
    folha: './saved-selections.css',
    classe: 'saved-selections__card',
    arquivoDaRegra: 'components/saved-selections.css',
  },
  {
    porque: 'A faixa "Conectado como / Sair" é de CustomerQuotePage, mas a regra vivia em kit-builder.css',
    componente: 'pages/CustomerQuotePage.tsx',
    folha: './customer-quote.css',
    classe: 'customer-quote-session',
    arquivoDaRegra: 'pages/customer-quote.css',
  },
] as const;

describe('o CSS chega à tela que usa a classe', () => {
  for (const v of VINCULOS) {
    it(`${v.classe}: ${v.componente} importa ${v.folha}`, () => {
      const fonte = readFileSync(join(RAIZ, v.componente), 'utf8');
      expect(fonte, v.porque).toContain(`import '${v.folha}'`);
      expect(fonte, `${v.componente} deveria renderizar .${v.classe}`).toContain(v.classe);
      const regra = readFileSync(join(RAIZ, v.arquivoDaRegra), 'utf8');
      expect(regra, `${v.arquivoDaRegra} deveria declarar .${v.classe}`).toContain(`.${v.classe}`);
    });
  }

  it('as regras movidas não ficaram para trás na folha antiga', () => {
    const sobras: string[] = [];
    for (const [arquivo, classe] of [
      ['pages/present.css', 'present-qr'],
      ['pages/commemorative.css', 'saved-selections'],
      ['pages/kit-builder.css', 'customer-quote-session'],
    ] as const) {
      if (readFileSync(join(RAIZ, arquivo), 'utf8').includes(`.${classe}`)) sobras.push(`${arquivo} ainda declara .${classe}`);
    }
    expect(sobras).toEqual([]);
  });
});
