#!/usr/bin/env node
// Z-025: titulo e descricao de busca por SKU, gerados offline com o esquema do
// gerador do V4 (`generate-product-seo`) e gravados em
// `content/produtos/<SKU>.json` → campo `seo`, que `api/_lib/publicProductPage.ts`
// e `src/lib/productSeo.ts` ja preferem quando existem.
//
// Nada roda em producao: o texto e montado a partir do que o catalogo publico
// ja diz, passa pelo verificador de persuasao e so entra no arquivo com
// `--gravar`. Revisao humana = diff de `content/produtos/` no PR.
//
// Uso:
//   node scripts/generate-product-seo.mjs                 mostra o plano (nao escreve)
//   node scripts/generate-product-seo.mjs --gravar        grava em content/produtos/
//   node scripts/generate-product-seo.mjs --sku 02505 --gravar
// Sem chave publica do catalogo (`CATALOG_PUBLIC_KEY` ou a mesma do video) o
// script usa o nome que ja estiver na ficha e nao inventa texto.
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import {
  NEGATIVE_RESULT_LABELS,
  TEXT_LIMITS,
} from '../shared/persuasionLimits.ts';
import { resolveCatalogApiKey, resolveCatalogBaseUrl, PUBLIC_PRODUCT_RESOURCE } from '../shared/catalogAccess.ts';

const ROOT = process.cwd();
const PRODUCTS_DIR = process.env.CONTENT_PRODUCTS_DIR
  ? resolve(process.env.CONTENT_PRODUCTS_DIR)
  : join(ROOT, 'content', 'produtos');
// Retrato do catalogo salvo a mao (`--snapshot`) para rodar sem chave e sem
// rede. So nome e resumo curto, os dois campos publicos que o texto usa.
const SNAPSHOT = process.env.SEO_CATALOG_SNAPSHOT
  ? resolve(process.env.SEO_CATALOG_SNAPSHOT)
  : join(ROOT, 'docs', 'conteudo', 'CATALOGO_SEO_SNAPSHOT.json');

// Mesmo teto e mesmo corte de `shared/structuredData.ts` (metaDescription). O
// modulo inteiro nao entra aqui porque puxa `ideaLandingPages.js`, que so
// resolve com o bundler; a regra de corte e de duas linhas e fica igual.
const META_DESCRIPTION_MAX_LENGTH = 160;
const TITULO_MAX = 60;

// Mesmas expressoes de `api/_lib/persuasionGuard.ts` (checkNumbers,
// checkPromises, checkCompanies). Ali o modulo importa caminho `.js` para o
// runtime da Vercel; aqui o script roda direto no Node e so consegue importar
// `shared/persuasionLimits.ts`, entao estas tres ficam repetidas com o mesmo
// conteudo, e `tests/generate-product-seo.node.mjs` compara as duas.
const MONEY = /\bR\$\s?\d|[\d.,]+\s?(?:reais|mil reais)\b/i;
const PROMISSAO = /\b(garant(?:e|imos|ido)|garantia de (?:vendas?|resultado)|vai vender mais|aumenta (?:as )?vendas|a partir de)\b/i;
const EMPRESA = /\b[A-ZÁÉÍÓÚÂÊÔÃÕÇ][\p{Ll}]+(?:\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ][\p{Ll}]+)*\s+(?:S\.?A\.?|Ltda\.?|LTDA|ME|EIRELI)\b/gu;

function metaDescription(texto, maximo = META_DESCRIPTION_MAX_LENGTH) {
  const normalizado = String(texto ?? '').replace(/\s+/g, ' ').trim();
  if (normalizado.length <= maximo) return normalizado;
  const prefixo = normalizado.slice(0, maximo + 1);
  const ultimoEspaco = prefixo.lastIndexOf(' ');
  const corte = ultimoEspaco > 0 ? prefixo.slice(0, ultimoEspaco) : normalizado.slice(0, maximo);
  return corte.replace(/[\s,;:–-]+$/, '');
}

/** Titulo de busca: nome do produto + o diferencial curto do catalogo. */
export function montarTitulo(produto) {
  const nome = String(produto?.name ?? '').trim();
  if (!nome) return '';
  const resumo = String(produto?.shortDescription ?? produto?.description ?? '').trim();
  const complemento = resumo.split(/(?<=[.!?])\s+/)[0].replace(/[.!?]$/, '').trim();
  const bruto = complemento && complemento.length <= 40 ? `${nome} ${complemento.toLowerCase()}` : nome;
  return metaDescription(bruto.replace(/\s+/g, ' '), TITULO_MAX);
}

/** Descricao de busca: o que o brinde faz, sem CTA e sem promessa. */
export function montarDescricao(produto) {
  const nome = String(produto?.name ?? '').trim();
  const resumo = String(produto?.shortDescription ?? produto?.description ?? '').trim().replace(/\s+/g, ' ');
  const base = resumo || (nome ? `${nome} personalizado com a sua marca.` : '');
  return metaDescription(base, META_DESCRIPTION_MAX_LENGTH);
}

/** Guardas de texto: o mesmo verificador que protege a saida da IA (ZD-03, G13). */
export function verificarSeo(seo, produto) {
  const problemas = [];
  const texto = `${seo.titulo}. ${seo.descricao}`;
  for (const limite of TEXT_LIMITS) {
    for (const padrao of limite.patterns) {
      const achado = texto.match(padrao);
      if (achado) problemas.push(`texto proibido (${limite.id}): "${achado[0]}"`);
    }
  }
  for (const padrao of NEGATIVE_RESULT_LABELS) {
    const achado = texto.match(padrao);
    if (achado) problemas.push(`rotulo negativo (${achado[0]})`);
  }
  const dinheiro = texto.match(MONEY);
  if (dinheiro) problemas.push(`numero de dinheiro sem fonte: "${dinheiro[0]}"`);
  const promessa = texto.match(PROMISSAO);
  if (promessa) problemas.push(`promessa de resultado: "${promessa[0]}"`);
  const empresa = texto.match(EMPRESA);
  if (empresa) problemas.push(`nome de empresa: "${empresa[0]}"`);
  if (!produto?.name) problemas.push('produto sem nome no catalogo');
  if (!seo.titulo) problemas.push('titulo vazio');
  else if (seo.titulo.length > TITULO_MAX) problemas.push(`titulo com ${seo.titulo.length} caracteres (maximo ${TITULO_MAX})`);
  if (!seo.descricao) problemas.push('descricao vazia');
  else if (seo.descricao.length > META_DESCRIPTION_MAX_LENGTH) {
    problemas.push(`descricao com ${seo.descricao.length} caracteres (maximo ${META_DESCRIPTION_MAX_LENGTH})`);
  }
  return problemas;
}

function limparTexto(valor, maximo) {
  return String(valor ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, maximo);
}

function catalogoDoSnapshot(skus) {
  if (!existsSync(SNAPSHOT)) return new Map();
  try {
    const bruto = JSON.parse(readFileSync(SNAPSHOT, 'utf8'));
    const alvo = new Set(skus);
    return new Map(
      Object.entries(bruto)
        .filter(([sku]) => alvo.has(sku))
        .map(([sku, linha]) => [sku, { name: linha.name, shortDescription: linha.shortDescription ?? null }]),
    );
  } catch {
    return catalogoDoSnapshot(skus);
  }
}

// `--snapshot`: grava nome e resumo de cada SKU para trabalhar offline depois.
async function gravarSnapshot(skus) {
  const chave = resolveCatalogApiKey(process.env);
  if (!chave) throw new Error('sem chave publica do catalogo (CATALOG_SUPABASE_PUBLISHABLE_KEY)');
  const url = new URL(`${resolveCatalogBaseUrl(process.env.VITE_SUPABASE_URL)}/rest/v1/${PUBLIC_PRODUCT_RESOURCE}`);
  url.searchParams.set('select', 'sku,name,short_description');
  url.searchParams.set('sku', `in.(${skus.map((sku) => `"${sku}"`).join(',')})`);
  const resposta = await fetch(url, { headers: { apikey: chave, Authorization: `Bearer ${chave}` } });
  if (!resposta.ok) throw new Error(`catalogo respondeu ${resposta.status}`);
  const linhas = await resposta.json();
  const retrato = {};
  for (const linha of linhas) {
    // A resposta da rede nunca vira chave de objeto: so entra SKU pedido, com
    // nome e resumo cortados e sem quebra de linha.
    if (typeof linha?.sku !== 'string' || !skus.includes(linha.sku)) continue;
    retrato[linha.sku] = {
      name: limparTexto(linha.name, 120),
      shortDescription: limparTexto(linha.short_description, 400),
    };
  }
  const destino = join(ROOT, 'docs', 'conteudo');
  writeFileSync(join(destino, 'CATALOGO_SEO_SNAPSHOT.json'), `${JSON.stringify(retrato, null, 2)}\n`, 'utf8');
  console.log(`Retrato do catalogo gravado: ${Object.keys(retrato).length} SKU(s) em ${join(destino, 'CATALOGO_SEO_SNAPSHOT.json')}`);
}

async function catalogoPublico(skus) {
  const chave = resolveCatalogApiKey(process.env);
  if (!chave) return catalogoDoSnapshot(skus);
  const url = new URL(`${resolveCatalogBaseUrl(process.env.VITE_SUPABASE_URL)}/rest/v1/${PUBLIC_PRODUCT_RESOURCE}`);
  url.searchParams.set('select', 'sku,name,short_description');
  url.searchParams.set('sku', `in.(${skus.map((sku) => `"${sku}"`).join(',')})`);
  try {
    const resposta = await fetch(url, { headers: { apikey: chave, Authorization: `Bearer ${chave}` } });
    if (!resposta.ok) return catalogoDoSnapshot(skus);
    return new Map((await resposta.json()).map((linha) => [linha.sku, {
      name: linha.name,
      shortDescription: linha.short_description,
    }]));
  } catch {
    return new Map();
  }
}

function argumento(nome) {
  const indice = process.argv.indexOf(`--${nome}`);
  return indice >= 0 ? process.argv[indice + 1] : undefined;
}

async function run() {
  const gravar = process.argv.includes('--gravar');
  const somente = argumento('sku');
  if (!existsSync(PRODUCTS_DIR)) throw new Error(`pasta de conteudo ausente: ${PRODUCTS_DIR}`);
  const arquivos = readdirSync(PRODUCTS_DIR)
    .filter((nome) => nome.endsWith('.json'))
    .filter((nome) => !somente || nome.startsWith(`${somente}.`))
    .sort();
  if (arquivos.length === 0) throw new Error(`nenhum arquivo de conteudo para ${somente ?? 'o lote'}`);

  const fichas = arquivos.map((arquivo) => ({ arquivo, conteudo: JSON.parse(readFileSync(join(PRODUCTS_DIR, arquivo), 'utf8')) }));
  if (process.argv.includes('--snapshot')) {
    await gravarSnapshot(fichas.map(({ conteudo }) => String(conteudo.sku)));
    return;
  }
  const catalogo = await catalogoPublico(fichas.map(({ conteudo }) => String(conteudo.sku)));
  if (catalogo.size < fichas.length) {
    console.log(`aviso: ${fichas.length - catalogo.size} SKU(s) sem dado no catalogo publico (sem chave ou fora da view).`);
  }

  let aprovados = 0;
  let reprovados = 0;
  for (const { arquivo, conteudo } of fichas) {
    const produto = catalogo.get(String(conteudo.sku)) ?? {};
    const seo = {
      titulo: montarTitulo(produto) || conteudo.seo?.titulo?.trim() || '',
      descricao: montarDescricao(produto) || conteudo.seo?.descricao?.trim() || '',
    };
    const problemas = verificarSeo(seo, produto);
    if (problemas.length > 0) {
      reprovados += 1;
      console.log(`${arquivo}: ${problemas.length} problema(s)`);
      for (const problema of problemas) console.log(`  - ${problema}`);
      continue;
    }
    aprovados += 1;
    console.log(`${arquivo}: "${seo.titulo}" / descricao ${seo.descricao.length} caracteres`);
    if (gravar) {
      // `arquivo` vem de readdirSync do diretorio de fichas, nunca da rede.
      writeFileSync(join(PRODUCTS_DIR, basename(arquivo)), `${JSON.stringify({ ...conteudo, seo }, null, 2)}\n`, 'utf8');
    }
  }
  console.log(
    `${gravar ? 'Gravado' : 'Simulado'}: ${aprovados}/${fichas.length} SKU(s) aprovados` +
      (gravar ? '' : ' (nada foi escrito; use --gravar)'),
  );
  if (reprovados > 0) process.exitCode = 1;
}

const executadoDiretamente = process.argv[1]
  && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname);
if (executadoDiretamente) {
  run().catch((erro) => {
    console.error(erro instanceof Error ? erro.message : erro);
    process.exitCode = 1;
  });
}
