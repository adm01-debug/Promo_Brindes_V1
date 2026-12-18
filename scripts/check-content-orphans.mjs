#!/usr/bin/env node
/**
 * Z-284 (Q18): relatorio de conteudo orfao.
 *
 * Conteudo editorial envelhece sozinho: o catalogo tira um SKU de circulacao e a
 * ficha em `content/produtos/<SKU>.json` continua no repo apontando para o nada;
 * a fonte citada num cartao de tendencia sai do ar e a afirmacao fica sem lastro.
 * Nenhum dos dois quebra o site (a camada some em runtime, Z-141), por isso
 * ninguem percebe. Este relatorio e quem percebe.
 *
 * O que confere:
 *   1. SKU com ficha editorial ou na curadoria que nao esta em
 *      `v_site_products_public` (o mesmo criterio que a Z-066 ja usa);
 *   2. link de fonte morto em `content/produtos/*.json` (campo `fontes[].url`)
 *      e em `content/tendencias/*.json`, so com `--links`.
 *
 * O que NAO confere, e por que: "foto trocada (hash diferente de
 * `midia.fotoHash`)", do enunciado da etapa, exige um campo que **nao existe**
 * no esquema (`content/schema/produto.schema.json` nao tem bloco `midia` com
 * hash) e a midia e servida por um Worker externo, fora da rede desta maquina.
 * Inventar o campo aqui seria decidir esquema por conta propria. Fica
 * registrado como o proximo passo da etapa, nao como se estivesse feito.
 *
 * Sem chave do catalogo a conferencia 1 e **pulada com aviso**, nunca dada como
 * aprovada. Sem `--links` a 2 nao roda. O script sai com codigo 0 quando so ha
 * aviso e 1 quando ha orfao de verdade, para servir de gate quando quiserem.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PRODUTOS_DIR = path.join(ROOT, 'content/produtos');
const TENDENCIAS_DIR = path.join(ROOT, 'content/tendencias');
const CURADOS_PATH = path.join(ROOT, 'content/curados.json');
const ALIASES_PATH = path.join(ROOT, 'content/aliases.json');
const PUBLIC_PRODUCT_RESOURCE = 'v_site_products_public';

function lerJson(arquivo) {
  try {
    return JSON.parse(readFileSync(arquivo, 'utf8'));
  } catch {
    return undefined;
  }
}

function listarJson(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((nome) => nome.endsWith('.json')).sort();
}

/** SKUs que tem ficha editorial ou lugar na curadoria. */
export function coletarSkus({ produtosDir = PRODUTOS_DIR, curadosPath = CURADOS_PATH } = {}) {
  const origem = new Map();
  for (const nome of listarJson(produtosDir)) {
    const ficha = lerJson(path.join(produtosDir, nome));
    const sku = typeof ficha?.sku === 'string' ? ficha.sku.trim() : '';
    if (!sku) continue;
    origem.set(sku, [...(origem.get(sku) ?? []), `content/produtos/${nome}`]);
  }
  const curados = lerJson(curadosPath);
  if (Array.isArray(curados?.skus)) {
    for (const valor of curados.skus) {
      const sku = typeof valor === 'string' ? valor.trim() : '';
      if (!sku) continue;
      origem.set(sku, [...(origem.get(sku) ?? []), 'content/curados.json']);
    }
  }
  return origem;
}

/** Toda URL de fonte citada no conteudo, com onde foi citada. */
export function coletarFontes({ produtosDir = PRODUTOS_DIR, tendenciasDir = TENDENCIAS_DIR } = {}) {
  const urls = new Map();
  const anotar = (url, onde) => {
    if (typeof url !== 'string' || !url.startsWith('https://')) return;
    urls.set(url, [...(urls.get(url) ?? []), onde]);
  };
  for (const nome of listarJson(produtosDir)) {
    const ficha = lerJson(path.join(produtosDir, nome));
    for (const fonte of Array.isArray(ficha?.fontes) ? ficha.fontes : []) anotar(fonte?.url, `content/produtos/${nome}`);
    anotar(ficha?.indiceDeUso?.fonteUrl, `content/produtos/${nome}`);
  }
  for (const nome of listarJson(tendenciasDir)) {
    const cartao = lerJson(path.join(tendenciasDir, nome));
    // O schema da tendencia usa `fonte` (objeto unico); `fontes` fica aceito por compatibilidade.
    if (cartao?.fonte && typeof cartao.fonte === 'object') anotar(cartao.fonte.url, `content/tendencias/${nome}`);
    for (const fonte of Array.isArray(cartao?.fontes) ? cartao.fontes : []) anotar(fonte?.url, `content/tendencias/${nome}`);
  }
  return urls;
}

function chaveDoCatalogo(env) {
  return env.CATALOG_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || '';
}

function baseDoCatalogo(env) {
  const url = env.CATALOG_SUPABASE_URL || env.VITE_SUPABASE_URL || '';
  return url.replace(/\/+$/, '');
}

/** Conferencia 1: SKU do conteudo ausente da view publica. */
export async function conferirSkusNaView(origem, { env = process.env, fetchImpl = fetch, aliases = {} } = {}) {
  const orfaos = [];
  const avisos = [];
  if (origem.size === 0) return { orfaos, avisos };
  const chave = chaveDoCatalogo(env);
  const base = baseDoCatalogo(env);
  if (!chave || !base) {
    avisos.push('SKU na view: conferencia pulada, sem CATALOG_SUPABASE_PUBLISHABLE_KEY/VITE_SUPABASE_PUBLISHABLE_KEY e VITE_SUPABASE_URL');
    return { orfaos, avisos };
  }
  const efetivo = new Map([...origem.keys()].map((sku) => [sku, aliases[sku] ?? sku]));
  const lista = [...new Set(efetivo.values())].map((sku) => `"${sku.replaceAll('"', '')}"`).join(',');
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);
    const resposta = await fetchImpl(`${base}/rest/v1/${PUBLIC_PRODUCT_RESOURCE}?select=sku&sku=in.(${lista})`, {
      headers: { apikey: chave, Authorization: `Bearer ${chave}` },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!resposta.ok) {
      avisos.push(`SKU na view: conferencia falhou com HTTP ${resposta.status}`);
      return { orfaos, avisos };
    }
    const linhas = await resposta.json();
    const presentes = new Set((Array.isArray(linhas) ? linhas : []).map((linha) => linha.sku));
    for (const [sku, aliased] of efetivo) {
      if (!presentes.has(aliased)) {
        orfaos.push({ tipo: 'sku-fora-da-view', sku, onde: origem.get(sku) ?? [] });
      }
    }
  } catch (error) {
    avisos.push(`SKU na view: conferencia indisponivel (${error.message})`);
  }
  return { orfaos, avisos };
}

/** Conferencia 2: link de fonte que nao responde. So com --links. */
export async function conferirLinks(urls, { fetchImpl = fetch, timeoutMs = 10_000 } = {}) {
  const orfaos = [];
  const avisos = [];
  for (const [url, onde] of urls) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);
      let resposta = await fetchImpl(url, { method: 'HEAD', redirect: 'follow', signal: controller.signal });
      // Muito site responde 405 ou 403 a HEAD e 200 a GET: nao vale chamar de morto.
      if (resposta.status === 405 || resposta.status === 403 || resposta.status === 501) {
        resposta = await fetchImpl(url, { method: 'GET', redirect: 'follow', signal: controller.signal });
      }
      clearTimeout(timeout);
      if (resposta.status >= 400) orfaos.push({ tipo: 'fonte-morta', url, status: resposta.status, onde });
    } catch (error) {
      // Rede recusada aqui nao prova link morto: vira aviso, nunca orfao.
      avisos.push(`fonte ${url}: nao deu para conferir (${error.message})`);
    }
  }
  return { orfaos, avisos };
}

export function formatarRelatorio({ orfaos, avisos, conferirLinksPedido }) {
  const linhas = [];
  linhas.push('# Conteudo orfao (Z-284)');
  linhas.push('');
  if (orfaos.length === 0) {
    linhas.push('Nenhum conteudo orfao nas conferencias que rodaram.');
  } else {
    for (const item of orfaos) {
      if (item.tipo === 'sku-fora-da-view') {
        linhas.push(`- SKU \`${item.sku}\` nao esta em ${PUBLIC_PRODUCT_RESOURCE} — citado em ${item.onde.join(', ')}`);
      } else {
        linhas.push(`- fonte morta (HTTP ${item.status}) ${item.url} — citada em ${item.onde.join(', ')}`);
      }
    }
  }
  if (!conferirLinksPedido) {
    linhas.push('');
    linhas.push('Link de fonte nao foi conferido: rode com `--links` (precisa de rede).');
  }
  linhas.push('');
  linhas.push('Nao conferido nesta versao: "foto trocada" — o esquema do produto nao tem campo de hash de');
  linhas.push('midia e a midia e servida por Worker externo. Enquanto o campo nao existir, nao da para');
  linhas.push('comparar; a etapa Z-284 registra isso como proximo passo.');
  if (avisos.length) {
    linhas.push('');
    linhas.push('## Avisos (nada foi dado por aprovado)');
    for (const aviso of avisos) linhas.push(`- ${aviso}`);
  }
  return linhas.join('\n');
}

export async function run(argv = process.argv.slice(2), { env = process.env, fetchImpl = fetch } = {}) {
  const conferirLinksPedido = argv.includes('--links');
  const aliases = lerJson(ALIASES_PATH) ?? {};
  const origem = coletarSkus();
  const naView = await conferirSkusNaView(origem, { env, fetchImpl, aliases });
  const links = conferirLinksPedido
    ? await conferirLinks(coletarFontes(), { fetchImpl })
    : { orfaos: [], avisos: [] };
  const orfaos = [...naView.orfaos, ...links.orfaos];
  const avisos = [...naView.avisos, ...links.avisos];
  return { orfaos, avisos, texto: formatarRelatorio({ orfaos, avisos, conferirLinksPedido }) };
}

const executadoDireto = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (executadoDireto) {
  const { orfaos, texto } = await run();
  console.log(texto);
  process.exit(orfaos.length > 0 ? 1 : 0);
}
