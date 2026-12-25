import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * O espelho da varredura de estilo sem elemento: classe escrita na marcação que
 * não tem regra em nenhum CSS. É a assinatura de trabalho pela metade — alguém
 * montou o elemento e nunca escreveu o estilo, ou a regra foi renomeada e a
 * marcação ficou para trás.
 *
 * Em 18/12/2026 a varredura achou 32 e cada uma foi julgada com evidência, com
 * um segundo agente encarregado de derrubar o veredito. O resultado vira este
 * inventário: classe nova sem regra reprova na hora, e nenhuma delas some de
 * vista por esquecimento. São 34 desde as camadas da ficha (Z-161/Z-168);
 * `catalog-shelf-teaser__copy` ganhou regra própria com o teaser da home.
 */
const raiz = process.cwd();

function rastreados(padroes: string[]): string[] {
  return execFileSync('git', ['ls-files', ...padroes], { cwd: raiz, encoding: 'utf8' })
    .split('\n')
    .filter(Boolean);
}

/**
 * A classe existe por outro motivo que não aparência: é consultada por teste ou
 * por JavaScript, ou é só o nome semântico de um contorno cujos filhos é que
 * carregam a regra.
 */
const GANCHOS = [
  'brief-finder__summary',
  'catalog-filters__content',
  'catalog-filters__label',
  'category-tree__item',
  'customer-detail-section',
  'customer-quote-data',
  'product-overview__description',
  'product-overview__specs',
  // e2e/smoke.spec.ts confere a ausência de `.route-skeleton--grid`; a forma de
  // cada esqueleto vem dos filhos (`__cards`, `__photo`, `__fields`, `__rows`).
  'route-skeleton--detail',
  'route-skeleton--form',
  'route-skeleton--grid',
  'route-skeleton--list',
];

/** O elemento já recebe a aparência inteira por outra classe da mesma linha. */
const COBERTAS = [
  'approval',
  'breadcrumbs__divider',
  'button--paper',
  'company-calendar',
  'conversation-field--wide',
  'conversation-form__recovery',
  'feed-actions__action--quiet',
  'feed-closing',
  'feed-deadline',
  'idea-index',
  'pairs-with',
  'quote-campaign-context__actions',
  'quote-campaign-context__editor',
  'real-life',
  'site-map',
  'swipe-style--empty',
  'techniques',
];

/**
 * Perde aparência de verdade, e a correção muda pixel — então depende de mockup
 * aprovado pelo dono antes de tocar no código (regra de `AGENTS.md`). Ficam
 * declaradas aqui para não se perderem enquanto esperam a decisão; quando uma
 * for corrigida, ela sai desta lista e o teste cobra isso.
 */
const PENDENTES_DE_APROVACAO = [
  // Botão sem contorno nem fundo: existem `.button--ghost-dark` e
  // `.button--ghost-light`, nunca `.button--ghost`.
  'button--ghost',
  // Botão do back-office com a aparência nativa do navegador dentro de um
  // cartão desenhado à mão.
  'customer-quote-card__open',
  // Mensagem de erro com role="alert" saindo como parágrafo cru.
  'customer-repeat-error',
  // O complemento da etapa fica igual ao rótulo, sem hierarquia.
  'kit-step-state',
  // O invólucro decorativo vira o único item da grade de quem chama o
  // LoadingSurface: a ficha e o catálogo empilham o esqueleto em coluna única.
  'loading-surface__frames',
];

describe('toda classe da marcação tem regra de estilo', () => {
  const css = rastreados(['*.css']);
  const tsx = rastreados(['src/*.tsx']);

  it('o repositório tem folha de estilo e marcação para comparar', () => {
    expect(css.length).toBeGreaterThan(10);
    expect(tsx.length).toBeGreaterThan(100);
  });

  it('nenhuma classe escrita no TSX fica sem regra em nenhum CSS', () => {
    const comRegra = new Set<string>();
    for (const caminho of css) {
      for (const achado of readFileSync(join(raiz, caminho), 'utf8').matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) {
        comRegra.add(achado[1]!);
      }
    }
    expect(comRegra.size).toBeGreaterThan(1000);

    // Só literal estática: `className={`x--${v}`}` é classe montada em tempo de
    // execução e a varredura de estilo sem elemento é que cuida dessas famílias.
    const escritas = new Set<string>();
    for (const caminho of tsx) {
      for (const achado of readFileSync(join(raiz, caminho), 'utf8').matchAll(/className=(?:"([^"]*)"|\{`([^`]*)`\})/g)) {
        const bruto = achado[1] ?? achado[2] ?? '';
        if (bruto.includes('${')) continue;
        for (const classe of bruto.split(/\s+/).filter(Boolean)) escritas.add(classe);
      }
    }
    expect(escritas.size).toBeGreaterThan(1000);

    const semRegra = [...escritas].filter((classe) => !comRegra.has(classe)).sort();
    const declaradas = [...GANCHOS, ...COBERTAS, ...PENDENTES_DE_APROVACAO].sort();

    // Igualdade: corrigir uma pendente também derruba o teste, e aí ela sai da
    // lista em vez de ficar de herança.
    expect(semRegra).toEqual(declaradas);
  });

  it('o inventário não repete nem mistura as três situações', () => {
    const todas = [...GANCHOS, ...COBERTAS, ...PENDENTES_DE_APROVACAO];
    expect(todas.length).toBe(new Set(todas).size);
    expect(todas).toHaveLength(34);
  });
});
