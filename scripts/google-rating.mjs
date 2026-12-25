#!/usr/bin/env node
/**
 * Z-220: leitor semanal da nota do Google (Places API).
 *
 * Grava `content/atendimento.json > google` com o formato validado por
 * `src/lib/atendimento.ts`. Nota digitada a mao nunca e exibida e leitura com
 * mais de 30 dias some do bloco: se a leitura falhar ou o perfil nao responder,
 * este script mantem o arquivo como esta e sai com codigo 0, para a rotina nao
 * quebrar; o `readAt` antigo e o proprio `googleRating()` que descartam.
 *
 * Variaveis:
 *   GOOGLE_PLACES_API_KEY (segredo; obrigatoria para gravar)
 *   GOOGLE_PLACE_ID       (opcional se o nome do lugar for unico)
 *   GOOGLE_PLACE_QUERY    (opcional; padrao "Promo Brindes")
 *   ATENDIMENTO_FILE      (opcional; para testes)
 *
 * Uso: node scripts/google-rating.mjs [--dry-run] [--now ISO]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ARQUIVO = process.env.ATENDIMENTO_FILE || resolve(RAIZ, 'content/atendimento.json');
const PLACES = 'https://places.googleapis.com/v1';
const CAMPOS = 'id,displayName,rating,userRatingCount,googleMapsUri';

export function montarGoogle({ rating, count, profileUrl, now }) {
  return {
    rating,
    count,
    profileUrl,
    readAt: now,
    source: 'places_api',
  };
}

async function procurarLugar(query) {
  const resposta = await fetch(`${PLACES}/places:searchText`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': process.env.GOOGLE_PLACES_API_KEY,
      'X-Goog-FieldMask': CAMPOS,
    },
    body: JSON.stringify({ textQuery: query, languageCode: 'pt-BR', regionCode: 'BR', maxResultCount: 1 }),
  });
  if (!resposta.ok) throw new Error(`places:searchText respondeu ${resposta.status}`);
  const dados = await resposta.json();
  const lugar = dados.places?.[0];
  if (!lugar) throw new Error('places:searchText nao encontrou o lugar');
  return lugar;
}

async function lerLugar(placeId) {
  const resposta = await fetch(`${PLACES}/places/${encodeURIComponent(placeId)}?languageCode=pt-BR`, {
    headers: { 'X-Goog-Api-Key': process.env.GOOGLE_PLACES_API_KEY, 'X-Goog-FieldMask': CAMPOS },
  });
  if (!resposta.ok) throw new Error(`places/${placeId} respondeu ${resposta.status}`);
  return resposta.json();
}

export function paraAtendimento(lugar, now) {
  const rating = Number(lugar?.rating);
  const count = Number(lugar?.userRatingCount);
  const profileUrl = typeof lugar?.googleMapsUri === 'string' ? lugar.googleMapsUri : '';
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) throw new Error('nota fora de 1 a 5');
  if (!Number.isInteger(count) || count < 1) throw new Error('contagem de avaliacoes ausente');
  if (!/^https:\/\/[a-z.]*google\.[a-z.]+\//i.test(profileUrl)) throw new Error('link do perfil nao e do Google');
  return montarGoogle({ rating, count, profileUrl, now });
}

function lerArquivo() {
  try {
    return JSON.parse(readFileSync(ARQUIVO, 'utf8'));
  } catch {
    return {};
  }
}

async function principal(argv) {
  const now = argv.includes('--now') ? argv[argv.indexOf('--now') + 1] : new Date().toISOString();
  const dry = argv.includes('--dry-run');
  const atual = lerArquivo();
  try {
    if (!process.env.GOOGLE_PLACES_API_KEY) throw new Error('GOOGLE_PLACES_API_KEY ausente');
    const lugar = process.env.GOOGLE_PLACE_ID
      ? await lerLugar(process.env.GOOGLE_PLACE_ID)
      : await procurarLugar(process.env.GOOGLE_PLACE_QUERY || 'Promo Brindes');
    const google = paraAtendimento(lugar, now);
    const novo = { ...atual, google };
    if (dry) {
      console.log(JSON.stringify(novo, null, 2));
    } else {
      writeFileSync(ARQUIVO, `${JSON.stringify(novo, null, 2)}\n`);
      console.log(`nota ${google.rating} (${google.count} avaliacoes) lida de ${google.profileUrl}`);
    }
  } catch (erro) {
    console.error(`leitura do Google falhou: ${erro.message}`);
    console.error('content/atendimento.json mantido; o bloco some quando a leitura passar de 30 dias.');
  }
}

if (import.meta.url === `file://${process.argv[1]}`) await principal(process.argv.slice(2));
