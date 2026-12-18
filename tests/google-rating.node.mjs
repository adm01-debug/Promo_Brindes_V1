import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paraAtendimento } from '../scripts/google-rating.mjs';

const NOW = '2026-12-18T12:00:00.000Z';
const VALIDO = {
  rating: 4.9,
  userRatingCount: 128,
  googleMapsUri: 'https://maps.google.com/?cid=123',
};

test('Z-220: leitura valida vira o bloco google do atendimento', () => {
  assert.deepEqual(paraAtendimento(VALIDO, NOW), {
    rating: 4.9,
    count: 128,
    profileUrl: VALIDO.googleMapsUri,
    readAt: NOW,
    source: 'places_api',
  });
});

test('Z-220: nota fora de 1 a 5, sem contagem ou sem link do Google e recusada', () => {
  assert.throws(() => paraAtendimento({ ...VALIDO, rating: 0 }, NOW), /nota/);
  assert.throws(() => paraAtendimento({ ...VALIDO, rating: 6 }, NOW), /nota/);
  assert.throws(() => paraAtendimento({ ...VALIDO, userRatingCount: 0 }, NOW), /contagem/);
  assert.throws(() => paraAtendimento({ ...VALIDO, googleMapsUri: 'https://example.com/perfil' }, NOW), /Google/);
});
