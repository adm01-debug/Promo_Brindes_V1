import { readFileSync, existsSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// PF-55: o site afirma coisas comerciais ("proposta real", "curadoria humana",
// "voce nao paga nada pelo site", "sem checkout"). Cada afirmacao precisa de dono e
// de uma prova no codigo — senao vira promessa sem lastro. Este guard le o inventario
// e confere que: (1) todos os campos obrigatorios existem, (2) a prova aponta para
// arquivo e linha reais, (3) o trecho citado aparece naquela linha, (4) o texto
// afirmado aparece no arquivo onde o inventario diz que ele vive e (5) afirmacao de
// ausencia ("nao ha pagamento") e provada varrendo o codigo, nao citando um slogan.
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// CLAIMS_INVENTORY existe para os testes exercitarem o caminho de falha sem alterar o arquivo real.
export const INVENTORY_PATH =
  process.env.CLAIMS_INVENTORY ?? 'docs/inventario-afirmacoes/afirmacoes.json';

const REQUIRED = ['id', 'claim', 'where', 'owner', 'status', 'evidence', 'checkedAt'];
const STATUSES = ['confirmada', 'ajustar-texto', 'bloqueada'];

function readLines(relative) {
  const absolute = path.resolve(ROOT, relative);
  if (!existsSync(absolute)) return null;
  return readFileSync(absolute, 'utf8').split('\n');
}

const ABSENCE_SKIP = /(node_modules|dist|build|coverage|\.git)[\\/]/;
const ABSENCE_FILE = /\.(tsx?|jsx?|mjs|cjs)$/;

/** Arquivos de codigo sob as raizes informadas, em caminho relativo a raiz do repo. */
export function listCodeFiles(roots, root = ROOT) {
  const found = [];
  for (const relative of roots) {
    const absolute = path.resolve(root, relative);
    if (!existsSync(absolute)) continue;
    const walk = (dir) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const child = path.join(dir, entry.name);
        if (ABSENCE_SKIP.test(child)) continue;
        if (entry.isDirectory()) walk(child);
        else if (ABSENCE_FILE.test(entry.name)) found.push(path.relative(root, child).split(path.sep).join('/'));
      }
    };
    walk(absolute);
  }
  return found.sort();
}

/** Valida o inventário contra o código. Não toca no filesystem além de leitura. */
export function validateClaims(inventory, readFile = readLines, listFiles = listCodeFiles,
  pathExists = (relative) => existsSync(path.resolve(ROOT, relative))) {
  const errors = [];
  const ids = new Set();
  if (!Array.isArray(inventory?.claims) || inventory.claims.length === 0) {
    return ['inventario sem afirmacoes'];
  }
  for (const claim of inventory.claims) {
    const label = claim?.id ?? '(sem id)';
    for (const field of REQUIRED) {
      // `where: []` e truthy: sem esta checagem uma afirmacao sem localizacao
      // passava como campo preenchido e nada era conferido contra o site.
      if (field === 'where') {
        if (!Array.isArray(claim?.where) || claim.where.length === 0) {
          errors.push(`${label} sem "${field}" (precisa de ao menos um arquivo:linha)`);
        }
        continue;
      }
      if (!claim?.[field]) errors.push(`${label} sem "${field}"`);
    }
    if (claim?.id) {
      if (ids.has(claim.id)) errors.push(`id duplicado: ${claim.id}`);
      ids.add(claim.id);
    }
    if (claim?.status && !STATUSES.includes(claim.status)) {
      errors.push(`${label} tem status invalido: ${claim.status}`);
    }
    if (claim?.checkedAt && !/^\d{4}-\d{2}-\d{2}$/.test(claim.checkedAt)) {
      errors.push(`${label} tem checkedAt fora de AAAA-MM-DD`);
    }
    for (const place of Array.isArray(claim?.where) ? claim.where : []) {
      const lines = readFile(place.file);
      if (!lines) {
        errors.push(`${label} aponta arquivo inexistente: ${place.file}`);
        continue;
      }
      if (!Number.isInteger(place.line) || place.line < 1 || place.line > lines.length) {
        errors.push(`${label} aponta linha fora do arquivo ${place.file}: ${place.line}`);
        continue;
      }
      if (!place.snippet) {
        errors.push(`${label} sem snippet para ${place.file}:${place.line}`);
        continue;
      }
      // A prova é o trecho existir no arquivo. Se ele só mudou de linha (outra
      // PR inseriu código acima), isso não é afirmação sem lastro: vira aviso de
      // linha deslocada, corrigível com `npm run claims:fix-lines`.
      if (!lines[place.line - 1].includes(place.snippet) && !lines.some((line) => line.includes(place.snippet))) {
        errors.push(`${label}: trecho nao encontrado em ${place.file} ("${place.snippet}"; citado na linha ${place.line})`);
      }
    }
    const evidence = claim?.evidence;
    if (evidence?.absenceOf) {
      // Afirmacao de ausencia: cita-la de novo nao prova nada. O que prova e nao existir
      // provedor de pagamento no codigo. Se alguem adicionar Stripe, o guard reprova.
      const roots = evidence.absenceOf.roots;
      const pattern = evidence.absenceOf.pattern;
      if (!Array.isArray(roots) || roots.length === 0) {
        errors.push(`${label}: absenceOf sem roots`);
      } else if (typeof pattern !== 'string' || pattern.length === 0) {
        errors.push(`${label}: absenceOf sem pattern`);
      } else {
        // Raiz que nao existe e prova vazia: `listCodeFiles` pula a pasta e o inventario
        // continuaria aprovado. Um rename de `src/` nao pode virar ausencia de provedor.
        const missing = roots.filter((root) => !pathExists(root));
        if (missing.length > 0) {
          errors.push(`${label}: absenceOf aponta raiz inexistente: ${missing.join(', ')}`);
        }
        let regex;
        try {
          regex = new RegExp(pattern, 'i');
        } catch {
          errors.push(`${label}: absenceOf com pattern invalido (${pattern})`);
        }
        if (regex) {
          const hits = [];
          for (const file of listFiles(roots)) {
            const lines = readFile(file) ?? [];
            lines.forEach((line, index) => {
              if (regex.test(line)) hits.push(`${file}:${index + 1}`);
            });
          }
          if (hits.length > 0) {
            errors.push(
              `${label}: prova de ausencia quebrada — ${pattern} apareceu em ${hits.slice(0, 3).join(', ')}`,
            );
          }
        }
      }
    } else if (!evidence?.file) {
      errors.push(`${label} sem arquivo de prova`);
    } else {
      const lines = readFile(evidence.file);
      if (!lines) errors.push(`${label} prova aponta arquivo inexistente: ${evidence.file}`);
      else if (evidence.pattern && !lines.some((line) => line.includes(evidence.pattern))) {
        errors.push(`${label}: prova nao encontrada (${evidence.pattern}) em ${evidence.file}`);
      }
    }
  }
  return errors;
}

/** Referências cujo trecho saiu da linha citada mas continua no mesmo arquivo. */
export function findLineDrift(inventory, readFile = readLines) {
  const drift = [];
  for (const claim of Array.isArray(inventory?.claims) ? inventory.claims : []) {
    for (const place of Array.isArray(claim?.where) ? claim.where : []) {
      const lines = place?.file ? readFile(place.file) : null;
      if (!lines || !place.snippet || !Number.isInteger(place.line)) continue;
      if (lines[place.line - 1]?.includes(place.snippet)) continue;
      const found = lines.findIndex((line) => line.includes(place.snippet));
      if (found >= 0) drift.push({ id: claim.id, file: place.file, snippet: place.snippet, from: place.line, to: found + 1 });
    }
  }
  return drift;
}

/** Reescreve as linhas deslocadas no JSON e na tabela do INVENTARIO.md. */
export function fixLineDrift(drift, jsonText, markdownText) {
  let json = jsonText;
  let markdown = markdownText;
  for (const item of drift) {
    const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(`("file": "${escape(item.file)}",\\s*\\n\\s*"line": )${item.from}(,\\s*\\n\\s*"snippet": "${escape(item.snippet)}")`);
    json = json.replace(pattern, `$1${item.to}$2`);
    const base = item.file.split('/').pop();
    markdown = markdown.replace(`\`${base}:${item.from}\``, `\`${base}:${item.to}\``);
  }
  return { json, markdown };
}

export function readInventoryFromDisk() {
  const absolute = path.resolve(ROOT, INVENTORY_PATH);
  if (!existsSync(absolute)) {
    throw new Error(`inventario de afirmacoes nao encontrado: ${INVENTORY_PATH}`);
  }
  return JSON.parse(readFileSync(absolute, 'utf8'));
}

const MARKDOWN_PATH = 'docs/inventario-afirmacoes/INVENTARIO.md';

function main() {
  const inventory = readInventoryFromDisk();
  if (process.argv.includes('--fix-lines')) {
    const drift = findLineDrift(inventory);
    const jsonPath = path.resolve(ROOT, INVENTORY_PATH);
    const markdownPath = path.resolve(ROOT, MARKDOWN_PATH);
    // Lê e escreve sem checar existência antes (evita corrida check-then-use).
    const markdownText = (() => {
      try {
        return readFileSync(markdownPath, 'utf8');
      } catch {
        return null;
      }
    })();
    const { json, markdown } = fixLineDrift(drift, readFileSync(jsonPath, 'utf8'), markdownText ?? '');
    writeFileSync(jsonPath, json);
    if (markdownText !== null) writeFileSync(markdownPath, markdown);
    for (const item of drift) console.log(`${item.id}: ${item.file} ${item.from} -> ${item.to}`);
    console.log(`Linhas realinhadas: ${drift.length}.`);
    return;
  }
  const errors = validateClaims(inventory);
  if (errors.length > 0) {
    console.error('Inventario de afirmacoes comerciais reprovado:');
    for (const error of errors) console.error(`  - ${error}`);
    process.exit(1);
  }
  const drift = findLineDrift(inventory);
  if (drift.length > 0) {
    console.warn(`Aviso: ${drift.length} referência(s) mudaram de linha (o trecho segue no arquivo). Rode npm run claims:fix-lines.`);
  }
  const confirmadas = inventory.claims.filter((claim) => claim.status === 'confirmada').length;
  const porAusencia = inventory.claims.filter((claim) => claim.evidence?.absenceOf).length;
  console.log(
    `Inventario de afirmacoes comerciais aprovado: ${inventory.claims.length} afirmacoes, ${confirmadas} confirmadas contra o codigo (${porAusencia} provadas por ausencia de código).`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
