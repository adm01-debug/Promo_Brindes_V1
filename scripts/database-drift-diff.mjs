#!/usr/bin/env node
// R8-b (database-drift.yml, job 2): compara grants.md, policies.md e functions.md do banco LOCAL (só
// migrations da main) com os mesmos arquivos da branch contexto (produção), filtrados para public e
// site_private, mais as policies de storage.objects/realtime.messages (as do briefing moram em
// storage.objects) e, em functions.md, só a identidade da função, `security definer` e o EXECUTE.
// Diferença aceita fica em scripts/database-drift-allowlist.json. Enquanto o modo for "so-relatorio"
// (primeiro mês, objeção do R8) nunca pede issue: só escreve o diff no resumo e no artefato.
// Retrato de produção velho (> 6 h), sem idade, ou com migration da main ainda fora do ledger de produção
// (release pendente) não pede issue: o diff aparece, mas marcado como não confiável.
//
// Uso: node scripts/database-drift-diff.mjs --local <dir> --producao <dir> --allowlist <json> --out <dir>
//        [--migrations <dir das migrations da main>]
// Saída: <out>/drift.md (resumo) e <out>/drift.json; com GITHUB_OUTPUT, grava abrir_issue, fechar_issue,
// completo e novas.
// Códigos: 0 = comparação feita (com ou sem diferença) ou indisponível (completo=false); 2 = uso inválido.
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const ARQUIVOS = ['grants.md', 'policies.md', 'functions.md'];
export const SCHEMAS = ['public', 'site_private'];
/** Objetos fora de public/site_private que as migrations do site também controlam, por arquivo. */
export const OBJETOS_EXTRA = { 'policies.md': ['storage.objects', 'realtime.messages'] };
/**
 * Colunas comparadas por arquivo (as demais mudam sem drift, como "código" e "comentário" de functions.md).
 * Sem entrada = todas as colunas. Tabela sem todas essas colunas no cabeçalho fica de fora.
 */
export const COLUNAS = { 'functions.md': ['função', 'args', 'security definer', 'EXECUTE (roles API)'] };
export const MODOS = ['so-relatorio', 'abre-issue'];
const BANNER_INCOMPLETO = /^>\s*⚠️/u;
export const PRODUCAO_VELHA_HORAS = 6;
const SEPARADOR = /^\|\s*:?-{3}/;

/** Divide uma linha de tabela markdown em células, respeitando `\|` escapado. */
export function celulas(linha) {
  const corpo = linha.trim().replace(/^\|/, '').replace(/\|$/, '');
  const out = [];
  let atual = '';
  for (let i = 0; i < corpo.length; i += 1) {
    if (corpo[i] === '\\' && corpo[i + 1] === '|') {
      atual += '\\|';
      i += 1;
    } else if (corpo[i] === '|') {
      out.push(atual.trim().replace(/\s+/g, ' '));
      atual = '';
    } else {
      atual += corpo[i];
    }
  }
  out.push(atual.trim().replace(/\s+/g, ' '));
  return out;
}

/** `[public.f](functions/...sql)` ou `` `public.f` (SQL indisponível) `` → `public.f`. */
export function objetoDaCelula(celula) {
  return celula
    .replace(/^\[([^\]]+)\]\([^)]*\)$/, '$1')
    .replace(/\s+\(SQL [^)]*\)$/, '')
    .replace(/^`|`$/g, '');
}

function noEscopo(objeto, arquivo) {
  if ((OBJETOS_EXTRA[arquivo] ?? []).includes(objeto)) return true;
  const schema = objeto.includes('.') ? objeto.slice(0, objeto.indexOf('.')) : objeto;
  return SCHEMAS.includes(schema);
}

/**
 * Lê um .md do snapshot e devolve { incompleto, linhas: Set<"seção › c1 | c2 | ...">}.
 * Só entram linhas cuja 1ª célula é de public/site_private (objeto `schema.x` ou o próprio schema) ou um
 * objeto de OBJETOS_EXTRA do arquivo; com COLUNAS[arquivo], só essas colunas entram na linha.
 */
export function linhasDoArquivo(texto, arquivo = '') {
  const linhas = new Set();
  const colunas = COLUNAS[arquivo] ?? null;
  let incompleto = false;
  let secao = '(início)';
  let cabecalho = [];
  const todas = texto.split(/\r?\n/);
  for (let i = 0; i < todas.length; i += 1) {
    const linha = todas[i];
    if (BANNER_INCOMPLETO.test(linha)) incompleto = true;
    const titulo = /^##\s+(.+?)\s*$/.exec(linha);
    if (titulo) {
      secao = titulo[1];
      continue;
    }
    if (!linha.trimStart().startsWith('|')) continue;
    if (SEPARADOR.test(linha.trim())) continue;
    const proxima = todas[i + 1] ?? '';
    if (SEPARADOR.test(proxima.trim())) {
      cabecalho = celulas(linha); // cabeçalho (seguido do separador)
      continue;
    }
    const cels = celulas(linha);
    const objeto = objetoDaCelula(cels[0] ?? '');
    if (!noEscopo(objeto, arquivo)) continue;
    let chave = [objeto, ...cels.slice(1)];
    if (colunas) {
      const indices = colunas.map((c) => cabecalho.indexOf(c));
      if (indices.includes(-1)) continue; // outra tabela do arquivo (ex.: estado das fontes)
      chave = indices.map((idx) => (idx === 0 ? objeto : cels[idx] ?? ''));
    }
    // Com COLUNAS, o título da seção fica de fora: o functions.md local (REPO_ROOT vazio) pode não ter o
    // "## Estado das fontes..." que precede a tabela em produção, e isso não é drift.
    linhas.add(`${colunas ? arquivo : secao} › ${chave.join(' | ')}`);
  }
  return { incompleto, linhas };
}

/** Versões do ledger em migrations.md; null quando o arquivo falta ou a seção saiu incompleta. */
export function versoesDoLedger(texto) {
  if (texto == null) return null;
  if (texto.split(/\r?\n/).some((l) => BANNER_INCOMPLETO.test(l)) || texto.includes('_Coleta indisponível')) return null;
  const versoes = new Set();
  for (const m of texto.matchAll(/^\|\s*(\d{14})\s*\|/gmu)) versoes.add(m[1]);
  return versoes;
}

/** Versões das migrations da main a partir dos nomes YYYYMMDDHHMMSS_descricao.sql. */
export function versoesDoDiretorio(dir) {
  if (!dir || !existsSync(dir)) return null;
  return readdirSync(dir).map((n) => /^(\d{14})_.+\.sql$/.exec(n)?.[1]).filter(Boolean).sort();
}

export function validarAllowlist(dados) {
  const erros = [];
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) return ['allowlist não é um objeto JSON'];
  if (!MODOS.includes(dados.modo)) erros.push(`modo deve ser um de: ${MODOS.join(', ')}`);
  if (typeof dados.so_relatorio_ate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dados.so_relatorio_ate)) {
    erros.push('so_relatorio_ate deve ser uma data AAAA-MM-DD');
  }
  if (!Array.isArray(dados.aceitas)) {
    erros.push('aceitas deve ser uma lista');
  } else {
    dados.aceitas.forEach((item, i) => {
      if (!item || !ARQUIVOS.includes(item.arquivo)) erros.push(`aceitas[${i}].arquivo deve ser ${ARQUIVOS.join(' ou ')}`);
      if (!['so-migrations', 'so-producao'].includes(item?.lado)) erros.push(`aceitas[${i}].lado deve ser so-migrations ou so-producao`);
      if (typeof item?.linha !== 'string' || !item.linha.includes(' › ')) erros.push(`aceitas[${i}].linha deve ser "seção › células" como aparece no drift.json`);
      if (typeof item?.motivo !== 'string' || item.motivo.trim().length < 5) erros.push(`aceitas[${i}].motivo é obrigatório`);
    });
  }
  return erros;
}

/**
 * Compara os dois lados. Entradas: { arquivo: texto | null } por lado; migracoesMain = versões das
 * migrations da main; ledgerProducao = migrations.md da branch contexto.
 */
export function comparar({
  local, producao, allowlist, agora = new Date(), producaoGeradoEm = null, migracoesMain = null, ledgerProducao = null,
}) {
  const indisponivel = [];
  const diferencas = [];
  for (const arquivo of ARQUIVOS) {
    if (local[arquivo] == null) indisponivel.push(`${arquivo} ausente no banco local (snapshot das migrations)`);
    if (producao[arquivo] == null) indisponivel.push(`${arquivo} ausente na branch contexto (produção)`);
    if (local[arquivo] == null || producao[arquivo] == null) continue;
    const l = linhasDoArquivo(local[arquivo], arquivo);
    const p = linhasDoArquivo(producao[arquivo], arquivo);
    if (l.incompleto) indisponivel.push(`${arquivo} do banco local saiu NÃO VERIFICADO ou carregado (ver errors.md do artefato)`);
    if (p.incompleto) indisponivel.push(`${arquivo} da branch contexto está marcado como desatualizado ou NÃO VERIFICADO`);
    for (const linha of [...l.linhas].sort()) if (!p.linhas.has(linha)) diferencas.push({ arquivo, lado: 'so-migrations', linha });
    for (const linha of [...p.linhas].sort()) if (!l.linhas.has(linha)) diferencas.push({ arquivo, lado: 'so-producao', linha });
  }
  const chave = (d) => `${d.arquivo}\u0000${d.lado}\u0000${d.linha}`;
  const aceitasPorChave = new Map(allowlist.aceitas.map((a) => [chave(a), a]));
  const usadas = new Set();
  const aceitas = [];
  const novas = [];
  for (const d of diferencas) {
    const k = chave(d);
    if (aceitasPorChave.has(k)) {
      usadas.add(k);
      aceitas.push({ ...d, motivo: aceitasPorChave.get(k).motivo });
    } else {
      novas.push(d);
    }
  }
  const obsoletas = allowlist.aceitas.filter((a) => !usadas.has(chave(a)));
  const completo = indisponivel.length === 0;
  const prazoVencido = agora.toISOString().slice(0, 10) > allowlist.so_relatorio_ate;
  let producaoHoras = null;
  if (producaoGeradoEm) {
    const t = Date.parse(producaoGeradoEm);
    if (Number.isFinite(t)) producaoHoras = Math.round(((agora.getTime() - t) / 3_600_000) * 10) / 10;
  }
  // Sem estes, uma diferença pode ser só retrato velho ou release ainda não aplicado: nunca pede issue.
  const naoConfiavel = [];
  if (producaoHoras == null) {
    naoConfiavel.push('idade do retrato de produção desconhecida (manifest.json ausente ou sem gerado_em)');
  } else if (producaoHoras > PRODUCAO_VELHA_HORAS) {
    naoConfiavel.push(`retrato de produção com ${producaoHoras} h (limite ${PRODUCAO_VELHA_HORAS} h): ` +
      'confira o contexto.yml e o SITE_SUPABASE_DB_URL');
  }
  const ledger = versoesDoLedger(ledgerProducao);
  let pendentes = [];
  if (migracoesMain == null) {
    naoConfiavel.push('lista de migrations da main não informada (--migrations): ledger não conferido');
  } else if (ledger == null) {
    naoConfiavel.push('migrations.md ausente ou incompleto na branch contexto: ledger de produção não conferido');
  } else {
    pendentes = migracoesMain.filter((v) => !ledger.has(v));
    if (pendentes.length > 0) {
      naoConfiavel.push(`${pendentes.length} migration(s) da main ainda fora do ledger do retrato de produção ` +
        `(release pendente ou retrato anterior ao release): ${pendentes.join(', ')}`);
    }
  }
  const confiavel = naoConfiavel.length === 0;
  return {
    completo,
    indisponivel,
    modo: allowlist.modo,
    so_relatorio_ate: allowlist.so_relatorio_ate,
    prazo_vencido: prazoVencido,
    producao_gerado_em: producaoGeradoEm,
    producao_horas: producaoHoras,
    nao_confiavel: naoConfiavel,
    migracoes_pendentes: pendentes,
    novas,
    aceitas,
    obsoletas,
    abrir_issue: completo && confiavel && allowlist.modo === 'abre-issue' && novas.length > 0,
    fechar_issue: completo && confiavel && novas.length === 0,
  };
}

function blocoDiff(itens) {
  const porArquivo = new Map();
  for (const d of itens) {
    if (!porArquivo.has(d.arquivo)) porArquivo.set(d.arquivo, []);
    porArquivo.get(d.arquivo).push(`${d.lado === 'so-producao' ? '+' : '-'} ${d.linha}`);
  }
  const out = [];
  for (const [arquivo, linhas] of porArquivo) {
    out.push(`**${arquivo}**`, '', '~~~diff', ...linhas, '~~~', '');
  }
  return out;
}

export function resumoMarkdown(r) {
  const out = ['## Banco do site: produção × migrations da main (grants, policies e EXECUTE de funções)', ''];
  out.push(`Escopo: \`${SCHEMAS.join('`, `')}\` em ${ARQUIVOS.map((a) => `\`${a}\``).join(', ')}; ` +
    `policies também de ${OBJETOS_EXTRA['policies.md'].map((o) => `\`${o}\``).join(' e ')}; ` +
    `em \`functions.md\` só ${COLUNAS['functions.md'].map((c) => `\`${c}\``).join(', ')}. ` +
    '`-` = só nas migrations (banco local); `+` = só em produção (branch contexto).', '');
  if (r.producao_gerado_em) {
    out.push(`Retrato de produção gerado em ${r.producao_gerado_em}` +
      (r.producao_horas != null ? ` (${r.producao_horas} h atrás)` : '') + '.', '');
  }
  if (r.nao_confiavel.length > 0) {
    out.push('> ⚠️ **Retrato de produção não confiável agora** — as diferenças abaixo não abrem issue:', '>');
    for (const motivo of r.nao_confiavel) out.push(`> - ${motivo}`);
    out.push('');
  }
  if (!r.completo) {
    out.push('**Status: comparação indisponível** — nenhuma issue é aberta.', '');
    for (const motivo of r.indisponivel) out.push(`- ${motivo}`);
    out.push('');
    return out.join('\n');
  }
  const modoTexto = r.modo === 'so-relatorio'
    ? `só relatório (primeiro mês, até ${r.so_relatorio_ate}): nenhuma issue é aberta`
    : 'diferença fora da lista de aceitas abre ou atualiza a issue';
  out.push(`Modo: **${modoTexto}**.`, '');
  if (r.modo === 'so-relatorio' && r.prazo_vencido) {
    out.push(`> ⚠️ O período só de relatório terminou em ${r.so_relatorio_ate}. Revise as diferenças abaixo, ` +
      'registre as aceitas em `scripts/database-drift-allowlist.json` e troque `modo` para `abre-issue`.', '');
  }
  out.push(`| diferenças novas | aceitas (allowlist) | itens da allowlist que não aparecem mais |`, '|---|---|---|',
    `| ${r.novas.length} | ${r.aceitas.length} | ${r.obsoletas.length} |`, '');
  if (r.novas.length === 0) {
    out.push('**Status: sem diferença fora da lista de aceitas.**', '');
  } else {
    out.push('### Diferenças fora da lista de aceitas', '', ...blocoDiff(r.novas));
  }
  if (r.aceitas.length > 0) out.push('<details><summary>Diferenças aceitas</summary>', '', ...blocoDiff(r.aceitas), '</details>', '');
  if (r.obsoletas.length > 0) {
    out.push('### Itens da allowlist que não aparecem mais (podem sair da lista)', '', ...blocoDiff(r.obsoletas));
  }
  return out.join('\n');
}

function lerOuNulo(caminho) {
  return existsSync(caminho) ? readFileSync(caminho, 'utf8') : null;
}

function argumentos(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 2) {
    const nome = argv[i]?.replace(/^--/, '');
    if (!['local', 'producao', 'allowlist', 'out', 'migrations'].includes(nome) || argv[i + 1] == null) return null;
    out[nome] = argv[i + 1];
  }
  return out.local && out.producao && out.allowlist && out.out ? out : null;
}

export function main(argv = process.argv.slice(2), env = process.env) {
  const args = argumentos(argv);
  if (!args) {
    console.error('uso: database-drift-diff.mjs --local <dir> --producao <dir> --allowlist <json> --out <dir> [--migrations <dir>]');
    return 2;
  }
  let allowlist;
  try {
    allowlist = JSON.parse(readFileSync(args.allowlist, 'utf8'));
  } catch (erro) {
    console.error(`allowlist ilegível: ${erro.message}`);
    return 2;
  }
  const erros = validarAllowlist(allowlist);
  if (erros.length > 0) {
    console.error(`allowlist inválida:\n- ${erros.join('\n- ')}`);
    return 2;
  }
  const ler = (dir) => Object.fromEntries(ARQUIVOS.map((a) => [a, lerOuNulo(join(dir, a))]));
  let producaoGeradoEm;
  try {
    producaoGeradoEm = JSON.parse(readFileSync(join(args.producao, 'manifest.json'), 'utf8')).gerado_em ?? null;
  } catch {
    producaoGeradoEm = null; // manifest ausente: o resumo só omite a idade do retrato
  }
  const r = comparar({
    local: ler(args.local),
    producao: ler(args.producao),
    allowlist,
    producaoGeradoEm,
    migracoesMain: versoesDoDiretorio(args.migrations),
    ledgerProducao: lerOuNulo(join(args.producao, 'migrations.md')),
  });
  const md = resumoMarkdown(r);
  mkdirSync(args.out, { recursive: true });
  writeFileSync(join(args.out, 'drift.md'), `${md}\n`);
  writeFileSync(join(args.out, 'drift.json'), `${JSON.stringify(r, null, 2)}\n`);
  console.log(md);
  if (env.GITHUB_OUTPUT) {
    appendFileSync(env.GITHUB_OUTPUT,
      `abrir_issue=${r.abrir_issue}\nfechar_issue=${r.fechar_issue}\ncompleto=${r.completo}\nnovas=${r.novas.length}\n`);
  }
  return 0;
}

const isMain = Boolean(process.argv[1]) && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) process.exit(main());
