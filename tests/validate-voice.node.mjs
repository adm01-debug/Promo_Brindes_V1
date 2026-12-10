import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  BUTTON_EMOJI_LIMIT,
  NON_VISIBLE_FILES,
  VOICE_RULES,
  checkSource,
  quotedStrings,
  stripJsComments,
} from '../scripts/validate-voice.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

const rulesOf = (source) => checkSource(source).map((item) => item.rule.id);

test('G01 reprova termo de contrato e aprova o rotulo do guia', () => {
  const falha = checkSource("const label = 'Pedir orçamento oficial';");
  assert.equal(falha.length, 1);
  assert.equal(falha[0].rule.id, 'G01');
  assert.equal(falha[0].line, 1);
  assert.deepEqual(rulesOf("const label = 'Pedir preço';"), []);
});

test('G02 reprova "mandar para mim" e aprova "Me manda no WhatsApp"', () => {
  assert.deepEqual(rulesOf("const texto = 'Pode mandar para mim';"), ['G02']);
  assert.deepEqual(rulesOf("const texto = 'Me manda no WhatsApp';"), []);
});

test('G05 reprova giria, palavra de efeito e exclamacao dupla', () => {
  for (const frase of ['Bora fechar', 'Tudo topzera', 'Fica sussa', 'Resultado incrível', 'Oferta imperdível', 'Brindes para a geração Z']) {
    assert.deepEqual(rulesOf(`const t = '${frase}';`), ['G05'], frase);
  }
  assert.deepEqual(rulesOf("const t = 'Pronto!!';"), ['G05']);
  assert.deepEqual(rulesOf("const t = 'Fechar com a Promo';"), []);
  // Operador do codigo nao e texto: `!!flag` continua livre.
  assert.deepEqual(rulesOf('const aberto = !!flag;'), []);
});

test('G06 reprova tratamento por senhor e mantem "voce" e "quem decide"', () => {
  assert.deepEqual(rulesOf("const t = 'Senhor pode confirmar?';"), ['G06']);
  assert.deepEqual(rulesOf("const t = 'A senhora prefere qual cor?';"), ['G06']);
  assert.deepEqual(rulesOf("const t = 'Você prefere qual cor?';"), []);
  assert.deepEqual(rulesOf("const t = 'Quem decide a compra participa da conversa?';"), []);
});

test('texto solto entre tags JSX tambem entra na varredura', () => {
  assert.deepEqual(rulesOf('<p>Ideal para o público jovem</p>'), ['G05']);
  assert.deepEqual(rulesOf('<p>Quantidade mínima: 100 unidades.</p>'), []);
});

test('emoji em rotulo de botao reprova; o "✓" de status com aria-hidden nao', () => {
  const comEmoji = checkSource('<button type="button">Fechar pedido \u{1F525}</button>');
  assert.equal(comEmoji.length, 1);
  assert.equal(comEmoji[0].rule.id, BUTTON_EMOJI_LIMIT.id);
  const status = '<button type="button">{copiado ? <span aria-hidden="true">\u2713</span> : <Share2 />}Link copiado</button>';
  assert.deepEqual(rulesOf(status), []);
});

test('comentario que cita a palavra proibida nao conta como texto visivel', () => {
  const fonte = ['// o rotulo antigo dizia "geração Z"', 'const t = "Ver o catálogo";'].join('\n');
  assert.deepEqual(rulesOf(fonte), []);
  // O strip preserva as linhas, entao o relatorio aponta a linha certa.
  assert.equal(stripJsComments(fonte).split('\n').length, 2);
});

test('strings vazias, numeros e atributos nao entram na varredura', () => {
  assert.deepEqual(quotedStrings('const a = ""; const b = "100";').length, 0);
  assert.deepEqual(rulesOf('<a href="/catalogo" className="cta-link" target="_blank" rel="noreferrer">Ver o catálogo</a>'), []);
  // Palavra proibida tambem nao serve de nome de classe: se aparecer, a regra
  // reprova junto, o que obriga a renomear em vez de esconder.
  assert.deepEqual(rulesOf('<a href="/catalogo" className="jovem-cta">Ver o catálogo</a>'), ['G05']);
});

test('as exclusoes declaradas existem no repositorio', () => {
  assert.ok(NON_VISIBLE_FILES.length >= 2);
  for (const entry of NON_VISIBLE_FILES) {
    assert.ok(existsSync(path.join(ROOT, entry.file)), entry.file);
    assert.ok(entry.reason.length > 20, entry.file);
  }
  assert.deepEqual(
    NON_VISIBLE_FILES.map((entry) => entry.file).sort(),
    ['src/lib/search.ts', 'src/lib/searchRelevance.ts'],
  );
});

test('cada regra tem id do achado que a originou e correcao escrita', () => {
  assert.equal(VOICE_RULES.length, 5);
  for (const rule of VOICE_RULES) {
    assert.match(rule.id, /^G0[1-6]$/);
    assert.ok(rule.fix.length > 15, rule.title);
  }
  assert.match(BUTTON_EMOJI_LIMIT.id, /^G05$/);
});

test('a interface real do repositorio passa pelo validador', () => {
  // A prova de que o gate vale: a mesma varredura que o `voz:check` roda, sobre
  // os arquivos reais, sem nenhuma violacao.
  const skipped = new Set(NON_VISIBLE_FILES.map((entry) => entry.file));
  const dirs = ['src', 'api', 'content'];
  const violations = [];
  for (const dir of dirs) {
    const base = path.join(ROOT, dir);
    if (!existsSync(base)) continue;
    for (const file of listInterfaceFilesForTest(base)) {
      const rel = path.relative(ROOT, file).split(path.sep).join('/');
      if (skipped.has(rel)) continue;
      violations.push(...checkSource(readFileSync(file, 'utf8'), rel));
    }
  }
  assert.deepEqual(violations.map((item) => `${item.file}:${item.line}`), []);
});

function listInterfaceFilesForTest(dir, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!/[\\/](node_modules|dist|build|coverage)[\\/]/.test(absolute)) listInterfaceFilesForTest(absolute, files);
    } else if (/\.(tsx?|jsx?|json)$/.test(entry.name) && !/\.test\.(tsx?|jsx?)$/.test(entry.name)) {
      files.push(absolute);
    }
  }
  return files;
}
