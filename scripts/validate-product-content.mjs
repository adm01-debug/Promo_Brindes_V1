#!/usr/bin/env node
// Z-137: verificador de conteudo por SKU (content/produtos/<SKU>.json) contra o
// esquema do Anexo A (Z-136) e as regras de dominio que o schema sozinho nao
// expressa: midia aceita (T13), origem obrigatoria em imagem (G10), alias de
// SKU (V06), ausencia na view publica (aviso, nunca erro — Z-141) e afirmacao
// de fim de vida sem fonte (G13). Roda via `npm run content:check`, incluido
// em `npm run check`.
import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { foldText } from './validate-persuasion-limits.mjs';
import { resolveCatalogApiKey, resolveCatalogBaseUrl, PUBLIC_PRODUCT_RESOURCE } from '../shared/catalogAccess.ts';
import { parseLocalDate, toLocalDateKey } from '../shared/dates.ts';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCHEMA_PATH = path.join(ROOT, 'content/schema/produto.schema.json');
const TREND_SCHEMA_PATH = path.join(ROOT, 'content/schema/tendencia.schema.json');
const TRENDS_DIR = path.join(ROOT, 'content/tendencias');
const PRODUCTS_DIR = path.join(ROOT, 'content/produtos');
const CURADOS_PATH = path.join(ROOT, 'content/curados.json');
const CURADOS_CACHE_PATH = path.join(ROOT, '.cache/content-curados-presence.json');
const ALIASES_PATH = path.join(ROOT, 'content/aliases.json');
const DATES_DIR = path.join(ROOT, 'content/datas');
// Z-227/Q11: dezembro chegando sem a agenda do ano seguinte publicada.
const AGENDA_CLOSING_WARNING_DAYS = 60;
const DAY_MS = 86_400_000;
const VIEW_CACHE_PATH = path.join(ROOT, '.cache/content-view-presence.json');
const VIEW_CACHE_TTL_MS = 60 * 60 * 1000;

const ALLOWED_MEDIA_EXT = new Set(['mp4', 'jpg', 'png', 'webp']);
const BLOCKED_MEDIA_EXT = new Set(['svg', 'gif']);

// G13: sem acento (foldText normaliza antes de testar), limite de palavra para
// nao pegar "economico" em "eco" nem "reciclavel" por engano.
const SUSTAINABILITY_PATTERNS = [/\bsustentavel\b/i, /\beco\b/i, /\bverde\b/i, /\bconsciente\b/i];

// ---------- validador de esquema (subconjunto draft 2020-12 usado no Anexo A) ----------

function resolveRef(ref, defs) {
  const key = ref.replace('#/$defs/', '');
  if (!(key in defs)) throw new Error(`schema invalido: $ref desconhecida ${ref}`);
  return defs[key];
}

function typeOf(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

function matchesType(value, type) {
  if (type === 'integer') return typeof value === 'number' && Number.isInteger(value);
  return typeOf(value) === type;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const URI_RE = /^[a-z][a-z0-9+.-]*:\/\//i;

function checkFormat(value, format, errors, label) {
  if (format === 'date' && !DATE_RE.test(value)) errors.push(`${label}: data fora do formato AAAA-MM-DD`);
  if (format === 'uri' && !URI_RE.test(value)) errors.push(`${label}: URI invalida`);
}

function validateNode(value, rawSchema, defs, label, errors) {
  const schema = rawSchema.$ref ? resolveRef(rawSchema.$ref, defs) : rawSchema;
  const types = Array.isArray(schema.type) ? schema.type : schema.type ? [schema.type] : null;
  if (types && !types.some((type) => matchesType(value, type))) {
    errors.push(`${label}: tipo esperado ${types.join('|')}, recebido ${typeOf(value)}`);
    return;
  }
  if (typeof value === 'string') {
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) {
      errors.push(`${label}: nao bate com o padrao esperado ("${value}")`);
    }
    if (schema.not?.pattern && new RegExp(schema.not.pattern).test(value)) {
      errors.push(`${label}: valor proibido ("${value}")`);
    }
    if (schema.enum && !schema.enum.includes(value)) {
      errors.push(`${label}: valor "${value}" fora de ${JSON.stringify(schema.enum)}`);
    }
    if (schema.minLength !== undefined && value.length < schema.minLength) {
      errors.push(`${label}: texto curto demais (minimo ${schema.minLength})`);
    }
    if (schema.maxLength !== undefined && value.length > schema.maxLength) {
      errors.push(`${label}: texto longo demais (maximo ${schema.maxLength})`);
    }
    if (schema.format) checkFormat(value, schema.format, errors, label);
  }
  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) errors.push(`${label}: abaixo do minimo ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum) errors.push(`${label}: acima do maximo ${schema.maximum}`);
  }
  if (Array.isArray(value)) {
    if (schema.maxItems !== undefined && value.length > schema.maxItems) {
      errors.push(`${label}: lista com mais de ${schema.maxItems} itens`);
    }
    if (schema.items) value.forEach((item, index) => validateNode(item, schema.items, defs, `${label}[${index}]`, errors));
  }
  if (typeOf(value) === 'object' && schema.type === 'object') {
    const properties = schema.properties ?? {};
    for (const key of schema.required ?? []) {
      if (!(key in value)) errors.push(`${label}: campo obrigatorio ausente "${key}"`);
    }
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value)) {
        if (!(key in properties)) errors.push(`${label}: campo nao previsto no esquema "${key}"`);
      }
    }
    for (const [key, childSchema] of Object.entries(properties)) {
      if (key in value) validateNode(value[key], childSchema, defs, `${label}.${key}`, errors);
    }
  }
}

/** Valida um objeto de produto contra o esquema do Anexo A. Retorna lista de erros. */
export function validateProductSchema(product, schema) {
  const errors = [];
  validateNode(product, schema, schema.$defs ?? {}, 'produto', errors);
  return errors;
}

// ---------- regras de dominio que o esquema nao expressa ----------

function checkMedia(value, label, errors, { requireOrigem = false, origemValue } = {}) {
  if (value === undefined) return;
  const ext = String(value).split('.').pop()?.toLowerCase() ?? '';
  if (BLOCKED_MEDIA_EXT.has(ext)) {
    errors.push(`${label}: midia ".${ext}" nao aceita — use mp4, jpg, webp ou png (T13)`);
  } else if (!ALLOWED_MEDIA_EXT.has(ext)) {
    errors.push(`${label}: extensao de midia desconhecida ".${ext}" — use mp4, jpg, webp ou png (T13)`);
  }
  if (requireOrigem && !origemValue) {
    errors.push(`${label}: imagem sem "origem" (promo | cliente-autorizado) — G10`);
  }
}

/** T13 (midia aceita) + G10 (origem obrigatoria em imagem), por campo de midia conhecido. */
export function checkMediaAndOrigin(product, errors) {
  if (product.tamanhoNaMao?.foto) {
    checkMedia(product.tamanhoNaMao.foto, 'produto.tamanhoNaMao.foto', errors, {
      requireOrigem: true,
      origemValue: product.tamanhoNaMao.origem,
    });
  }
  for (const [index, textura] of (product.texturas ?? []).entries()) {
    if (textura.foto) {
      checkMedia(textura.foto, `produto.texturas[${index}].foto`, errors, {
        requireOrigem: true,
        origemValue: textura.origem,
      });
    }
  }
  for (const [index, tecnica] of (product.tecnicas ?? []).entries()) {
    if (tecnica.amostra) {
      checkMedia(tecnica.amostra, `produto.tecnicas[${index}].amostra`, errors, {
        requireOrigem: true,
        origemValue: tecnica.amostraOrigem,
      });
    }
  }
  if (product.videoUso?.mp4) checkMedia(product.videoUso.mp4, 'produto.videoUso.mp4', errors);
  if (product.videoUso?.poster) {
    checkMedia(product.videoUso.poster, 'produto.videoUso.poster', errors, {
      requireOrigem: true,
      origemValue: product.videoUso.posterOrigem,
    });
  }
  for (const [index, foto] of (product.naVidaReal ?? []).entries()) {
    if (foto.foto) {
      checkMedia(foto.foto, `produto.naVidaReal[${index}].foto`, errors, {
        requireOrigem: true,
        origemValue: foto.origem,
      });
    }
  }
}

/**
 * Z-161/D15 + ZD-11: foto "na vida real" so entra com autorizacao escrita
 * registrada (arquivo e data) e, enquanto a autorizacao nao chegar, a legenda
 * fica anonima: nada de nome de empresa ou pessoa.
 */
export function checkRealLife(product) {
  const errors = [];
  const warnings = [];
  for (const [index, foto] of (product.naVidaReal ?? []).entries()) {
    const rotulo = `produto.naVidaReal[${index}]`;
    if (!foto.autorizacao?.arquivo || !foto.autorizacao?.data) {
      errors.push(`${rotulo}: foto sem autorizacao escrita registrada (arquivo e data) ? D15`);
    }
    if (/\b[A-Z][a-z]{2,}\b/.test(String(foto.legenda ?? '').trim())) {
      warnings.push(`${rotulo}: legenda nomeia empresa ou pessoa ? ZD-11 pede legenda anonima ate a autorizacao chegar`);
    }
    if (foto.origem === 'cliente-autorizado' && !foto.autorizacao?.arquivo) {
      warnings.push(`${rotulo}: origem "cliente-autorizado" sem arquivo de autorizacao ? G10`);
    }
  }
  return { errors, warnings };
}

function collectProductTexts(product) {
  const texts = [];
  if (product.seo?.titulo) texts.push(product.seo.titulo);
  if (product.seo?.descricao) texts.push(product.seo.descricao);
  if (product.videoUso?.legenda) texts.push(product.videoUso.legenda);
  for (const key of ['resumo', 'umDia', 'umaSemana', 'umMes']) {
    if (product.vidaDoBrinde?.[key]) texts.push(product.vidaDoBrinde[key]);
  }
  for (const textura of product.texturas ?? []) if (textura.alt) texts.push(textura.alt);
  for (const foto of product.naVidaReal ?? []) if (foto.legenda) texts.push(foto.legenda);
  return texts;
}

/** G13: "sustentavel"/"eco"/"verde"/"consciente" sem fimDeVida.fonte preenchido. */
export function checkSustainabilityClaim(product, errors) {
  const hasClaim = collectProductTexts(product).some((text) =>
    SUSTAINABILITY_PATTERNS.some((pattern) => pattern.test(foldText(text))));
  if (hasClaim && !product.fimDeVida?.fonte) {
    errors.push('produto: afirmacao de sustentabilidade ("sustentavel"/"eco"/"verde"/"consciente") sem fimDeVida.fonte (G13)');
  }
}

/**
 * Z-160/E06: a curadoria "combina com" e manual, entao o SKU apontado pode ja
 * ter saido do catalogo. Em runtime a camada esconde o que nao existe
 * (`PairsWith`), e aqui o verificador avisa antes de publicar.
 */
export function checkPairsWith(product, { conhecidos = [] } = {}) {
  const errors = [];
  const warnings = [];
  const vistos = new Set();
  for (const sku of product?.combinaCom ?? []) {
    if (sku === product.sku) {
      errors.push(`"combina com" aponta para o proprio SKU "${sku}"`);
    } else if (vistos.has(sku)) {
      warnings.push(`"combina com" repete o SKU "${sku}" — o bloco so mostra cada produto uma vez`);
    } else if (!conhecidos.includes(sku)) {
      warnings.push(`"combina com": SKU "${sku}" nao tem ficha em content/produtos nem esta na curadoria — confira se ele ainda existe no catalogo (E06)`);
    }
    vistos.add(sku);
  }
  return { errors, warnings };
}

/**
 * Z-162/E10: a area do logo e desenhada sobre uma foto. Se a foto da ficha
 * mudar sem remarcar, o mockup pintaria o logo no lugar errado; o aviso pede
 * que alguem remarque (ou que a ficha tire a area, o que desliga o mockup).
 */
export function checkLogoArea(product) {
  const errors = [];
  const warnings = [];
  const area = product.areaLogo;
  if (!area) return { errors, warnings };
  if (area.x + area.w > 100 || area.y + area.h > 100) {
    errors.push('"areaLogo": o retangulo passa da borda da foto (x+w ou y+h acima de 100)');
  }
  if (area.superficie === 'curva') {
    warnings.push('"areaLogo": superficie curva ? a previa com marca fica desligada ate a fase 3 (Z-244)');
  }
  return { errors, warnings };
}

function loadJson(filePath) {
  return JSON.parse(readFileSync(filePath, 'utf8'));
}

export function listProductFiles(dir = PRODUCTS_DIR) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((name) => name.endsWith('.json')).sort();
}

// ---------- Z-281: cartoes de tendencia (content/tendencias/<id>.json) ----------

export function validateTrendSchema(trend, schema, label = 'tendencia') {
  const errors = [];
  validateNode(trend, schema, schema.$defs ?? {}, label, errors);
  return errors;
}

// Regras que o esquema sozinho nao expressa (Z-281): validade obrigatoria no
// cartao comum, recorrencia com mes/dia plausiveis, fonte que volta todo ano
// marcada para revisao (Q10) e publicadoEm no futuro permitido, so avisado (U13).
export function checkTrendRules(trend, { hoje = new Date() } = {}) {
  const errors = [];
  const warnings = [];
  const publicado = typeof trend?.publicadoEm === 'string' ? parseLocalDate(trend.publicadoEm) : null;
  const expira = typeof trend?.expiraEm === 'string' ? parseLocalDate(trend.expiraEm) : null;
  const recorrente = trend?.recorrente;

  if (typeof trend?.publicadoEm === 'string' && !publicado) {
    errors.push('publicadoEm: data AAAA-MM-DD invalida');
  }
  if (typeof trend?.expiraEm === 'string' && !expira) {
    errors.push('expiraEm: data AAAA-MM-DD invalida');
  }
  if (!recorrente && !trend?.expiraEm) {
    errors.push('expiraEm: cartao de tendencia sem recorrente precisa de validade');
  }
  if (recorrente) {
    const { mes, dia } = recorrente;
    if (!Number.isInteger(mes) || mes < 1 || mes > 12) errors.push('recorrente.mes: use 1 a 12');
    if (!Number.isInteger(dia) || dia < 1 || dia > 31) errors.push('recorrente.dia: use 1 a 31');
    if (Number.isInteger(mes) && Number.isInteger(dia) && !parseLocalDate(`2024-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`)) {
      errors.push(`recorrente: ${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')} nao existe no calendario`);
    }
    warnings.push('cartao recorrente: volta todo ano — a fonte precisa ser revista antes de republicar (Q10)');
  }
  if (publicado && expira && expira.getTime() < publicado.getTime()) {
    errors.push(`expiraEm: ${trend.expiraEm} anterior a publicadoEm ${trend.publicadoEm}`);
  }
  if (publicado && publicado.getTime() > hoje.getTime()) {
    warnings.push(`publicadoEm no futuro (${trend.publicadoEm}): o cartao so aparece a partir de ${toLocalDateKey(publicado)} (U13)`);
  }
  if (Array.isArray(trend?.skus) && trend.skus.length > 0 && trend.skus.length > 3) {
    warnings.push(`skus: ${trend.skus.length} SKUs no cartao — o Anexo B pede de 1 a 3`);
  }
  return { errors, warnings };
}

function readViewCache(file = VIEW_CACHE_PATH) {
  if (!existsSync(file)) return null;
  try {
    const cache = loadJson(file);
    if (Date.now() - cache.timestamp > VIEW_CACHE_TTL_MS) return null;
    return cache;
  } catch {
    return null;
  }
}

function writeViewCache(skus, warnings, file = VIEW_CACHE_PATH, errors = []) {
  try {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify({ timestamp: Date.now(), skus, warnings, errors }), 'utf8');
  } catch {
    // cache e so performance; falha ao escrever nao pode derrubar o verificador.
  }
}

/**
 * Z-141: SKU ausente em `v_site_products_public` e aviso, nunca erro — o
 * catalogo do Promo Gifts V4 pode estar em ajuste. Cache de 1h evita bater na
 * view publica a cada execucao do `check` em CI.
 */
export async function checkViewPresence(skus, aliases, { fetchImpl = fetch, cacheFile = VIEW_CACHE_PATH, paresSkus = [] } = {}) {
  const todos = [...new Set([...skus, ...paresSkus])];
  if (todos.length === 0) return [];
  const sortedSkus = [...todos].sort();
  const cache = readViewCache(cacheFile);
  if (cache && JSON.stringify(cache.skus) === JSON.stringify(sortedSkus)) return cache.warnings;

  const key = resolveCatalogApiKey(process.env);
  if (!key) {
    const warnings = [
      'conferencia de SKU na view publica pulada: sem CATALOG_SUPABASE_PUBLISHABLE_KEY/VITE_SUPABASE_PUBLISHABLE_KEY configurada',
    ];
    return warnings;
  }
  const baseUrl = resolveCatalogBaseUrl(process.env.VITE_SUPABASE_URL);
  const effectiveSkus = todos.map((sku) => aliases[sku] ?? sku);
  const effectivePares = new Set(paresSkus.map((sku) => aliases[sku] ?? sku));
  const warnings = [];
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const list = effectiveSkus.map((sku) => `"${sku.replaceAll('"', '')}"`).join(',');
    const endpoint = `${baseUrl}/rest/v1/${PUBLIC_PRODUCT_RESOURCE}?select=sku&sku=in.(${list})`;
    const response = await fetchImpl(endpoint, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!response.ok) {
      warnings.push(`conferencia de SKU na view publica falhou: HTTP ${response.status}`);
    } else {
      const rows = await response.json();
      const present = new Set(rows.map((row) => row.sku));
      for (const sku of effectiveSkus) {
        if (!present.has(sku)) {
          warnings.push(effectivePares.has(sku)
            ? `"combina com": SKU "${sku}" nao existe mais no catalogo e sumiria do bloco em runtime (E06)`
            : `SKU "${sku}" nao encontrado em v_site_products_public (aviso, catalogo pode estar em ajuste — Z-141)`);
        }
      }
    }
  } catch (error) {
    warnings.push(`conferencia de SKU na view publica indisponivel: ${error.message}`);
  }
  writeViewCache(sortedSkus, warnings, cacheFile);
  return warnings;
}

/**
 * Z-066: a curadoria do feed (`content/curados.json`) e uma ordem escrita a mao.
 * SKU que nao existe em `v_site_products_public` e erro, nao aviso: a lista e do
 * dono, entao um SKU morto estreia o feed com a foto errada. Sem chave/rede a
 * conferencia vira aviso, porque `npm run check` roda offline (`--skip-network`).
 */
export function readCurados(file = CURADOS_PATH) {
  const errors = [];
  const warnings = [];
  if (!existsSync(file)) return { skus: [], errors, warnings };
  let data;
  try {
    data = loadJson(file);
  } catch (error) {
    return { skus: [], errors: [`curados.json: JSON invalido (${error.message})`], warnings };
  }
  const list = Array.isArray(data?.skus) ? data.skus : null;
  if (!list) return { skus: [], errors: ['curados.json: o formato e {"skus": [...]}'], warnings };
  const skus = [];
  const seen = new Set();
  for (const [index, entry] of list.entries()) {
    if (typeof entry !== 'string' || entry.trim() === '') {
      errors.push(`curados.json: posicao ${index + 1} nao e um SKU de texto`);
      continue;
    }
    const sku = entry.trim();
    if (seen.has(sku)) {
      errors.push(`curados.json: SKU "${sku}" repetido`);
      continue;
    }
    seen.add(sku);
    skus.push(sku);
  }
  return { skus, errors, warnings };
}

/** Confere os SKUs da curadoria na view publica; ausente e erro (Z-066). */
export async function checkCuradosPresence(skus, aliases = {}, { fetchImpl = fetch, cacheFile = CURADOS_CACHE_PATH } = {}) {
  if (skus.length === 0) return { errors: [], warnings: [] };
  const sortedSkus = [...skus].sort();
  const cache = readViewCache(cacheFile);
  if (cache && JSON.stringify(cache.skus) === JSON.stringify(sortedSkus)) return { errors: cache.errors ?? [], warnings: cache.warnings ?? [] };

  const errors = [];
  const warnings = [];
  const key = resolveCatalogApiKey(process.env);
  if (!key) {
    warnings.push('curados.json: conferencia na view publica pulada: sem CATALOG_SUPABASE_PUBLISHABLE_KEY/VITE_SUPABASE_PUBLISHABLE_KEY configurada');
    return { errors, warnings };
  }
  const effective = new Map(sortedSkus.map((sku) => [sku, aliases[sku] ?? sku]));
  for (const [sku, aliased] of effective) {
    if (aliased !== sku) warnings.push(`curados.json: SKU "${sku}" tem alias mais novo "${aliased}" ? atualize a curadoria (V06)`);
  }
  const baseUrl = resolveCatalogBaseUrl(process.env.VITE_SUPABASE_URL);
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const list = [...new Set(effective.values())].map((sku) => `"${sku.replaceAll('"', '')}"`).join(',');
    const endpoint = `${baseUrl}/rest/v1/${PUBLIC_PRODUCT_RESOURCE}?select=sku&sku=in.(${list})`;
    const response = await fetchImpl(endpoint, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!response.ok) {
      warnings.push(`curados.json: conferencia na view publica falhou: HTTP ${response.status}`);
    } else {
      const rows = await response.json();
      const present = new Set(rows.map((row) => row.sku));
      for (const [sku, aliased] of effective) {
        if (!present.has(aliased)) errors.push(`curados.json: SKU "${sku}" nao existe em v_site_products_public`);
      }
    }
  } catch (error) {
    warnings.push(`curados.json: conferencia na view publica indisponivel: ${error.message}`);
  }
  writeViewCache(sortedSkus, warnings, cacheFile, errors);
  return { errors, warnings };
}

/**
 * Z-227/Q11: avisa (nunca falha) quando faltam menos de 60 dias para o fim do
 * ano e `content/datas/<ano+1>.json` ainda nao existe.
 */
export function agendaYearWarnings(now = new Date(), dir = DATES_DIR) {
  const year = now.getUTCFullYear();
  const daysLeft = Math.round((Date.UTC(year, 11, 31) - Date.UTC(year, now.getUTCMonth(), now.getUTCDate())) / DAY_MS);
  if (daysLeft >= AGENDA_CLOSING_WARNING_DAYS) return [];
  const nextFile = `${year + 1}.json`;
  if (existsSync(path.join(dir, nextFile))) return [];
  return [`faltam ${daysLeft} dia(s) para o fim de ${year} e content/datas/${nextFile} nao existe — publique a agenda ${year + 1} (Q11)`];
}

/** Varre todos os arquivos de `content/produtos/` e retorna erros e avisos. */
export async function validateAll({ skipNetwork = false, fetchImpl = fetch, dir = PRODUCTS_DIR, now = new Date() } = {}) {
  const schema = loadJson(SCHEMA_PATH);
  const aliases = existsSync(ALIASES_PATH) ? loadJson(ALIASES_PATH) : {};
  const files = listProductFiles(dir);
  const errors = [];
  const warnings = [];
  const skus = [];
  const paresSkus = [];
  const conhecidos = new Set();
  for (const file of files) {
    try {
      const product = loadJson(path.join(dir, file));
      if (product.sku) conhecidos.add(product.sku);
    } catch {
      // JSON invalido ja vira erro no laco de baixo.
    }
  }
  const curados = readCurados();
  for (const sku of curados.skus) conhecidos.add(sku);

  for (const file of files) {
    const fullPath = path.join(dir, file);
    let product;
    try {
      product = loadJson(fullPath);
    } catch (error) {
      errors.push(`${file}: JSON invalido (${error.message})`);
      continue;
    }
    errors.push(...validateProductSchema(product, schema).map((message) => `${file}: ${message}`));
    const mediaErrors = [];
    checkMediaAndOrigin(product, mediaErrors);
    errors.push(...mediaErrors.map((message) => `${file}: ${message}`));
    const claimErrors = [];
    checkSustainabilityClaim(product, claimErrors);
    errors.push(...claimErrors.map((message) => `${file}: ${message}`));
    const pares = checkPairsWith(product, { conhecidos: [...conhecidos] });
    errors.push(...pares.errors.map((message) => `${file}: ${message}`));
    warnings.push(...pares.warnings.map((message) => `${file}: ${message}`));
    const areaLogo = checkLogoArea(product);
    errors.push(...areaLogo.errors.map((message) => `${file}: ${message}`));
    warnings.push(...areaLogo.warnings.map((message) => `${file}: ${message}`));
    const vidaReal = checkRealLife(product);
    errors.push(...vidaReal.errors.map((message) => `${file}: ${message}`));
    warnings.push(...vidaReal.warnings.map((message) => `${file}: ${message}`));
    for (const sku of product.combinaCom ?? []) paresSkus.push(sku);
    if (product.sku && file !== `${product.sku}.json`) {
      errors.push(`${file}: nome do arquivo nao bate com o sku ("${product.sku}")`);
    }
    if (product.sku && product.sku in aliases) {
      warnings.push(`${file}: SKU "${product.sku}" tem alias mais novo "${aliases[product.sku]}" — renomeie o arquivo (V06)`);
    }
    if (product.sku) skus.push(product.sku);
  }

  const trendSchema = existsSync(TREND_SCHEMA_PATH) ? loadJson(TREND_SCHEMA_PATH) : null;
  const trendFiles = listProductFiles(TRENDS_DIR);
  for (const file of trendFiles) {
    const fullPath = path.join(TRENDS_DIR, file);
    let trend;
    try {
      trend = loadJson(fullPath);
    } catch (error) {
      errors.push(`${file}: JSON invalido (${error.message})`);
      continue;
    }
    if (trendSchema) {
      errors.push(...validateTrendSchema(trend, trendSchema).map((message) => `${file}: ${message}`));
    }
    const rules = checkTrendRules(trend);
    errors.push(...rules.errors.map((message) => `${file}: ${message}`));
    warnings.push(...rules.warnings.map((message) => `${file}: ${message}`));
  }

  errors.push(...curados.errors);
  warnings.push(...curados.warnings);
  // Z-163: a ficha e procurada no diretorio do chamador (o padrao e
  // content/produtos), nunca numa pasta fixa. A conferencia da curadoria so
  // roda quando o chamador esta validando a pasta real: um teste que injeta
  // uma pasta temporaria nao tem os 40 SKUs curados e nao pode reprovar.
  if (path.resolve(dir) === path.resolve(PRODUCTS_DIR)) {
    for (const sku of curados.skus) {
      if (!existsSync(path.join(dir, `${sku}.json`))) {
        // Z-163: curado sem ficha era so aviso e o lote se perdeu; agora barra o CI.
        errors.push(`curados.json: SKU "${sku}" ainda nao tem ficha em content/produtos (Z-137/Z-163)`);
      }
    }
  }

  if (!skipNetwork && skus.length > 0) {
    warnings.push(...await checkViewPresence(skus, aliases, { fetchImpl, paresSkus }));
  }
  if (!skipNetwork && curados.skus.length > 0) {
    const curadosPresence = await checkCuradosPresence(curados.skus, aliases, { fetchImpl });
    errors.push(...curadosPresence.errors);
    warnings.push(...curadosPresence.warnings);
  }

  warnings.push(...agendaYearWarnings(now));

  return { errors, warnings, fileCount: files.length, trendFileCount: trendFiles.length, curatedCount: curados.skus.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const skipNetwork = process.argv.includes('--skip-network') || process.env.CONTENT_CHECK_SKIP_NETWORK === '1';
  validateAll({ skipNetwork }).then(({ errors, warnings, fileCount, trendFileCount, curatedCount }) => {
    for (const warning of warnings) console.warn(`aviso: ${warning}`);
    if (errors.length > 0) {
      for (const error of errors) console.error(`erro: ${error}`);
      console.error(`${errors.length} erro(s) em ${fileCount} produto(s), ${trendFileCount} tendencia(s) e ${curatedCount} curado(s) de conteudo`);
      process.exitCode = 1;
      return;
    }
    console.log(`conteudo aprovado: ${fileCount} produto(s), ${trendFileCount} tendencia(s) e ${curatedCount} curado(s), ${warnings.length} aviso(s)`);
  }).catch((error) => {
    console.error(`verificador de conteudo falhou: ${error.message}`);
    process.exitCode = 1;
  });
}