#!/usr/bin/env node
/**
 * Z-010: validador de voz.
 *
 * Reprova termo interno em texto visivel e o vocabulario proibido do guia
 * (docs/GUIA_DE_VOZ.md). A varredura usa a mesma lista de arquivos de interface
 * do verificador de persuasao: `src/`, `api/` e `content/`, sem teste e sem
 * comentario. Fora do alcance, de proposito: `briefing` (migracao e Z-214),
 * `nosso time de especialistas` (nome aprovado do atendimento) e o rotulo
 * "Solicitar orcamento" que Z-214 troca por "Pedir preco". Ver a decisao em
 * docs/decisoes/2026-12-10-voz-glossario-e-validador.md.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { foldText, listInterfaceFiles, stripJsComments } from './validate-persuasion-limits.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Reexportado para o teste provar que comentario nao conta e que as linhas se mantem. */
export { stripJsComments };

/** Regras de texto visivel. O padrao e escrito sem acento: a linha e normalizada antes. */
export const VOICE_RULES = [
  {
    id: 'G01',
    title: 'orcamento oficial',
    pattern: /\borcamento oficial\b/,
    fix: 'Pedir preco antes do aprovo; Fechar com a Promo depois',
  },
  {
    id: 'G02',
    title: 'mandar para mim',
    pattern: /\bmandar para mim\b/,
    fix: 'Me manda no WhatsApp',
  },
  {
    id: 'G05',
    title: 'giria ou palavra proibida',
    pattern: /\b(geracao z|jovem|descolado|incrivel|imperdivel|topzera|sussa|bora|arrasou)\b/,
    fix: 'descrever a situacao sem giria e sem palavra de efeito',
  },
  {
    id: 'G05',
    title: 'exclamacao dupla',
    pattern: /!!/,
    fix: 'uma exclamacao no maximo, e so quando a frase pede',
  },
  {
    id: 'G06',
    title: 'tratamento por senhor',
    pattern: /\b(senhor|senhora)\b/,
    fix: 'usar voce, seu time ou quem decide',
  },
];

/**
 * G05: emoji em rotulo de botao. O alvo e o emoji pictografico (U+1F000+) e o
 * simbolo marcado como emoji pelo seletor de variacao (U+FE0F, como em "☑️").
 * Simbolo de status em apresentacao de texto nao entra: o "✓" que confirma
 * "Link copiado" e informacao, nao enfeite, e vai com `aria-hidden`.
 */
export const BUTTON_EMOJI = /[\u{1F000}-\u{1FAFF}]|\u{FE0F}/u;

/**
 * Arquivos que nunca viram tela: sinonimos de busca (o visitante digita, nada e
 * renderizado) e as expectativas de relevancia lidas so pelo teste. Reprovar a
 * palavra aqui puniria o dado que faz a busca funcionar.
 */
export const NON_VISIBLE_FILES = [
  { file: 'src/lib/search.ts', reason: 'sinonimos de busca: entrada digitada pelo visitante, nunca renderizada' },
  { file: 'src/lib/searchRelevance.ts', reason: 'expectativas de relevancia, importadas so pelo teste' },
];

export const BUTTON_EMOJI_LIMIT = {
  id: 'G05',
  title: 'emoji em rotulo de botao',
  fix: 'tirar o emoji do rotulo; texto de botao diz a acao',
};

/** Texto entre aspas (simples, duplas e template), com o indice do inicio. */
export function quotedStrings(source) {
  const found = [];
  const pattern = /(['"`])((?:\\[\s\S]|(?!\1)[^\\])*)\1/g;
  for (const match of source.matchAll(pattern)) {
    if (!/[A-Za-z\u00C0-\u024F]/.test(match[2])) continue;
    found.push({ text: match[2], index: match.index });
  }
  return found;
}

/** Texto solto entre tags JSX (`>texto<`), sem expressao `{...}`. */
export function jsxTexts(source) {
  const found = [];
  for (const match of source.matchAll(/>([^<>{}]+)</g)) {
    if (!/[A-Za-z\u00C0-\u024F]/.test(match[1])) continue;
    found.push({ text: match[1], index: match.index + 1 });
  }
  return found;
}

/** Rotulo de cada botao: conteudo entre `<button ...>` e `</button>`. */
export function buttonLabels(source) {
  const labels = [];
  const pattern = /<button\b[^>]*>([\s\S]*?)<\/button>/g;
  for (const match of source.matchAll(pattern)) labels.push({ text: match[1], index: match.index });
  return labels;
}

function lineOf(source, index) {
  return source.slice(0, index).split('\n').length;
}

/** Todas as violacoes de um arquivo, na ordem em que aparecem. */
export function checkSource(source, file = '<memoria>') {
  const clean = stripJsComments(source);
  const visible = [...quotedStrings(clean), ...jsxTexts(clean)];
  const violations = [];
  for (const { text, index } of visible) {
    const folded = foldText(text).toLowerCase();
    for (const rule of VOICE_RULES) {
      if (rule.pattern.test(folded)) violations.push({ file, line: lineOf(clean, index), rule, text: text.trim() });
    }
  }
  for (const { text, index } of buttonLabels(clean)) {
    if (BUTTON_EMOJI.test(text)) {
      violations.push({ file, line: lineOf(clean, index), rule: BUTTON_EMOJI_LIMIT, text: text.trim().slice(0, 80) });
    }
  }
  return violations;
}

function main() {
  const skipped = new Set(NON_VISIBLE_FILES.map((entry) => entry.file));
  const files = listInterfaceFiles().filter((file) => !skipped.has(path.relative(ROOT, file).split(path.sep).join('/')));
  const violations = [];
  for (const file of files) violations.push(...checkSource(readFileSync(file, 'utf8'), path.relative(ROOT, file)));
  if (violations.length === 0) {
    console.log(`Voz: ${files.length} arquivos de interface sem termo interno nem vocabulario proibido (${VOICE_RULES.length + 1} regras: ${VOICE_RULES.map((rule) => rule.title).join(', ')}, ${BUTTON_EMOJI_LIMIT.title}).`);
    return;
  }
  for (const { file, line, rule, text } of violations) {
    console.error(`${file}:${line} [${rule.id} ${rule.title}] ${text}`);
    console.error(`  correcao: ${rule.fix}`);
  }
  console.error(`\nVoz: ${violations.length} ocorrencias em ${files.length} arquivos (guia: docs/GUIA_DE_VOZ.md).`);
  process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
