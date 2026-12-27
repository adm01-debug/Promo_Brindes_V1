import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const USAGE = [
  'Uso: SMOKE_BASE_URL=https://<deployment> node scripts/smoke-deployment.mjs',
  '',
  'Valida um deployment publicado: páginas HTML 200 com nosniff, X-Frame-Options e CSP',
  '(inclui montar kit, orçamento e a primeira ficha de produto do sitemap); sitemap XML;',
  'Web Analytics 200; rota desconhecida 404; crons sem credencial 401.',
  'Respostas 5xx, timeouts e falhas de rede são repetidas até 6 vezes por rota.',
  'Sai com 0 quando tudo passa e com 1 na primeira divergência. Não recebe argumentos.',
].join('\n');

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function describeFailure(error, timeoutMs) {
  // O único sinal de aborto em uso é o AbortSignal.timeout de cada tentativa.
  if (error?.name === 'TimeoutError' || error?.name === 'AbortError') return `sem resposta completa em ${timeoutMs} ms`;
  const cause = error?.cause?.code || error?.cause?.message;
  const message = error instanceof Error ? error.message : String(error);
  return cause ? `${message} (${cause})` : message;
}

/** Valor de uma diretiva da CSP (`null` se ela nao existe). */
export function cspDirective(csp, name) {
  const match = new RegExp(`(?:^|;)\\s*${name}\\s+([^;]*)`).exec(csp ?? '');
  return match ? match[1].trim() : null;
}

export async function runSmoke(baseUrl, options = {}) {
  const { attempts = 6, timeoutMs = 10_000, retryDelayMs = 2_000, log = () => {} } = options;
  const base = typeof baseUrl === 'string' ? baseUrl.trim() : '';
  if (!base) throw new Error('SMOKE_BASE_URL ausente.');

  let parsed;
  try {
    parsed = new URL(base);
  } catch {
    throw new Error('SMOKE_BASE_URL inválida: informe a URL completa do deployment, começando por https://.');
  }
  // file:, ftp: e afins têm origin "null": sem esta recusa o smoke gastaria
  // todas as tentativas de todas as rotas contra um alvo impossível.
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error(`SMOKE_BASE_URL deve usar https (ou http em teste local); recebido "${parsed.protocol}".`);
  }
  const origin = parsed.origin;

  // O corpo é lido (ou descartado) dentro da tentativa: assim um corpo que
  // trava conta como falha transitória, com o caminho na mensagem, e nenhuma
  // conexão pendente segura o processo depois do veredito.
  // Z-021: o smoke agora lê o HTML de três rotas. Corpo sem fim (servidor que
  // streama para sempre) não pode segurar o veredito: a leitura tem teto de
  // bytes e de tempo e devolve o que chegou.
  async function readLimited(response, maxBytes = 262_144, budgetMs = 1_500) {
    const reader = response.body?.getReader();
    if (!reader) return '';
    const decoder = new TextDecoder();
    const parts = [];
    let bytes = 0;
    const deadline = Date.now() + budgetMs;
    try {
      while (bytes < maxBytes && Date.now() < deadline) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.length;
        parts.push(decoder.decode(value, { stream: true }));
      }
    } finally {
      await reader.cancel().catch(() => {});
    }
    return parts.join('') + decoder.decode();
  }

  async function fetchWithRetry(path, { readBody = false } = {}) {
    let lastError;
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      try {
        const response = await fetch(`${origin}${path}`, { redirect: 'follow', signal: AbortSignal.timeout(timeoutMs) });
        if (response.status < 500) {
          const body = readBody ? await readLimited(response) : '';
          if (!readBody) await response.body?.cancel().catch(() => {});
          if (response.redirected && new URL(response.url).origin !== origin) {
            log(`Aviso: ${path} foi respondido por ${new URL(response.url).origin} após redirecionamento.`);
          }
          return { status: response.status, headers: response.headers, body };
        }
        // Só o /api/health carrega o diagnóstico no corpo (backend_not_configured,
        // backend_misconfigured, unsafe_database_target). As demais rotas devolvem
        // HTML de página inteira em 503 — ler isso e cortar em 200 caracteres
        // despejava "<!doctype html>..." no log sem dizer nada. Nelas o código
        // basta; o /api/health roda antes e já traz o motivo, se for o caso.
        // Corpo só entra na mensagem quando é diagnóstico em JSON (/api/health).
        // Página HTML em 503 continua nomeada só pelo status.
        const isJson = (response.headers.get('content-type') || '').includes('json');
        const detail = readBody && isJson ? await readLimited(response).catch(() => '') : '';
        if (!readBody) await response.body?.cancel().catch(() => {});
        lastError = new Error(`${path}: HTTP ${response.status}${detail ? ` ${detail.slice(0, 200).trim()}` : ''}`);
      } catch (error) {
        lastError = new Error(`${path}: ${describeFailure(error, timeoutMs)}`, { cause: error });
      }
      if (attempt < attempts) {
        log(`${lastError.message} — tentativa ${attempt}/${attempts}, repetindo.`);
        await new Promise((resolve) => setTimeout(resolve, attempt * retryDelayMs));
      }
    }
    throw new Error(`${lastError?.message || `${path}: sem resposta`} (após ${attempts} tentativas)`, { cause: lastError?.cause });
  }

  // PF-75: sem isto, um deployment apontando para o banco errado só aparece quando
  // o primeiro cliente tenta enviar um orçamento. O endpoint devolve apenas o
  // código do problema, então este smoke pode falhar cedo sem vazar credencial.
  // Roda antes das páginas: é a checagem mais barata do smoke e a única cujo erro
  // traz o motivo em código, então uma configuração inválida aparece na primeira
  // linha do log, sem gastar as tentativas das rotas HTML.
  const health = await fetchWithRetry('/api/health', { readBody: true });
  assert(health.status === 200, `/api/health: esperado 200, recebido ${health.status} ${health.body ?? ''}`.trim());
  let healthPayload;
  try {
    healthPayload = JSON.parse(health.body);
  } catch {
    throw new Error(`/api/health: corpo não é JSON: ${String(health.body).slice(0, 120)}`);
  }
  assert(healthPayload?.ok === true, `/api/health: esperado {"ok":true}, recebido ${String(health.body).slice(0, 160)}`);

  async function assertHtmlPage(path, { serverContent = false } = {}) {
    // Z-026: a rota marcada é lida uma vez só; o corpo alimenta também a
    // checagem de conteúdo sem JavaScript.
    const response = await fetchWithRetry(path, serverContent ? { readBody: true } : undefined);
    assert(response.status === 200, `${path}: esperado 200, recebido ${response.status}`);
    assert(response.headers.get('x-content-type-options') === 'nosniff', `${path}: header nosniff ausente`);
    assert(response.headers.get('x-frame-options') === 'DENY', `${path}: X-Frame-Options divergente`);
    const csp = response.headers.get('content-security-policy') ?? '';
    assert(csp.includes("default-src 'self'"), `${path}: CSP ausente ou divergente`);
    // Z-011: video do feed sai pelo proxy de midia; sem `media-src` proprio o
    // `<video>` cai no `default-src 'self'` e o navegador bloqueia o arquivo.
    const mediaSrc = cspDirective(csp, 'media-src');
    assert(mediaSrc?.includes("'self'") && !mediaSrc.includes('*'), `${path}: CSP sem media-src proprio`);
    // Nada de `unsafe-*` ou curinga em `script-src`: e o que impede XSS virar execucao.
    const scriptSrc = cspDirective(csp, 'script-src') ?? '';
    assert(scriptSrc.trim() !== '' && !/unsafe-inline|unsafe-eval|\*/.test(scriptSrc), `${path}: CSP com script-src inseguro`);
    if (serverContent) assertServerContent(path, response.body);
  }

  // Z-026: o mesmo HTML que o robô sem JavaScript recebe precisa trazer o texto
  // da rota. Antes de Z-021 a ficha só existia depois de executar o app, então
  // um rastreador sem renderização (e uma IA) lia a página vazia.
  function assertServerContent(path, body) {
    assert(typeof body === 'string', `${path}: corpo HTML não lido`);
    assert(/<section id="server-content"/.test(body), `${path}: sem bloco de conteúdo do servidor`);
    const block = body.match(/<section id="server-content"[\s\S]*?<\/section>/)?.[0] ?? '';
    assert(/<h1>[^<]+<\/h1>/.test(block), `${path}: bloco servido sem título`);
    assert(!/<noscript>/.test(body), `${path}: página ainda depende de <noscript>`);
  }

  // E-178: montar kit e orçamento são rotas de conversão servidas por função.
  const htmlRoutes = ['/', '/catalogo', '/catalogos', '/datas-comemorativas', '/tendencias', '/montar-kit', '/orcamento', '/ideias/onboarding'];
  const routesWithServerContent = new Set(['/', '/ideias/onboarding']);
  for (const path of htmlRoutes) await assertHtmlPage(path, { serverContent: routesWithServerContent.has(path) });

  const sitemap = await fetchWithRetry('/sitemap.xml', { readBody: true });
  assert(sitemap.status === 200, `/sitemap.xml: esperado 200, recebido ${sitemap.status}`);
  assert(sitemap.headers.get('x-content-type-options') === 'nosniff', '/sitemap.xml: header nosniff ausente');
  assert(sitemap.body.trimStart().startsWith('<?xml'), '/sitemap.xml: não inicia com declaração XML');
  assert(sitemap.body.includes('<urlset'), '/sitemap.xml: elemento <urlset> ausente');

  // E-178: a ficha é a única rota HTML que depende do catálogo externo e do
  // shell empacotado. O identificador vem do próprio sitemap (catálogo vivo),
  // não de um código fixo que sairia de linha; só o caminho é usado, porque o
  // sitemap aponta para o domínio público mesmo quando o alvo é um candidato.
  const productLoc = sitemap.body.match(/<loc>([^<]*\/produto\/[^<]+)<\/loc>/)?.[1];
  assert(productLoc, '/sitemap.xml: nenhuma ficha de produto listada');
  let productPath;
  try {
    productPath = new URL(productLoc.trim()).pathname;
  } catch {
    throw new Error(`/sitemap.xml: endereço de ficha inválido: ${productLoc.slice(0, 160)}`);
  }
  await assertHtmlPage(productPath, { serverContent: true });

  // /quiz só existe com `VITE_QUIZ_V2` ligada (shared/flagRoutes.ts). O sitemap do próprio deploy diz
  // se ela está publicada: listada precisa responder como página; fora dele, como não encontrada.
  if (/<loc>[^<]*\/quiz<\/loc>/.test(sitemap.body)) await assertHtmlPage('/quiz');
  else {
    const quiz = await fetchWithRetry('/quiz');
    assert(quiz.status === 404, `/quiz: fora do sitemap deveria responder 404, recebeu ${quiz.status}`);
  }

  // Z-024/Z-023: robôs e resumo para IA saem da função, com a origem oficial.
  const robots = await fetchWithRetry('/robots.txt', { readBody: true });
  assert(robots.status === 200, `/robots.txt: esperado 200, recebido ${robots.status}`);
  assert(/Sitemap: https?:\/\/[^\s]+\/sitemap\.xml/.test(robots.body), '/robots.txt: linha de sitemap ausente');
  assert(robots.body.includes('/llms.txt'), '/robots.txt: não cita o resumo para agentes');
  const llms = await fetchWithRetry('/llms.txt', { readBody: true });
  assert(llms.status === 200 && llms.body.includes('Promo Brindes'), '/llms.txt: resumo ausente');
  const llmsFull = await fetchWithRetry('/llms-full.txt', { readBody: true });
  assert(llmsFull.status === 200 && llmsFull.body.includes('## Curadorias por ocasião'), '/llms-full.txt: conteúdo completo ausente');

  const missing = await fetchWithRetry('/rota-inexistente-smoke-20260923');
  assert(missing.status === 404, `rota inexistente: esperado 404, recebido ${missing.status}`);

  // O App monta @vercel/analytics em toda publicação. Validar o artefato evita
  // considerar o componente React uma ativação comprovada do coletor.
  const analytics = await fetchWithRetry('/_vercel/insights/script.js');
  assert(analytics.status === 200, `Web Analytics: esperado 200, recebido ${analytics.status}`);
  assert((analytics.headers.get('content-type') || '').includes('javascript'), 'Web Analytics: script JavaScript ausente');

  for (const path of ['/api/retention', '/api/notifications']) {
    const response = await fetchWithRetry(path);
    assert(response.status === 401, `${path}: chamada sem segredo deveria retornar 401, recebeu ${response.status}`);
  }

  return `Smoke aprovado em ${origin}: páginas HTML (CSP+X-Frame em todas as rotas, ficha ${productPath} 200), conteúdo sem JavaScript em /, /ideias/onboarding e ficha, sitemap XML, robots e resumo para agentes, Analytics 200, rota desconhecida 404, crons sem credencial 401, configuração do banco saudável.`;
}

function isDirectExecution() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isDirectExecution()) {
  const args = process.argv.slice(2);
  if (args.length === 1 && (args[0] === '--help' || args[0] === '-h')) {
    console.log(USAGE);
  } else if (args.length > 0) {
    console.error(`Argumento não reconhecido: ${args.join(' ')}\n${USAGE}`);
    process.exitCode = 1;
  } else {
    try {
      console.log(await runSmoke(process.env.SMOKE_BASE_URL, { log: (message) => console.error(message) }));
    } catch (error) {
      console.error(`Smoke reprovado: ${error instanceof Error ? error.message : error}`);
      process.exitCode = 1;
    }
  }
}
