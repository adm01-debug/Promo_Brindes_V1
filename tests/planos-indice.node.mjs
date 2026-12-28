import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, copyFileSync, existsSync } from 'node:fs';

const OUT = 'docs/INDICE_EXECUCAO_PLANOS_20261122.md';
const SCRIPT = 'scripts/gerar-indice-etapas.mjs';

test('o índice está regerado para o HEAD atual (nada de inventário apodrecido)', () => {
  assert.ok(existsSync(OUT), `${OUT} não existe; rode npm run planos:indice`);
  const antes = readFileSync(OUT, 'utf8');
  const backup = `${OUT}.bak`;
  copyFileSync(OUT, backup);
  try {
    execFileSync('node', [SCRIPT], { stdio: 'pipe' });
    const depois = readFileSync(OUT, 'utf8');
    // A linha do cabeçalho carrega data e sha, e as linhas de placar carregam a
    // contagem do momento em que o arquivo foi gerado — ambos mudam a cada
    // execução, então ficam fora da comparação. O que se compara é a linha de
    // etapa, que é a afirmação verificável: id, assunto e arquivo.
    // O número da linha também fica fora: ele muda com qualquer edição acima do marcador, e exigir
    // que batesse obrigava toda PR a regerar o índice e a conflitar com as outras.
    const semLinha = (l) => l.replace(/(\.(?:tsx?|mjs|sql|md|yml)):\d+`/g, '$1`');
    const etapas = (texto) => texto.split('\n').filter((l) => /^\| `[ENZ]-\d{3}`/.test(l)).map(semLinha);
    // O versionado pode ser um recorte do regenerado: a PR parte de uma `main`
    // anterior e não carrega etapas que outras PRs entregaram depois. Isso faz o
    // CI da PR (que roda no merge commit) ver etapas a mais — não é defeito.
    // Defeito é o contrário: linha do versionado que o código não produz (etapa
    // citada com arquivo/linha que não existe, ou inventário apodrecido).
    // Completude é responsabilidade de `npm run planos:indice` na `main`.
    const produzidas = new Set(etapas(depois));
    const intrusas = etapas(antes).filter((linha) => !produzidas.has(linha));
    assert.deepEqual(
      intrusas,
      [],
      `${OUT} tem linha que o código não produz (índice apodrecido). Rode: npm run planos:indice`,
    );
  } finally {
    copyFileSync(backup, OUT);
    execFileSync('rm', ['-f', backup]);
  }
});

test('os cabeçalhos dos dois planos não afirmam que nada foi executado', () => {
  for (const plano of [
    'docs/PLANO_CORRECOES_190_ETAPAS_20261122.md',
    'docs/PLANO_UX_NAVEGACAO_200_ETAPAS_20261122.md',
  ]) {
    const texto = readFileSync(plano, 'utf8');
    assert.ok(
      !/Nenhuma etapa deste documento foi executada/.test(texto),
      `${plano} ainda declara que nenhuma etapa foi executada; o índice prova o contrário.`,
    );
    assert.match(
      texto,
      /INDICE_EXECUCAO_PLANOS_20261122\.md/,
      `${plano} tem de apontar o índice de execução como fonte do que já entrou.`,
    );
  }
});

test('o índice declara que "sem evidência" não é o mesmo que "não feita"', () => {
  const texto = readFileSync(OUT, 'utf8');
  assert.match(texto, /n[ãa]o quer dizer "n[ãa]o feita"/i);
  assert.match(texto, /leia o código/i);
});

test('o plano Z entra no índice com as 300 etapas lidas da pasta docs/plano-z/ (Z-006)', () => {
  const texto = readFileSync(OUT, 'utf8');
  // Ids montados em tempo de execução: escrever `Z-004` literal aqui viraria
  // marcador de entrega dessa etapa e o índice passaria a citar este teste.
  const id = (n) => `Z-${String(n).padStart(3, '0')}`;
  assert.match(texto, /\| Plano Z — `docs\/plano-z\/` \| 300 \| \d+ \| \d+ \|/);
  // O plano Z não tem travessão no cabeçalho (`### Z-005 · Título`): o gerador
  // precisa ler o título mesmo assim, e não cair no lugar-comum "—".
  assert.match(texto, new RegExp(`\\| \\\`${id(4)}\\\` \\| [^|]*[A-Za-z][^|]* \\|`));
  // Contagem de etapas do próprio plano: 50+60+60+65+65 nos blocos 01..05.
  const planos = ['01-blocos-A-B.md', '02-blocos-C-D.md', '03-blocos-E-F.md', '04-blocos-G-H.md', '05-blocos-I-J-K-L.md']
    .map((nome) => readFileSync(`docs/plano-z/${nome}`, 'utf8'))
    .join('\n');
  const ids = new Set([...planos.matchAll(/^### (Z-\d{3})\b/gm)].map((m) => m[1]));
  assert.equal(ids.size, 300, 'docs/plano-z/ tem de descrever exatamente 300 etapas');
});

// Documentos do plano Z que os testes abaixo conferem. As faixas de id são montadas
// em tempo de execução pelo mesmo motivo de cima: id literal vira marcador de entrega.
const PROGRESSO = 'docs/execucao/PLANO_Z_PROGRESSO.md';
const idZ = (n) => `Z-${String(n).padStart(3, '0')}`;
const faixa = (de, ate) => Array.from({ length: ate - de + 1 }, (_, i) => idZ(de + i));

/** Linhas da tabela principal do tracker (antes das seções de pendências). */
function linhasDoProgresso() {
  const tabela = readFileSync(PROGRESSO, 'utf8').split('\n## ')[0];
  return tabela.split('\n').filter((l) => /^\| Z-\d{3} \|/.test(l)).map((l) => l.split('|').map((c) => c.trim()));
}

test(`o progresso do plano tem uma linha própria para cada uma das 300 etapas (${idZ(2)})`, () => {
  assert.deepEqual(linhasDoProgresso().map((celulas) => celulas[1]).sort(), faixa(1, 300));
});

test('o índice de planos declara o plano Z complementar, sem alterar o ledger (Z-003)', () => {
  const secao = readFileSync('docs/MATRIZ_INDEX.md', 'utf8').split('\n## ').find((s) => s.startsWith('Plano Z'));
  assert.match(secao ?? '', /complementar; não altera o ledger/);
});

test('no relatório do bloco A, nenhuma etapa aparece entregue sem PR (Z-030)', () => {
  const blocoA = linhasDoProgresso().filter((celulas) => faixa(1, 29).includes(celulas[1]));
  assert.equal(blocoA.length, 29);
  const semPr = blocoA.filter(([, , , estado, pr]) => estado === 'entregue' && !/^#\d+$/.test(pr));
  assert.deepEqual(semPr.map((celulas) => celulas[1]), []);
});

test('o relatório parcial do kit traz o estado de cada etapa do kit (Z-186)', () => {
  const texto = readFileSync('docs/plano-z/relatorio-kit.md', 'utf8');
  assert.deepEqual(faixa(171, 185).filter((id) => !texto.includes(`\n| ${id} |`)), []);
});

test('a RPC de importação está especificada e a versão antiga aponta para ela (Z-204)', () => {
  const nova = readFileSync('docs/decisoes/2026-12-26-z204-rpc-importacao-revista.md', 'utf8');
  assert.match(nova, /magazine_import_from_site\(p_payload jsonb\)[^\n]*SECURITY DEFINER/);
  const antiga = readFileSync('docs/decisoes/2026-12-26-zd-10-rpc-importacao-revista.md', 'utf8');
  assert.match(antiga, /\*\*Substituído\*\* por \[`2026-12-26-z204-rpc-importacao-revista\.md`\]/);
});

test('o relatório do bloco H cobre cada etapa e cada decisão do bloco (Z-235)', () => {
  const texto = readFileSync('docs/plano-z/relatorio-bloco-h.md', 'utf8');
  const linhas = texto.split('\n').filter((l) => l.startsWith('| '));
  const primeiras = linhas.map((l) => l.split('|')[1]);
  assert.deepEqual(faixa(206, 234).filter((id) => !primeiras.some((c) => c.includes(id))), []);
  for (const decisao of ['D4', 'D5', 'D7', 'D12', 'D13', 'ZD-08']) {
    assert.ok(primeiras.some((c) => c.trim().startsWith(`${decisao} (`)), `falta a situação de ${decisao}`);
  }
});

test('as linhas do lote 1 de conteúdo e do kit no feed fecham nas seis colunas da tabela', () => {
  for (const id of [idZ(144), idZ(180)]) {
    const celulas = linhasDoProgresso().find((linha) => linha[1] === id);
    // `split('|')` deixa uma célula vazia antes da primeira e depois da última barra.
    assert.equal(celulas.length, 8, `${id}: coluna a mais ou a menos`);
    assert.equal(celulas.at(-1), '', `${id}: linha sem a barra final`);
  }
});

test('o lote 1 de conteúdo só aparece entregue com 10 fichas com vídeo, tamanho na mão e texturas', () => {
  const [, , , estado] = linhasDoProgresso().find((linha) => linha[1] === idZ(144));
  const completas = readdirSync('content/produtos')
    .filter((nome) => nome.endsWith('.json'))
    .map((nome) => JSON.parse(readFileSync(`content/produtos/${nome}`, 'utf8')))
    .filter((ficha) => ficha.videoUso && ficha.tamanhoNaMao && ficha.texturas?.length);
  assert.ok(estado !== 'entregue' || completas.length >= 10, `${estado} com ${completas.length} ficha(s) completa(s)`);
});
