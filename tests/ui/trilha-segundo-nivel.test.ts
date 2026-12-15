import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// N-061: as páginas de segundo nível deixam de ser becos sem saída.
const paginas = [
  // N-065: o nível do meio é o rótulo da fonte única de navegação, não um literal.
  ['IdeaLandingPage', ["navLabelFor('/ideias')", '/ideias']],
  ['CatalogsPage', ['Catálogos']],
  ['CommemorativeDatesPage', ['Datas comemorativas']],
  ['KitBuilderPage', ['Montar kit']],
  ['SharedSelectionPage', ['Seleção compartilhada']],
] as const;

const ler = (nome: string) => readFileSync(join(process.cwd(), 'src/pages', `${nome}.tsx`), 'utf8');

describe('N-061 · trilha nas páginas de segundo nível', () => {
  it.each(paginas)('%s renderiza InternalBreadcrumbs antes do cabeçalho', (arquivo) => {
    const fonte = ler(arquivo);
    expect(fonte).toContain('InternalBreadcrumbs');
    const trilha = fonte.indexOf('<InternalBreadcrumbs');
    expect(trilha).toBeGreaterThan(-1);
  });

  it.each(paginas)('%s nomeia o nível atual na trilha', (arquivo, termos) => {
    const fonte = ler(arquivo);
    const trecho = fonte.slice(fonte.indexOf('<InternalBreadcrumbs'));
    const linha = trecho.slice(0, trecho.indexOf('/>'));
    for (const termo of termos) expect(linha).toContain(termo);
  });

  // a seleção compartilhada delega o título ao componente de estado; as demais declaram o próprio
  it.each(['IdeaLandingPage', 'CatalogsPage', 'CommemorativeDatesPage', 'KitBuilderPage'] as const)(
    'a trilha de %s fica acima do título principal',
    (arquivo) => {
      const fonte = ler(arquivo);
      const trilha = fonte.indexOf('<InternalBreadcrumbs');
      const h1 = fonte.indexOf('<h1', trilha);
      expect(trilha).toBeLessThan(h1);
    },
  );
});
