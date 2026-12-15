#!/usr/bin/env node
// Cadastro/desativação de operador do back-office (D3, docs/decisoes/2026-12-01-decisoes-delegadas.md).
// Nunca grava e-mail no repositório: o endereço vem só por argumento, direto para o
// projeto isolado do site, nunca para o catálogo canônico (por isso roda o guarda
// antes de qualquer escrita). Desativa em vez de apagar (is_active = false), para a
// trilha de auditoria continuar apontando para a pessoa.
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { realpathSync } from 'node:fs';
import { runSupabaseDbQuery } from './_lib/supabaseDbQuery.mjs';

const USAGE = [
  'Uso:',
  '  npm run db:site:operator -- add <email> "<Nome de exibição>"',
  '  npm run db:site:operator -- deactivate <email>',
].join('\n');

const NOT_FOUND_HINT = 'usuário ainda não existe: peça que entre uma vez em /entrar';

// Estrita de propósito (mais apertada que shared/contactRules.ts, feita para formulário
// do visitante): aqui o valor vira literal SQL e chave de busca em auth.users, então um
// e-mail validado com rigor reduz o espaço de entrada antes mesmo do dollar-quoting.
const STRICT_EMAIL_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._%+-]*@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/;

function hasControlChar(value) {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

export function validateEmail(value) {
  if (typeof value !== 'string' || hasControlChar(value) || !STRICT_EMAIL_PATTERN.test(value)) {
    throw new Error(`E-mail inválido: "${value}".\n${USAGE}`);
  }
  return value;
}

export function validateDisplayName(value) {
  if (typeof value !== 'string' || hasControlChar(value) || value.length < 2 || value.length > 120) {
    throw new Error(`Nome inválido (precisa ter de 2 a 120 caracteres, sem caractere de controle): "${value}".\n${USAGE}`);
  }
  return value;
}

// Dollar-quoting com tag aleatória por literal: nenhum valor de entrada — aspas, barra
// invertida, "$$" ou a própria tag sorteada por coincidência — consegue fechar o literal
// antes do fim, porque a tag só é aceita se não ocorrer dentro do valor.
function dollarLiteral(value) {
  let tag;
  do {
    tag = `op${randomUUID().replace(/-/g, '')}`;
  } while (value.includes(`$${tag}$`));
  return `$${tag}$${value}$${tag}$`;
}

export function buildAddSql(email, displayName) {
  return `with alvo as (
  select id as user_id from auth.users where lower(email) = lower(${dollarLiteral(email)})
)
insert into site_private.commercial_operators (user_id, display_name, is_active)
select user_id, ${dollarLiteral(displayName)}, true from alvo
on conflict (user_id) do update
  set display_name = excluded.display_name, is_active = true
returning user_id;`;
}

export function buildDeactivateSql(email) {
  return `update site_private.commercial_operators
set is_active = false
where user_id = (select id from auth.users where lower(email) = lower(${dollarLiteral(email)}))
returning user_id;`;
}

function runGuard(exec, cwd) {
  try {
    exec('npm', ['run', 'db:site:guard'], { cwd, stdio: 'inherit', encoding: 'utf8' });
  } catch (error) {
    throw new Error(`Guarda do ref canônico recusou a escrita: ${error.message}`, { cause: error });
  }
}

export function runOperatorCommand(argv, { exec = execFileSync, cwd = process.cwd(), query = runSupabaseDbQuery } = {}) {
  const [command, email, displayName] = argv;
  if (command !== 'add' && command !== 'deactivate') throw new Error(USAGE);

  validateEmail(email);
  if (command === 'add') validateDisplayName(displayName);

  runGuard(exec, cwd);

  const sql = command === 'add' ? buildAddSql(email, displayName) : buildDeactivateSql(email);
  const rows = query(sql, { cwd, exec, target: 'linked' });
  if (rows.length === 0) throw new Error(NOT_FOUND_HINT);
  return { action: command, userId: rows[0].user_id };
}

function main() {
  try {
    const result = runOperatorCommand(process.argv.slice(2));
    console.log(result.action === 'add'
      ? `Operador ativo: user_id ${result.userId}.`
      : `Operador desativado: user_id ${result.userId}.`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

function isMainModule() {
  try {
    return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMainModule()) main();
