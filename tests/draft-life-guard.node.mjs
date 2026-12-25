// Z-151: o rascunho de "vida do brinde" so entra no conteudo se passar pelo
// guarda de voz. Este teste trava cada proibicao com um exemplo que reprova.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encontrarProblemas, materialInventado, verificarRascunho } from '../scripts/content/draft-life-guard.mjs';

test('aprova frase que descreve o momento de uso', () => {
  assert.deepEqual(encontrarProblemas('Fica no canto da mesa e e pego toda vez que o telefone toca.'), []);
});

test('reprova preco, prazo, adjetivo vazio, promessa e sustentabilidade sem fonte', () => {
  assert.ok(encontrarProblemas('Custa a partir de R$ 20.').some((p) => p.includes('preco')));
  assert.ok(encontrarProblemas('Chega em 5 dias uteis.').some((p) => p.includes('prazo')));
  assert.ok(encontrarProblemas('Um brinde incrivel.').some((p) => p.includes('adjetivo')));
  assert.ok(encontrarProblemas('Garante resultado nas vendas.').some((p) => p.includes('promessa')));
  assert.ok(encontrarProblemas('Material ecologico.').some((p) => p.includes('sustentabilidade')));
});

test('reprova texto vazio e rascunho sem nenhum degrau', () => {
  assert.deepEqual(encontrarProblemas('   '), ['texto vazio']);
  const { errors } = verificarRascunho({});
  assert.ok(errors.includes('rascunho: nenhum degrau preenchido'));
});

test('avisa material que nao esta na ficha', () => {
  assert.deepEqual(materialInventado('Feito em bambu com detalhe em inox.', ['Bambu']), ['inox']);
});

test('avisa quando falta o primeiro dia', () => {
  const { errors, warnings } = verificarRascunho({ umaSemana: 'Fica na mochila.' });
  assert.deepEqual(errors, []);
  assert.ok(warnings.some((w) => w.includes('umDia')));
});
