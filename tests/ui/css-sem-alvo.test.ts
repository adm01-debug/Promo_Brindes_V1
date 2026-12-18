import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Regra de estilo sem elemento é a assinatura de trabalho pela metade: alguém
 * escreveu o CSS e nunca ligou a classe ao TSX, ou renomeou o elemento e deixou
 * o seletor para trás. Em 18/12/2026 esta varredura achou quatro — a miniatura
 * da revista (Z-193, nasceu órfã), o nome da campanha no quiz (migrou para
 * ShareResult), os atalhos da 404 (o `nav` virou `__shortcuts`) e o botão de
 * enviar da tela de ideias (Z-270, nasceu órfão). Nenhuma delas pintava nada.
 */
const raiz = process.cwd();

function arquivosRastreados(padroes: string[]): string[] {
  return execFileSync('git', ['ls-files', ...padroes], { cwd: raiz, encoding: 'utf8' })
    .split('\n')
    .filter(Boolean);
}

/**
 * Famílias de classe montadas em tempo de execução: o nome completo nunca
 * aparece escrito, então a varredura textual não acha. Cada prefixo só entra
 * aqui com o construtor conferido no código.
 */
const FAMILIAS_DINAMICAS: Array<{ prefixo: string; construtor: string }> = [
  { prefixo: 'category-card--', construtor: 'src/pages/HomePage.tsx:89' },
  { prefixo: 'commemorative-card--', construtor: 'src/pages/CommemorativeDatesPage.tsx:141' },
  { prefixo: 'customer-status--', construtor: 'src/pages/BackofficePage.tsx:216' },
  { prefixo: 'gift-lovers--', construtor: 'src/components/GiftLoversSignature.tsx:5' },
  { prefixo: 'is-', construtor: 'src/pages/BackofficePage.tsx:61 e src/pages/CommemorativeDatesPage.tsx:130' },
  { prefixo: 'magazine-sheet--', construtor: 'src/components/magazine/MagazineSheet.tsx:53' },
  { prefixo: 'occasion-detail--', construtor: 'src/pages/CommemorativeDatesPage.tsx:377' },
  { prefixo: 'swipe-card--', construtor: 'src/components/swipe/SwipeCard.tsx:35' },
];

/**
 * N-102 declarou quatro papéis de botão e manteve os nomes antigos como
 * apelido "por um ciclo". Dois papéis seguem sem nenhum botão: a troca de
 * classe em cada tela é mudança visual e depende de mockup aprovado pelo dono
 * (`docs/PLANO_UX_NAVEGACAO_200_ETAPAS_20261122.md:840`, marcado `[mockup]`).
 * Enquanto isso, ficam declarados aqui em vez de passarem despercebidos.
 */
const PENDENTES_DO_DONO = ['button--quiet', 'button--secondary'];

describe('toda regra de estilo tem elemento', () => {
  const css = arquivosRastreados(['*.css']);
  const codigo = arquivosRastreados(['src/*', 'api/*', 'shared/*', 'e2e/*', 'index.html', 'content/*'])
    .filter((caminho) => !caminho.endsWith('.css'));

  it('o repositório tem folha de estilo e código para comparar', () => {
    expect(css.length).toBeGreaterThan(10);
    expect(codigo.length).toBeGreaterThan(100);
  });

  it('nenhuma classe do CSS fica sem elemento no código', () => {
    const declaradas = new Map<string, string>();
    for (const caminho of css) {
      readFileSync(join(raiz, caminho), 'utf8').split('\n').forEach((linha, indice) => {
        for (const achado of linha.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) {
          const classe = achado[1]!;
          if (!declaradas.has(classe)) declaradas.set(classe, `${caminho}:${indice + 1}`);
        }
      });
    }
    expect(declaradas.size).toBeGreaterThan(1000);

    const palheiro = codigo.map((caminho) => readFileSync(join(raiz, caminho), 'utf8')).join('\n');
    const semAlvo = [...declaradas.keys()]
      .filter((classe) => !palheiro.includes(classe))
      .filter((classe) => !FAMILIAS_DINAMICAS.some(({ prefixo }) => classe.startsWith(prefixo)))
      .sort();

    // Igualdade, não "contém": terminar o N-102 também derruba o teste, e aí a
    // classe sai desta lista em vez de ficar de herança.
    expect(semAlvo).toEqual([...PENDENTES_DO_DONO].sort());
  });
});
