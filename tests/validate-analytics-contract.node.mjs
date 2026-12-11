import assert from 'node:assert/strict';
import test from 'node:test';
import { auditContract, declaredEvents, emittedEvents, readAnalyticsBaseline } from '../scripts/validate-analytics-contract.mjs';

test('extrai os eventos declarados no mapa, ignorando comentários', () => {
  const source = [
    'export interface FunnelEventMap {',
    '  // evento futuro qualquer',
    '  selection_opened: { trigger: OverlayTrigger; item_count: number };',
    '  overlay_opened: { overlay: OverlayName; trigger: OverlayTrigger };',
    '}',
  ].join('\n');
  assert.deepEqual(declaredEvents(source), ['overlay_opened', 'selection_opened']);
});

test('extrai disparos em aspas simples, duplas e ignora o nome fora de chamada', () => {
  const source = "trackFunnelEvent('a_event', {});\ntrackFunnelEvent(\"b_event\", {});\nconst other = 'c_event';";
  assert.deepEqual(emittedEvents(source), ['a_event', 'b_event']);
});

test('repo atual: nenhum disparo fora do mapa e linha de base em dia', () => {
  const baseline = readAnalyticsBaseline();
  const result = auditContract({ baseline });
  assert.deepEqual(result.unknown, []);
  assert.deepEqual(result.unbaselined, []);
  assert.deepEqual(result.staleBaseline, []);
  assert.ok(result.declared.length > 50, `esperava o mapa completo, veio ${result.declared.length}`);
});

test('linha de base antiga é reportada como desatualizada', () => {
  const result = auditContract({ baseline: ['evento_que_nao_existe'] });
  assert.deepEqual(result.staleBaseline, ['evento_que_nao_existe']);
});
