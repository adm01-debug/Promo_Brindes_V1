import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

type VercelConfig = {
  crons?: Array<{ path: string; schedule: string }>;
  headers?: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
  rewrites?: Array<{ source: string; destination: string }>;
};

const repoRoot = process.cwd();
const config = JSON.parse(readFileSync(join(repoRoot, 'vercel.json'), 'utf8')) as VercelConfig;

function handlerPath(route: string): string {
  return join(repoRoot, `${route.replace(/^\//, '')}.ts`);
}

function routeSource(source: string): string {
  return readFileSync(handlerPath(source), 'utf8');
}

/**
 * FE 089: o cron e a unica coisa que mantem fila, retencao e watchdog vivos.
 * Um caminho errado ou um job que nao valida CRON_SECRET falha em silencio
 * no painel da Vercel; este contrato transforma isso em erro de CI.
 */
describe('contrato de crons da Vercel (FE 089)', () => {
  const crons = config.crons ?? [];

  it('declara pelo menos um cron e nunca duplica o mesmo caminho', () => {
    expect(crons.length).toBeGreaterThan(0);
    const paths = crons.map((cron) => cron.path);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it.each([
    ['/api/retention', '0 3 * * *'],
    ['/api/notifications', '0 4 * * *'],
  ])('%s existe no repositorio e mantem a cadencia esperada', (path, schedule) => {
    const cron = crons.find((candidate) => candidate.path === path);
    expect(cron, `cron ${path} ausente em vercel.json`).toBeDefined();
    expect(cron?.schedule).toBe(schedule);
    expect(existsSync(handlerPath(path))).toBe(true);
  });

  // O plano Hobby da Vercel recusa cron com mais de uma execucao por dia, entao as
  // cadencias curtas vivem em workflows do GitHub Actions. A garantia que importa
  // continua a mesma: a rota existe, aceita cron e valida o CRON_SECRET.
  it.each([
    ['/api/notifications', '4-59/20 * * * *', 'cron-notifications.yml'],
    ['/api/commercial-alerts', '2-59/10 * * * *', 'cron-commercial-alerts.yml'],
    ['/api/cron-watchdog', '3,33 * * * *', 'cron-cron-watchdog.yml'],
  ])('%s mantem a cadencia curta no workflow %s', (path, schedule, workflow) => {
    expect(readFileSync(join(repoRoot, '.github', 'workflows', workflow), 'utf8')).toContain(`- cron: '${schedule}'`);
    expect(existsSync(handlerPath(path))).toBe(true);
    expect(routeSource(path)).toContain('CRON_SECRET');
  });

  it('todo cron protegido valida CRON_SECRET no proprio handler', () => {
    const semAuth = crons
      .map((cron) => cron.path)
      .filter((path) => !routeSource(path).includes('CRON_SECRET'));
    expect(semAuth).toEqual([]);
  });

  it('nenhum cron aponta para rota que so aceita requisicao de navegador', () => {
    for (const cron of crons) {
      const source = routeSource(cron.path);
      expect(source).toMatch(/export default async function handler/);
    }
  });
});

describe('contrato de headers da Vercel (FE 089)', () => {
  const headers = config.headers ?? [];
  const robotsValueOf = (source: string) => headers
    .find((entry) => entry.source === source)
    ?.headers.find((header) => header.key === 'X-Robots-Tag')?.value;

  it.each(['/minha-conta', '/minha-conta/(.*)', '/admin/orcamentos', '/admin/contatos', '/entrar', '/auth/confirm', '/definir-senha'])(
    '%s fica fora dos buscadores',
    (source) => {
      expect(robotsValueOf(source)).toBe('noindex, nofollow, noarchive');
    },
  );

  it('nenhum header declara chave vazia ou valor vazio', () => {
    const invalidos = headers.flatMap((entry) => entry.headers.filter((header) => !header.key.trim() || !header.value.trim()));
    expect(invalidos).toEqual([]);
  });
});

/**
 * E-182: scripts/verify-vercel-artifact.mjs só roda no release, depois do merge.
 * A parte do contrato que não depende do artefato de build fica aqui, no gate da
 * PR: renomear uma função sem atualizar vercel.json reprova a PR, não o release.
 */
describe('contrato estático de funções da Vercel (E-182)', () => {
  const full = config as VercelConfig & {
    functions?: Record<string, { maxDuration?: number }>;
    rewrites?: Array<{ source: string; destination: string }>;
  };
  const functions = full.functions ?? {};
  // Rewrites e crons citam a função sem extensão: /api/site-page?page=x → api/site-page.ts.
  const citedFunctions = [...new Set([
    ...(full.rewrites ?? []).map((rewrite) => rewrite.destination),
    ...(full.crons ?? []).map((cron) => cron.path),
  ]
    .filter((target) => target.startsWith('/api/'))
    .map((target) => `${(target.split('?')[0] ?? target).replace(/^\//, '')}.ts`))];

  it('cada caminho em functions corresponde a um arquivo existente em api/', () => {
    const ausentes = Object.keys(functions).filter((source) => !existsSync(join(repoRoot, source)));
    expect(ausentes).toEqual([]);
  });

  it('cada função declarada tem maxDuration numérico positivo', () => {
    const semDuracao = Object.entries(functions)
      .filter(([, entry]) => !(typeof entry.maxDuration === 'number' && entry.maxDuration > 0))
      .map(([source]) => source);
    expect(semDuracao).toEqual([]);
  });

  it('cada função citada por rewrite ou cron existe e tem maxDuration declarado', () => {
    expect(citedFunctions.length).toBeGreaterThan(0);
    expect(citedFunctions.filter((source) => !existsSync(join(repoRoot, source)))).toEqual([]);
    expect(citedFunctions.filter((source) => typeof functions[source]?.maxDuration !== 'number')).toEqual([]);
  });
});

/**
 * O último rewrite do `vercel.json` é um apanha-tudo que manda qualquer caminho
 * não declarado para `/api/not-found`, que responde **404** com o título
 * "Página não encontrada" e `noindex` (api/not-found.ts). Uma rota pública sem
 * rewrite continua abrindo (o shell carrega e o React roteia), mas o status é
 * 404 e a prévia do link — no WhatsApp, no e-mail — diz que o endereço não
 * existe. Foi o que aconteceu com `/feed` (#581), `/estudio` (#630) e
 * `/aprovar/:token` (#698): três entregas, cada uma com a tela no `App.tsx` e
 * nenhuma com o rewrite. Esta guarda cruza as duas listas.
 */
describe('toda rota pública tem rewrite (sem cair no 404 do apanha-tudo)', () => {
  const rewrites = config.rewrites ?? [];
  const apanhaTudo = rewrites.at(-1);

  /**
   * Rota atrás de feature flag também precisa do rewrite: o `vercel.json` não
   * conhece a flag, e sem ele a tela ligada abre com 404 (`/estudio`, Z-240).
   */
  const rotasDoApp = readFileSync(join(repoRoot, 'src/App.tsx'), 'utf8')
    .split('\n')
    .flatMap((linha) => [...linha.matchAll(/path="([^"]+)"/g)].map((m) => m[1]))
    .filter((rota): rota is string => Boolean(rota) && rota !== '*');

  /** Compara segmento a segmento; `:param` casa com qualquer segmento. */
  function temRewrite(rota: string): boolean {
    const alvo = rota.replace(/^\//, '').split('/');
    return rewrites.slice(0, -1).some(({ source }) => {
      const origem = source.replace(/^\//, '').split('/');
      if (origem.length !== alvo.length) return false;
      return origem.every((seg, i) => seg.startsWith(':') || alvo[i]?.startsWith(':') || seg === alvo[i]);
    });
  }

  it('o apanha-tudo continua sendo o último rewrite, mandando o resto para o 404', () => {
    expect(apanhaTudo?.destination).toBe('/api/not-found');
    expect(apanhaTudo?.source.startsWith('/:path')).toBe(true);
  });

  it('nenhuma rota pública do App.tsx fica sem rewrite', () => {
    expect(rotasDoApp.length).toBeGreaterThan(30);
    expect(rotasDoApp.filter((rota) => !temRewrite(rota))).toEqual([]);
  });

  /**
   * Z-206: `approvalPage` lê o token da seleção em `s` (api/site-page.ts), e é
   * dele que saem o nome da campanha, o resumo e a capa própria da aprovação
   * (Z-212). Um rewrite que levasse o token com outro nome passaria nas duas
   * guardas acima e ainda assim entregaria a prévia genérica no link que o
   * cliente recebe para aprovar.
   */
  it('o rewrite de /aprovar entrega o token no parâmetro que approvalPage lê', () => {
    const aprovar = rewrites.filter(({ source }) => source.startsWith('/aprovar/'));
    expect(aprovar.length).toBeGreaterThan(0);
    expect(aprovar.filter(({ destination }) => !destination.includes('s=:token'))).toEqual([]);
    expect(readFileSync(join(repoRoot, 'api/site-page.ts'), 'utf8')).toContain("sharedSelectionPreview(queryValue(request, 's'))");
  });

  it('todo rewrite que serve o shell aponta para uma página que site-page conhece', () => {
    const paginas = readFileSync(join(repoRoot, 'api/site-page.ts'), 'utf8');
    const semPagina = rewrites
      .map(({ destination }) => /page=(\w+)/.exec(destination)?.[1])
      .filter((pagina): pagina is string => Boolean(pagina))
      .filter((pagina) => !new RegExp(`^\\s{2}${pagina}:`, 'm').test(paginas) && !paginas.includes(`=== '${pagina}'`));
    expect(semPagina).toEqual([]);
  });
});
