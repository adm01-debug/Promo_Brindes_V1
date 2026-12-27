import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { cspDirective, runSmoke } from '../scripts/smoke-deployment.mjs';

// Todo cenário roda contra um servidor HTTP local efêmero; nenhum teste toca
// um deployment real. As opções abaixo só encurtam as esperas entre tentativas.
const fast = { attempts: 3, timeoutMs: 5_000, retryDelayMs: 1 };
const impatient = { ...fast, timeoutMs: 400 };
const security = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'content-security-policy': "default-src 'self'; base-uri 'self'; object-src 'none'; script-src 'self'; media-src 'self' https://midia.exemplo.test",
};
// Z-021: o HTML servido traz o bloco de conteúdo do servidor dentro do #root.
const serverContent = '<section id="server-content"><h1>Brindes corporativos personalizados</h1><p>Catálogo com curadoria.</p><p><a href="/catalogo">Explorar o catálogo</a></p></section>';
const shell = `<!doctype html><html><head><script type="module" src="/assets/index-0a1b2c3d.js"></script></head><body><div id="root">${serverContent}</div></body></html>`;
const robotsTxt = 'User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://promo-brindes-v1.vercel.app/sitemap.xml\n\nResumo para agentes: https://promo-brindes-v1.vercel.app/llms.txt\n';
const llmsTxt = '# Promo Brindes\n\n> Brindes corporativos com curadoria.\n';
const llmsFullTxt = '# Promo Brindes\n\n## Curadorias por ocasião\n\n- Onboarding\n';
// O sitemap real aponta para o domínio público mesmo num candidato: o smoke usa só o caminho.
const productPath = '/produto/squeeze-azul';
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?><urlset><url><loc>https://promo-brindes-v1.vercel.app/catalogo</loc></url><url><loc>https://promo-brindes-v1.vercel.app/quiz</loc></url><url><loc>https://promo-brindes-v1.vercel.app${productPath}</loc></url></urlset>`;
// Com `VITE_QUIZ_V2` desligada o sitemap do deploy não lista /quiz.
const sitemapWithoutQuiz = sitemapXml.replace('<url><loc>https://promo-brindes-v1.vercel.app/quiz</loc></url>', '');
const approved = (origin) => `Smoke aprovado em ${origin}: páginas HTML (CSP+X-Frame em todas as rotas, ficha ${productPath} 200), conteúdo sem JavaScript em /, /ideias/onboarding e ficha, sitemap XML, robots e resumo para agentes, Analytics 200, rota desconhecida 404, crons sem credencial 401, configuração do banco saudável.`;

const reply = (status, headers = security, body = '') => (request, response) => {
  response.writeHead(status, headers);
  response.end(body);
};

function healthyRoutes() {
  const page = reply(200, { ...security, 'content-type': 'text/html; charset=utf-8' }, shell);
  const cron = reply(401, { ...security, 'content-type': 'application/json' }, '{"error":"unauthorized"}');
  return {
    '/': page,
    '/catalogo': page,
    '/catalogos': page,
    '/datas-comemorativas': page,
    '/tendencias': page,
    '/quiz': page,
    '/montar-kit': page,
    '/orcamento': page,
    '/ideias/onboarding': page,
    [productPath]: page,
    '/robots.txt': reply(200, { ...security, 'content-type': 'text/plain; charset=utf-8' }, robotsTxt),
    '/llms.txt': reply(200, { ...security, 'content-type': 'text/plain; charset=utf-8' }, llmsTxt),
    '/llms-full.txt': reply(200, { ...security, 'content-type': 'text/plain; charset=utf-8' }, llmsFullTxt),
    '/sitemap.xml': reply(200, { ...security, 'content-type': 'application/xml' }, sitemapXml),
    '/_vercel/insights/script.js': reply(200, { 'content-type': 'application/javascript; charset=utf-8' }, '/* analytics */'),
    '/api/retention': cron,
    '/api/notifications': cron,
    '/api/health': reply(200, { ...security, 'content-type': 'application/json' }, '{"ok":true}'),
  };
}

const notFound = reply(404, { ...security, 'content-type': 'text/html; charset=utf-8' }, shell);

async function deployment(overrides = {}) {
  // Map em vez de objeto: o caminho vem do request e não pode escolher propriedade.
  const routes = new Map(Object.entries({ ...healthyRoutes(), ...overrides }));
  const counts = new Map();
  const server = http.createServer((request, response) => {
    const path = request.url.split('?')[0];
    const count = (counts.get(path) ?? 0) + 1;
    counts.set(path, count);
    // A chave usada na consulta vem da lista de rotas do próprio teste, nunca do request.
    const known = [...routes.keys()].find((key) => key === path);
    const handler = known === undefined ? notFound : routes.get(known);
    handler(request, response, count);
  });
  await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));
  return {
    origin: `http://127.0.0.1:${server.address().port}`,
    get hits() { return Object.fromEntries(counts); },
    async close() {
      server.closeAllConnections();
      await new Promise((resolveClose) => server.close(resolveClose));
    },
  };
}

async function smoke(overrides, options = fast) {
  const target = await deployment(overrides);
  const logs = [];
  try {
    const result = await runSmoke(target.origin, { ...options, log: (message) => logs.push(message) });
    return { ok: true, result, logs, hits: target.hits, origin: target.origin };
  } catch (error) {
    return { ok: false, message: error.message, logs, hits: target.hits, origin: target.origin };
  } finally {
    await target.close();
  }
}

function cli(env, args = [], entry = 'scripts/smoke-deployment.mjs') {
  return new Promise((resolveRun, rejectRun) => {
    // spawn assíncrono: spawnSync travaria o servidor local deste mesmo processo.
    const child = spawn(process.execPath, [entry, ...args], { env: { PATH: process.env.PATH, ...env } });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('error', rejectRun);
    child.on('close', (status) => resolveRun({ status, stdout, stderr }));
  });
}

test('aprova um deployment saudável consultando cada rota uma única vez', async () => {
  const outcome = await smoke();
  assert.equal(outcome.ok, true, outcome.message);
  assert.equal(outcome.result, approved(outcome.origin));
  assert.deepEqual(outcome.logs, []);
  assert.deepEqual(outcome.hits, {
    '/': 1,
    '/catalogo': 1,
    '/catalogos': 1,
    '/datas-comemorativas': 1,
    '/tendencias': 1,
    '/quiz': 1,
    '/montar-kit': 1,
    '/orcamento': 1,
    '/ideias/onboarding': 1,
    '/sitemap.xml': 1,
    '/robots.txt': 1,
    '/llms.txt': 1,
    '/llms-full.txt': 1,
    [productPath]: 1,
    '/rota-inexistente-smoke-20260923': 1,
    '/_vercel/insights/script.js': 1,
    '/api/retention': 1,
    '/api/notifications': 1,
    '/api/health': 1,
  });
});

test('com o quiz fora do sitemap, /quiz precisa responder como não encontrada', async () => {
  const sitemap = reply(200, { ...security, 'content-type': 'application/xml' }, sitemapWithoutQuiz);
  const off = await smoke({ '/sitemap.xml': sitemap, '/quiz': notFound });
  assert.equal(off.ok, true, off.message);
  assert.equal(off.hits['/quiz'], 1);

  const stillServed = await smoke({ '/sitemap.xml': sitemap });
  assert.equal(stillServed.ok, false);
  assert.match(stillServed.message, /\/quiz: fora do sitemap deveria responder 404, recebeu 200/);
});

test('com o quiz no sitemap, /quiz não pode responder 404', async () => {
  const outcome = await smoke({ '/quiz': notFound });
  assert.equal(outcome.ok, false);
  assert.match(outcome.message, /\/quiz: esperado 200, recebido 404/);
});

test('reprova status inesperado sem repetir a rota', async () => {
  for (const [overrides, expected, path] of [
    [{ '/': reply(404) }, '/: esperado 200, recebido 404', '/'],
    [{ '/catalogo': reply(401) }, '/catalogo: esperado 200, recebido 401', '/catalogo'],
    [{ '/catalogos': reply(429) }, '/catalogos: esperado 200, recebido 429', '/catalogos'],
    [{ '/sitemap.xml': reply(404) }, '/sitemap.xml: esperado 200, recebido 404', '/sitemap.xml'],
    [{ '/montar-kit': reply(404) }, '/montar-kit: esperado 200, recebido 404', '/montar-kit'],
    [{ '/orcamento': reply(404) }, '/orcamento: esperado 200, recebido 404', '/orcamento'],
    [{ [productPath]: reply(404, security, shell) }, `${productPath}: esperado 200, recebido 404`, productPath],
    [{ '/rota-inexistente-smoke-20260923': reply(200, security, shell) }, 'rota inexistente: esperado 404, recebido 200', '/rota-inexistente-smoke-20260923'],
    [{ '/_vercel/insights/script.js': reply(404) }, 'Web Analytics: esperado 200, recebido 404', '/_vercel/insights/script.js'],
    [{ '/api/retention': reply(200) }, '/api/retention: chamada sem segredo deveria retornar 401, recebeu 200', '/api/retention'],
    [{ '/api/notifications': reply(403) }, '/api/notifications: chamada sem segredo deveria retornar 401, recebeu 403', '/api/notifications'],
    [{ '/api/health': reply(200, { ...security, 'content-type': 'application/json' }, '{"ok":false,"code":"unsafe_database_target"}') }, '/api/health: esperado {"ok":true}, recebido {"ok":false,"code":"unsafe_database_target"}', '/api/health'],
    [{ '/api/health': reply(200, { ...security, 'content-type': 'text/html' }, '<html>') }, '/api/health: corpo não é JSON: <html>', '/api/health'],
  ]) {
    const outcome = await smoke(overrides);
    assert.equal(outcome.ok, false, expected);
    assert.equal(outcome.message, expected);
    assert.equal(outcome.hits[path], 1);
  }
});

test('o 503 do health entra na mensagem com o código do problema', async () => {
  const outcome = await smoke({
    '/api/health': reply(503, { ...security, 'content-type': 'application/json' }, '{"ok":false,"code":"unsafe_database_target"}'),
  });
  assert.equal(outcome.ok, false);
  assert.equal(outcome.message, '/api/health: HTTP 503 {"ok":false,"code":"unsafe_database_target"} (após 3 tentativas)');
  assert.equal(outcome.hits['/api/health'], 3);
});

test('o 5xx de uma página HTML nao despeja o corpo no log', async () => {
  // /api/site-page devolve a página inteira em 503: ler esse corpo e cortar em
  // 200 caracteres enchia o log de "<!doctype html>" sem dizer qual falha era.
  const html503 = reply(503, { ...security, 'content-type': 'text/html; charset=utf-8' }, `<!doctype html>${'x'.repeat(500)}`);
  const outcome = await smoke({ '/': html503 });
  assert.equal(outcome.ok, false);
  assert.equal(outcome.message, '/: HTTP 503 (após 3 tentativas)');
  assert.ok(!outcome.message.includes('doctype'), 'o corpo HTML nao deve entrar na mensagem');
});

test('o 503 do /api/health continua trazendo o codigo do problema', async () => {
  const outcome = await smoke({
    '/api/health': reply(503, { ...security, 'content-type': 'application/json' }, '{"ok":false,"code":"backend_not_configured"}'),
  });
  assert.equal(outcome.message, '/api/health: HTTP 503 {"ok":false,"code":"backend_not_configured"} (após 3 tentativas)');
});

test('o health roda antes das paginas e nomeia o motivo sem tentar as rotas HTML', async () => {
  // O health é a primeira checagem: quando a configuração está inválida o smoke
  // para ali, com o código do problema, em vez de gastar as tentativas das páginas.
  const outcome = await smoke({
    '/': reply(503),
    '/api/health': reply(503, { ...security, 'content-type': 'application/json' }, '{"ok":false,"code":"unsafe_database_target"}'),
  });
  assert.equal(outcome.ok, false);
  assert.equal(outcome.message, '/api/health: HTTP 503 {"ok":false,"code":"unsafe_database_target"} (após 3 tentativas)');
  assert.equal(outcome.hits['/api/health'], 3);
  assert.equal(outcome.hits['/'], undefined, 'nenhuma pagina deveria ter sido buscada');
});

test('reprova header de segurança ausente ou divergente em qualquer rota HTML', async () => {
  const without = (name) => Object.fromEntries(Object.entries(security).filter(([key]) => key !== name));
  for (const [overrides, expected] of [
    [{ '/': reply(200, without('x-content-type-options'), shell) }, '/: header nosniff ausente'],
    [{ '/catalogo': reply(200, { ...security, 'x-frame-options': 'SAMEORIGIN' }, shell) }, '/catalogo: X-Frame-Options divergente'],
    [{ '/catalogos': reply(200, without('x-frame-options'), shell) }, '/catalogos: X-Frame-Options divergente'],
    [{ '/datas-comemorativas': reply(200, without('content-security-policy'), shell) }, '/datas-comemorativas: CSP ausente ou divergente'],
    [{ [productPath]: reply(200, without('content-security-policy'), shell) }, `${productPath}: CSP ausente ou divergente`],
    [{ '/': reply(200, { ...security, 'content-security-policy': 'default-src *' }, shell) }, '/: CSP ausente ou divergente'],
    [
      { '/': reply(200, { ...without('content-security-policy'), 'content-security-policy-report-only': "default-src 'self'" }, shell) },
      '/: CSP ausente ou divergente',
    ],
    [
      { '/': reply(200, { ...security, 'content-security-policy': "default-src 'self'; script-src 'self'" }, shell) },
      '/: CSP sem media-src proprio',
    ],
    [
      { '/catalogo': reply(200, { ...security, 'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-eval'; media-src 'self'" }, shell) },
      '/catalogo: CSP com script-src inseguro',
    ],
    [
      { '/orcamento': reply(200, { ...security, 'content-security-policy': "default-src 'self'; script-src *; media-src 'self'" }, shell) },
      '/orcamento: CSP com script-src inseguro',
    ],
    [
      { '/montar-kit': reply(200, { ...security, 'content-security-policy': "default-src 'self'; script-src 'self'; media-src *" }, shell) },
      '/montar-kit: CSP sem media-src proprio',
    ],
    [{ '/sitemap.xml': reply(200, {}, '<?xml version="1.0"?><urlset></urlset>') }, '/sitemap.xml: header nosniff ausente'],
  ]) {
    const outcome = await smoke(overrides);
    assert.equal(outcome.ok, false, expected);
    assert.equal(outcome.message, expected);
  }
});

test('reprova corpo errado no sitemap e content-type errado no Analytics', async () => {
  for (const [overrides, expected] of [
    [{ '/sitemap.xml': reply(200, security, shell) }, '/sitemap.xml: não inicia com declaração XML'],
    [{ '/sitemap.xml': reply(200, security, '') }, '/sitemap.xml: não inicia com declaração XML'],
    [{ '/sitemap.xml': reply(200, security, '<?xml version="1.0"?><sitemapindex></sitemapindex>') }, '/sitemap.xml: elemento <urlset> ausente'],
    [{ '/sitemap.xml': reply(200, security, '<?xml version="1.0"?><urlset><url><loc>https://x.test/catalogo</loc></url></urlset>') }, '/sitemap.xml: nenhuma ficha de produto listada'],
    [{ '/sitemap.xml': reply(200, security, '<?xml version="1.0"?><urlset><url><loc>sem-esquema/produto/x</loc></url></urlset>') }, '/sitemap.xml: endereço de ficha inválido: sem-esquema/produto/x'],
    [{ '/_vercel/insights/script.js': reply(200, { 'content-type': 'text/html' }, shell) }, 'Web Analytics: script JavaScript ausente'],
    [{ '/_vercel/insights/script.js': reply(200, {}, '1') }, 'Web Analytics: script JavaScript ausente'],
  ]) {
    const outcome = await smoke(overrides);
    assert.equal(outcome.ok, false, expected);
    assert.equal(outcome.message, expected);
  }
});

test('repete 5xx e aprova quando o deployment se recupera', async () => {
  const flaky = (request, response, hit) => (hit < 3 ? reply(503)(request, response) : healthyRoutes()['/'](request, response));
  const outcome = await smoke({ '/': flaky });
  assert.equal(outcome.ok, true, outcome.message);
  assert.equal(outcome.hits['/'], 3);
  assert.deepEqual(outcome.logs, ['/: HTTP 503 — tentativa 1/3, repetindo.', '/: HTTP 503 — tentativa 2/3, repetindo.']);
});

test('5xx persistente reprova com caminho, status e número de tentativas', async () => {
  for (const [path, label] of [['/', '/'], ['/sitemap.xml', '/sitemap.xml'], ['/api/notifications', '/api/notifications']]) {
    const outcome = await smoke({ [path]: reply(500) });
    assert.equal(outcome.ok, false);
    assert.equal(outcome.message, `${label}: HTTP 500 (após 3 tentativas)`);
    assert.equal(outcome.hits[path], 3);
  }
});

test('rota que nunca responde reprova por timeout com o caminho na mensagem', async () => {
  const outcome = await smoke({ '/catalogo': () => {} }, impatient);
  assert.equal(outcome.ok, false);
  assert.equal(outcome.message, '/catalogo: sem resposta completa em 400 ms (após 3 tentativas)');
  assert.equal(outcome.hits['/catalogo'], 3);
});

test('corpo do sitemap que trava é repetido e reprova com o caminho na mensagem', async () => {
  const stalled = (request, response) => {
    response.writeHead(200, security);
    response.write('<?xml version="1.0"?>');
  };
  const outcome = await smoke({ '/sitemap.xml': stalled }, impatient);
  assert.equal(outcome.ok, false);
  assert.equal(outcome.message, '/sitemap.xml: sem resposta completa em 400 ms (após 3 tentativas)');
  assert.equal(outcome.hits['/sitemap.xml'], 3);

  const recovers = (request, response, hit) => (hit === 1 ? stalled(request, response) : healthyRoutes()['/sitemap.xml'](request, response));
  const recovered = await smoke({ '/sitemap.xml': recovers }, { ...fast, timeoutMs: 1_000 });
  assert.equal(recovered.ok, true, recovered.message);
  assert.equal(recovered.hits['/sitemap.xml'], 2);
  assert.deepEqual(recovered.logs, ['/sitemap.xml: sem resposta completa em 1000 ms — tentativa 1/3, repetindo.']);
});

test('conexão derrubada e porta fechada reprovam com o caminho e a causa de rede', async () => {
  const dropped = await smoke({ '/': (request) => request.socket.destroy() });
  assert.equal(dropped.ok, false);
  assert.match(dropped.message, /^\/: .+ \(após 3 tentativas\)$/);
  assert.equal(dropped.hits['/'], 3);

  const closed = await deployment();
  await closed.close();
  // O health é a primeira rota do smoke: numa porta fechada é ele que nomeia a falha.
  await assert.rejects(runSmoke(closed.origin, fast), /^Error: \/api\/health: fetch failed.* \(após 3 tentativas\)$/);
});

test('segue redirecionamento e registra aviso quando outra origem responde', async () => {
  const sameOrigin = await smoke({ '/catalogos': reply(308, { location: '/catalogo' }) });
  assert.equal(sameOrigin.ok, true, sameOrigin.message);
  assert.deepEqual(sameOrigin.logs, []);

  const other = await deployment();
  try {
    const crossOrigin = await smoke({ '/catalogo': reply(302, { location: `${other.origin}/catalogo` }) });
    assert.equal(crossOrigin.ok, true, crossOrigin.message);
    assert.deepEqual(crossOrigin.logs, [`Aviso: /catalogo foi respondido por ${other.origin} após redirecionamento.`]);
  } finally {
    await other.close();
  }

  const loop = await smoke({ '/': reply(302, { location: '/' }) });
  assert.equal(loop.ok, false);
  assert.match(loop.message, /^\/: fetch failed.* \(após 3 tentativas\)$/);
});

test('corpo HTML interminável não segura o veredito', async () => {
  const endless = (request, response) => {
    response.writeHead(200, { ...security, 'content-type': 'text/html' });
    const timer = setInterval(() => response.write('x'.repeat(1024)), 5);
    response.on('close', () => clearInterval(timer));
  };
  const started = Date.now();
  const outcome = await smoke({ '/': endless, '/catalogo': endless }, { ...fast, timeoutMs: 5_000 });
  // Z-026: a home agora é lida, mas com teto de bytes e de tempo: o corpo sem
  // fim não pode segurar o veredito nem virar uma leitura infinita.
  assert.equal(outcome.ok, false);
  assert.match(outcome.message, /^\/: sem bloco de conteúdo do servidor$/);
  assert.ok(Date.now() - started < 4_000, 'o smoke esperou o corpo que não precisava ler');
});

test('recusa base ausente, malformada ou com esquema sem rede antes de qualquer requisição', async () => {
  for (const value of [undefined, null, '', '   ', 42]) {
    await assert.rejects(runSmoke(value, fast), /^Error: SMOKE_BASE_URL ausente\.$/);
  }
  await assert.rejects(runSmoke('promo-brindes-v1.vercel.app', fast), /^Error: SMOKE_BASE_URL inválida: informe a URL completa/);
  for (const value of ['file:///etc/passwd', 'ftp://promo-brindes-v1.vercel.app', 'javascript:alert(1)']) {
    await assert.rejects(runSmoke(value, fast), /^Error: SMOKE_BASE_URL deve usar https/);
  }
});

test('usa somente a origem da base, ignorando espaços, caminho, query e credenciais', async () => {
  const target = await deployment();
  try {
    const decorated = `  ${target.origin.replace('http://', 'http://usuario:senha@')}/preview/x?y=1#z\n`;
    assert.equal(await runSmoke(decorated, fast), approved(target.origin));
    assert.equal(target.hits['/preview/x'], undefined);
  } finally {
    await target.close();
  }
});

test('CLI imprime só a linha de aprovação em stdout e sai com 0', async () => {
  const target = await deployment();
  try {
    const result = await cli({ SMOKE_BASE_URL: target.origin });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, `${approved(target.origin)}\n`);
    assert.equal(result.stderr, '');
  } finally {
    await target.close();
  }
});

test('CLI reprova com exit 1, stdout vazio e uma linha sem stack trace', async () => {
  const target = await deployment({ '/': reply(404) });
  try {
    const result = await cli({ SMOKE_BASE_URL: target.origin });
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, 'Smoke reprovado: /: esperado 200, recebido 404\n');
  } finally {
    await target.close();
  }

  for (const [env, expected] of [
    [{}, 'Smoke reprovado: SMOKE_BASE_URL ausente.\n'],
    [{ SMOKE_BASE_URL: '  ' }, 'Smoke reprovado: SMOKE_BASE_URL ausente.\n'],
    [{ SMOKE_BASE_URL: 'promo-brindes-v1.vercel.app' }, 'Smoke reprovado: SMOKE_BASE_URL inválida: informe a URL completa do deployment, começando por https://.\n'],
  ]) {
    const result = await cli(env);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, expected);
  }
});

test('CLI responde a --help sem rede e recusa argumento desconhecido', async () => {
  for (const flag of ['--help', '-h']) {
    const help = await cli({}, [flag]);
    assert.equal(help.status, 0, help.stderr);
    assert.match(help.stdout, /^Uso: SMOKE_BASE_URL=/);
    assert.equal(help.stderr, '');
  }

  const target = await deployment();
  try {
    const unknown = await cli({ SMOKE_BASE_URL: target.origin }, ['https://outro.vercel.app']);
    assert.equal(unknown.status, 1);
    assert.equal(unknown.stdout, '');
    assert.match(unknown.stderr, /^Argumento não reconhecido: https:\/\/outro\.vercel\.app\nUso: /);
    assert.deepEqual(target.hits, {});
  } finally {
    await target.close();
  }
});

test('CLI roda quando o script é chamado por symlink', async () => {
  const workspace = mkdtempSync(join(tmpdir(), 'promo-smoke-'));
  const target = await deployment();
  try {
    const linked = join(workspace, 'smoke.mjs');
    symlinkSync(resolve('scripts/smoke-deployment.mjs'), linked);
    const result = await cli({ SMOKE_BASE_URL: target.origin }, [], linked);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, `${approved(target.origin)}\n`);
  } finally {
    await target.close();
    rmSync(workspace, { recursive: true, force: true });
  }
});

test('cspDirective lê a diretiva certa, ignora prefixo parecido e devolve null quando falta', () => {
  const csp = "default-src 'self'; script-src 'self' https://a.test; media-src 'self' https://midia.test";
  assert.equal(cspDirective(csp, 'script-src'), "'self' https://a.test");
  assert.equal(cspDirective(csp, 'media-src'), "'self' https://midia.test");
  // `img-src` não pode ser encontrada dentro de outra diretiva.
  assert.equal(cspDirective(csp, 'img-src'), null);
  assert.equal(cspDirective(csp, 'frame-ancestors'), null);
  assert.equal(cspDirective('', 'media-src'), null);
});
