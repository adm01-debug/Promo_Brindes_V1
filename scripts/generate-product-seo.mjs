#!/usr/bin/env node
// Z-025: titulo e descricao de busca por SKU, gerados offline com o esquema do
// gerador do V4 (`generate-product-seo`) e gravados em
// `content/produtos/<SKU>.json` → campo `seo`, que `api/_lib/publicProductPage.ts`
// e `src/lib/productSeo.ts` ja preferem quando existem.
//
// Nada roda em producao: o texto sai daqui, passa pelo verificador de persuasao
// e so entra no arquivo com `--gravar` explicito. Revisao humana = diff do
// arquivo no PR, que e onde o dono enxerga o texto antes de publicar.
//
// Uso:
//   node scripts/generate-product-seo.mjs                      mostra o plano (sem escrever)
//   node scripts/generate-product-seo.mjs --gravar             grava em content/produtos/
//   node scripts/generate-product-seo.mjs --sku 02505 --gravar so um SKU
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { metaDescription, META_DESCRIPTION_MAX_LENGTH } from '../shared/structuredData.ts';
import { checkText, checkNumbers, checkCompanies, checkPromises } from '../api/_lib/persuasionGuard.ts';

const ROOT = process.cwd();
const PRODUCTS_DIR = process.env.CONTENT_PRODUCTS_DIR
  ? resolve(process.env.CONTENT_PRODUCTS_DIR)
  : join(ROOT, 'content', 'produtos');
const CATALOG = process.env.SEO_CATALOG_FILE
  ? resolve(process.env.SEO_CATALOG_FILE)
  : join(ROOT, 'src', 'data', 'products.json');

// Esquema do V4: uma frase de titulo (sem preco, sem prazo) e uma descricao de
// busca com o beneficio antes da tecnica. Quem escreve e a pessoa que revisa —
// o script monta o esqueleto a partir do que o catalogo ja diz.
const TITULO_MAX = 60;

/** Primeira frase curta do catalogo: nome + diferencial, nunca preco. */
export function montarTitulo(produto) {
  const nome = String(produto.name ?? '').trim();
  const resumo = String(produto.shortDescription ?? produto.description ?? '').trim();
  if (!nome) return '';
  const complemento = resumo.split(/(?<=[.!?])\s+/)[0].replace(/[.!?]$/, '').trim();
  const bruto = complemento && complemento.length <= 40 ? `${nome} ${complemento.toLowerCase()}` : nome;
  return metaDescription(bruto.replace(/\s+/g, ' '), TITULO_MAX);
}

/** Descricao de busca: o que o brinde faz, sem CTA e sem promessa. */
export function montarDescricao(produto) {
  const nome = String(produto.name ?? '').trim();
  const resumo = String(produto.shortDescription ?? produto.description ?? '').trim().replace(/\s+/g, ' ');
  const base = resumo || (nome ? `${nome} personalizado com a sua marca.` : '');
  return metaDescription(base, META_DESCRIPTION_MAX_LENGTH);
}

/** Guardas de texto: o mesmo verificador que protege a IA (ZD-03, G13). */
export function verificarSeo(seo, produto) {
  const problemas = [];
  const texto = `${seo.titulo}. ${seo.descricao}`;
  for (const finding of checkText(texto)) problemas.push(`texto proibido (${finding.id}): "${finding.trecho}"`);
  for (const finding of checkNumbers(texto, {})) problemas.push(`numero sem fonte (${finding.id}): "${finding.trecho}"`);
  for (const finding of checkCompanies(texto, ['Promo Brindes'])) problemas.push(`nome de empresa (${finding.id}): "${finding.trecho}"`);
  for (const finding of checkPromises(texto)) problemas.push(`promessa (${finding.id}): "${finding.trecho}"`);
  if (!seo.titulo) problemas.push('titulo vazio');
  if (seo.titulo.length > TITULO_MAX) problemas.push(`titulo com ${seo.titulo.length} caracteres (maximo ${TITULO_MAX})`);
  if (!seo.descricao) problemas.push('descricao vazia');
  if (seo.descricao.length > META_DESCRIPTION_MAX_LENGTH) {
    problemas.push(`descricao com ${seo.descricao.length} caracteres (maximo ${META_DESCRIPTION_MAX_LENGTH})`);
  }
  if (!produto?.name) problemas.push('produto sem nome no catalogo');
  return problemas;
}

function carregarCatalogo() {
  if (!existsSync(CATALOG)) return new Map();
  const lista = JSON.parse(readFileSync(CATALOG, 'utf8'));
  const porSku = new Map();
  for (const produto of Array.isArray(lista) ? lista : Object.values(lista)) {
    if (produto?.sku) porSku.set(String(produto.sku), produto);
  }
  return porSku;
}

function argumento(nome) {
  const indice = process.argv.indexOf(`--${nome}`);
  return indice >= 0 ? process.argv[indice + 1] : undefined;
}

function run() {
  const gravar = process.argv.includes('--gravar');
  const somente = argumento('sku');
  const catalogo = carregarCatalogo();
  if (!existsSync(PRODUCTS_DIR)) throw new Error(`pasta de conteudo ausente: ${PRODUCTS_DIR}`);
  const arquivos = readdirSync(PRODUCTS_DIR)
    .filter((nome) => nome.endsWith('.json'))
    .filter((nome) => !somente || nome === `${somente}.json` || nome.startsWith(`${somente}.`))
    .sort();
  if (arquivos.length === 0) throw new Error(`nenhum arquivo de conteudo para ${somente ?? 'nenhum SKU'}`);

  let total = 0;
  let comProblema = 0;
  for (const arquivo of arquivos) {
    const caminho = join(PRODUCTS_DIR, arquivo);
    const conteudo = JSON.parse(readFileSync(caminho, 'utf8'));
    const produto = catalogo.get(String(conteudo.sku)) ?? { sku: conteudo.sku };
    const seo = {
      titulo: montarTitulo(produto) || [conteudo.seo?.titulo].filter(Boolean)[0] || '',
      descricao: montarDescricao(produto) || [conteudo.seo?.descricao].filter(Boolean)[0] || '',
    };
    const problemas = verificarSeo(seo, produto);
    total += 1;
    if (problemas.length > 0) {
      comProblema += 1;
      console.log(`${arquivo}: ${problemas.length} problema(s)`);
      for (const problema of problemas) console.log(`  - ${problema}`);
      continue;
    }
    console.log(`${arquivo}: "${seo.titulo}" / ${seo.descricao.length} caracteres`);
    if (gravar) {
      const proximo = { ...conteudo, seo };
      writeFileSync(caminho, `${JSON.stringify(proximo, null, 2)}\n`, 'utf8');
    }
  }
  console.log(
    `${gravar ? 'Gravado' : 'Simulado'}: ${total - comProblema}/${total} SKU(s) aprovados pelo verificador` +
      (gravar ? '' : ' (nada foi escrito; use --gravar)'),
  );
  if (comProblema > 0) process.exitCode = 1;
}

const executadoDiretamente = process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname);
if (executadoDiretamente) {
  try {
    run();
  } catch (erro) {
    console.error(erro instanceof Error ? erro.message : erro);
    process.exitCode = 1;
  }
}
