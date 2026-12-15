import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const script = resolve('scripts/check-performance-budget.mjs');
const workspaces = [];

// Os tetos moram no script (SSOT). Ler de la em vez de repetir os numeros aqui
// evita que uma recalibracao aproveite no script e apodreca o teste em silencio.
const scriptSource = readFileSync(script, 'utf8');
function limit(name) {
  const match = scriptSource.match(new RegExp(`\\b${name}: (\\d+)`));
  assert.ok(match, `teto "${name}" nao encontrado em scripts/check-performance-budget.mjs`);
  return Number(match[1]);
}
const kibPattern = (value) => value.toFixed(1).replace('.', '\\.');

// O script localiza dist/ a partir do próprio caminho; cada cenário roda uma
// cópia dele dentro de um workspace temporário com um dist/ sintético.
const compressible = (kib) => Buffer.alloc(Math.round(kib * 1024), 'a');
function incompressible(kib) {
  const size = Math.round(kib * 1024);
  const blocks = [];
  for (let index = 0; index * 32 < size; index += 1) blocks.push(createHash('sha256').update(String(index)).digest());
  return Buffer.concat(blocks).subarray(0, size);
}

const entryOnly = (file, extra = {}) => ({ 'index.html': { file: `assets/${file}`, isEntry: true, ...extra } });

function check({ files, manifest, prefix = 'promo-budget-', setup, env = {} } = {}) {
  const root = mkdtempSync(join(tmpdir(), prefix));
  workspaces.push(root);
  mkdirSync(join(root, 'scripts'));
  copyFileSync(script, join(root, 'scripts', 'check-performance-budget.mjs'));
  if (files) {
    mkdirSync(join(root, 'dist', 'assets'), { recursive: true });
    for (const [name, contents] of Object.entries(files)) writeFileSync(join(root, 'dist', 'assets', name), contents);
  }
  if (manifest !== undefined) {
    mkdirSync(join(root, 'dist', '.vite'), { recursive: true });
    writeFileSync(join(root, 'dist', '.vite', 'manifest.json'), typeof manifest === 'string' ? manifest : JSON.stringify(manifest));
  }
  setup?.(root);
  // cwd fora do workspace: o script não pode depender do diretório corrente.
  return spawnSync(process.execPath, [join(root, 'scripts', 'check-performance-budget.mjs')], {
    cwd: tmpdir(),
    encoding: 'utf8',
    env: { ...process.env, PERFORMANCE_BUDGET_PROFILE: '', ...env },
  });
}

function assertApproved(result) {
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
}

function assertRejected(result, pattern) {
  assert.equal(result.status, 1, result.stdout);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, pattern);
  assert.equal(result.stderr.trimEnd().split('\n').length, 1, result.stderr);
}

const healthy = () => ({
  files: {
    'index-0a1b2c3d.js': compressible(10),
    'vendor-4e5f6a7b.js': compressible(5),
    'Page-8c9d0e1f.js': compressible(3),
    'index-2a3b4c5d.css': compressible(2),
  },
  manifest: {
    'index.html': { file: 'assets/index-0a1b2c3d.js', isEntry: true, imports: ['_vendor-4e5f6a7b.js'], dynamicImports: ['src/Page.tsx'], css: ['assets/index-2a3b4c5d.css'] },
    '_vendor-4e5f6a7b.js': { file: 'assets/vendor-4e5f6a7b.js' },
    'src/Page.tsx': { file: 'assets/Page-8c9d0e1f.js', isDynamicEntry: true, imports: ['_vendor-4e5f6a7b.js', 'index.html'] },
  },
});

test.after(() => {
  for (const workspace of workspaces.splice(0)) rmSync(workspace, { recursive: true, force: true });
});

test('aprova um dist coerente e imprime o resumo em uma linha de stdout', () => {
  const result = check(healthy());
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.match(
    result.stdout,
    /^Orçamento de assets aprovado: CSS 2\.0 KiB \/ \d+\.\d KiB Brotli; JS 18\.0 KiB \/ \d+\.\d KiB Brotli; entrada 10\.0 KiB \/ \d+\.\d KiB Brotli; inicial \d+\.\d KiB Brotli; maior chunk assíncrono \d+\.\d KiB Brotli\.\n$/,
  );
});

test('é determinístico e funciona em caminho com espaço e acento', () => {
  const first = check({ ...healthy(), prefix: 'promo budget ção-' });
  const second = check(healthy());
  assert.equal(first.status, 0, first.stderr);
  assert.equal(second.stdout, first.stdout);
});

test('mede a entrada declarada no manifest mesmo quando ela não se chama index-*', () => {
  const over = limit('entryRaw') + 1;
  const result = check({ files: { 'main-0a1b2c3d.js': compressible(over) }, manifest: entryOnly('main-0a1b2c3d.js') });
  assertRejected(result, new RegExp(`^Bundle de entrada: ${kibPattern(over)} KiB excede o limite de ${limit('entryRaw')} KiB\\.\\n$`));
});

test('não confunde um chunk lazy chamado index-* com a entrada', () => {
  const over = limit('entryRaw') + 1;
  const result = check({
    files: { 'index-aaaa1111.js': compressible(1), 'index-bbbb2222.js': compressible(over) },
    manifest: {
      'index.html': { file: 'assets/index-bbbb2222.js', isEntry: true, dynamicImports: ['node_modules/pkg/index.js'] },
      'node_modules/pkg/index.js': { file: 'assets/index-aaaa1111.js', isDynamicEntry: true },
    },
  });
  assertRejected(result, new RegExp(`^Bundle de entrada: ${kibPattern(over)} KiB excede o limite de ${limit('entryRaw')} KiB\\.\\n$`));
});

test('falha fechado quando o manifest aponta chunk que não foi medido', () => {
  assertRejected(
    check({ files: {}, manifest: entryOnly('index-0a1b2c3d.js') }),
    /^Chunk "index\.html" do manifest \(assets\/index-0a1b2c3d\.js\) não existe em dist\/assets/,
  );
  assertRejected(
    check({
      files: { 'index-0a1b2c3d.js': compressible(1) },
      manifest: { ...entryOnly('index-0a1b2c3d.js', { imports: ['_vendor.js'] }), '_vendor.js': { file: 'assets/vendor-sumiu.js' } },
    }),
    /^Chunk "_vendor\.js" do manifest \(assets\/vendor-sumiu\.js\) não existe em dist\/assets/,
  );
  assertRejected(
    check({ files: { 'index-0a1b2c3d.js': compressible(1) }, manifest: entryOnly('index-0a1b2c3d.js', { imports: ['_fantasma.js'] }) }),
    /^Chunk "_fantasma\.js" do manifest \(sem arquivo\) não existe em dist\/assets/,
  );
});

test('o perfil de pior caso só existe se diferenciar um bundle que a produção reprova', () => {
  // Bundle no meio do caminho: acima do teto de producao e abaixo do de pior
  // caso. Sem este cenario, o perfil de pior caso passaria sem prova de que muda
  // o veredito ? os dois perfis devolveriam o mesmo resultado.
  const size = (limit('javascriptBrotli') + limit('javascriptBrotliWorstCase')) / 2;
  const scenario = {
    files: { ...{ 'index-0a1b2c3d.js': compressible(1) },
      ...Object.fromEntries(Array.from({ length: 8 }, (_, index) => [`lazy-${index}.js`, incompressible(size / 8)])) },
    manifest: entryOnly('index-0a1b2c3d.js'),
  };
  assertRejected(
    check(scenario),
    new RegExp(`^JavaScript total \\(Brotli\\): ${kibPattern(size)} KiB excede o limite de ${limit('javascriptBrotli')} KiB\\.\\n$`),
  );
  // Cada cenário tem seu próprio dist: os mesmos bytes de `size` reprovam em
  // produção, mas o teto de pior caso fica abaixo deles quando a folga entre os
  // dois tetos é menor que o `size` do meio — o cenário prova a diferença, não a
  // aprovação de um bundle fora do orçamento.
  assertApproved(
    check({
      files: { 'index-0a1b2c3d.js': compressible(1), ...Object.fromEntries(Array.from({ length: 16 }, (_, index) => [`lazy-${index}.js`, incompressible((limit('javascriptBrotliWorstCase') - 1) / 16)])) },
      manifest: entryOnly('index-0a1b2c3d.js'),
      env: { PERFORMANCE_BUDGET_PROFILE: 'worst-case' },
    }),
  );
});

test('cada tela nova tem teto proprio e reprova pelo nome da rota', () => {
  const result = check({
    files: { 'index-0a1b2c3d.js': compressible(10), 'QuizPage-1a2b3c4d.js': incompressible(31) },
    manifest: {
      ...entryOnly('index-0a1b2c3d.js'),
      'src/pages/QuizPage.tsx': { file: 'assets/QuizPage-1a2b3c4d.js', isDynamicEntry: true, src: 'src/pages/QuizPage.tsx' },
    },
  });
  // QuizPage ainda nao existe no src/: o limite de 30 KiB do quiz so passa a ser
  // verificado quando a tela entrar, e aqui a prova e que ele ja vale.
  assertRejected(result, /^Rota quiz: 31\.0 KiB excede o limite de 30 KiB\.\n$/);
});

test('rota ausente do manifest nao entra na conta nem no resumo', () => {
  const result = check(healthy());
  assertApproved(result);
  assert.doesNotMatch(result.stdout, /rotas por tela/);
});

test('chunk compartilhado com a carga inicial nao e cobrado duas vezes na rota', () => {
  const result = check({
    files: {
      'index-0a1b2c3d.js': compressible(10),
      'vendor-4e5f6a7b.js': incompressible(40),
      'HomePage-9f8e7d6c.js': incompressible(29),
    },
    manifest: {
      ...entryOnly('index-0a1b2c3d.js', { imports: ['_vendor-4e5f6a7b.js'] }),
      '_vendor-4e5f6a7b.js': { file: 'assets/vendor-4e5f6a7b.js' },
      'src/pages/HomePage.tsx': {
        file: 'assets/HomePage-9f8e7d6c.js',
        isDynamicEntry: true,
        imports: ['_vendor-4e5f6a7b.js'],
        src: 'src/pages/HomePage.tsx',
      },
    },
  });
  // 29 KiB da tela mais 40 KiB do vendor: se o vendor da entrada contasse de
  // novo, a soma daria 69 KiB e reprovaria o teto de 30 KiB da home.
  assertApproved(result);
  assert.match(result.stdout, /rotas por tela home 29\.0\/30 KiB\.\n$/);
});

test('cada teto reprova com exit 1 e nomeia a métrica estourada', () => {
  const entry = { 'index-0a1b2c3d.js': compressible(1) };
  const manifest = entryOnly('index-0a1b2c3d.js');
  // A entrada (1 KiB) tambem entra na soma do JavaScript total.
  const rawTotal = limit('javascriptRaw') + 2;
  const brotliMid = (limit('javascriptBrotli') + limit('javascriptBrotliWorstCase')) / 2;
  const entryRaw = limit('entryRaw') + 1;
  const cssRaw = limit('cssRaw') + 1;
  const cssBrotli = limit('cssBrotli') + 1;
  const entryBrotli = limit('entryBrotli') + 1;
  for (const [scenario, pattern] of [
    [
      { files: { ...entry, 'a.css': compressible(cssRaw) }, manifest },
      new RegExp(`^CSS total: ${kibPattern(cssRaw)} KiB excede o limite de ${limit('cssRaw')} KiB\\.\\n$`),
    ],
    [
      { files: { ...entry, 'a.js': compressible((rawTotal - 1) / 2), 'b.js': compressible((rawTotal - 1) / 2) }, manifest },
      new RegExp(`^JavaScript total: ${kibPattern(rawTotal)} KiB excede o limite de ${limit('javascriptRaw')} KiB\\.\\n$`),
    ],
    [
      { files: { 'index-0a1b2c3d.js': compressible(entryRaw) }, manifest },
      new RegExp(`^Bundle de entrada: ${kibPattern(entryRaw)} KiB excede o limite de ${limit('entryRaw')} KiB\\.\\n$`),
    ],
    [
      { files: { ...entry, 'a.css': incompressible(cssBrotli) }, manifest },
      new RegExp(`^CSS total \\(Brotli\\): ${kibPattern(cssBrotli)} KiB excede o limite de ${limit('cssBrotli')} KiB\\.\\n$`),
    ],
    [
      {
        files: { ...entry, ...Object.fromEntries(Array.from({ length: 7 }, (_, index) => [`lazy-${index}.js`, incompressible(brotliMid / 7)])) },
        manifest,
      },
      new RegExp(`^JavaScript total \\(Brotli\\): ${kibPattern(brotliMid)} KiB excede o limite de ${limit('javascriptBrotli')} KiB\\.\\n$`),
    ],
    [
      { files: { 'index-0a1b2c3d.js': incompressible(entryBrotli) }, manifest },
      new RegExp(`^Bundle de entrada \\(Brotli\\): ${kibPattern(entryBrotli)} KiB excede o limite de ${limit('entryBrotli')} KiB\\.\\n$`),
    ],
    [
      {
        files: { 'index-0a1b2c3d.js': incompressible((limit('initialBrotli') + 10) / 2), 'v1.js': incompressible((limit('initialBrotli') + 10) / 4), 'v2.js': incompressible((limit('initialBrotli') + 10) / 4) },
        manifest: {
          ...entryOnly('index-0a1b2c3d.js', { imports: ['a', 'b'] }),
          a: { file: 'assets/v1.js' },
          b: { file: 'assets/v2.js', imports: ['a', 'index.html'] },
        },
      },
      new RegExp(`^JavaScript inicial \\(Brotli\\): ${kibPattern(limit('initialBrotli') + 10)} KiB excede o limite de ${limit('initialBrotli')} KiB\\.\\n$`),
    ],
    [
      {
        files: { ...entry, 'lazy.js': incompressible(limit('largestAsyncBrotli') + 1) },
        manifest: { ...entryOnly('index-0a1b2c3d.js', { dynamicImports: ['l'] }), l: { file: 'assets/lazy.js', isDynamicEntry: true } },
      },
      new RegExp(`^Maior chunk JavaScript assíncrono \\(Brotli\\): ${kibPattern(limit('largestAsyncBrotli') + 1)} KiB excede o limite de ${limit('largestAsyncBrotli')} KiB\\.\\n$`),
    ],
  ]) {
    assertRejected(check(scenario), pattern);
  }
});

test('valor exatamente no teto é aprovado', () => {
  const result = check({ files: { 'index-0a1b2c3d.js': compressible(300) }, manifest: entryOnly('index-0a1b2c3d.js') });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /entrada 300\.0 KiB/);
});

test('dist ou manifest ausente, inválido ou sem entrada gera erro acionável', () => {
  const files = { 'index-0a1b2c3d.js': compressible(1) };
  assertRejected(check(), /^dist\/assets não existe: rode `npm run build`/);
  assertRejected(check({ files }), /^dist\/\.vite\/manifest\.json não existe: rode `npm run build`/);
  assertRejected(check({ files, manifest: '{' }), /^dist\/\.vite\/manifest\.json não é um JSON válido: /);
  assertRejected(check({ files, manifest: 'null' }), /^dist\/\.vite\/manifest\.json não tem o formato de manifest do Vite\.\n$/);
  assertRejected(check({ files, manifest: '[]' }), /^dist\/\.vite\/manifest\.json não tem o formato de manifest do Vite\.\n$/);
  assertRejected(check({ files, manifest: { 'src/x.ts': { file: 'assets/index-0a1b2c3d.js' } } }), /^Manifest do Vite sem entrada principal\.\n$/);
  assertRejected(check({ files, manifest: { quebrado: null } }), /^Manifest do Vite sem entrada principal\.\n$/);
});

test('ignora subdiretórios e mede arquivos cujo nome tem % ou #', () => {
  const result = check({
    files: { 'index-0a1b2c3d.js': compressible(1), 'chunk%41-#1.js': compressible(4), 'index.js.map': incompressible(400) },
    manifest: entryOnly('index-0a1b2c3d.js'),
    setup: (root) => mkdirSync(join(root, 'dist', 'assets', 'fonts')),
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /JS 5\.0 KiB /);
});
