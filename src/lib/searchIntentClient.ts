import { searchIntentPlan } from './searchRelevance';
import type { SearchIntentPlan, SearchIntentResult } from '../../shared/searchIntent';

/** Memória curta no aparelho: a mesma frase não pede IA duas vezes. */
const CACHE_LIMIT = 30;
const cache = new Map<string, SearchIntentResult>();

/** Acima disso a frase é tratada como texto solto e não vale uma chamada. */
const MAX_QUERY = 120;

export interface SearchIntentOptions {
  signal?: AbortSignal;
}

/**
 * Z-291: completa a busca por palavra com a intenção da frase. O dicionário
 * roda sempre no aparelho e é o que a pessoa vê primeiro; a IA só responde
 * pela parte que o dicionário não explicou. Qualquer falha devolve o plano do
 * dicionário — a busca nunca fica pior do que era antes.
 */
export async function completeSearchIntent(
  query: string,
  options: SearchIntentOptions = {},
): Promise<SearchIntentResult> {
  const plan: SearchIntentPlan = searchIntentPlan(query);
  const localGroups = plan.groups.map((group) => [...group]);
  const local: SearchIntentResult = { groups: localGroups, inScope: true, source: 'dictionary', rejected: [] };
  const trimmed = query.trim().slice(0, MAX_QUERY);
  if (!trimmed || !plan.unknown.length) return local;
  const key = `${trimmed.toLowerCase()}|${localGroups.map((group) => group.join('+')).join(';')}`;
  const cached = cache.get(key);
  if (cached) return cached;
  try {
    const response = await fetch('/api/search-intent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: trimmed, knownGroups: localGroups }),
      signal: options.signal,
    });
    if (!response.ok) return local;
    const body = await response.json().catch(() => null) as SearchIntentResult | null;
    if (!body || !Array.isArray(body.groups) || body.source === 'dictionary') return local;
    remember(key, body);
    return body;
  } catch {
    // Aborto por troca de frase ou falta de rede: a busca por palavra segue.
    return local;
  }
}

function remember(key: string, value: SearchIntentResult) {
  cache.set(key, value);
  if (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value as string);
}

/** Só para testes: esquece as frases já entendidas. */
export function clearSearchIntentCache() {
  cache.clear();
}
