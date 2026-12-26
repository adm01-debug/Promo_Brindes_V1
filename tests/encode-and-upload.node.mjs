// Z-143: pipeline de midia. Nada aqui precisa de ffmpeg (o CI pode nao ter):
// o ffmpeg/ffprobe entram por `run` falso e o R2 por `fetch` falso. So o ultimo
// teste usa o ffmpeg de verdade, e e pulado onde ele nao existe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  VIDEO, assertRecording, encodeArgs, parseCli, probeSummary, processBatch, signRequest, validateCaption,
} from '../scripts/media/encode-and-upload.mjs';

const R2 = { R2_ACCOUNT_ID: 'conta', R2_ACCESS_KEY_ID: 'chave', R2_SECRET_ACCESS_KEY: 'segredo', R2_BUCKET: 'midia' };

function pasta(t) {
  const dir = mkdtempSync(path.join(tmpdir(), 'z143-teste-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function video(dir, nome, conteudo = nome) {
  const file = path.join(dir, nome);
  writeFileSync(file, conteudo);
  return file;
}

const probeDe = ({ width = 1080, height = 1920, duration = 8, audio = true } = {}) => ({
  streams: [{ codec_type: 'video', width, height }, ...(audio ? [{ codec_type: 'audio' }] : [])],
  format: { duration: String(duration) },
});

/** ffmpeg/ffprobe falsos: cria o arquivo de saida com o tamanho pedido. */
function ferramentas({ probe = () => probeDe(), tamanho = () => 1000 } = {}) {
  const chamadas = [];
  const run = (command, args, options = {}) => {
    chamadas.push({ command, args });
    if (command === 'ffprobe') return JSON.stringify(probe(path.basename(args.at(-1))));
    const output = path.resolve(options.cwd ?? '.', args.at(-1));
    writeFileSync(output, Buffer.alloc(tamanho(args)));
    return '';
  };
  return { run, chamadas };
}

test('E02: recusa video deitado e aceita o vertical marcado com rotacao pelo celular', () => {
  assert.throws(() => assertRecording(probeSummary(probeDe({ width: 1920, height: 1080 }))), /9:16/);
  const girado = probeDe({ width: 1920, height: 1080 });
  girado.streams[0].side_data_list = [{ rotation: -90 }];
  assert.deepEqual(probeSummary(girado), { width: 1080, height: 1920, duration: 8, hasAudio: true });
  assert.doesNotThrow(() => assertRecording(probeSummary(girado)));
  assert.throws(() => assertRecording(probeSummary(probeDe({ width: 1080, height: 1350 }))), /9:16/);
  assert.throws(() => assertRecording(probeSummary(probeDe({ duration: 45 }))), /duracao/);
});

test('G08: legenda de 1 linha e ate 40 caracteres', () => {
  assert.equal(validateCaption('  Abre com uma mão  '), 'Abre com uma mão');
  assert.equal(validateCaption(undefined), null);
  assert.throws(() => validateCaption('a'.repeat(41)), /40/);
  assert.throws(() => validateCaption('duas\nlinhas'), /1 linha/);
});

test('conversao: H.264 720x1280, faststart, loudnorm, sem metadados e legenda por arquivo', () => {
  const args = encodeArgs({ input: 'a.mov', output: 'b.mp4', kbps: 1500, hasAudio: true, caption: "D'água: 100%" });
  const depois = (flag) => args[args.indexOf(flag) + 1];
  assert.equal(depois('-c:v'), 'libx264');
  assert.equal(depois('-movflags'), '+faststart');
  assert.equal(depois('-map_metadata'), '-1');
  assert.match(depois('-af'), /^loudnorm=/);
  assert.match(depois('-vf'), /^scale=720:1280,setsar=1,drawtext=fontfile=fonte\.woff:textfile=legenda\.txt/);
  assert.ok(!depois('-vf').includes('100%'), 'o texto nao vai dentro do filtro');
  const mudo = encodeArgs({ input: 'a.mov', output: 'b.mp4', kbps: 1500, hasAudio: false });
  assert.ok(mudo.includes('-an') && !mudo.includes('-af'));
  assert.ok(!mudo[mudo.indexOf('-vf') + 1].includes('drawtext'));
});

test('assinatura SigV4 confere com o vetor publicado pela AWS para o S3', () => {
  const headers = signRequest({
    method: 'GET',
    url: 'https://examplebucket.s3.amazonaws.com/test.txt',
    headers: { range: 'bytes=0-9' },
    payloadHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
    secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
    region: 'us-east-1',
    date: new Date('2013-05-24T00:00:00Z'),
  });
  assert.match(headers.authorization, /Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41$/);
});

test('sem --enviar nada vai para o R2 e nenhum JSON muda', async (t) => {
  const root = pasta(t);
  const { run } = ferramentas();
  let envios = 0;
  await processBatch([{ sku: '02469', file: video(root, 'a.mov') }], {
    root, run, caption: 'Abre com uma mão', env: {}, log: () => {}, fetchImpl: async () => { envios += 1; return { ok: true }; },
  });
  assert.equal(envios, 0);
  assert.ok(!existsSync(path.join(root, 'content/produtos/02469.json')));
  assert.ok(existsSync(path.join(root, 'content/midia/CONTATO.png')), 'U08: folha de contato');
});

test('--enviar publica as tres pecas com cache de 1 ano e grava caminhos relativos na ficha', async (t) => {
  const root = pasta(t);
  mkdirSync(path.join(root, 'content/produtos'), { recursive: true });
  writeFileSync(path.join(root, 'content/produtos/02469.json'), JSON.stringify({
    sku: '02469', atualizadoEm: '2026-01-01', combinaCom: ['03006'], videoUso: { legenda: 'Abre com uma mão' },
  }));
  const { run } = ferramentas();
  const envios = [];
  await processBatch([{ sku: '02469', file: video(root, 'a.mov') }], {
    root, run, send: true, env: R2, log: () => {},
    fetchImpl: async (url, init) => { envios.push({ url, headers: init.headers }); return { ok: true }; },
  });
  const ficha = JSON.parse(readFileSync(path.join(root, 'content/produtos/02469.json'), 'utf8'));
  assert.match(ficha.videoUso.mp4, /^produtos\/02469\/uso-[0-9a-f]{10}\.mp4$/);
  assert.equal(ficha.videoUso.poster, ficha.videoUso.mp4.replace('.mp4', '.jpg'));
  assert.equal(ficha.videoUso.posterOrigem, 'promo');
  assert.equal(ficha.videoUso.legenda, 'Abre com uma mão');
  assert.equal(ficha.videoUso.duracaoS, 8);
  assert.deepEqual(ficha.combinaCom, ['03006'], 'o resto da ficha fica como estava');
  const base = 'https://conta.r2.cloudflarestorage.com/midia/';
  assert.deepEqual(envios.map((e) => e.url), [
    base + ficha.videoUso.mp4, base + ficha.videoUso.poster, base + ficha.videoUso.mp4.replace('.mp4', '-limpo.mp4'),
  ]);
  for (const { headers } of envios) {
    assert.equal(headers['cache-control'], 'public, max-age=31536000, immutable');
    assert.match(headers.authorization, /^AWS4-HMAC-SHA256 Credential=chave\//);
    assert.ok(!JSON.stringify(headers).includes('segredo'));
  }
});

test('R2 recusando o arquivo: erro com o status e ficha intocada', async (t) => {
  const root = pasta(t);
  const { run } = ferramentas();
  await assert.rejects(processBatch([{ sku: '02469', file: video(root, 'a.mov') }], {
    root, run, send: true, env: R2, log: () => {}, fetchImpl: async () => ({ ok: false, status: 403 }),
  }), /HTTP 403/);
  assert.ok(!existsSync(path.join(root, 'content/produtos/02469.json')));
});

test('lote inteiro e conferido antes de converter: credencial, proporcao e arquivo repetido', async (t) => {
  const root = pasta(t);
  const a = video(root, 'a.mov');
  const b = video(root, 'b.mov');
  const casos = [
    [[{ sku: '02469', file: a }], { send: true, env: {} }, /R2_ACCOUNT_ID/],
    [[{ sku: '02469', file: a }, { sku: '03006', file: b }], {
      probe: (nome) => probeDe(nome === 'b.mov' ? { width: 1920, height: 1080 } : {}),
    }, /03006: proporcao 1920x1080/],
    [[{ sku: '02469', file: a }, { sku: '03006', file: a }], {}, /U08/],
    [[{ sku: '../fora', file: a }], {}, /invalido/],
  ];
  for (const [items, { probe, ...options }, erro] of casos) {
    const { run, chamadas } = ferramentas({ probe });
    await assert.rejects(processBatch(items, { root, run, log: () => {}, ...options }), erro);
    assert.equal(chamadas.filter((c) => c.command === 'ffmpeg').length, 0);
  }
});

test('acima de 2 MB converte de novo com menos bitrate; se nao couber, falha', async (t) => {
  const root = pasta(t);
  const file = video(root, 'a.mov');
  const taxa = (args) => Number.parseInt(args[args.indexOf('-maxrate') + 1], 10);
  const primeira = ferramentas({ tamanho: (args) => (args.includes('-maxrate') && taxa(args) > 1200 ? VIDEO.maxBytes + 1 : 1000) });
  await processBatch([{ sku: '02469', file }], { root, run: primeira.run, log: () => {} });
  const taxas = primeira.chamadas.filter((c) => c.args.includes('-maxrate')).map((c) => taxa(c.args));
  assert.ok(taxas.length > 1 && taxas.every((v, i) => i === 0 || v < taxas[i - 1]), String(taxas));
  const nunca = ferramentas({ tamanho: () => VIDEO.maxBytes + 1 });
  await assert.rejects(processBatch([{ sku: '02469', file }], { root, run: nunca.run, log: () => {} }), /take mais curto/);
});

test('linha de comando: SKU=arquivo, --enviar e argumento torto', () => {
  const { items, options } = parseCli(['02469=C:\\videos\\a=b.mov', '--enviar']);
  assert.deepEqual(items, [{ sku: '02469', file: 'C:\\videos\\a=b.mov' }]);
  assert.equal(options.send, true);
  assert.throws(() => parseCli(['a.mov']), /SKU=caminho/);
});

const semFfmpeg = spawnSync('ffmpeg', ['-version']).status !== 0 || spawnSync('ffprobe', ['-version']).status !== 0;

test('com ffmpeg de verdade: saida H.264 720x1280, ate 2 MB, com moov no inicio', { skip: semFfmpeg && 'sem ffmpeg nesta maquina' }, async (t) => {
  const root = pasta(t);
  const file = path.join(root, 'a.mp4');
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=540x960:duration=2',
    '-f', 'lavfi', '-i', 'sine=duration=2', '-shortest', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-c:a', 'aac', file]);
  const [item] = await processBatch([{ sku: '02469', file }], { root, outDir: path.join(root, 'out'), caption: "Abre: d'água 100%", log: () => {} });
  const saida = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_streams', item.video], { encoding: 'utf8' }));
  assert.deepEqual(saida.streams.map((s) => [s.codec_name, s.width, s.height]), [['h264', 720, 1280], ['aac', undefined, undefined]]);
  // Uma leitura só: conferir o tamanho e depois reler abre corrida entre os dois passos.
  const bytes = readFileSync(item.video);
  assert.ok(bytes.length <= VIDEO.maxBytes);
  assert.ok(bytes.indexOf('moov') < bytes.indexOf('mdat'));
});
