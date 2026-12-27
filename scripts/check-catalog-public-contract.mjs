import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CANONICAL_CATALOG_ORIGIN = 'https://doufsxqlfjyuvxuezpln.supabase.co';

export const EXPECTED_CATALOG_COLUMNS = Object.freeze([
  'ai_description',
  'ai_summary',
  'ai_title',
  'allows_personalization',
  'brand',
  'capacity_ml',
  'category_id',
  'color_swatches',
  'colors',
  'created_at',
  'description',
  'dimensions',
  'has_commercial_packaging',
  'has_gift_box',
  'height_cm',
  'id',
  'images',
  'is_active',
  'is_bestseller',
  'is_featured',
  'is_kit',
  'is_new',
  'length_cm',
  'main_category_id',
  'materials',
  'min_quantity',
  'name',
  'og_image_url',
  'primary_image_fallback_url',
  'primary_image_url',
  'set_image_url',
  'short_description',
  'sku',
  'slug',
  'weight_g',
  'width_cm',
].sort((left, right) => left.localeCompare(right)));

// O site também lê a tabela `categories` do canônico (src/lib/catalog.ts: fetchCategories e
// fetchAllCategories, filtro is_active e parent_id, ordem por name, até 1000 linhas). Estas são
// as únicas colunas que ele pede; a trava do lado do site fica em tests/catalog-select.test.ts.
export const EXPECTED_CATEGORY_COLUMNS = Object.freeze(['id', 'name', 'parent_id']);
const CATEGORY_PAGE_LIMIT = 1_000;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Z-148: técnicas por produto, view do BD Gold criada pela ZD-09. Colunas, origem e limites em
// docs/decisoes/2026-12-26-views-bd-gold.md.
export const EXPECTED_TECHNIQUE_COLUMNS = Object.freeze([
  'area',
  'area_nome',
  'cores_maximas',
  'minimo_unidades',
  'nome_amigavel',
  'prazo_dias_uteis',
  'sku',
  'tecnica',
]);
const TECHNIQUE_SAMPLE_SIZE = 1_000;

const FORBIDDEN_COLUMN_PATTERNS = [
  /(^|_)cost($|_)/i,
  /(^|_)price($|_)/i,
  /(^|_)stock($|_)/i,
  /(^|_)supplier($|_)/i,
  /(^|_)provider($|_)/i,
  /(^|_)variant_id$/i,
  /(^|_)integration($|_)/i,
];

const BOOLEAN_COLUMNS = [
  'allows_personalization',
  'has_commercial_packaging',
  'has_gift_box',
  'is_active',
  'is_bestseller',
  'is_featured',
  'is_kit',
  'is_new',
];

const NUMBER_COLUMNS = ['capacity_ml', 'height_cm', 'length_cm', 'min_quantity', 'weight_g', 'width_cm'];

const NULLABLE_TEXT_COLUMNS = [
  'ai_description',
  'ai_summary',
  'ai_title',
  'brand',
  'category_id',
  'created_at',
  'description',
  'main_category_id',
  'og_image_url',
  'primary_image_fallback_url',
  'primary_image_url',
  'set_image_url',
  'short_description',
];

const CATALOG_PAGE_SIZE = 1_000;
const FORBIDDEN_PROBE_COLUMNS = ['sale_price', 'stock_quantity', 'supplier_id', 'variant_id'];
const REQUEST_TIMEOUT_MS = 10_000;
// Uma oscilação de rede ou um 5xx/429 isolado não é divergência de contrato: cada leitura
// é repetida antes de reprovar a sonda diária.
const DEFAULT_RETRY_DELAYS_MS = Object.freeze([500, 1_500]);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function sameValues(left, right) {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function exactCount(response, resource) {
  const contentRange = response.headers.get('content-range');
  const total = Number(contentRange?.split('/')[1]);
  assert(Number.isSafeInteger(total) && total >= 0, `Contrato inconclusivo: ${resource} não informou contagem exata.`);
  return total;
}

function isForbiddenKey(key) {
  const normalized = key
    .replace(/([a-z\d])([A-Z])/g, '$1_$2')
    .replace(/[^a-z\d]+/gi, '_')
    .toLocaleLowerCase('en-US');
  return FORBIDDEN_COLUMN_PATTERNS.some((pattern) => pattern.test(normalized));
}

function nestedForbiddenKeys(value, path = '') {
  if (Array.isArray(value)) return value.flatMap((item, index) => nestedForbiddenKeys(item, `${path}[${index}]`));
  if (value === null || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, child]) => {
    const childPath = path ? `${path}.${key}` : key;
    return [
      ...(isForbiddenKey(key) ? [childPath] : []),
      ...nestedForbiddenKeys(child, childPath),
    ];
  });
}

export function validateCatalogPublicContract(rows, { seenProductIds = new Set() } = {}) {
  assert(Array.isArray(rows), 'Contrato inválido: a resposta do catálogo não é uma lista.');
  assert(rows.length > 0, 'Contrato inconclusivo: a origem não devolveu produto algum para inspeção.');
  let blankSwatchNames = 0;
  let duplicateSwatchNames = 0;

  for (const [index, value] of rows.entries()) {
    assert(value !== null && typeof value === 'object' && !Array.isArray(value), `Contrato inválido: produto ${index + 1} não é um objeto.`);
    const row = value;
    const columns = Object.keys(row).sort((left, right) => left.localeCompare(right));
    const forbidden = columns.filter(isForbiddenKey);
    assert(forbidden.length === 0, `Contrato inseguro: produto ${index + 1} expõe colunas proibidas: ${forbidden.join(', ')}.`);
    if (!sameValues(columns, EXPECTED_CATALOG_COLUMNS)) {
      const missing = EXPECTED_CATALOG_COLUMNS.filter((column) => !columns.includes(column));
      const unexpected = columns.filter((column) => !EXPECTED_CATALOG_COLUMNS.includes(column));
      throw new Error(`Drift no contrato público: ausentes [${missing.join(', ')}]; inesperadas [${unexpected.join(', ')}].`);
    }

    assert(
      typeof row.id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(row.id),
      `Contrato inválido: produto ${index + 1} sem UUID público.`,
    );
    assert(!seenProductIds.has(row.id), `Contrato inválido: UUID público duplicado (${row.id}).`);
    seenProductIds.add(row.id);
    assert(typeof row.name === 'string' && row.name.trim().length > 0, `Contrato inválido: produto ${index + 1} sem nome.`);
    assert(typeof row.sku === 'string' && row.sku.trim().length > 0, `Contrato inválido: produto ${index + 1} sem SKU.`);
    assert(
      typeof row.slug === 'string' && /^[a-z0-9](?:[a-z0-9-]{0,198}[a-z0-9])?$/i.test(row.slug),
      `Contrato inválido: produto ${index + 1} sem slug público compatível.`,
    );
    assert(Array.isArray(row.images), `Contrato inválido: images do produto ${index + 1} não é lista.`);
    assert(Array.isArray(row.materials), `Contrato inválido: materials do produto ${index + 1} não é lista.`);
    assert(Array.isArray(row.colors), `Contrato inválido: colors do produto ${index + 1} não é lista.`);
    assert(Array.isArray(row.color_swatches), `Contrato inválido: color_swatches do produto ${index + 1} não é lista.`);
    for (const column of ['images', 'materials']) {
      assert(row[column].every((item) => typeof item === 'string'), `Contrato inválido: ${column} do produto ${index + 1} contém item que não é string.`);
    }
    // O site só monta as cores a partir de color_swatches (src/lib/catalog.ts: normalizeColors).
    // `colors` é um JSONB que o BD Gold ainda guarda em dois formatos — nomes soltos e objetos de
    // 4.251 revistas —, então a lista pode ser heterogênea sem quebrar nada no navegador.
    assert(
      row.colors.every((item) => typeof item === 'string' || (item !== null && typeof item === 'object' && !Array.isArray(item))),
      `Contrato inválido: colors do produto ${index + 1} contém item que não é texto nem objeto.`,
    );
    assert(
      row.dimensions === null || (typeof row.dimensions === 'object' && !Array.isArray(row.dimensions)),
      `Contrato inválido: dimensions do produto ${index + 1} não é objeto/null.`,
    );
    const forbiddenNested = ['images', 'materials', 'colors', 'dimensions', 'color_swatches']
      .flatMap((column) => nestedForbiddenKeys(row[column], column));
    assert(forbiddenNested.length === 0, `Contrato inseguro: produto ${index + 1} expõe chaves aninhadas proibidas: ${forbiddenNested.join(', ')}.`);
    assert(row.is_active === true, `Contrato inseguro: produto ${index + 1} inativo está exposto na view pública.`);

    for (const column of BOOLEAN_COLUMNS) {
      assert(row[column] === null || typeof row[column] === 'boolean', `Contrato inválido: ${column} do produto ${index + 1} não é boolean/null.`);
    }
    for (const column of NUMBER_COLUMNS) {
      assert(row[column] === null || (typeof row[column] === 'number' && Number.isFinite(row[column])), `Contrato inválido: ${column} do produto ${index + 1} não é number/null.`);
    }
    assert(
      row.min_quantity === null || (Number.isInteger(row.min_quantity) && row.min_quantity >= 1 && row.min_quantity <= 999_999),
      `Contrato inválido: min_quantity do produto ${index + 1} está fora do intervalo cotável.`,
    );
    for (const column of NULLABLE_TEXT_COLUMNS) {
      assert(row[column] === null || typeof row[column] === 'string', `Contrato inválido: ${column} do produto ${index + 1} não é string/null.`);
    }
    const normalizedSwatchNames = new Set();
    for (const [swatchIndex, swatch] of row.color_swatches.entries()) {
      assert(swatch !== null && typeof swatch === 'object' && !Array.isArray(swatch), `Contrato inválido: swatch ${swatchIndex + 1} do produto ${index + 1} não é objeto.`);
      const keys = Object.keys(swatch).sort((left, right) => left.localeCompare(right));
      const allowed = ['color_hex', 'color_name', 'image_url'];
      assert(keys.every((key) => allowed.includes(key)), `Contrato inseguro: swatch do produto ${index + 1} expõe [${keys.filter((key) => !allowed.includes(key)).join(', ')}].`);
      assert(
        typeof swatch.color_name === 'string',
        `Contrato inválido: color_name do swatch ${swatchIndex + 1} do produto ${index + 1} não é string.`,
      );
      const normalizedName = swatch.color_name.trim().normalize('NFC').toLocaleLowerCase('pt-BR');
      if (!normalizedName) blankSwatchNames += 1;
      else if (normalizedSwatchNames.has(normalizedName)) duplicateSwatchNames += 1;
      else normalizedSwatchNames.add(normalizedName);
      assert(
        swatch.color_hex === undefined || swatch.color_hex === null || typeof swatch.color_hex === 'string',
        `Contrato inválido: color_hex do swatch ${swatchIndex + 1} do produto ${index + 1} não é string/null.`,
      );
      assert(
        swatch.image_url === undefined || swatch.image_url === null || typeof swatch.image_url === 'string',
        `Contrato inválido: image_url do swatch ${swatchIndex + 1} do produto ${index + 1} não é string/null.`,
      );
    }
  }

  return {
    inspectedRows: rows.length,
    columns: EXPECTED_CATALOG_COLUMNS.length,
    warnings: { blankSwatchNames, duplicateSwatchNames },
  };
}

export function validateCategoriesContract(rows) {
  assert(Array.isArray(rows), 'Contrato inválido: a resposta de categories não é uma lista.');
  assert(rows.length > 0, 'Contrato inconclusivo: categories não devolveu categoria ativa alguma.');
  for (const [index, value] of rows.entries()) {
    assert(value !== null && typeof value === 'object' && !Array.isArray(value), `Contrato inválido: categoria ${index + 1} não é um objeto.`);
    const columns = Object.keys(value).sort((left, right) => left.localeCompare(right));
    assert(
      sameValues(columns, EXPECTED_CATEGORY_COLUMNS),
      `Drift no contrato de categories: categoria ${index + 1} devolveu [${columns.join(', ')}]; esperado [${EXPECTED_CATEGORY_COLUMNS.join(', ')}].`,
    );
    assert(typeof value.id === 'string' && UUID_PATTERN.test(value.id), `Contrato inválido: categoria ${index + 1} sem UUID.`);
    assert(typeof value.name === 'string' && value.name.trim().length > 0, `Contrato inválido: categoria ${index + 1} sem nome.`);
    assert(
      value.parent_id === null || (typeof value.parent_id === 'string' && UUID_PATTERN.test(value.parent_id)),
      `Contrato inválido: parent_id da categoria ${index + 1} não é UUID/null.`,
    );
  }
  const rootCategories = rows.filter((row) => row.parent_id === null).length;
  assert(rootCategories > 0, 'Contrato inválido: categories não tem categoria raiz ativa (parent_id nulo) para o menu do site.');
  return { inspectedCategories: rows.length, rootCategories };
}

export function validateTechniquesContract(rows) {
  assert(Array.isArray(rows), 'Contrato inválido: a resposta de v_site_product_techniques não é uma lista.');
  assert(rows.length > 0, 'Contrato inconclusivo: v_site_product_techniques não devolveu linha alguma.');
  for (const [index, row] of rows.entries()) {
    assert(row !== null && typeof row === 'object' && !Array.isArray(row), `Contrato inválido: técnica ${index + 1} não é um objeto.`);
    const columns = Object.keys(row).sort((left, right) => left.localeCompare(right));
    const forbidden = columns.filter(isForbiddenKey);
    assert(forbidden.length === 0, `Contrato inseguro: técnica ${index + 1} expõe colunas proibidas: ${forbidden.join(', ')}.`);
    assert(
      sameValues(columns, EXPECTED_TECHNIQUE_COLUMNS),
      `Drift no contrato de v_site_product_techniques: técnica ${index + 1} devolveu [${columns.join(', ')}]; esperado [${EXPECTED_TECHNIQUE_COLUMNS.join(', ')}].`,
    );
    for (const column of ['sku', 'tecnica', 'nome_amigavel', 'area']) {
      assert(typeof row[column] === 'string' && row[column].trim().length > 0, `Contrato inválido: técnica ${index + 1} sem ${column}.`);
    }
    assert(row.area_nome === null || typeof row.area_nome === 'string', `Contrato inválido: area_nome da técnica ${index + 1} não é string/null.`);
    for (const column of ['cores_maximas', 'minimo_unidades', 'prazo_dias_uteis']) {
      assert(row[column] === null || (Number.isInteger(row[column]) && row[column] >= 0), `Contrato inválido: ${column} da técnica ${index + 1} não é inteiro não negativo/null.`);
    }
  }
  return { inspectedTechniques: rows.length };
}

function isTransientStatus(status, { retryOnAuth401 = false } = {}) {
  // 401 é transitório somente para leituras desta sonda pública (a camada Auth do
  // Supabase pode devolvê-lo em pico mesmo com chave válida). A sonda de coluna
  // proibida e o modo default não o tratam como transitório para não mascarar uma
  // recusa real de autorização.
  if (status >= 500 || status === 408 || status === 429) return true;
  return retryOnAuth401 && status === 401;
}

function isNetworkFailure(error) {
  return error instanceof TypeError || error?.name === 'TimeoutError' || error?.name === 'AbortError';
}

function describeNetworkFailure(error) {
  return error?.cause?.code ?? error?.cause?.message ?? `${error?.name ?? 'Error'}: ${error?.message ?? error}`;
}

async function request(fetchImplementation, url, headers, resource, retryDelaysMs, options = {}) {
  for (let attempt = 0; ; attempt += 1) {
    let response;
    let failure;
    try {
      response = await fetchImplementation(url, { headers, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    } catch (error) {
      if (!isNetworkFailure(error)) throw error;
      failure = error;
    }
    if (failure === undefined && !isTransientStatus(response.status, options)) return response;
    if (attempt >= retryDelaysMs.length) {
      if (failure === undefined) return response;
      throw new Error(`Contrato indisponível: falha de rede ao consultar ${resource} após ${attempt + 1} tentativa(s) (${describeNetworkFailure(failure)}).`);
    }
    await response?.body?.cancel().catch(() => {});
    await new Promise((resolve) => { setTimeout(resolve, retryDelaysMs[attempt]); });
  }
}

function catalogConfig() {
  const rawUrl = process.env.VITE_SUPABASE_URL?.trim();
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  assert(rawUrl, 'VITE_SUPABASE_URL ausente.');
  let isPublicKey = Boolean(key?.startsWith('sb_publishable_'));
  if (!isPublicKey && key?.split('.').length === 3) {
    try {
      const payload = JSON.parse(Buffer.from(key.split('.')[1] ?? '', 'base64url').toString('utf8'));
      isPublicKey = payload?.role === 'anon';
    } catch {
      isPublicKey = false;
    }
  }
  assert(isPublicKey, 'VITE_SUPABASE_PUBLISHABLE_KEY ausente ou privilegiada.');
  let origin;
  try {
    origin = new URL(rawUrl).origin;
  } catch {
    throw new Error('VITE_SUPABASE_URL inválida: não é uma URL absoluta.');
  }
  assert(origin === CANONICAL_CATALOG_ORIGIN, `Alvo recusado: esperado ${CANONICAL_CATALOG_ORIGIN}; recebido ${origin}.`);
  return { origin, key };
}

async function fetchExactCount(fetchImplementation, origin, key, resource, activeOnly, retryDelaysMs) {
  const url = new URL(`/rest/v1/${resource}`, origin);
  url.searchParams.set('select', 'id');
  if (activeOnly) url.searchParams.set('is_active', 'eq.true');
  url.searchParams.set('limit', '1');
  const response = await request(
    fetchImplementation,
    url,
    { apikey: key, Authorization: `Bearer ${key}`, Accept: 'application/json', Prefer: 'count=exact' },
    resource,
    retryDelaysMs,
    { retryOnAuth401: true },
  );
  if (!response.ok) throw new Error(`Contrato inconclusivo: ${resource} respondeu HTTP ${response.status}.`);
  return exactCount(response, resource);
}

async function probeForbiddenSelections(fetchImplementation, origin, key, retryDelaysMs) {
  for (const column of FORBIDDEN_PROBE_COLUMNS) {
    const url = new URL('/rest/v1/v_site_products_public', origin);
    url.searchParams.set('select', `id,${column}`);
    url.searchParams.set('limit', '1');
    const response = await request(
      fetchImplementation,
      url,
      { apikey: key, Authorization: `Bearer ${key}`, Accept: 'application/json' },
      'v_site_products_public',
      retryDelaysMs,
    );
    assert(!response.ok, `Contrato inseguro: a coluna proibida ${column} pode ser selecionada explicitamente.`);
    // Só uma recusa do próprio PostgREST (4xx) prova que a coluna não pode ser lida;
    // um 5xx ou 429 não diz nada sobre o contrato e não pode contar como aprovação.
    assert(
      response.status >= 400 && response.status < 500 && !isTransientStatus(response.status),
      `Contrato inconclusivo: a sonda da coluna proibida ${column} respondeu HTTP ${response.status}.`,
    );
  }
}

async function scanCatalog(fetchImplementation, origin, key, baselineTotal, retryDelaysMs) {
  let inspectedRows = 0;
  let lastId = '';
  let siteTotal = null;
  let requests = 0;
  const seenProductIds = new Set();
  const warnings = { blankSwatchNames: 0, duplicateSwatchNames: 0 };

  // Uma resposta não vazia sempre avança ao menos um UUID. O total observado
  // define o limite superior, independentemente do max-rows do PostgREST.
  while (requests <= Math.max(siteTotal ?? 0, baselineTotal)) {
    requests += 1;
    const url = new URL('/rest/v1/v_site_products_public', origin);
    url.searchParams.set('select', '*');
    // A view deve aplicar o isolamento. Não filtre is_active aqui: isso esconderia
    // uma regressão que passasse a publicar produtos inativos.
    url.searchParams.set('order', 'id.asc');
    url.searchParams.set('limit', String(CATALOG_PAGE_SIZE));
    // Cursor imutável por UUID: evita saltos de offset se o catálogo mudar
    // enquanto a leitura percorre as páginas e funciona mesmo com max-rows baixo.
    if (lastId) url.searchParams.set('id', `gt.${lastId}`);
    const response = await request(
      fetchImplementation,
      url,
      {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
        ...(siteTotal === null ? { Prefer: 'count=exact' } : {}),
      },
      'v_site_products_public',
      retryDelaysMs,
      { retryOnAuth401: true },
    );
    if (!response.ok) throw new Error(`Contrato indisponível: v_site_products_public respondeu HTTP ${response.status}.`);
    if (siteTotal === null) siteTotal = exactCount(response, 'v_site_products_public');
    const rows = await response.json().catch(() => null);
    assert(Array.isArray(rows), 'Contrato inválido: a resposta do catálogo não é uma lista.');
    if (rows.length === 0) {
      assert(inspectedRows > 0, 'Contrato inconclusivo: a origem não devolveu produto algum para inspeção.');
      assert(inspectedRows === siteTotal, `Contrato inválido: a paginação inspecionou ${inspectedRows} de ${siteTotal} linhas públicas.`);
      assert(siteTotal === baselineTotal, `Contrato incompleto: v_site_products_public expõe ${siteTotal} de ${baselineTotal} produtos ativos da referência pública.`);
      return { inspectedRows, columns: EXPECTED_CATALOG_COLUMNS.length, warnings, siteTotal };
    }
    const result = validateCatalogPublicContract(rows, { seenProductIds });
    inspectedRows += result.inspectedRows;
    warnings.blankSwatchNames += result.warnings.blankSwatchNames;
    warnings.duplicateSwatchNames += result.warnings.duplicateSwatchNames;
    const pageLastId = rows.at(-1)?.id;
    assert(typeof pageLastId === 'string' && (!lastId || pageLastId > lastId), 'Contrato inválido: paginação do catálogo não avançou por UUID.');
    lastId = pageLastId;
  }

  throw new Error(`Contrato inconclusivo: paginação não terminou após ${requests} requisições para ${siteTotal ?? baselineTotal} linhas observadas.`);
}

export async function checkCatalogPublicContract(fetchImplementation = fetch, { retryDelaysMs = DEFAULT_RETRY_DELAYS_MS } = {}) {
  const { origin, key } = catalogConfig();
  let lastDrift = '';

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const baselineBefore = await fetchExactCount(fetchImplementation, origin, key, 'v_products_public', true, retryDelaysMs);
    const scan = await scanCatalog(fetchImplementation, origin, key, baselineBefore, retryDelaysMs);
    const siteAfter = await fetchExactCount(fetchImplementation, origin, key, 'v_site_products_public', false, retryDelaysMs);
    const baselineAfter = await fetchExactCount(fetchImplementation, origin, key, 'v_products_public', true, retryDelaysMs);
    if (scan.siteTotal === siteAfter && baselineBefore === baselineAfter && siteAfter === baselineAfter) {
      await probeForbiddenSelections(fetchImplementation, origin, key, retryDelaysMs);
      return { inspectedRows: scan.inspectedRows, columns: scan.columns, warnings: scan.warnings };
    }
    lastDrift = `tentativa ${attempt}: site ${scan.siteTotal}→${siteAfter}; referência ${baselineBefore}→${baselineAfter}`;
  }

  throw new Error(`Contrato inconclusivo: catálogo mudou durante duas varreduras (${lastDrift}).`);
}

export async function checkCatalogCategoriesContract(fetchImplementation = fetch, { retryDelaysMs = DEFAULT_RETRY_DELAYS_MS } = {}) {
  const { origin, key } = catalogConfig();
  // A mesma consulta de fetchAllCategories no site: se a tabela perder uma coluna, o filtro
  // is_active ou a ordenação, o PostgREST responde 4xx aqui antes de quebrar o menu.
  const url = new URL('/rest/v1/categories', origin);
  url.searchParams.set('select', EXPECTED_CATEGORY_COLUMNS.join(','));
  url.searchParams.set('is_active', 'eq.true');
  url.searchParams.set('order', 'name.asc');
  url.searchParams.set('limit', String(CATEGORY_PAGE_LIMIT));
  const response = await request(
    fetchImplementation,
    url,
    { apikey: key, Authorization: `Bearer ${key}`, Accept: 'application/json', Prefer: 'count=exact' },
    'categories',
    retryDelaysMs,
    { retryOnAuth401: true },
  );
  if (!response.ok) throw new Error(`Contrato indisponível: categories respondeu HTTP ${response.status}.`);
  const total = exactCount(response, 'categories');
  assert(total <= CATEGORY_PAGE_LIMIT, `Contrato incompleto: categories tem ${total} categorias ativas e o site lê no máximo ${CATEGORY_PAGE_LIMIT}.`);
  const result = validateCategoriesContract(await response.json().catch(() => null));
  assert(result.inspectedCategories === total, `Contrato inválido: categories devolveu ${result.inspectedCategories} de ${total} categorias ativas.`);
  return result;
}

export async function checkCatalogTechniquesContract(fetchImplementation = fetch, { retryDelaysMs = DEFAULT_RETRY_DELAYS_MS } = {}) {
  const { origin, key } = catalogConfig();
  // Z-148: uma página basta, porque as colunas são as mesmas em todas as linhas; ler com a chave
  // pública também prova o GRANT SELECT a anon.
  const url = new URL('/rest/v1/v_site_product_techniques', origin);
  url.searchParams.set('select', '*');
  url.searchParams.set('limit', String(TECHNIQUE_SAMPLE_SIZE));
  const response = await request(
    fetchImplementation,
    url,
    { apikey: key, Authorization: `Bearer ${key}`, Accept: 'application/json', Prefer: 'count=exact' },
    'v_site_product_techniques',
    retryDelaysMs,
    { retryOnAuth401: true },
  );
  if (!response.ok) throw new Error(`Contrato indisponível: v_site_product_techniques respondeu HTTP ${response.status}.`);
  const totalTechniques = exactCount(response, 'v_site_product_techniques');
  return { ...validateTechniquesContract(await response.json().catch(() => null)), totalTechniques };
}

async function runCli() {
  const result = await checkCatalogPublicContract();
  process.stdout.write(`Contrato público aprovado: ${result.columns} colunas, ${result.inspectedRows} produtos inspecionados, nenhuma coluna proibida.\n`);
  if (result.warnings.blankSwatchNames || result.warnings.duplicateSwatchNames) {
    process.stdout.write(`Avisos de qualidade da origem: ${result.warnings.blankSwatchNames} swatch(es) sem nome e ${result.warnings.duplicateSwatchNames} nome(s) duplicado(s).\n`);
  }
  const categories = await checkCatalogCategoriesContract();
  process.stdout.write(`Contrato de categories aprovado: ${categories.inspectedCategories} categorias ativas (${categories.rootCategories} raízes), colunas ${EXPECTED_CATEGORY_COLUMNS.join(', ')}.\n`);
  const techniques = await checkCatalogTechniquesContract();
  process.stdout.write(`Contrato de v_site_product_techniques aprovado: ${techniques.totalTechniques} linhas (${techniques.inspectedTechniques} inspecionadas), colunas ${EXPECTED_TECHNIQUE_COLUMNS.join(', ')}.\n`);
}

function isMainModule() {
  // realpath: por um caminho com symlink, argv[1] difere de import.meta.url e a sonda
  // sairia com código 0 sem consultar nada.
  try {
    return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMainModule()) {
  runCli().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  });
}
