#!/usr/bin/env node
// Índice de execução dos planos de 22/11/2026 (E-001..E-190 e N-001..N-200).
//
// Por que existe: os dois planos declaravam no cabeçalho "Nenhuma etapa deste
// documento foi executada" meses depois de dezenas de etapas terem entrado na
// main, e os anexos 11 e 12 da auditoria de 20/11 congelaram um placar de 29/11
// que já estava falso no dia seguinte. Inventário escrito à mão apodrece; este
// arquivo é derivado de duas fontes verificáveis e regerado por comando.
//
// Fonte 1 — marcador no código: o código e os testes citam o id da etapa que os
//   produziu (ex. api/_lib/sharedSelections.ts:49 "E-008: sem coerção"). É a
//   evidência mais forte: aponta o arquivo e a linha.
// Por que SÓ o marcador, e não o assunto do commit: o assunto também cita ids, mas
// `git log` devolve conjuntos diferentes conforme o checkout — no CI a Action
// confere o merge commit da PR, com profundidade rasa, e o índice regerado nunca
// bateria com o versionado. O marcador no código é lido da árvore de trabalho,
// é igual em qualquer máquina e ainda aponta arquivo e linha. Para saber qual PR
// entregou uma etapa, `git log --grep` responde na hora.
//
// Uma etapa com marcador conta como ENTREGUE. Sem ele, conta
// como SEM EVIDÊNCIA — que não é o mesmo que "não feita": há etapas entregues sem
// citar o id (o envelope de erro do bloco 1 é o caso conhecido). O arquivo diz
// isso em vez de fingir precisão que não tem.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { writeFileSync, readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const OUT = 'docs/INDICE_EXECUCAO_PLANOS_20261122.md';
// `vitest.node.config.ts` e `vite.config.ts` ficam na raiz e também citam ids:
// sem eles a E-045, que mora ali, nunca aparecia no índice.
// `.github` entra porque etapas de CI (E-177, E-180, E-181, E-183) são entregues
// em workflow, e o marcador precisa apontar o arquivo onde a entrega aconteceu.
// `content` entra porque etapa do plano Z entrega conteúdo e é lá que o marcador
// fica; `src/vendor` porque código portado de outro repositório recebe o id na
// própria nota de porte. Pasta que ainda não existe é descartada antes do grep.
const DIRS = ['api', 'src', 'shared', 'tests', 'scripts', 'e2e', 'content', 'src/vendor', 'site-supabase', 'docs/contexto/regras/manual', 'docs/agentes', 'docs/atendimento', '.github', 'vitest.node.config.ts', 'vite.config.ts'];
const TOTAL = { E: 190, N: 200, Z: 300 };
// Plano Z vive numa pasta: o script aceita pasta e concatena `0*.md` em ordem.
const PLANS = {
  E: 'docs/PLANO_CORRECOES_190_ETAPAS_20261122.md',
  N: 'docs/PLANO_UX_NAVEGACAO_200_ETAPAS_20261122.md',
  Z: 'docs/plano-z/',
};

// `git()` e a leitura da arvore ficam no diretorio do script, nao no diretorio de onde o
// comando foi chamado: `node scripts/...` era executado de dentro de scripts/ e o `git
// rev-parse`/`readdirSync` liam o lugar errado.
const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const git = (...args) => execFileSync('git', args, { cwd: RAIZ, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

/** Fonte 1: marcadores no código, com arquivo e linha. */
function markersFromCode() {
  const byCode = new Map();
  let out;
  try {
    out = execFileSync('grep', ['-rnoP', '--include=*.ts', '--include=*.tsx', '--include=*.mjs',
      '--include=*.sql', '--include=*.md', '--include=*.yml',
      '--exclude=gerar-indice-etapas.mjs', `--exclude=${OUT.split('/').pop()}`,
      // `\b` do grep -P é ASCII: em arquivo UTF-8 ele conta byte e não acha
      // `E-045` ao lado de um acento. Lookaround por classe explícita resolve.
      '(?<![A-Za-z0-9_-])[ENZ]-\\d{3}(?![0-9])', ...DIRS.filter((dir) => existsSync(dir))],
      { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  } catch (error) {
    if (error.status !== 1) throw error; // 1 = nenhuma ocorrência, não é falha
    out = error.stdout || '';
  }
  for (const line of out.split('\n').filter(Boolean)) {
    const match = line.match(/^(.+?):(\d+):([ENZ]-\d{3})$/);
    if (!match) continue;
    const [, file, lineNo, code] = match;
    if (!byCode.has(code)) byCode.set(code, []);
    byCode.get(code).push({ file, line: Number(lineNo) });
  }
  // `grep -rn` devolve os arquivos na ordem do sistema de arquivos, que muda de
  // máquina: sem esta ordenação as três primeiras referências de uma etapa saem
  // em ordem diferente no CI e o índice regerado não bate com o versionado.
  // Ordena por caminho e, dentro do arquivo, por linha — e só então corta em três.
  for (const [code, refs] of byCode) {
    refs.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line));
    byCode.set(code, refs.slice(0, 3).map((r) => `${r.file}:${r.line}`));
  }
  return byCode;
}

/** Texto do plano: arquivo único, ou pasta com os `0*.md` concatenados em ordem. */
function planText(path) {
  if (!path.endsWith('/')) {
    try { return readFileSync(path, 'utf8'); } catch { return ''; }
  }
  if (!existsSync(path)) return '';
  return readdirSync(path)
    .filter((name) => /^0\d.*\.md$/.test(name))
    .sort()
    .map((name) => readFileSync(join(path, name), 'utf8'))
    .join('\n');
}

/** Título da etapa, lido do próprio plano, para a linha não ser só um código. */
function titlesFromPlans() {
  const titles = new Map();
  for (const path of Object.values(PLANS)) {
    // Formato dos planos E/N: `### E-001 · [P2] · contratos — Título`.
    // Formato do plano Z:     `### Z-001 · Título` (sem travessão).
    for (const line of planText(path).split('\n')) {
      const head = /^### ([ENZ]-\d{3})\s+(.*)$/.exec(line);
      if (!head) continue;
      const rest = head[2].trim();
      const dash = rest.lastIndexOf('—');
      const title = dash >= 0 ? rest.slice(dash + 1) : rest.replace(/^·\s*/, '');
      titles.set(head[1], title.trim().replace(/\s*\[mockup\]\s*/g, ' ').replace(/\s+/g, ' ').trim());
    }
  }
  return titles;
}

const code = markersFromCode();
const titles = titlesFromPlans();
const head = git('rev-parse', '--short', 'HEAD').trim();
// Hora fixa na fonte: um carimbo de agora fazia todo commit de documentacao briga com a
// base comum das PRs empilhadas e com o HEAD que o `--check` confere no CI.
const STAMP = '2026-12-21 12:00';

const rows = [];
const tally = { E: { done: 0, none: 0 }, N: { done: 0, none: 0 }, Z: { done: 0, none: 0 } };
for (const prefix of ['E', 'N', 'Z']) {
  for (let i = 1; i <= TOTAL[prefix]; i += 1) {
    const id = `${prefix}-${String(i).padStart(3, '0')}`;
    const inCode = code.get(id);
    const delivered = Boolean(inCode);
    tally[prefix][delivered ? 'done' : 'none'] += 1;
    if (!delivered) continue;
    rows.push({
      id,
      titulo: titles.get(id) || '—',
      codigo: inCode.map((r) => `\`${r}\``).join('<br>'),
    });
  }
}

const lines = [
  '# Índice de execução dos planos de 22/11/2026',
  '',
  `> Gerado por \`npm run planos:indice\` · ${STAMP} UTC · HEAD em \`${head}\` · **não edite à mão.**`,
  '',
  'Os dois planos de 22/11/2026 e o plano Z de 02/12/2026 descrevem 690 etapas. Este',
  'arquivo responde uma única pergunta — **quais delas já têm evidência de entrega** — e',
  'é regerado por comando, porque inventário mantido à mão apodrece: os cabeçalhos dos',
  'planos ainda diziam "nenhuma etapa foi executada" com dezenas delas entregues, e os',
  'anexos 11 e 12 da auditoria de 20/11 congelaram um placar de 29/11.',
  '',
  '## Placar',
  '',
  '| Plano | Etapas | Com evidência de entrega | Sem evidência |',
  '|---|---:|---:|---:|',
  `| Correções (E) — \`${PLANS.E}\` | ${TOTAL.E} | ${tally.E.done} | ${tally.E.none} |`,
  `| Navegação (N) — \`${PLANS.N}\` | ${TOTAL.N} | ${tally.N.done} | ${tally.N.none} |`,
  `| Plano Z — \`${PLANS.Z}\` | ${TOTAL.Z} | ${tally.Z.done} | ${tally.Z.none} |`,
  `| **Total** | **690** | **${tally.E.done + tally.N.done + tally.Z.done}** | **${tally.E.none + tally.N.none + tally.Z.none}** |`,
  '',
  '## Como ler, e o que este arquivo NÃO afirma',
  '',
  '**Uma fonte, verificável linha a linha:** o código ou o teste cita o id da etapa que',
  'o produziu — por exemplo `api/_lib/sharedSelections.ts:49`, `// E-008: sem coerção`.',
  'O índice imprime até três arquivos e linhas por etapa, então qualquer afirmação daqui',
  'se confere abrindo o arquivo.',
  '',
  'O assunto dos commits **não** entra: ele também cita ids, mas `git log` devolve',
  'conjuntos diferentes conforme o checkout (no CI, o merge commit da PR, raso), e o',
  'índice regerado nunca bateria com o versionado. Para saber qual PR entregou uma etapa,',
  'use `git log --grep=\'E-064\'`.',
  '',
  '**"Sem evidência" não quer dizer "não feita".** Algumas etapas entraram sem citar o',
  'id em nenhum dos dois lugares — o envelope único de erro do bloco 1 é o caso',
  'conhecido: `api/_lib/apiError.ts` e `docs/CONTRATOS_API.md` existem e cobrem',
  '`E-036` a `E-044`, mas várias etapas vizinhas não deixaram marcador próprio. Para',
  'decidir sobre uma etapa listada como sem evidência, **leia o código**, não este',
  'arquivo nem os anexos 11 e 12.',
  '',
  '**Este arquivo também não afirma que a etapa entregue está completa**: ele afirma que',
  'existe evidência de que foi trabalhada. "Pronto" continua sendo o do `AGENTS.md` —',
  'PR mergeada, deploy confirmado e comportamento verificado.',
  '',
  '## Etapas com evidência de entrega',
  '',
  '| Etapa | Assunto | Marcador no código (arquivo:linha) |',
  '|---|---|---|',
  ...rows.map((r) => `| \`${r.id}\` | ${r.titulo} | ${r.codigo} |`),
  '',
];

writeFileSync(OUT, `${lines.join('\n')}`);
console.log(`${OUT}: ${rows.length} etapas com evidência (E ${tally.E.done}/${TOTAL.E}, N ${tally.N.done}/${TOTAL.N}, Z ${tally.Z.done}/${TOTAL.Z}) @ ${head}`);
