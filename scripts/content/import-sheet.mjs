#!/usr/bin/env node
// Z-004: a planilha e o caminho curto para marketing preencher o conteudo por SKU
// sem editar JSON na mao. Este script le `content/planilha-modelo.csv` (ou o
// arquivo indicado) e escreve `content/produtos/<sku>.json` no formato do Anexo A.
//
// Regras que o script aplica, e nao o schema: `sku` e `atualizadoEm` sao
// obrigatorios; campo vazio sai do JSON em vez de virar string vazia (o schema
// exige minimo de caracteres quando o campo existe); lista usa `|` como
// separador e cada item de lista composta usa `~` entre os campos do item, na
// ordem documentada (`foto~alt`, `id~amostra~serveParaLogoPequeno`).
// O schema (`content/schema/produto.schema.json`) continua sendo a autoridade
// final e roda no verificador de conteudo (Z-137).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DEFAULT_SHEET = path.join(ROOT, 'content', 'planilha-modelo.csv');
const DEFAULT_OUT = path.join(ROOT, 'content', 'produtos');

const COLUMNS = [
  'sku', 'atualizadoEm', 'seo_titulo', 'seo_descricao',
  'video_mp4', 'video_poster', 'video_legenda', 'video_duracaoS',
  'mao_foto', 'texturas', 'tecnicas', 'vida_resumo', 'vida_umDia',
  'vida_umaSemana', 'vida_umMes', 'indice_valor', 'indice_fonte',
  'combina_com', 'area_x', 'area_y', 'area_w', 'area_h', 'area_rotacao', 'area_superficie',
];

function splitLine(line, separator) {
  const cells = [];
  let current = '';
  let quoted = false;
  for (const char of line) {
    if (char === '"') { quoted = !quoted; continue; }
    if (char === separator && !quoted) { cells.push(current); current = ''; continue; }
    current += char;
  }
  cells.push(current);
  return cells.map((cell) => cell.trim());
}

export function parseSheet(text) {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '');
  if (lines.length === 0) throw new Error('planilha vazia');
  const separator = lines[0].includes(';') ? ';' : ',';
  const header = splitLine(lines[0], separator);
  const missing = ['sku', 'atualizadoEm'].filter((column) => !header.includes(column));
  if (missing.length > 0) throw new Error(`planilha sem coluna obrigatoria: ${missing.join(', ')}`);
  return lines.slice(1).map((line) => {
    const cells = splitLine(line, separator);
    // Linha de exemplo recem-copiada do modelo nao e erro: fica fora do import.
    if (/^[#;]|^exemplo$/i.test(cells[0] ?? '')) return null;
    return Object.fromEntries(header.map((column, index) => [column, cells[index] ?? '']));
  }).filter(Boolean);
}

const empty = (value) => value === undefined || value === null || String(value).trim() === '';
const list = (value) => (empty(value) ? [] : String(value).split('|').map((item) => item.trim()).filter(Boolean));
const number = (value) => (empty(value) ? undefined : Number(String(value).replace(',', '.')));

// Campo vazio na planilha nao vira `""` no JSON: o schema exige minimo quando o
// campo existe, e string vazia seria arquivo reprovado pelo verificador.
function compact(object) {
  return Object.fromEntries(
    Object.entries(object).filter(([, value]) => value !== undefined && String(value).trim() !== ''),
  );
}

export function rowToProduct(row) {
  if (empty(row.sku)) throw new Error('linha sem sku');
  if (empty(row.atualizadoEm)) throw new Error(`SKU ${row.sku} sem atualizadoEm`);
  const product = {
    sku: row.sku.trim(),
    atualizadoEm: row.atualizadoEm.trim(),
  };
  const seo = compact({ titulo: row.seo_titulo, descricao: row.seo_descricao });
  if (Object.keys(seo).length > 0) product.seo = seo;

  const videoUso = compact({
    mp4: row.video_mp4,
    poster: row.video_poster,
    legenda: row.video_legenda,
    duracaoS: number(row.video_duracaoS),
  });
  if (Object.keys(videoUso).length > 0) product.videoUso = videoUso;

  // G10: toda imagem leva origem. A planilha so importa foto de producao
  // propria da Promo; foto de cliente autorizado entra a mao, direto no JSON.
  if (!empty(row.mao_foto)) product.tamanhoNaMao = { foto: row.mao_foto, origem: 'promo' };

  const texturas = list(row.texturas).map((item) => {
    const [foto, alt] = item.split('~');
    return compact({ foto, alt, origem: empty(foto) ? undefined : 'promo' });
  });
  if (texturas.length > 0) product.texturas = texturas;

  const tecnicas = list(row.tecnicas).map((item) => {
    const [id, amostra, serveParaLogoPequeno] = item.split('~');
    return compact({
      id,
      amostra,
      amostraOrigem: empty(amostra) ? undefined : 'promo',
      serveParaLogoPequeno: empty(serveParaLogoPequeno) ? undefined : /^(true|sim|1)$/i.test(serveParaLogoPequeno),
    });
  });
  if (tecnicas.length > 0) product.tecnicas = tecnicas;

  const vidaDoBrinde = compact({
    resumo: row.vida_resumo,
    umDia: row.vida_umDia,
    umaSemana: row.vida_umaSemana,
    umMes: row.vida_umMes,
  });
  if (Object.keys(vidaDoBrinde).length > 0) product.vidaDoBrinde = vidaDoBrinde;

  if (!empty(row.indice_valor) || !empty(row.indice_fonte)) {
    // Schema exige fonte junto do valor: o import falha aqui, cedo, em vez de
    // gerar arquivo que o verificador reprova depois.
    if (empty(row.indice_fonte)) throw new Error(`SKU ${row.sku}: indiceDeUso precisa de fonte`);
    product.indiceDeUso = { valor: Number(row.indice_valor), fonte: row.indice_fonte.trim() };
  }

  const combinaCom = list(row.combina_com);
  if (combinaCom.length > 0) product.combinaCom = combinaCom;

  if (!empty(row.area_x) || !empty(row.area_y) || !empty(row.area_w) || !empty(row.area_h)) {
    product.areaLogo = compact({
      x: number(row.area_x), y: number(row.area_y), w: number(row.area_w), h: number(row.area_h),
      rotacao: number(row.area_rotacao), superficie: row.area_superficie,
    });
  }
  return product;
}

export function importSheet(sheetPath = DEFAULT_SHEET, outDir = DEFAULT_OUT) {
  const rows = parseSheet(readFileSync(sheetPath, 'utf8'));
  mkdirSync(outDir, { recursive: true });
  const written = [];
  for (const row of rows) {
    const product = rowToProduct(row);
    const file = path.join(outDir, `${product.sku}.json`);
    writeFileSync(file, `${JSON.stringify(product, null, 2)}\n`, 'utf8');
    written.push(file);
  }
  return written;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [sheet = DEFAULT_SHEET, out = DEFAULT_OUT] = process.argv.slice(2);
  try {
    const written = importSheet(sheet, out);
    console.log(`${written.length} arquivo(s) de conteudo gerado(s) em ${path.relative(ROOT, out) || out}`);
  } catch (error) {
    console.error(`importacao reprovada: ${error.message}`);
    process.exit(1);
  }
}

export { COLUMNS, DEFAULT_OUT, DEFAULT_SHEET };
