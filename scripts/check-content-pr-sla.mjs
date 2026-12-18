#!/usr/bin/env node
/**
 * Z-284/L07: lembrete do SLA de revisao de PR de conteudo (2 dias uteis).
 *
 * Lista as PRs abertas com o rotulo `conteudo`, conta os dias uteis desde a
 * abertura (sem sabado, domingo e feriado nacional de shared/holidays.ts) e
 * separa as que passaram do prazo. Quem revisa e marketing; este script so
 * cobra no relatorio do agente. Sem `gh` autenticado, avisa e sai com 0.
 *
 * Uso: node scripts/check-content-pr-sla.mjs [--json] [--now ISO]
 */
import { execFileSync } from 'node:child_process';
import { isNationalHoliday } from '../shared/holidays.ts';

export const SLA_DIAS_UTEIS = 2;

function chaveDia(data) {
  return data.toISOString().slice(0, 10);
}

export function diaUtil(data) {
  const dia = data.getUTCDay();
  if (dia === 0 || dia === 6) return false;
  return !isNationalHoliday(chaveDia(data));
}

export function diasUteisEntre(inicioIso, fimIso) {
  const inicio = new Date(inicioIso);
  const fim = new Date(fimIso);
  if (!Number.isFinite(inicio.getTime()) || !Number.isFinite(fim.getTime())) return 0;
  if (fim <= inicio) return 0;
  let dias = 0;
  const cursor = new Date(Date.UTC(inicio.getUTCFullYear(), inicio.getUTCMonth(), inicio.getUTCDate()));
  cursor.setUTCDate(cursor.getUTCDate() + 1);
  while (cursor.getTime() <= fim.getTime()) {
    if (diaUtil(cursor)) dias += 1;
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dias;
}

export function pendenciasConteudo(prs, nowIso = new Date().toISOString()) {
  return (Array.isArray(prs) ? prs : []).map((pr) => {
    const dias = diasUteisEntre(pr.createdAt, nowIso);
    return {
      numero: pr.number,
      titulo: pr.title,
      url: pr.url,
      criadaEm: pr.createdAt,
      diasUteis: dias,
      atrasada: dias > SLA_DIAS_UTEIS,
    };
  });
}

function listarPrs() {
  const saida = execFileSync(
    'gh',
    ['pr', 'list', '--label', 'conteudo', '--state', 'open', '--limit', '50', '--json', 'number,title,url,createdAt'],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );
  return JSON.parse(saida);
}

function principal(argv) {
  const now = argv.includes('--now') ? argv[argv.indexOf('--now') + 1] : new Date().toISOString();
  let prs;
  try {
    prs = listarPrs();
  } catch (erro) {
    console.error(`SLA de conteudo nao conferido: gh indisponivel ou sem autenticacao (${erro.message.split('\n')[0]})`);
    process.exit(0);
  }
  const lista = pendenciasConteudo(prs, now);
  if (argv.includes('--json')) {
    console.log(JSON.stringify({ slaDiasUteis: SLA_DIAS_UTEIS, agora: now, pendencias: lista }, null, 2));
    return;
  }
  if (lista.length === 0) {
    console.log(`Nenhuma PR de conteudo aberta (SLA de ${SLA_DIAS_UTEIS} dias uteis).`);
    return;
  }
  console.log(`PRs de conteudo abertas (SLA de ${SLA_DIAS_UTEIS} dias uteis):`);
  for (const item of lista) {
    const marca = item.atrasada ? `ATRASADA em ${item.diasUteis - SLA_DIAS_UTEIS} dia(s) util(is)` : 'no prazo';
    console.log(`- #${item.numero} ${item.titulo} ? ${item.diasUteis} dias uteis (${marca}) ? ${item.url}`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) principal(process.argv.slice(2));
