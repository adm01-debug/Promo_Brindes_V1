import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SLA_DIAS_UTEIS, diasUteisEntre, pendenciasConteudo } from '../scripts/check-content-pr-sla.mjs';

test('Z-284/L07: dias uteis pulam fim de semana e feriado nacional', () => {
  // sexta 18/12/2026 -> segunda 21/12/2026 = 1 dia util (sabado e domingo fora)
  assert.equal(diasUteisEntre('2026-12-18T12:00:00Z', '2026-12-21T12:00:00Z'), 1);
  // 24/12/2026 quinta -> 28/12/2026 segunda: 25/12 e Natal, 26/27 fim de semana, so 28 conta
  assert.equal(diasUteisEntre('2026-12-24T12:00:00Z', '2026-12-28T12:00:00Z'), 1);
});

test('Z-284/L07: PR de conteudo aberta ha mais de 2 dias uteis fica atrasada', () => {
  const lista = pendenciasConteudo(
    [
      { number: 1, title: 'no prazo', url: 'https://x/1', createdAt: '2026-12-15T12:00:00Z' },
      { number: 2, title: 'atrasada', url: 'https://x/2', createdAt: '2026-12-14T12:00:00Z' },
    ],
    '2026-12-17T12:00:00Z',
  );
  const porNumero = Object.fromEntries(lista.map((item) => [item.numero, item]));
  assert.equal(porNumero[1].diasUteis, SLA_DIAS_UTEIS);
  assert.equal(porNumero[1].atrasada, false);
  assert.equal(porNumero[2].diasUteis, SLA_DIAS_UTEIS + 1);
  assert.equal(porNumero[2].atrasada, true);
});
