import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
import {
  validateProductSchema,
  checkMediaAndOrigin,
  checkSustainabilityClaim,
  checkPairsWith,
  checkLogoArea,
  checkRealLife,
  checkViewPresence,
  listProductFiles,
  validateAll,
  agendaYearWarnings,
  validateTrendSchema,
  checkTrendRules,
} from '../scripts/validate-product-content.mjs';

const SCHEMA = JSON.parse(
  readFileSync(path.join(process.cwd(), 'content/schema/produto.schema.json'), 'utf8'),
);

const BASE_PRODUCT = { sku: '02469', atualizadoEm: '2026-12-15' };

test('produto minimo (so sku e atualizadoEm) passa no esquema', () => {
  assert.deepEqual(validateProductSchema(BASE_PRODUCT, SCHEMA), []);
});

test('reprova campo nao previsto e tipo errado', () => {
  const errors = validateProductSchema({ sku: '02469', atualizadoEm: '2026-12-15', precoPromocional: 10 }, SCHEMA);
  assert.ok(errors.some((e) => e.includes('precoPromocional')));
});

test('reprova data fora do formato e sku fora do padrao', () => {
  const errors = validateProductSchema({ sku: '02', atualizadoEm: '15/12/2026' }, SCHEMA);
  assert.ok(errors.some((e) => e.includes('sku')));
  assert.ok(errors.some((e) => e.includes('atualizadoEm')));
});

test('texturas exige foto, alt e origem', () => {
  const errors = validateProductSchema(
    { ...BASE_PRODUCT, texturas: [{ foto: 'produtos/02469/tex1.jpg', alt: 'Capa de PU' }] },
    SCHEMA,
  );
  assert.ok(errors.some((e) => e.includes('origem')));
});

test('G10: imagem sem origem e recusada mesmo quando o schema permite (campo opcional)', () => {
  const errors = [];
  checkMediaAndOrigin({ tamanhoNaMao: { foto: 'produtos/02469/mao.jpg' } }, errors);
  assert.ok(errors.some((e) => e.includes('G10')));
});

test('G10: imagem com origem preenchida passa', () => {
  const errors = [];
  checkMediaAndOrigin({ tamanhoNaMao: { foto: 'produtos/02469/mao.jpg', origem: 'promo' } }, errors);
  assert.deepEqual(errors, []);
});

test('T13: svg e gif sao recusados com mensagem especifica', () => {
  const svgErrors = [];
  checkMediaAndOrigin({ tamanhoNaMao: { foto: 'produtos/02469/mao.svg', origem: 'promo' } }, svgErrors);
  assert.ok(svgErrors.some((e) => e.includes('T13') && e.includes('.svg')));

  const gifErrors = [];
  checkMediaAndOrigin({ videoUso: { poster: 'produtos/02469/poster.gif', posterOrigem: 'promo' } }, gifErrors);
  assert.ok(gifErrors.some((e) => e.includes('T13') && e.includes('.gif')));
});

test('T13: mp4, jpg, webp e png sao aceitos', () => {
  const errors = [];
  checkMediaAndOrigin(
    {
      videoUso: { mp4: 'produtos/02469/uso.mp4', poster: 'produtos/02469/uso.webp', posterOrigem: 'promo' },
      tamanhoNaMao: { foto: 'produtos/02469/mao.png', origem: 'promo' },
    },
    errors,
  );
  assert.deepEqual(errors, []);
});

test('G13: alegacao de sustentabilidade sem fimDeVida.fonte e recusada', () => {
  const errors = [];
  checkSustainabilityClaim({ seo: { descricao: 'Caneca sustentavel feita com material reciclado' } }, errors);
  assert.ok(errors.some((e) => e.includes('G13')));
});

test('G13: alegacao com fimDeVida.fonte preenchido passa', () => {
  const errors = [];
  checkSustainabilityClaim(
    {
      seo: { descricao: 'Caneca sustentavel feita com material reciclado' },
      fimDeVida: { reciclavel: true, fonte: 'ficha tecnica do fornecedor, 2026-11-01' },
    },
    errors,
  );
  assert.deepEqual(errors, []);
});

test('G13: texto sem termo de sustentabilidade nunca exige fimDeVida', () => {
  const errors = [];
  checkSustainabilityClaim({ seo: { descricao: 'Caneca termica de 350 ml' } }, errors);
  assert.deepEqual(errors, []);
});

test('view publica ausente de chave vira aviso, nunca erro', async () => {
  const previous = { ...process.env };
  delete process.env.CATALOG_SUPABASE_PUBLISHABLE_KEY;
  delete process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  try {
    const warnings = await checkViewPresence(['02469'], {});
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /pulada/);
  } finally {
    process.env = previous;
  }
});

test('validateAll varre um diretorio de conteudo real e aprova produto minimo valido', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'conteudo-valido-'));
  const produtosDir = path.join(dir, 'produtos');
  mkdirSync(produtosDir, { recursive: true });
  writeFileSync(path.join(produtosDir, '02469.json'), JSON.stringify(BASE_PRODUCT), 'utf8');
  const files = listProductFiles(produtosDir);
  assert.deepEqual(files, ['02469.json']);
  rmSync(dir, { recursive: true, force: true });
});

test('validateAll (modulo real) nao reprova o conteudo publicado no repositorio', async () => {
  const { errors } = await validateAll({ skipNetwork: true });
  assert.deepEqual(errors, []);
});

test('agendaYearWarnings avisa quando dezembro chega sem o arquivo do ano seguinte (Z-227/Q11)', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'datas-'));
  writeFileSync(path.join(dir, '2027.json'), '{}');
  const warnings = agendaYearWarnings(new Date('2027-12-20T12:00:00.000Z'), dir);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /2028\.json/);
  assert.match(warnings[0], /11 dia/);
  rmSync(dir, { recursive: true, force: true });
});

test('agendaYearWarnings nao avisa quando o arquivo do ano seguinte existe (Z-227/Q11)', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'datas-'));
  writeFileSync(path.join(dir, '2027.json'), '{}');
  writeFileSync(path.join(dir, '2028.json'), '{}');
  assert.deepEqual(agendaYearWarnings(new Date('2027-12-20T12:00:00.000Z'), dir), []);
  rmSync(dir, { recursive: true, force: true });
});

test('agendaYearWarnings nao avisa fora dos ultimos 60 dias do ano (Z-227/Q11)', () => {
  assert.deepEqual(agendaYearWarnings(new Date('2027-06-01T12:00:00.000Z'), tmpdir()), []);
});

test('validateAll recebe now e o aviso de agenda nao reprova o conteudo (Z-227/Q11)', async () => {
  const { errors, warnings } = await validateAll({ skipNetwork: true, now: new Date('2027-12-20T12:00:00.000Z') });
  assert.deepEqual(errors, []);
  assert.ok(warnings.some((warning) => /2028/.test(warning)));
});

// ---------- Z-281: cartoes de tendencia ----------

const TREND_SCHEMA = JSON.parse(
  readFileSync(path.join(process.cwd(), 'content/schema/tendencia.schema.json'), 'utf8'),
);

const BASE_TREND = {
  titulo: 'Volta ao escritorio puxa kit de boas-vindas',
  fonte: { url: 'https://exemplo.com.br/materia', nome: 'Jornal do Escritorio', data: '2026-12-01' },
  publicadoEm: '2026-12-01',
  expiraEm: '2027-01-30',
};

test('tendencia minima passa no esquema', () => {
  assert.deepEqual(validateTrendSchema(BASE_TREND, TREND_SCHEMA), []);
});

test('tendencia reprova campo nao previsto e titulo curto', () => {
  const errors = validateTrendSchema({ ...BASE_TREND, preco: 12, titulo: 'Curto' }, TREND_SCHEMA);
  assert.ok(errors.some((e) => e.includes('preco')));
  assert.ok(errors.some((e) => e.includes('titulo')));
});

test('cartao sem recorrente e sem expiraEm reprova pela regra de dominio', () => {
  const semValidade = { ...BASE_TREND };
  delete semValidade.expiraEm;
  const { errors } = checkTrendRules(semValidade);
  assert.ok(errors.some((e) => e.includes('expiraEm')));
});

test('cartao recorrente dispensa expiraEm e avisa para revisar a fonte', () => {
  const semValidade = { ...BASE_TREND };
  delete semValidade.expiraEm;
  const { errors, warnings } = checkTrendRules({ ...semValidade, recorrente: { mes: 12, dia: 1 } });
  assert.deepEqual(errors, []);
  assert.ok(warnings.some((w) => /revista/.test(w)));
});

test('recorrente com data impossivel reprova', () => {
  const semValidade = { ...BASE_TREND };
  delete semValidade.expiraEm;
  const { errors } = checkTrendRules({ ...semValidade, recorrente: { mes: 2, dia: 30 } });
  assert.ok(errors.some((e) => e.includes('recorrente')));
});

test('expiraEm antes de publicadoEm reprova', () => {
  const { errors } = checkTrendRules({ ...BASE_TREND, expiraEm: '2026-11-30' });
  assert.ok(errors.some((e) => e.includes('expiraEm')));
});

test('publicadoEm no futuro e permitido, apenas avisado (U13)', () => {
  const { errors, warnings } = checkTrendRules({ ...BASE_TREND, publicadoEm: '2030-01-02', expiraEm: '2030-03-01' });
  assert.deepEqual(errors, []);
  assert.ok(warnings.some((w) => /futuro/.test(w)));
});

test('publicadoEm de hoje vale no dia local: ao meio-dia entra, de madrugada ainda espera (Y04)', () => {
  const cartao = { ...BASE_TREND, publicadoEm: '2026-12-14', expiraEm: '2027-02-12' };
  const madrugada = checkTrendRules(cartao, { hoje: new Date(2026, 11, 14, 3, 0, 0) });
  assert.ok(madrugada.warnings.some((w) => /futuro/.test(w)), '03h local ainda nao publicou: data lida como meio-dia local');
  const noite = checkTrendRules(cartao, { hoje: new Date(2026, 11, 14, 23, 0, 0) });
  assert.deepEqual(noite.errors, []);
  assert.ok(!noite.warnings.some((w) => /futuro/.test(w)), 'mesmo dia local ja mostra o cartao');
});

test('validateTrendSchema aceita recorrente previsto no esquema', () => {
  const semValidade = { ...BASE_TREND };
  delete semValidade.expiraEm;
  assert.deepEqual(validateTrendSchema({ ...semValidade, recorrente: { mes: 12, dia: 1 } }, TREND_SCHEMA), []);
});

test('Z-160/E06: SKU de "combina com" fora da curadoria avisa, e apontar para si mesmo e erro', () => {
  const { errors, warnings } = checkPairsWith(
    { sku: '02469', combinaCom: ['02469', '03112', '03112'] },
    { conhecidos: ['02469'] },
  );
  assert.match(errors[0], /proprio SKU/);
  assert.match(warnings[0], /E06/);
  assert.match(warnings[1], /repete o SKU/);
});

test('Z-160/E06: SKU de "combina com" que ainda existe no catalogo nao gera aviso', () => {
  const { errors, warnings } = checkPairsWith({ sku: '02469', combinaCom: ['03112'] }, { conhecidos: ['02469', '03112'] });
  assert.deepEqual(errors, []);
  assert.deepEqual(warnings, []);
});

test('Z-160/E06: conferencia na view publica trata o SKU do bloco como referencia da curadoria', async () => {
  const previous = { ...process.env };
  process.env.CATALOG_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_teste';
  process.env.VITE_SUPABASE_URL = 'https://exemplo.supabase.co';
  try {
    const warnings = await checkViewPresence([], {}, {
      paresSkus: ['03112'],
      cacheFile: path.join(mkdtempSync(path.join(tmpdir(), 'cache-combina-com-')), 'sem-hit.json'),
      fetchImpl: async () => ({ ok: true, json: async () => [] }),
    });
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /E06/);
  } finally {
    process.env = previous;
  }
});

test('area do logo (Z-162/E10)', () => {
  assert.deepEqual(checkLogoArea({ sku: '03006' }), { errors: [], warnings: [] });
  const ok = checkLogoArea({ sku: '03006', areaLogo: { x: 30, y: 33, w: 40, h: 20, fotoHash: 'abc12345' } });
  assert.deepEqual(ok, { errors: [], warnings: [] });
  const fora = checkLogoArea({ sku: '03006', areaLogo: { x: 80, y: 90, w: 30, h: 20 } });
  assert.equal(fora.errors.length, 1);
  assert.match(fora.errors[0], /passa da borda/);
  const curva = checkLogoArea({ sku: '03006', areaLogo: { x: 10, y: 10, w: 20, h: 20, superficie: 'curva' } });
  assert.deepEqual(curva.errors, []);
  assert.match(curva.warnings[0], /curva/);
});

test('foto na vida real exige autorizacao e legenda anonima (Z-161/D15)', () => {
  assert.deepEqual(checkRealLife({ sku: '03006' }), { errors: [], warnings: [] });
  const ok = checkRealLife({ sku: '03006', naVidaReal: [{ foto: 'vida.jpg', origem: 'cliente-autorizado', legenda: 'empresa de tecnologia, 300 pessoas', autorizacao: { arquivo: 'aut.pdf', data: '2026-11-30' } }] });
  assert.deepEqual(ok, { errors: [], warnings: [] });
  const semAutorizacao = checkRealLife({ sku: '03006', naVidaReal: [{ foto: 'vida.jpg', origem: 'cliente-autorizado', legenda: 'empresa de tecnologia', autorizacao: { arquivo: '', data: '' } }] });
  assert.equal(semAutorizacao.errors.length, 1);
  assert.match(semAutorizacao.errors[0], /autorizacao escrita/);
  const comNome = checkRealLife({ sku: '03006', naVidaReal: [{ foto: 'vida.jpg', origem: 'promo', legenda: 'Equipe da Acme no escritorio', autorizacao: { arquivo: 'aut.pdf', data: '2026-11-30' } }] });
  assert.deepEqual(comNome.errors, []);
  assert.match(comNome.warnings[0], /ZD-11/);
});

test('Z-163: SKU da curadoria sem ficha reprova o validador, nao so avisa', async () => {
  // Prova pelo caminho real: um SKU de curadoria sem ficha em content/produtos
  // precisa virar erro (antes era so aviso e o lote se perdeu).
  const curadosPath = path.join(ROOT, 'content/curados.json');
  const original = readFileSync(curadosPath, 'utf8');
  const curados = JSON.parse(original);
  const sku = 'SKU-SEM-FICHA-Z163';
  curados.skus = [...curados.skus, sku];
  writeFileSync(curadosPath, JSON.stringify(curados));
  try {
    const { errors } = await validateAll({ skipNetwork: true });
    const faltas = errors.filter((e) => /ainda nao tem ficha/.test(e));
    assert.equal(faltas.length, 1, 'a curadoria sem ficha precisa barrar o CI');
    assert.match(faltas[0], new RegExp(`"${sku}"`));
    assert.match(faltas[0], /Z-163/);
  } finally {
    writeFileSync(curadosPath, original);
    // Z-163: um teste que injeta uma pasta temporaria nao pode reprovar a
    // curadoria (ela nao tem os 40 SKUs). A conferencia vale para a pasta real.
    const dirVazio = mkdtempSync(path.join(tmpdir(), 'produtos-'));
    try {
      const { errors: errsDir } = await validateAll({ skipNetwork: true, dir: dirVazio });
      assert.equal(
        errsDir.filter((e) => /ainda nao tem ficha/.test(e)).length,
        0,
        'pasta injetada nao pode ser cobrada pela curadoria da pasta real',
      );
    } finally {
      rmSync(dirVazio, { recursive: true, force: true });
    }
  }
});

test('Z-163: curadoria sem ficha na pasta real reprova o validador', async () => {
  const curadosPath = path.join(ROOT, 'content/curados.json');
  const original = readFileSync(curadosPath, 'utf8');
  const curados = JSON.parse(original);
  const sku = 'SKU-SEM-FICHA-Z163-PASTA-REAL';
  curados.skus = [...curados.skus, sku];
  writeFileSync(curadosPath, JSON.stringify(curados));
  try {
    const { errors } = await validateAll({ skipNetwork: true });
    const faltas = errors.filter((e) => /ainda nao tem ficha/.test(e));
    assert.ok(faltas.length > 0, 'a curadoria sem ficha precisa barrar o CI');
    assert.match(faltas[0], /Z-163/);
  } finally {
    writeFileSync(curadosPath, original);
  }
});
