import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CUSTOMER_AREA_LABEL, NAV_TASKS, QUOTE_PAGE_LABEL, navLabelFor, navSections, navSectionsForTask, navTaskByPath } from '../../src/lib/navigation';

const root = process.cwd();
const layout = readFileSync(join(root, 'src/components/Layout.tsx'), 'utf8');

/**
 * N-058/N-059: o mesmo destino tinha nomes diferentes em menu, rodapé e
 * página, e "Minha seleção" nomeava dois destinos — o painel lateral e a
 * página de orçamento.
 */
describe('vocabulário único de navegação (N-058, N-059)', () => {
  it('cada seção tem rótulo e descrição, sem repetir caminho', () => {
    const paths = navSections.map((section) => section.to);
    expect(new Set(paths).size).toBe(paths.length);
    navSections.forEach((section) => {
      expect(section.label.trim().length).toBeGreaterThan(0);
      expect(section.description.trim().length).toBeGreaterThan(0);
    });
  });

  it('o layout não tem rótulo solto para os destinos da fonte única', () => {
    expect(layout).not.toContain('Radar completo');
    expect(layout).not.toContain('Catálogos por campanha');
    // Z-104: o rodape agrupa por tarefa, entao o Layout le da fonte unica por `navSectionsForTask`.
    expect(layout).toMatch(/navSectionsForTask|navSections\.map/);
  });

  it('"Minha seleção" fica no painel; a página de orçamento tem nome próprio', () => {
    expect(QUOTE_PAGE_LABEL).toBe('Briefing do orçamento');
    expect(QUOTE_PAGE_LABEL).not.toBe('Minha seleção');
    expect(CUSTOMER_AREA_LABEL).toBe('Meus orçamentos');
  });

  it('resolve o rótulo de um caminho filho para a trilha', () => {
    expect(navLabelFor('/catalogo')).toBe('Produtos');
    expect(navLabelFor('/catalogos')?.length).toBeGreaterThan(0);
    expect(navLabelFor('/rota-inexistente')).toBeNull();
  });
});

describe('N-062 · o kicker de cada seção usa o rótulo do menu', () => {
  const paginas = [
    ['CatalogPage', '/catalogo'],
    ['CatalogsPage', '/catalogos'],
    ['KitBuilderPage', '/montar-kit'],
    ['AboutPage', '/sobre'],
    ['ContactPage', '/contato'],
    ['CommemorativeDatesPage', '/datas-comemorativas'],
  ] as const;

  it.each(paginas)('%s começa o kicker com o rótulo de %s', (arquivo, rota) => {
    const fonte = readFileSync(join(process.cwd(), 'src/pages', `${arquivo}.tsx`), 'utf8');
    const rotulo = navLabelFor(rota);

    expect(fonte).toContain(`navLabelFor('${rota}')`);
    expect(fonte).not.toMatch(/section-kicker">Busca visual/);
    expect(rotulo).toBe(navSections.find((s) => s.to === rota)?.label);
  });

  it('toda rota de menu tem rótulo único', () => {
    const rotulos = navSections.map((s) => s.label);
    expect(new Set(rotulos).size).toBe(rotulos.length);
    for (const rotulo of rotulos) expect(rotulo.trim()).not.toBe('');
  });
});

describe('N-106 · navegação principal enxugada', () => {
  it('traz só os caminhos de conversão no menu do topo', () => {
    const noMenu = navSections.filter((section) => section.inMenu).map((section) => section.to);
    expect(noMenu).toEqual(expect.arrayContaining(['/catalogo', '/catalogos', '/datas-comemorativas', '/montar-kit']));
    expect(noMenu).not.toContain('/sobre');
    expect(noMenu).not.toContain('/contato');
  });

  it('os institucionais continuam no rodapé', () => {
    for (const rota of ['/sobre', '/contato']) {
      const secao = navSections.find((section) => section.to === rota);
      expect(secao?.inFooter).toBe(true);
      expect(readFileSync(join(process.cwd(), 'src/components/Layout.tsx'), 'utf8')).toContain(`to="${rota}"`);
    }
    // Z-104: o rodape agrupa por tarefa, entao o Layout le da fonte unica por `navSectionsForTask`.
    expect(layout).toMatch(/navSectionsForTask|navSections\.map/);
  });
});

describe('N-106 · telefone do cabeçalho quando os institucionais saem do topo', () => {
  it('o acesso urgente tem classe própria para ocupar o centro da faixa', () => {
    const source = readFileSync(join(root, 'src/components/Layout.tsx'), 'utf8');
    expect(source).toMatch(/className="utility-bar__urgent"[^>]*href=\{commercialPhoneHref\(\)\}/);
  });

  it('no celular a faixa esconde a frase e mantém atendimento', () => {
    const css = readFileSync(join(root, 'src/styles.css'), 'utf8');
    expect(css).toContain('.utility-bar__urgent { justify-self: center; }');
    expect(css).toMatch(/@media \(max-width: 56.25em\) \{\s*\.utility-bar__inner \{ grid-template-columns: 0 minmax\(0, 1fr\) auto;/);
    expect(css).toMatch(/@media \(max-width: 56.25em\) \{\s*\.utility-bar__inner \{[^}]*\}\s*\.utility-bar__inner > span \{ display: none; \}/);
  });
});

/**
 * Z-104: a navegação passa a ser por tarefa (encontrar, montar, apresentar,
 * falar). O risco real é um destino sumir do menu porque ninguém o colocou em
 * uma tarefa — por isso os testes olham a cobertura, não a ordem.
 */
describe('navegação por tarefa (Z-104)', () => {
  it('todo destino do menu pertence a exatamente uma tarefa', () => {
    const semTarefa = navSections.filter((section) => section.inMenu && !navTaskByPath[section.to]);
    expect(semTarefa.map((section) => section.to)).toEqual([]);
  });

  it('toda tarefa tem destino, e o conjunto cobre o menu inteiro', () => {
    NAV_TASKS.forEach((task) => {
      expect(navSectionsForTask(task.id).length).toBeGreaterThan(0);
    });
    const reunidos = NAV_TASKS.flatMap((task) => navSectionsForTask(task.id).map((section) => section.to));
    const doMenu = navSections.filter((section) => section.inMenu).map((section) => section.to);
    // O menu inteiro precisa aparecer em alguma tarefa. O contrario nao vale:
    // `navTaskByPath` tambem classifica destinos que vivem no rodape ou em CTA
    // (contato, orcamento), e esses nao estao em `navItems`.
    doMenu.forEach((to) => expect(reunidos).toContain(to));
  });

  it('o mapa de tarefas não aponta para destino que não existe', () => {
    const conhecidos = new Set([...navSections.map((section) => section.to), '/orcamento', '/minha-conta', '/privacidade']);
    const orfaos = Object.keys(navTaskByPath).filter((to) => !conhecidos.has(to));
    expect(orfaos).toEqual([]);
  });
});
