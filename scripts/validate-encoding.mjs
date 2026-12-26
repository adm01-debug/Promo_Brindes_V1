#!/usr/bin/env node
/**
 * Guarda de texto quebrado (mojibake): acusa arquivo gravado com UTF-8 lido
 * como Latin-1/Windows-1252, o erro que trocou a cedilha de "peças" por dois
 * caracteres e cada aspa curva por três, na tela de aprovação da campanha
 * (modo apresentação e folha de impressão).
 *
 * Por que uma guarda: typecheck, lint e teste passam com o texto quebrado -- a
 * string continua sendo string. Pior, o teste pode travar o erro ao afirmar o
 * próprio texto corrompido ("160 peças" com a cedilha partida em dois), e aí a
 * suíte verde vira prova de que está certo. Só uma leitura caractere a
 * caractere pega isso.
 *
 * Os exemplos acima aparecem descritos em palavras, nunca colados: a guarda
 * varre a si mesma, então um exemplo quebrado aqui dentro seria acusado.
 *
 * Varre o código (src/, api/, shared/, content/, scripts/, tests/, e2e/,
 * site-supabase/, public/, index.html). `docs/` fica de fora de propósito: lá há
 * despejo de auditoria antiga, histórico que não se reescreve.
 *
 * Nos textos que o visitante lê (literais e JSX de src/, api/ e shared/, mais
 * content/produtos e content/tendencias) a guarda acusa também três estragos que
 * não são mojibake: acento trocado por "?", entidade de acento fora do JSX (sai
 * crua na tela) e palavra escrita sem acento. Comentário não conta.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

const ROOTS = ['src', 'api', 'shared', 'content', 'scripts', 'tests', 'e2e', 'site-supabase', 'public'];
const FILES = ['index.html'];
const EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.mjs', '.cjs', '.css', '.html', '.json', '.sql', '.yml', '.yaml', '.svg']);

/**
 * Segundo (e terceiro) caractere de um par de mojibake: o que Latin-1 e
 * Windows-1252 mostram para os bytes 0x80–0xBF. "NÃO" e "SALMÃO" não entram
 * porque ali o Ã é seguido de ASCII.
 */
const CONTINUACAO = '\\u0080-\\u00bf\\u20ac\\u201a\\u0192\\u201e\\u2026\\u2020\\u2021\\u02c6\\u2030\\u0160\\u2039\\u0152\\u017d\\u2018\\u2019\\u201c\\u201d\\u2022\\u2013\\u2014\\u02dc\\u2122\\u0161\\u203a\\u0153\\u017e\\u0178';
// `Ã`/`Â` + 1 continuação = sequência UTF-8 de 2 bytes; `â` + 2 = de 3 bytes.
const PADRAO = new RegExp(`(?:[\u00c3\u00c2][${CONTINUACAO}]|\u00e2[${CONTINUACAO}]{2})`, 'g');

/** Windows-1252 por código, para desfazer a sequência e mostrar o certo. */
const CP1252 = new Map([
  [0x20ac, 0x80], [0x201a, 0x82], [0x0192, 0x83], [0x201e, 0x84], [0x2026, 0x85],
  [0x2020, 0x86], [0x2021, 0x87], [0x02c6, 0x88], [0x2030, 0x89], [0x0160, 0x8a],
  [0x2039, 0x8b], [0x0152, 0x8c], [0x017d, 0x8e], [0x2018, 0x91], [0x2019, 0x92],
  [0x201c, 0x93], [0x201d, 0x94], [0x2022, 0x95], [0x2013, 0x96], [0x2014, 0x97],
  [0x02dc, 0x98], [0x2122, 0x99], [0x0161, 0x9a], [0x203a, 0x9b], [0x0153, 0x9c],
  [0x017e, 0x9e], [0x0178, 0x9f],
]);

/** Desfaz a sequência; devolve null quando não decodifica como UTF-8 válido. */
function desfazer(sequencia) {
  const bytes = [];
  for (const caractere of sequencia) {
    const codigo = caractere.codePointAt(0);
    const byte = CP1252.get(codigo) ?? codigo;
    if (byte > 0xff) return null;
    bytes.push(byte);
  }
  try {
    const texto = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bytes));
    return texto.includes('\uFFFD') ? null : texto;
  } catch {
    return null;
  }
}

/** Achados de um texto: linha, sequência quebrada e o caractere que era para estar lá. */
export function findMojibake(texto) {
  const achados = [];
  texto.split('\n').forEach((linha, indice) => {
    for (const encontro of linha.matchAll(PADRAO)) {
      const correto = desfazer(encontro[0]);
      if (correto === null) continue;
      achados.push({ line: indice + 1, sequence: encontro[0], suggestion: correto });
    }
  });
  return achados;
}

/** Palavras que em prosa em português só existem com acento. */
const SEM_ACENTO = new Map(Object.entries({
  nao: 'não', voce: 'você', voces: 'vocês', entao: 'então', alguem: 'alguém', ja: 'já',
  peca: 'peça', pecas: 'peças', catalogo: 'catálogo', ultimos: 'últimos', mes: 'mês',
  mao: 'mão', agua: 'água', cartao: 'cartão', previa: 'prévia', minimo: 'mínimo',
  selecao: 'seleção', autorizacao: 'autorização', solicitacao: 'solicitação',
  personalizacao: 'personalização', tecnicas: 'técnicas',
}));

/** Só em content/: no código estas também aparecem como termo de busca ou chave. */
const SEM_ACENTO_NO_CONTEUDO = new Map(Object.entries({
  escritorio: 'escritório', cafe: 'café', cha: 'chá', ate: 'até', so: 'só', ha: 'há', varias: 'várias',
  espaco: 'espaço', sessao: 'sessão', area: 'área', inducao: 'indução', impressao: 'impressão',
  plastico: 'plástico', rigido: 'rígido', metalico: 'metálico', metalica: 'metálica',
}));

/** Onde a palavra sem acento é dado de comparação ou tela interna, não texto do site. */
const SEM_ACENTO_FORA = ['src/lib/search.ts', 'src/lib/searchRelevance.ts', 'shared/persuasionLimits.ts', 'src/pages/admin/'];

/**
 * Defeitos já conhecidos em arquivos presos a PR aberta (803, 804, 798/801).
 * Cada linha sai daqui quando o texto for corrigido; sobra não reprova.
 */
export const PENDENTES = [
  ['src/components/CatalogFeedback.tsx', 'Nao achou?'],
  ['src/components/QuoteDrawer.tsx', 'Selecao de brindes'],
  ['src/pages/SharedSelectionPage.tsx', 'Selecao de brindes'],
  ['src/lib/handoffLink.ts', 'Selecao de brindes'],
  ['src/pages/ProductPage.tsx', 'Ajustamos para o minimo'],
  ['api/shared-selections.ts', 'O QR do presente nao esta'],
  ['api/shared-selections.ts', 'as pecas do kit'],
];

// "a??o", "cart?o", "D? um"; `?q=` é URL, não acento perdido.
const INTERROGACAO = /\p{L}\?{1,3}(?![\p{L}\p{N}_-]*=)\p{L}|\p{L}\? [\p{Ll}?]/gu;
const ENTIDADE_DE_ACENTO = /&[A-Za-z](?:acute|grave|circ|tilde|cedil|uml);/g;
// Vizinho de "/", "-", "_", ".", "=" etc. indica rota, chave ou arquivo, não palavra.
const PALAVRA = /(?<![\p{L}\p{N}_\-./=?&#@:])\p{L}+(?![\p{L}\p{N}_\-=/]|\.\p{L})/gu;

function textosDoCodigo(codigo, arquivo) {
  const fonte = ts.createSourceFile(arquivo, codigo, ts.ScriptTarget.Latest, true, arquivo.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const textos = [];
  const visitar = (no) => {
    const jsx = ts.isJsxText(no);
    const literal = ts.isStringLiteralLike(no) || ts.isTemplateHead(no) || ts.isTemplateMiddle(no) || ts.isTemplateTail(no);
    const importacao = no.parent && (ts.isImportDeclaration(no.parent) || ts.isExportDeclaration(no.parent));
    if ((jsx || literal) && !importacao) {
      textos.push({
        texto: no.text,
        prosa: jsx || /\S\s|\s\S/.test(no.text),
        // Só o JSX (texto e atributo) decodifica entidade.
        decodificado: jsx || ts.isJsxAttribute(no.parent),
        line: fonte.getLineAndCharacterOfPosition(no.getStart(fonte)).line + 1,
      });
    }
    ts.forEachChild(no, visitar);
  };
  visitar(fonte);
  return textos;
}

function textosDoJson(codigo) {
  return codigo.split('\n').flatMap((linha, indice) => {
    const valor = /(?::\s*|^\s*)"((?:[^"\\]|\\.)*)"\s*,?\s*$/.exec(linha)?.[1];
    return valor === undefined ? [] : [{ texto: valor, prosa: /\s/.test(valor), decodificado: false, line: indice + 1 }];
  });
}

/** Achados em texto de tela; `arquivo` é o caminho relativo à raiz do repositório. */
export function findBrokenText(codigo, arquivo) {
  const rel = arquivo.split(path.sep).join('/');
  let textos;
  if (/^(src|api|shared)\/.*\.tsx?$/.test(rel) && !/\.(test|spec)\.|^src\/test\//.test(rel)) textos = textosDoCodigo(codigo, rel);
  else if (/^content\/(produtos|tendencias)\/.*\.json$/.test(rel)) textos = textosDoJson(codigo);
  else return [];

  const conferirPalavras = !SEM_ACENTO_FORA.some((fora) => rel.startsWith(fora));
  const achados = [];
  for (const { texto, prosa, decodificado, line } of textos) {
    if (PENDENTES.some(([file, trecho]) => file === rel && texto.includes(trecho))) continue;
    for (const [sequence] of texto.matchAll(INTERROGACAO)) achados.push({ line, sequence, suggestion: 'a letra acentuada no lugar do "?"' });
    if (!decodificado) {
      for (const [sequence] of texto.matchAll(ENTIDADE_DE_ACENTO)) achados.push({ line, sequence, suggestion: 'a própria letra acentuada' });
    }
    if (prosa && conferirPalavras) {
      for (const [sequence] of texto.matchAll(PALAVRA)) {
        const palavra = sequence.toLowerCase();
        const certo = SEM_ACENTO.get(palavra) ?? (rel.startsWith('content/') ? SEM_ACENTO_NO_CONTEUDO.get(palavra) : undefined);
        if (certo) achados.push({ line, sequence, suggestion: certo });
      }
    }
  }
  return achados;
}

function listarArquivos(diretorio) {
  const encontrados = [];
  for (const entrada of fs.readdirSync(diretorio, { withFileTypes: true })) {
    const caminho = path.join(diretorio, entrada.name);
    if (entrada.isDirectory()) {
      if (entrada.name === 'node_modules' || entrada.name.startsWith('.')) continue;
      encontrados.push(...listarArquivos(caminho));
    } else if (EXTENSIONS.has(path.extname(entrada.name))) {
      encontrados.push(caminho);
    }
  }
  return encontrados;
}

/**
 * Varre as pastas e devolve `{ file, line, sequence, suggestion }` por achado.
 * Falha quando nenhum arquivo é encontrado: pasta errada não pode passar por
 * código limpo.
 */
export function scanTree(raizes, arquivosSoltos = [], listFiles = listarArquivos, readFile = (caminho) => fs.readFileSync(caminho, 'utf8'), exists = fs.existsSync) {
  const alvos = [];
  for (const raiz of raizes) if (exists(raiz)) alvos.push(...listFiles(raiz));
  for (const arquivo of arquivosSoltos) if (exists(arquivo)) alvos.push(arquivo);
  if (alvos.length === 0) throw new Error(`Nenhum arquivo de código encontrado em ${[...raizes, ...arquivosSoltos].join(', ')}`);
  const achados = [];
  for (const arquivo of alvos) {
    const codigo = readFile(arquivo);
    for (const achado of [...findMojibake(codigo), ...findBrokenText(codigo, path.relative(ROOT, arquivo))]) achados.push({ file: arquivo, ...achado });
  }
  return achados;
}

function main() {
  let achados;
  try {
    achados = scanTree(ROOTS.map((r) => path.join(ROOT, r)), FILES.map((f) => path.join(ROOT, f)));
  } catch (erro) {
    console.error(`Codificação não verificada: ${erro.message}`);
    process.exit(1);
  }
  if (achados.length > 0) {
    console.error('Texto quebrado (UTF-8 gravado como Latin-1/Windows-1252) ou sem acento na tela:');
    for (const { file, line, sequence, suggestion } of achados) {
      console.error(`  - ${path.relative(ROOT, file)}:${line}  "${sequence}" deveria ser "${suggestion}"`);
    }
    console.error('Grave o arquivo em UTF-8. Se um teste afirma o texto quebrado, conserte o teste junto: ele estava travando o erro.');
    process.exit(1);
  }
  console.log(`Codificação íntegra: nenhum texto quebrado em ${ROOTS.join('/, ')}/ nem em ${FILES.join(', ')}.`);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
