import { strict as assert } from 'node:assert';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import test from 'node:test';
import { extractEnvNames, findUndocumentedConfigEnvVars, findUndocumentedEnvVars, findUndocumentedWorkflowSecrets } from '../scripts/validate-env-example.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(ROOT, 'scripts', 'validate-env-example.mjs');

// Mesmo formato do fixture de validate-error-catalog.node.mjs: copia o script
// para uma raiz temporaria com arvore falsa e executa a CLI de verdade, em vez
// de chamar a funcao exportada e fingir que isso cobre o encerramento.
function cliFixture(t, { apiSource, envExample, workflow = 'jobs: {}\n', viteConfig = 'export default {};\n' }) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'env example é-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'scripts'));
  fs.mkdirSync(path.join(root, 'api', '_lib'), { recursive: true });
  fs.copyFileSync(SCRIPT, path.join(root, 'scripts', 'validate-env-example.mjs'));
  if (apiSource !== null) fs.writeFileSync(path.join(root, 'api', '_lib', 'fake.ts'), apiSource);
  if (envExample !== null) fs.writeFileSync(path.join(root, '.env.example'), envExample);
  if (viteConfig !== null) fs.writeFileSync(path.join(root, 'vite.config.ts'), viteConfig);
  fs.mkdirSync(path.join(root, '.github', 'workflows'), { recursive: true });
  fs.writeFileSync(path.join(root, '.github', 'workflows', 'fake.yml'), workflow);
  const script = path.join(root, 'scripts', 'validate-env-example.mjs');
  const link = path.join(root, 'atalho.mjs');
  fs.symlinkSync(script, link);
  return { run: (scriptPath = script, cwd = os.tmpdir()) => spawnSync(process.execPath, [scriptPath], { cwd, encoding: 'utf8' }), link };
}

function leitor(arquivos) {
  return (caminho) => {
    const conteudo = arquivos[caminho];
    if (conteudo === undefined) throw new Error(`arquivo inesperado: ${caminho}`);
    return conteudo;
  };
}

test('extrai só nomes em maiúsculas de process.env', () => {
  const nomes = extractEnvNames("process.env.RESEND_API_KEY; process.env.vite_x; process.env.A1_B2;");
  assert.deepEqual([...nomes].sort(), ['A1_B2', 'RESEND_API_KEY']);
});

test('acusa variável lida por api/ e ausente do exemplo', () => {
  const faltando = findUndocumentedEnvVars(
    '/api',
    '/.env.example',
    leitor({ '/.env.example': 'RESEND_API_KEY=x\n', '/api/x.ts': 'process.env.RESEND_API_KEY; process.env.SEGREDO_NOVO;' }),
    () => ['/api/x.ts'],
  );
  assert.deepEqual(faltando, ['SEGREDO_NOVO']);
});

test('variável citada apenas em comentário conta como documentada', () => {
  const faltando = findUndocumentedEnvVars(
    '/api',
    '/.env.example',
    leitor({ '/.env.example': '# Preview: configure SITE_PREVIEW_SUPABASE_PROJECT_REF na branch.\n', '/api/x.ts': 'process.env.SITE_PREVIEW_SUPABASE_PROJECT_REF;' }),
    () => ['/api/x.ts'],
  );
  assert.deepEqual(faltando, []);
});

test('prefixo igual não cobre nome mais longo', () => {
  const faltando = findUndocumentedEnvVars(
    '/api',
    '/.env.example',
    leitor({ '/.env.example': 'CATALOG_SUPABASE_PUBLISHABLE_KEY=\n', '/api/x.ts': 'process.env.CATALOG_SUPABASE_PUBLISHABLE_KEY_V2;' }),
    () => ['/api/x.ts'],
  );
  assert.deepEqual(faltando, ['CATALOG_SUPABASE_PUBLISHABLE_KEY_V2']);
});

test('prefixo à esquerda não cobre a variável de backend', () => {
  // VITE_SITE_SUPABASE_URL é a chave do navegador; SITE_SUPABASE_URL é a
  // credencial de backend lida em api/_lib/siteDatabase.ts. Documentar uma não
  // documenta a outra.
  const faltando = findUndocumentedEnvVars(
    '/api',
    '/.env.example',
    leitor({ '/.env.example': 'VITE_SITE_SUPABASE_URL=https://x.supabase.co\n', '/api/x.ts': 'process.env.SITE_SUPABASE_URL;' }),
    () => ['/api/x.ts'],
  );
  assert.deepEqual(faltando, ['SITE_SUPABASE_URL']);
});

test('variáveis da plataforma e de teste não exigem entrada no exemplo', () => {
  const faltando = findUndocumentedEnvVars(
    '/api',
    '/.env.example',
    leitor({ '/.env.example': '', '/api/x.ts': 'process.env.VERCEL_ENV; process.env.VERCEL_URL; process.env.NODE_ENV; process.env.CI; process.env.SITE_TEST_APP_SHELL;' }),
    () => ['/api/x.ts'],
  );
  assert.deepEqual(faltando, []);
});

test('ENG-ENV-01: extrai nomes lidos por import.meta.env, o caminho do front', () => {
  const nomes = extractEnvNames("import.meta.env.VITE_SITE_DEPLOYMENT_ENV; import.meta.env.vite_x; process.env.A_B;");
  assert.deepEqual([...nomes].sort(), ['A_B', 'VITE_SITE_DEPLOYMENT_ENV']);
});

test('ENG-ENV-01: acusa variável lida por src/ e ausente do exemplo', () => {
  const faltando = findUndocumentedEnvVars(
    ['/api', '/src'],
    '/.env.example',
    leitor({
      '/.env.example': 'RESEND_API_KEY=x\n',
      '/api/x.ts': 'process.env.RESEND_API_KEY;',
      '/src/y.ts': 'import.meta.env.VITE_SITE_DEPLOYMENT_ENV;',
    }),
    (dir) => (dir === '/api' ? ['/api/x.ts'] : ['/src/y.ts']),
  );
  assert.deepEqual(faltando, ['VITE_SITE_DEPLOYMENT_ENV']);
});

test('ENG-ENV-01: uma pasta só continua valendo como argumento', () => {
  const faltando = findUndocumentedEnvVars(
    '/api',
    '/.env.example',
    leitor({ '/.env.example': '', '/api/x.ts': 'process.env.SEGREDO_UNICO;' }),
    () => ['/api/x.ts'],
  );
  assert.deepEqual(faltando, ['SEGREDO_UNICO']);
});

test('ENG-ENV-01: lista de pastas toda vazia falha em vez de aprovar', () => {
  assert.throws(
    () => findUndocumentedEnvVars(['/api', '/src'], '/.env.example', leitor({ '/.env.example': '' }), () => []),
    /Nenhum arquivo \.ts\/\.tsx encontrado em \/api, \/src/,
  );
});

test('pasta sem .ts falha em vez de aprovar silenciosamente', () => {
  assert.throws(
    () => findUndocumentedEnvVars('/api', '/.env.example', leitor({ '/.env.example': '' }), () => []),
    /Nenhum arquivo \.ts\/\.tsx encontrado/,
  );
});

test('E-179: acusa segredo de workflow ausente do exemplo e ignora o GITHUB_TOKEN', () => {
  const faltando = findUndocumentedWorkflowSecrets(
    '/wf',
    '/.env.example',
    leitor({
      '/.env.example': '# VERCEL_TOKEN=cole_somente_no_github_actions\n',
      '/wf/a.yml': 'env:\n  A: ${{ secrets.VERCEL_TOKEN }}\n  B: ${{ secrets.GITHUB_TOKEN }}\n',
      '/wf/b.yml': 'env:\n  C: ${{ secrets.SEGREDO_NOVO }}\n  D: ${{ secrets.VERCEL_TOKEN_V2 }}\n',
    }),
    () => ['/wf/a.yml', '/wf/b.yml'],
  );
  assert.deepEqual(faltando, ['SEGREDO_NOVO', 'VERCEL_TOKEN_V2']);
});

test('E-179: pasta de workflows sem .yml falha em vez de aprovar silenciosamente', () => {
  assert.throws(
    () => findUndocumentedWorkflowSecrets('/wf', '/.env.example', leitor({ '/.env.example': '' }), () => []),
    /Nenhum workflow \.yml encontrado/,
  );
});

test('CRIT-2-2: acusa variável de build lida por vite.config.ts e ausente do exemplo', () => {
  const faltando = findUndocumentedConfigEnvVars(
    '/vite.config.ts',
    '/.env.example',
    leitor({ '/.env.example': '# ANALYZE=1\n', '/vite.config.ts': "process.env.ANALYZE; process.env.VITE_BUILD_SOURCEMAP;" }),
    () => true,
  );
  assert.deepEqual(faltando, ['VITE_BUILD_SOURCEMAP']);
});

test('CRIT-2-2: variável injetada pela plataforma não é cobrada no vite.config.ts', () => {
  const faltando = findUndocumentedConfigEnvVars(
    '/vite.config.ts',
    '/.env.example',
    leitor({ '/.env.example': '', '/vite.config.ts': 'process.env.NODE_ENV; process.env.VERCEL_ENV;' }),
    () => true,
  );
  assert.deepEqual(faltando, []);
});

test('CRIT-2-2: vite.config.ts ausente falha em vez de aprovar silenciosamente', () => {
  assert.throws(
    () => findUndocumentedConfigEnvVars('/vite.config.ts', '/.env.example', leitor({ '/.env.example': '' }), () => false),
    /vite\.config\.ts ausente/,
  );
});

test('CLI: variável de build ausente do exemplo sai com código 1 e nome em stderr', (t) => {
  const result = cliFixture(t, { apiSource: 'process.env.OUTRA_COISA;\n', envExample: 'OUTRA_COISA=\n', viteConfig: 'if (process.env.ANALYZE) {}\n' }).run();
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stderr, /Variáveis lidas por vite\.config\.ts no build e ausentes de \.env\.example:\n {2}- ANALYZE\n/);
  assert.equal(result.stdout, '');
});

test('CLI: código 0 no repositório atual', () => {  const atual = spawnSync(process.execPath, [SCRIPT], { encoding: 'utf8' });
  assert.equal(atual.status, 0, atual.stderr);
  assert.match(atual.stdout, /cita todas as variáveis/);
});

test('CLI: código 0 e stdout quando está documentada; código 1 e nome em stderr quando falta', (t) => {
  const apiSource = 'const k = process.env.SEGREDO_NOVO;\n';
  const documented = cliFixture(t, { apiSource, envExample: 'SEGREDO_NOVO=\n' }).run();
  assert.equal(documented.status, 0, documented.stderr);
  assert.match(documented.stdout, /^\.env\.example cita todas as variáveis de ambiente lidas por api\//);
  assert.equal(documented.stderr, '');

  const secretMissing = cliFixture(t, { apiSource, envExample: 'SEGREDO_NOVO=\n', workflow: 'env:\n  X: ${{ secrets.TOKEN_DO_CI }}\n' }).run();
  assert.equal(secretMissing.status, 1, secretMissing.stdout);
  assert.match(secretMissing.stderr, /Segredos usados em \.github\/workflows\/ e ausentes de \.env\.example:\n {2}- TOKEN_DO_CI\n/);
  assert.equal(secretMissing.stdout, '');

  const missing = cliFixture(t, { apiSource, envExample: 'OUTRA_COISA=\n' });
  for (const scriptPath of [undefined, missing.link]) {
    const result = missing.run(scriptPath);
    assert.equal(result.status, 1, `symlink=${scriptPath === missing.link}: ${result.stdout}`);
    assert.match(result.stderr, /Variáveis lidas por api\/, src\/ ou shared\/ e ausentes de \.env\.example:[^\n]*\n {2}- SEGREDO_NOVO\n/);
    assert.equal(result.stdout, '');
  }
});

test('CLI: exemplo ausente ou api sem .ts saem com código 1 e mensagem de uma linha', (t) => {
  const semExemplo = cliFixture(t, { apiSource: 'process.env.X_Y;\n', envExample: null }).run();
  assert.equal(semExemplo.status, 1);
  assert.match(semExemplo.stderr, /^\.env\.example não verificado: ENOENT[^\n]*\.env\.example[^\n]*\n$/);
  const semApi = cliFixture(t, { apiSource: null, envExample: '' }).run();
  assert.equal(semApi.status, 1);
  assert.match(semApi.stderr, /^\.env\.example não verificado: Nenhum arquivo \.ts\/\.tsx encontrado[^\n]*\n$/);
});

// ENG-ENV-02: cada teste abaixo cobre um furo que deixou passar uma variável
// real. Sem a correção, todos passam a reprovar.
test('ENG-ENV-02: encadeamento opcional (env?.X) conta como leitura', () => {
  const nomes = extractEnvNames("import.meta.env?.VITE_EXPERIMENTS_ENABLED === 'true'; process.env?.RESEND_API_KEY;");
  assert.deepEqual([...nomes].sort(), ['RESEND_API_KEY', 'VITE_EXPERIMENTS_ENABLED']);
});

test('ENG-ENV-02: acesso por colchete com literal conta como leitura', () => {
  const nomes = extractEnvNames("process.env['SITE_SUPABASE_SECRET_KEY']; import.meta.env[\"VITE_PUBLIC_URL\"];");
  assert.deepEqual([...nomes].sort(), ['SITE_SUPABASE_SECRET_KEY', 'VITE_PUBLIC_URL']);
});

test('ENG-ENV-02: nome VITE_* passado como string a um helper conta como leitura', () => {
  // controllerIdentity.ts lê `env[name]` com variável: o nome só aparece na chamada.
  const nomes = extractEnvNames("const x = readEnv('VITE_SITE_CONTROLLER_NAME');");
  assert.deepEqual([...nomes], ['VITE_SITE_CONTROLLER_NAME']);
});

test('ENG-ENV-02: variável lida só em um .tsx é cobrada igual', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'env-tsx-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'src'));
  fs.writeFileSync(path.join(root, 'src', 'Componente.tsx'), 'const on = import.meta.env.VITE_SO_NO_TSX;\n');
  fs.writeFileSync(path.join(root, '.env.example'), 'OUTRA=1\n');
  // Sem listFiles: usa a varredura real do script, que é o que precisa ver .tsx.
  const faltando = findUndocumentedEnvVars([path.join(root, 'src')], path.join(root, '.env.example'));
  assert.deepEqual(faltando, ['VITE_SO_NO_TSX']);
});
