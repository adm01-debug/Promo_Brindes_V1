import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {
  EXPERIENCE_ATTRIBUTE,
  EXPERIENCE_EXIT_ATTRIBUTE,
  EXPERIENCE_EXIT_LIMIT,
  EXPERIENCE_EXIT_VALUES,
  LEADING_QUESTION_LIMIT,
  NEGATIVE_RESULT_LABELS,
  NEGATIVE_RESULT_LIMIT,
  TEXT_LIMITS,
} from '../shared/persuasionLimits.ts';

// Etapa 009 do plano Carnegie (limites de persuasao). O site nao pode usar urgencia
// ficticia, culpa ao recusar, elogio automatico, dado presumido, prova social
// inventada nem consentimento disfarcado. Este guard varre a interface e reprova os
// seis padroes; roda junto dos outros testes de automacao (pre-commit e pre-push).
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');

// Z-009: as regras saem daqui e passam a morar em `shared/persuasionLimits.ts`,
// porque o verificador varre `src/`, `api/` e `content/` e a funcao de IA (Z-269)
// precisa das mesmas regras sem importar um script de linha de comando. `LIMITS`
// continua exportado para quem ja importava daqui (teste e outros guards).
export const LIMITS = TEXT_LIMITS;

/** Os dois limites estruturais (7 e 8) nao tem padrao de texto: tem forma. */
export const STRUCTURAL_LIMIT_IDS = [EXPERIENCE_EXIT_LIMIT.id, NEGATIVE_RESULT_LIMIT.id];

// Limite 8 vale para o arquivo de resultado de quiz/swipe, em qualquer ordem
// no nome do caminho ("quiz/resultado.tsx", "swipe/ResultCard.tsx").
const RESULT_FILE = /(quiz|swipe).*(resultado|result)|(resultado|result).*(quiz|swipe)/i;

// Z-096: onde moram as perguntas do quiz (tela, componentes e opcoes).
export const QUIZ_TEXT_FILE = /(quiz|campaign(result|presets|finder))/i;

const SKIP = /[\\/](node_modules|dist|build|coverage)[\\/]/;

// Os padroes sao escritos sem acento para nao depender de como o texto foi digitado;
// a linha e normalizada (NFD sem marcas) antes de cada teste.
export function foldText(line) {
  return line.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

// Z-009: `content/` entra na varredura porque texto de marketing tambem aparece
// na tela; `.json` porque o conteudo por SKU e JSON, nao componente.
const SCANNED_ROOTS = [SRC, path.join(ROOT, 'api'), path.join(ROOT, 'content')];
const INTERFACE_FILE = /\.(tsx?|jsx?|json)$/;

export function listInterfaceFiles(dir = null, files = []) {
  if (dir === null) {
    for (const root of SCANNED_ROOTS) listInterfaceFiles(root, files);
    return files;
  }
  if (!existsSync(dir)) return files;
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP.test(absolute)) listInterfaceFiles(absolute, files);
    } else if (INTERFACE_FILE.test(entry.name) && !/\.test\.(tsx?|jsx?)$/.test(entry.name)) {
      files.push(absolute);
    }
  }
  return files;
}

/** Atributo `type="checkbox"` no elemento, aceitando aspas simples e expressao JSX. */
const CHECKBOX_TYPE = /type\s*=\s*(?:"checkbox"|'checkbox'|\{\s*['"]checkbox['"]\s*\})/;

/**
 * Comentario nao e a promessa na tela, e o CI de automacao roda sem devDependencies —
 * `typescript` nao esta disponivel ali. Este scanner troca comentario por espaco
 * preservando offsets (e portanto as linhas), respeitando strings e template literals.
 */
export function stripJsComments(source) {
  let out = '';
  let quote = null;
  for (let index = 0; index < source.length;) {
    const char = source[index];
    const next = source[index + 1];
    if (quote) {
      out += char;
      if (char === '\\') {
        out += next ?? '';
        index += 2;
        continue;
      }
      if (char === quote) quote = null;
      index += 1;
      continue;
    }
    if (char === '/' && next === '/') {
      while (index < source.length && source[index] !== '\n') {
        out += ' ';
        index += 1;
      }
      continue;
    }
    if (char === '/' && next === '*') {
      while (index < source.length && !(source[index] === '*' && source[index + 1] === '/')) {
        out += source[index] === '\n' ? '\n' : ' ';
        index += 1;
      }
      out += '  ';
      index += 2;
      continue;
    }
    if (char === '"' || char === "'" || char === '`') quote = char;
    out += char;
    index += 1;
  }
  return out;
}

/** Elementos `<input ...>` do conteudo, sem parar no `>` de uma expressao JSX. */
function findInputTags(source) {
  const tags = [];
  for (let start = source.indexOf('<input'); start !== -1; start = source.indexOf('<input', start + 6)) {
    if (/[A-Za-z0-9_-]/.test(source[start + 6] ?? '')) continue;
    let depth = 0;
    let quote = null;
    let index = start + 6;
    for (; index < source.length; index += 1) {
      const char = source[index];
      if (quote) {
        if (char === '\\') index += 1;
        else if (char === quote) quote = null;
        continue;
      }
      if (char === '"' || char === "'" || char === '`') quote = char;
      else if (char === '{') depth += 1;
      else if (char === '}') depth -= 1;
      else if (char === '>' && depth === 0) break;
    }
    if (index >= source.length) continue;
    tags.push({ text: source.slice(start, index + 1), index: start });
  }
  return tags;
}

/**
 * `defaultChecked` sem valor, com `true` ou com expressao qualquer deixa a caixa marcada no
 * primeiro render; so o literal `false` prova o contrario. Sem valor e sem `false`, reprova.
 *
 * A varredura anda por NOMES de atributo e pula o valor de cada um: busca textual levava o
 * resultado de rotulo (`aria-label="defaultChecked"` reprovava, `title="defaultChecked={false}"`
 * aprovava) para o atributo seguinte, que e o que importa.
 *
 * O nome e comparado antes do `:` para nao perder spread de literal
 * (`{...{ defaultChecked: true }}` marca a caixa igual a `defaultChecked`). Na propriedade do
 * objeto literal o valor vem depois de `:`, entao `defaultChecked: false` e lido e aprovado.
 * Spread opaco (`{...props}`) nao entra: exigiria avaliar o objeto, que uma varredura de texto
 * nao faz.
 */
function mayStartChecked(tag) {
  let index = 0;
  while (index < tag.length) {
    const name = /^\s*([A-Za-z_$][\w$:.-]*)/.exec(tag.slice(index));
    if (!name) {
      index += 1;
      continue;
    }
    index += name[0].length;
    let value = null;
    const equals = /^\s*=\s*/.exec(tag.slice(index));
    if (equals) {
      index += equals[0].length;
      const opening = tag[index];
      if (opening === '{' || opening === '"' || opening === "'") {
        const closing = opening === '{' ? '}' : opening;
        const valueStart = index;
        index += 1;
        while (index < tag.length) {
          const char = tag[index];
          if (char === '\\') {
            index += 2;
            continue;
          }
          // Expressao pode conter string que fecha com a mesma aspa da tag: "a > b" ou {'}'}.
          if (closing === '}' && (char === '"' || char === "'" || char === '`')) {
            const inner = char;
            index += 1;
            while (index < tag.length && tag[index] !== inner) index += tag[index] === '\\' ? 2 : 1;
            index += 1;
            continue;
          }
          index += 1;
          if (char === closing) break;
        }
        value = tag.slice(valueStart, index);
      } else {
        const bare = /^[^\s/>{}]+/.exec(tag.slice(index));
        value = bare ? bare[0] : '';
        index += value.length;
      }
    }
    const attribute = name[1].split(':')[0];
    if (attribute !== 'defaultChecked') continue;
    if (name[1].endsWith(':')) {
      // Propriedade de objeto literal em spread (`{...{ defaultChecked: true }}`). So o literal
      // `false` encerrado por `,` ou `}` aprova; expressao que comeca por `false` pode resultar
      // em `true` (`false ? false : true`) e continua reprovando.
      if (/^\s*false\s*(?=[,}])/.test(tag.slice(index))) continue;
      return true;
    }
    if (value === null) return true;
    if (!value.startsWith('{')) return true;
    return value.slice(1, -1).trim() !== 'false';
  }
  return false;
}

/** Caixas de consentimento que podem nascer marcadas em um arquivo JSX. */
export function findDefaultCheckedConsentInputs(source, relative) {
  const stripped = stripJsComments(source);
  const errors = [];
  for (const tag of findInputTags(stripped)) {
    if (!CHECKBOX_TYPE.test(tag.text) || !mayStartChecked(tag.text)) continue;
    const line = stripped.slice(0, tag.index).split('\n').length;
    errors.push(
      `${relative}:${line} viola "consentimento disfarcado" (defaultChecked): caixa de consentimento nao pode vir marcada | ${tag.text.replace(/\s+/g, ' ').trim().slice(0, 120)}`,
    );
  }
  return errors;
}

/**
 * Limite 7 (Z-009): componente com `data-experiencia` precisa de um link de saida
 * visivel para o catalogo ou para o contato. Sem o par, a experiencia nova vira
 * armadilha de navegacao — foi o achado do plano Z que gerou a regra.
 */
export function findMissingExperienceExits(source, relative) {
  const stripped = stripJsComments(source);
  if (!stripped.includes(EXPERIENCE_ATTRIBUTE)) return [];
  const exits = EXPERIENCE_EXIT_VALUES.join('|');
  const hasExit = new RegExp(`${EXPERIENCE_EXIT_ATTRIBUTE}\\s*=\\s*["'](${exits})`, 'i').test(stripped);
  if (hasExit) return [];
  return stripped
    .split('\n')
    .map((line, index) => ({ line, index }))
    .filter(({ line }) => line.includes(EXPERIENCE_ATTRIBUTE))
    .map(({ line, index }) => `${relative}:${index + 1} viola "${EXPERIENCE_EXIT_LIMIT.title}" (${EXPERIENCE_EXIT_LIMIT.id}): ${EXPERIENCE_EXIT_LIMIT.why} | ${line.trim().slice(0, 120)}`);
}

/**
 * Limite 8 (Z-009): resultado de quiz/swipe nao classifica a escolha do visitante.
 * "basico", "sem graca", "errado" dizem que ele escolheu pior; a regra e dizer o
 * que combina, nunca o que falhou.
 */
export function findNegativeResultLabels(source, relative) {
  const errors = [];
  source.split('\n').forEach((line, index) => {
    if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
    const folded = foldText(line);
    const hit = NEGATIVE_RESULT_LABELS.find((pattern) => pattern.test(folded));
    if (!hit) return;
    errors.push(`${relative}:${index + 1} viola "${NEGATIVE_RESULT_LIMIT.title}" (${NEGATIVE_RESULT_LIMIT.id}): ${NEGATIVE_RESULT_LIMIT.why} | ${line.trim().slice(0, 120)}`);
  });
  return errors;
}

/** Reprovacoes da etapa 009 nos arquivos informados (por padrao, toda a interface). */
export function findPersuasionViolations(files = listInterfaceFiles()) {
  const errors = [];
  for (const absolute of files) {
    const relative = path.relative(ROOT, absolute).split(path.sep).join('/');
    const lines = readFileSync(absolute, 'utf8').split('\n');
    const limits = QUIZ_TEXT_FILE.test(relative) ? [...LIMITS, LEADING_QUESTION_LIMIT] : LIMITS;
    lines.forEach((line, index) => {
      // Comentario que cita o padrao (para documentar a regra) nao e promessa na tela.
      if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
      const folded = foldText(line);
      for (const limit of limits) {
        const hit = limit.patterns.find((pattern) => pattern.test(folded));
        if (!hit) continue;
        errors.push(
          `${relative}:${index + 1} viola "${limit.title}" (${hit}): ${limit.why} | ${line.trim().slice(0, 120)}`,
        );
      }
    });

    // Caixa pre-marcada em JSX multilinha: o padrao por linha nao enxerga
    // <input newline type="checkbox" newline defaultChecked />, e a ordem dos atributos
    // varia. A varredura por elemento cobre a tag inteira; comentario e trocado por espaco
    // antes, entao exemplo comentado nao reprova e `defaultChecked={false}` e aceito.
    if (/\.jsx$/i.test(absolute) || /\.tsx$/i.test(absolute)) {
      errors.push(...findDefaultCheckedConsentInputs(lines.join('\n'), relative));
    }
    if (/\.tsx$/i.test(absolute)) {
      errors.push(...findMissingExperienceExits(lines.join('\n'), relative));
      if (RESULT_FILE.test(relative)) errors.push(...findNegativeResultLabels(lines.join('\n'), relative));
    }
  }
  return errors;
}

export function persuasionSummary() {
  return [...LIMITS.map((limit) => limit.title), EXPERIENCE_EXIT_LIMIT.title, NEGATIVE_RESULT_LIMIT.title, LEADING_QUESTION_LIMIT.title].join(', ');
}

function main() {
  const files = listInterfaceFiles();
  if (files.length === 0) {
    console.error('src sem arquivos de interface: o guard de persuasao nao tem o que varrer');
    process.exit(1);
  }
  const errors = findPersuasionViolations(files);
  if (errors.length > 0) {
    console.error('Limites de persuasao reprovados (etapa 009):');
    for (const error of errors) console.error(`  - ${error}`);
    process.exit(1);
  }
  console.log(
    `Limites de persuasao aprovados: ${LIMITS.length + STRUCTURAL_LIMIT_IDS.length + 1} regras (${LIMITS.length} de texto + ${STRUCTURAL_LIMIT_IDS.length} estruturais + 1 so do quiz) em ${files.length} arquivos de interface (${persuasionSummary()}).`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();