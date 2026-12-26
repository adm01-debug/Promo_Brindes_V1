#!/usr/bin/env node
// Z-143: pipeline de midia do video de uso (gravacao local -> R2). Confere a
// proporcao 9:16, converte para H.264 720x1280 de ate 2 MB, normaliza o volume,
// queima a legenda, gera o poster e a folha de contato, envia ao R2 (API S3,
// assinatura SigV4 sem dependencia nova) e grava o caminho relativo no JSON do
// SKU. Precisa de ffmpeg e ffprobe na maquina de quem roda.
// Passo a passo em docs/conteudo/PIPELINE_MIDIA.md.
//
// Uso: node scripts/media/encode-and-upload.mjs SKU=arquivo [SKU=arquivo ...]
//        [--enviar] [--legenda "texto"] [--saida pasta] [--raiz pasta]
// Sem --enviar nada sai da maquina e nenhum JSON muda: so converte e monta a
// folha de contato para conferencia.
import { execFileSync } from 'node:child_process';
import { createHash, createHmac } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { validateProductSchema } from '../validate-product-content.mjs';
import { toLocalDateKey } from '../../shared/dates.ts';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
/** Fonte do site (Inter 600). WOFF e nao WOFF2: nem todo ffmpeg le WOFF2. */
const FONT_FILE = path.join(ROOT, 'node_modules/@fontsource/inter/files/inter-latin-600-normal.woff');

export const VIDEO = { width: 720, height: 1280, maxBytes: 2_000_000, fps: 30, audioKbps: 96, maxKbps: 2500 };
export const CAPTION_MAX = 40;
/** Suba quando mudar um parametro de conversao: o nome do arquivo muda e o cache de 1 ano nao segura a versao velha. */
const PRESET = 'v1';
export const R2_ENV = ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET'];
export const CACHE_CONTROL = 'public, max-age=31536000, immutable';
const CONTENT_TYPES = { mp4: 'video/mp4', jpg: 'image/jpeg' };
const SKU_PATTERN = /^[0-9A-Za-z-]{3,32}$/; // o mesmo de content/schema/produto.schema.json

// ---------- leitura e conferencia do arquivo gravado ----------

/** Resume a saida do ffprobe no tamanho *exibido* (celular grava deitado e marca a rotacao). */
export function probeSummary(probe) {
  const video = probe?.streams?.find((stream) => stream.codec_type === 'video' && !stream.disposition?.attached_pic);
  if (!video) throw new Error('arquivo sem faixa de video');
  const [sarX, sarY] = String(video.sample_aspect_ratio ?? '1:1').split(':').map(Number);
  let width = video.width * (sarX > 0 && sarY > 0 ? sarX / sarY : 1);
  let height = video.height;
  const rotation = video.side_data_list?.find((data) => data.rotation !== undefined)?.rotation ?? video.tags?.rotate ?? 0;
  if (Math.abs(Number(rotation)) % 180 === 90) [width, height] = [height, width];
  return {
    width: Math.round(width),
    height: Math.round(height),
    duration: Number(probe.format?.duration ?? video.duration),
    hasAudio: probe.streams.some((stream) => stream.codec_type === 'audio'),
  };
}

/** E02: so entra gravacao em pe, 9:16 (1% de folga para quem grava 1088x1920). */
export function assertRecording({ width, height, duration }) {
  if (!(Math.abs(width / height / (9 / 16) - 1) <= 0.01)) {
    throw new Error(`proporcao ${width}x${height} recusada: grave em pe, 9:16 (E02)`);
  }
  if (!(duration >= 1 && duration <= 30)) {
    throw new Error(`duracao de ${duration}s recusada: o video de uso tem de 1 a 30 segundos`);
  }
}

export function validateCaption(text) {
  if (text === undefined || text === null || String(text).trim() === '') return null;
  const caption = String(text).trim();
  if (/[\r\n]/.test(caption)) throw new Error('legenda com quebra de linha: use 1 linha so (G08)');
  if ([...caption].length > CAPTION_MAX) {
    throw new Error(`legenda com ${[...caption].length} caracteres: o limite queimado no video e ${CAPTION_MAX} (G08)`);
  }
  return caption;
}

// ---------- argumentos do ffmpeg ----------

export function targetKbps(duration, hasAudio) {
  const total = (VIDEO.maxBytes * 8 * 0.9) / duration / 1000;
  return Math.min(VIDEO.maxKbps, Math.floor(total - (hasAudio ? VIDEO.audioKbps : 0)));
}

// Branco sobre caixa preta a 65%: contraste de ~7:1 mesmo sobre fundo branco
// (AA pede 4,5:1). Posicao a 76% da altura, acima dos botoes de Reels/TikTok.
// O ffmpeg roda dentro da pasta de trabalho, entao fonte e texto vao por nome
// relativo, sem escapar caminho do Windows nem aspas da legenda.
function captionFilter(caption) {
  // 0,65 em por caractere cobre ate 40 maiusculas dentro dos 720 px.
  const size = Math.min(34, Math.floor(640 / ([...caption].length * 0.65)));
  return `drawtext=fontfile=fonte.woff:textfile=legenda.txt:expansion=none:fontsize=${size}`
    + ':fontcolor=white:box=1:boxcolor=black@0.65:boxborderw=14:x=(w-text_w)/2:y=h*0.76';
}

export function encodeArgs({ input, output, kbps, hasAudio, caption = null }) {
  const filters = [`scale=${VIDEO.width}:${VIDEO.height}`, 'setsar=1', ...(caption ? [captionFilter(caption)] : [])];
  return [
    '-hide_banner', '-loglevel', 'error', '-y', '-i', input,
    '-map', '0:v:0', ...(hasAudio ? ['-map', '0:a:0'] : []),
    // Sem metadados: video de celular carrega a localizacao de quem gravou.
    '-map_metadata', '-1',
    '-vf', filters.join(','), '-fpsmax', String(VIDEO.fps),
    '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'main', '-pix_fmt', 'yuv420p',
    '-crf', '23', '-maxrate', `${kbps}k`, '-bufsize', `${kbps * 2}k`,
    // E12: volume normalizado. O loudnorm sobe a amostragem, dai o -ar.
    ...(hasAudio
      ? ['-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', `${VIDEO.audioKbps}k`]
      : ['-an']),
    '-movflags', '+faststart', output,
  ];
}

function encodeWithinLimit({ run, input, output, info, caption, cwd }) {
  let kbps = targetKbps(info.duration, info.hasAudio);
  for (let attempt = 0; attempt < 4; attempt += 1) {
    run('ffmpeg', encodeArgs({ input, output, kbps, hasAudio: info.hasAudio, caption }), { cwd });
    if (statSync(output).size <= VIDEO.maxBytes) return;
    kbps = Math.floor(kbps * 0.75);
  }
  throw new Error(`video continua acima de ${VIDEO.maxBytes} bytes: grave um take mais curto`);
}

/** U08: miniatura com o SKU embaixo, todas numa imagem so — troca de arquivo aparece na revisao. */
function contactSheet({ run, items, output, cwd }) {
  items.forEach((item, index) => {
    writeFileSync(path.join(cwd, 'sku.txt'), item.sku);
    run('ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-y', '-i', item.video, '-frames:v', '1',
      '-vf', 'scale=240:426,pad=240:476:0:0:color=white,'
        + 'drawtext=fontfile=fonte.woff:textfile=sku.txt:expansion=none:fontsize=26:fontcolor=black:x=(w-text_w)/2:y=438',
      `thumb_${String(index).padStart(3, '0')}.png`,
    ], { cwd });
  });
  const columns = Math.min(5, items.length);
  mkdirSync(path.dirname(output), { recursive: true });
  run('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y', '-framerate', '1', '-i', 'thumb_%03d.png',
    '-vf', `tile=${columns}x${Math.ceil(items.length / columns)}:padding=8:color=white`, '-frames:v', '1', output,
  ], { cwd });
}

// ---------- envio ao R2 (API compativel com S3) ----------

const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const hmac = (key, data) => createHmac('sha256', key).update(data).digest();

/** AWS Signature V4 de uma requisicao sem query string. Devolve os cabecalhos a enviar. */
export function signRequest({ method, url, headers = {}, payloadHash, accessKeyId, secretAccessKey, region = 'auto', service = 's3', date = new Date() }) {
  const target = new URL(url);
  const amzDate = date.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const day = amzDate.slice(0, 8);
  const all = { ...headers, host: target.host, 'x-amz-content-sha256': payloadHash, 'x-amz-date': amzDate };
  const entries = Object.entries(all)
    .map(([name, value]) => [name.toLowerCase(), String(value).trim()])
    .sort(([a], [b]) => (a < b ? -1 : 1));
  const signedHeaders = entries.map(([name]) => name).join(';');
  const canonical = [
    method, target.pathname, '',
    entries.map(([name, value]) => `${name}:${value}\n`).join(''),
    signedHeaders, payloadHash,
  ].join('\n');
  const scope = `${day}/${region}/${service}/aws4_request`;
  const toSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256(canonical)].join('\n');
  const signingKey = [region, service, 'aws4_request'].reduce(hmac, hmac(`AWS4${secretAccessKey}`, day));
  const signature = hmac(signingKey, toSign).toString('hex');
  delete all.host; // o fetch manda o Host sozinho
  return { ...all, authorization: `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${scope},SignedHeaders=${signedHeaders},Signature=${signature}` };
}

export function assertR2Env(env) {
  const missing = R2_ENV.filter((name) => !env[name]);
  if (missing.length > 0) throw new Error(`--enviar exige as variaveis ${missing.join(', ')} (ver .env.example)`);
}

export async function uploadToR2({ key, body, env, fetchImpl = fetch, date }) {
  const url = `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${env.R2_BUCKET}/${key.split('/').map(encodeURIComponent).join('/')}`;
  const headers = signRequest({
    method: 'PUT',
    url,
    headers: { 'content-type': CONTENT_TYPES[key.split('.').pop()], 'cache-control': CACHE_CONTROL },
    payloadHash: sha256(body),
    accessKeyId: env.R2_ACCESS_KEY_ID,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY,
    date,
  });
  const response = await fetchImpl(url, { method: 'PUT', headers, body });
  if (!response.ok) throw new Error(`R2 recusou ${key}: HTTP ${response.status}`);
}

// ---------- ficha do SKU ----------

function readProduct(root, sku) {
  const file = path.join(root, 'content/produtos', `${sku}.json`);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { sku };
}

export function writeProduct(root, sku, videoUso, today = toLocalDateKey(new Date())) {
  const product = { ...readProduct(root, sku), atualizadoEm: today, videoUso };
  const schema = JSON.parse(readFileSync(path.join(ROOT, 'content/schema/produto.schema.json'), 'utf8'));
  const errors = validateProductSchema(product, schema);
  if (errors.length > 0) throw new Error(`ficha ${sku} ficaria invalida: ${errors.join('; ')}`);
  mkdirSync(path.join(root, 'content/produtos'), { recursive: true });
  writeFileSync(path.join(root, 'content/produtos', `${sku}.json`), `${JSON.stringify(product, null, 2)}\n`);
}

// ---------- lote ----------

function defaultRun(command, args, options = {}) {
  try {
    return execFileSync(command, args, { ...options, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (error) {
    const message = error.code === 'ENOENT'
      ? `${command} nao encontrado: instale o ffmpeg (docs/conteudo/PIPELINE_MIDIA.md)`
      : `${command} falhou: ${String(error.stderr || error.message).trim().slice(-600)}`;
    throw new Error(message, { cause: error });
  }
}

export async function processBatch(items, {
  root = ROOT, outDir, send = false, caption, env = process.env, run = defaultRun, fetchImpl = fetch, log = console.log,
} = {}) {
  if (items.length === 0) throw new Error('informe ao menos um SKU=arquivo');
  if (caption !== undefined && items.length > 1) throw new Error('--legenda vale para um SKU por vez; no lote, escreva videoUso.legenda em cada ficha');
  if (send) assertR2Env(env);
  const out = path.resolve(outDir ?? path.join(root, '.cache/media'));

  // Tudo e conferido antes de converter ou enviar qualquer coisa.
  const seen = new Map();
  const plan = items.map(({ sku, file }) => {
    if (!SKU_PATTERN.test(sku)) throw new Error(`SKU "${sku}" invalido`);
    const input = path.resolve(file);
    const bytes = readFileSync(input);
    const source = sha256(bytes);
    const twin = [...seen].find(([otherSku, other]) => otherSku === sku || other === source)?.[0];
    if (twin) throw new Error(`${sku} e ${twin}: SKU ou arquivo repetido no lote (U08)`);
    seen.set(sku, source);
    const info = probeSummary(JSON.parse(run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', input])));
    let text;
    try {
      assertRecording(info);
      text = validateCaption(caption ?? readProduct(root, sku).videoUso?.legenda);
    } catch (error) {
      throw new Error(`${sku}: ${error.message}`, { cause: error });
    }
    const hash = sha256(`${PRESET}\0${text ?? ''}\0${source}`).slice(0, 10);
    return { sku, input, info, caption: text, name: `produtos/${sku}/uso-${hash}` };
  });

  const work = mkdtempSync(path.join(tmpdir(), 'z143-'));
  try {
    copyFileSync(FONT_FILE, path.join(work, 'fonte.woff'));
    for (const item of plan) {
      mkdirSync(path.join(out, path.dirname(item.name)), { recursive: true });
      const target = (suffix) => path.join(out, `${item.name}${suffix}`);
      // G08: a versao sem legenda tambem vai ao R2 (pack e OG).
      const clean = target(item.caption ? '-limpo.mp4' : '.mp4');
      encodeWithinLimit({ run, input: item.input, output: clean, info: item.info, caption: null, cwd: work });
      item.video = target('.mp4');
      if (item.caption) {
        writeFileSync(path.join(work, 'legenda.txt'), item.caption);
        encodeWithinLimit({ run, input: item.input, output: item.video, info: item.info, caption: item.caption, cwd: work });
      } else {
        log(`aviso: ${item.sku} sem legenda — G08 pede videoUso.legenda ou --legenda`);
      }
      if (!item.info.hasAudio) log(`aviso: ${item.sku} sem som — o roteiro pede o som original`);
      run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', clean, '-frames:v', '1', '-q:v', '3', target('.jpg')], { cwd: work });
      item.files = [`${item.name}.mp4`, `${item.name}.jpg`, ...(item.caption ? [`${item.name}-limpo.mp4`] : [])];
      log(`${item.sku}: convertido em ${path.join(out, path.dirname(item.name))} (${statSync(item.video).size} bytes)`);
    }
    const sheet = path.join(root, 'content/midia/CONTATO.png');
    contactSheet({ run, items: plan, output: sheet, cwd: work });
    log(`folha de contato: ${sheet}`);

    if (!send) {
      log('sem --enviar: nada foi publicado no R2 nem gravado em content/produtos');
      return plan;
    }
    for (const item of plan) {
      for (const key of item.files) await uploadToR2({ key, body: readFileSync(path.join(out, key)), env, fetchImpl });
      writeProduct(root, item.sku, {
        mp4: `${item.name}.mp4`,
        poster: `${item.name}.jpg`,
        posterOrigem: 'promo',
        ...(item.caption ? { legenda: item.caption } : {}),
        duracaoS: Math.round(item.info.duration * 10) / 10,
      });
      log(`${item.sku}: enviado ao R2 e gravado em content/produtos/${item.sku}.json`);
    }
    return plan;
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

export function parseCli(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      enviar: { type: 'boolean' },
      legenda: { type: 'string' },
      saida: { type: 'string' },
      raiz: { type: 'string' },
    },
  });
  const items = positionals.map((entry) => {
    const cut = entry.indexOf('=');
    if (cut < 1 || cut === entry.length - 1) throw new Error(`argumento "${entry}": use SKU=caminho-do-video`);
    return { sku: entry.slice(0, cut), file: entry.slice(cut + 1) };
  });
  return {
    items,
    options: { send: Boolean(values.enviar), caption: values.legenda, outDir: values.saida, root: values.raiz ? path.resolve(values.raiz) : ROOT },
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { items, options } = parseCli(process.argv.slice(2));
    await processBatch(items, options);
  } catch (error) {
    console.error(`erro: ${error.message}`);
    process.exitCode = 1;
  }
}
