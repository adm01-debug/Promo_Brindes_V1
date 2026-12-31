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
 * vista por esquecimento. As cinco que esperavam aprovação visual ganharam regra
 * em 31/12/2026, com o mockup aprovado pelo dono.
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
    const declaradas = [...GANCHOS, ...COBERTAS].sort();

    // Igualdade: corrigir uma pendente também derruba o teste, e aí ela sai da
    // lista em vez de ficar de herança.
    expect(semRegra).toEqual(declaradas);
  });

  it('o inventário não repete nem mistura as duas situações', () => {
    const todas = [...GANCHOS, ...COBERTAS];
    expect(todas.length).toBe(new Set(todas).size);
    expect(todas).toHaveLength(28);
  });
});
