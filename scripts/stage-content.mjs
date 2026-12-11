#!/usr/bin/env node
// Z-139: gera o indice de conteudo por SKU que as funcoes serverless leem em
// runtime (api/_lib/productContent.ts). O indice nao entra no Git — e gerado
// a cada build e incluido no pacote da Vercel via vercel.json functions.includeFiles,
// no mesmo molde de scripts/stage-app-shell.mjs.
import { writeFileSync, renameSync, rmSync, mkdirSync, readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { validateAll } from './validate-product-content.mjs';

// Testes podem sobrepor os dois caminhos por variavel de ambiente para nao
// escrever arquivos de fixture na pasta real `content/produtos/`, que outros
// testes (ex.: validate-persuasion-limits) varrem em paralelo.
const PRODUCTS_DIR = process.env.CONTENT_PRODUCTS_DIR
  ? resolve(process.env.CONTENT_PRODUCTS_DIR)
  : join(process.cwd(), 'content', 'produtos');
const DESTINATION = process.env.CONTENT_INDEX_DESTINATION
  ? resolve(process.env.CONTENT_INDEX_DESTINATION)
  : join(process.cwd(), 'api', '_lib', 'content.generated.json');

async function run() {
  // O build falha so em erro de esquema ou de texto; aviso de SKU ausente na
  // view publica (Z-141) nunca quebra o build — so roda sem rede aqui porque
  // o build nao deve depender de uma chamada externa para terminar.
  const { errors, warnings, fileCount } = await validateAll({ skipNetwork: true, dir: PRODUCTS_DIR });
  for (const warning of warnings) console.warn(`aviso: ${warning}`);
  if (errors.length > 0) {
    for (const error of errors) console.error(`erro: ${error}`);
    throw new Error(`${errors.length} erro(s) de conteudo em ${fileCount} arquivo(s) — build interrompido`);
  }

  const index = {};
  if (existsSync(PRODUCTS_DIR)) {
    for (const file of readdirSync(PRODUCTS_DIR).filter((name) => name.endsWith('.json')).sort()) {
      const product = JSON.parse(readFileSync(join(PRODUCTS_DIR, file), 'utf8'));
      if (product?.sku) index[product.sku] = product;
    }
  }

  mkdirSync(join(process.cwd(), 'api', '_lib'), { recursive: true });
  const temporary = `${DESTINATION}.${process.pid}.tmp`;
  try {
    writeFileSync(temporary, JSON.stringify(index));
    renameSync(temporary, DESTINATION);
  } catch (error) {
    rmSync(temporary, { force: true });
    throw new Error(`Nao foi possivel gravar api/_lib/content.generated.json (${error.code ?? error.message})`, { cause: error });
  }
  console.log(`Indice de conteudo gerado: ${Object.keys(index).length} SKU(s) de ${fileCount} arquivo(s).`);
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});