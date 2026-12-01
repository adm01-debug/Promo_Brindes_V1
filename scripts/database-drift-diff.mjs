#!/usr/bin/env node
// R8-b (database-drift.yml, job 2): compara grants.md e policies.md do banco LOCAL (só migrations da
// main) com os mesmos arquivos da branch contexto (produção), filtrados para public e site_private.
// Diferença aceita fica em scripts/database-drift-allowlist.json. Enquanto o modo for "so-relatorio"
// (primeiro mês, objeção do R8) nunca pede issue: só escreve o diff no resumo e no artefato.
//
// Uso: node scripts/database-drift-diff.mjs --local <dir> --producao <dir> --allowlist <json> --out <dir>
// Saída: <out>/drift.md (resumo) e <out>/drift.json; com GITHUB_OUTPUT, grava abrir_issue e completo.
// Códigos: 0 = comparação feita (com ou sem diferença) ou indisponível (completo=false); 2 = uso inválido.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const ARQUIVOS = ['grants.md', 'policies.md'];
export const SCHEMAS = ['public', 'site_private'];
export const MODOS = ['so-relatorio', 'abre-issue'];
const BANNER_INCOMPLETO = /^>\s*⚠️/u;
const PRODUCAO_VELHA_HORAS = 6;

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

function noEscopo(primeiraCelula) {
  const valor = primeiraCelula.replace(/^`|`$/g, '');
  const schema = valor.includes('.') ? valor.slice(0, valor.indexOf('.')) : valor;
  return SCHEMAS.includes(schema);
}

/**
 * Lê um .md do snapshot e devolve { incompleto, linhas: Set<"seção › c1 | c2 | ...">}.
 * Só entram linhas cuja 1ª célula é de public/site_private (objeto `schema.x` ou o próprio schema).
 */
export function linhasDoArquivo(texto) {
  const linhas = new Set();
  let incompleto = false;
  let secao = '(início)';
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
    if (/^\|\s*-{3}/.test(linha.trim())) continue; // separador
    const proxima = todas[i + 1] ?? '';
    if (/^\|\s*-{3}/.test(proxima.trim())) continue; // cabeçalho (seguido do separador)
    const cels = celulas(linha);
    if (!noEscopo(cels[0] ?? '')) continue;
    linhas.add(`${secao} › ${cels.join(' | ')}`);
  }
  return { incompleto, linhas };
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

/** Compara os dois lados. Entradas: { arquivo: texto | null } por lado. */
export function comparar({ local, producao, allowlist, agora = new Date(), producaoGeradoEm = null }) {
  const indisponivel = [];
  const diferencas = [];
  for (const arquivo of ARQUIVOS) {
    if (local[arquivo] == null) indisponivel.push(`${arquivo} ausente no banco local (snapshot das migrations)`);
    if (producao[arquivo] == null) indisponivel.push(`${arquivo} ausente na branch contexto (produção)`);
    if (local[arquivo] == null || producao[arquivo] == null) continue;
    const l = linhasDoArquivo(local[arquivo]);
    const p = linhasDoArquivo(producao[arquivo]);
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
  return {
    completo,
    indisponivel,
    modo: allowlist.modo,
    so_relatorio_ate: allowlist.so_relatorio_ate,
    prazo_vencido: prazoVencido,
    producao_gerado_em: producaoGeradoEm,
    producao_horas: producaoHoras,
    novas,
    aceitas,
    obsoletas,
    abrir_issue: completo && allowlist.modo === 'abre-issue' && novas.length > 0,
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
  const out = ['## Banco do site: produção × migrations da main (grants e policies)', ''];
  out.push(`Escopo: \`${SCHEMAS.join('`, `')}\` em ${ARQUIVOS.map((a) => `\`${a}\``).join(' e ')}. ` +
    '`-` = só nas migrations (banco local); `+` = só em produção (branch contexto).', '');
  if (r.producao_gerado_em) {
    out.push(`Retrato de produção gerado em ${r.producao_gerado_em}` +
      (r.producao_horas != null ? ` (${r.producao_horas} h atrás)` : '') + '.', '');
    if (r.producao_horas != null && r.producao_horas > PRODUCAO_VELHA_HORAS) {
      out.push(`> ⚠️ O retrato de produção tem mais de ${PRODUCAO_VELHA_HORAS} h: confira o workflow contexto.yml.`, '');
    }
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
    if (!['local', 'producao', 'allowlist', 'out'].includes(nome) || argv[i + 1] == null) return null;
    out[nome] = argv[i + 1];
  }
  return out.local && out.producao && out.allowlist && out.out ? out : null;
}

export function main(argv = process.argv.slice(2), env = process.env) {
  const args = argumentos(argv);
  if (!args) {
    console.error('uso: database-drift-diff.mjs --local <dir> --producao <dir> --allowlist <json> --out <dir>');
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
  const r = comparar({ local: ler(args.local), producao: ler(args.producao), allowlist, producaoGeradoEm });
  const md = resumoMarkdown(r);
  mkdirSync(args.out, { recursive: true });
  writeFileSync(join(args.out, 'drift.md'), `${md}\n`);
  writeFileSync(join(args.out, 'drift.json'), `${JSON.stringify(r, null, 2)}\n`);
  console.log(md);
  if (env.GITHUB_OUTPUT) {
    appendFileSync(env.GITHUB_OUTPUT, `abrir_issue=${r.abrir_issue}\ncompleto=${r.completo}\nnovas=${r.novas.length}\n`);
  }
  return 0;
}

const isMain = Boolean(process.argv[1]) && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) process.exit(main());
