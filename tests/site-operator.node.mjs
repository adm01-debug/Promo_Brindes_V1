import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAddSql,
  buildDeactivateSql,
  runOperatorCommand,
  validateDisplayName,
  validateEmail,
} from '../scripts/site-operator.mjs';

const EMAIL = 'ana.silva@promobrindes.com.br';
const USER_ID = '11111111-1111-1111-1111-111111111111';

function fakeExec({ guardFails = false, rows = [{ user_id: USER_ID }] } = {}) {
  const calls = [];
  const exec = (file, args, options) => {
    calls.push({ file, args, options });
    if (file === 'npm') {
      if (guardFails) {
        const error = new Error('BLOQUEADO: migrations do site só podem ser aplicadas no projeto isolado xlzmclcjdncjfdrjxclt.');
        error.status = 1;
        throw error;
      }
      return '';
    }
    return '';
  };
  const query = (sql, opts) => {
    calls.push({ sql, opts });
    return rows;
  };
  return { exec, query, calls };
}

test('validateEmail aceita e-mail bem formado e recusa o resto', () => {
  assert.equal(validateEmail(EMAIL), EMAIL);
  for (const bad of ['', 'sem-arroba', '@sem-usuario.com', 'a@b', 'a b@dominio.com', `a@dominio.com\u0000`, 'a@dominio', null, undefined, 42]) {
    assert.throws(() => validateEmail(bad), /E-mail inválido/);
  }
});

test('validateDisplayName aceita 2 a 120 caracteres sem caractere de controle', () => {
  assert.equal(validateDisplayName('Ana'), 'Ana');
  assert.equal(validateDisplayName('A'.repeat(120)), 'A'.repeat(120));
  for (const bad of ['', 'A', 'A'.repeat(121), `Ana\u0000Silva`, null, undefined]) {
    assert.throws(() => validateDisplayName(bad), /Nome inválido/);
  }
});

test('buildAddSql e buildDeactivateSql dollar-quotam nome e e-mail com aspas, sem quebrar o literal', () => {
  const name = `O'Brien "Comercial"`;
  const addSql = buildAddSql(EMAIL, name);
  assert.match(addSql, /auth\.users where lower\(email\) = lower\(\$op[0-9a-f]+\$ana\.silva@promobrindes\.com\.br\$op[0-9a-f]+\$\)/);
  assert.match(addSql, /select user_id, \$op[0-9a-f]+\$O'Brien "Comercial"\$op[0-9a-f]+\$, true from alvo/);
  assert.match(addSql, /on conflict \(user_id\) do update/);
  assert.match(addSql, /returning user_id;$/);

  const deactivateSql = buildDeactivateSql(EMAIL);
  assert.match(deactivateSql, /set is_active = false/);
  assert.match(deactivateSql, /auth\.users where lower\(email\) = lower\(\$op[0-9a-f]+\$ana\.silva@promobrindes\.com\.br\$op[0-9a-f]+\$\)/);
});

test('cada chamada sorteia uma tag de dollar-quoting diferente', () => {
  const first = buildAddSql(EMAIL, 'Ana');
  const second = buildAddSql(EMAIL, 'Ana');
  const tagOf = (sql) => sql.match(/\$op([0-9a-f]+)\$/)[1];
  assert.notEqual(tagOf(first), tagOf(second));
});

test('add grava no projeto vinculado (target linked) e devolve o user_id', () => {
  const { exec, query, calls } = fakeExec();
  const result = runOperatorCommand(['add', EMAIL, 'Ana Silva'], { exec, query });
  assert.deepEqual(result, { action: 'add', userId: USER_ID });
  const guardCall = calls.find((c) => c.file === 'npm');
  assert.deepEqual(guardCall.args, ['run', 'db:site:guard']);
  const queryCall = calls.find((c) => c.sql);
  assert.equal(queryCall.opts.target, 'linked');
  assert.match(queryCall.sql, /insert into site_private\.commercial_operators/);
});

test('deactivate grava is_active = false e devolve o user_id', () => {
  const { exec, query, calls } = fakeExec();
  const result = runOperatorCommand(['deactivate', EMAIL], { exec, query });
  assert.deepEqual(result, { action: 'deactivate', userId: USER_ID });
  const queryCall = calls.find((c) => c.sql);
  assert.match(queryCall.sql, /update site_private\.commercial_operators/);
  assert.equal(queryCall.opts.target, 'linked');
});

test('usuário sem conta ainda (nenhuma linha) falha com a dica de /entrar', () => {
  const { exec, query } = fakeExec({ rows: [] });
  assert.throws(() => runOperatorCommand(['add', EMAIL, 'Ana Silva'], { exec, query }), /usuário ainda não existe: peça que entre uma vez em \/entrar/);
});

test('e-mail inválido falha antes de rodar o guarda ou consultar o banco', () => {
  const { exec, query, calls } = fakeExec();
  assert.throws(() => runOperatorCommand(['add', 'nao-e-email', 'Ana Silva'], { exec, query }), /E-mail inválido/);
  assert.equal(calls.length, 0, 'nem o guarda nem a consulta devem rodar');
});

test('nome com aspas é aceito e preservado literalmente no retorno da consulta', () => {
  const { exec, query, calls } = fakeExec();
  runOperatorCommand(['add', EMAIL, `O'Brien "Comercial"`], { exec, query });
  const queryCall = calls.find((c) => c.sql);
  assert.ok(queryCall.sql.includes(`O'Brien "Comercial"`));
});

test('ref canônico recusado pelo guarda interrompe antes de qualquer escrita', () => {
  const { exec, query, calls } = fakeExec({ guardFails: true });
  assert.throws(
    () => runOperatorCommand(['add', EMAIL, 'Ana Silva'], { exec, query }),
    /Guarda do ref canônico recusou a escrita/,
  );
  assert.equal(calls.filter((c) => c.sql).length, 0, 'a consulta de escrita não pode rodar depois do guarda recusar');
});

test('comando desconhecido e argumentos faltando mostram o uso', () => {
  const { exec, query } = fakeExec();
  assert.throws(() => runOperatorCommand([], { exec, query }), /Uso:/);
  assert.throws(() => runOperatorCommand(['listar'], { exec, query }), /Uso:/);
});
