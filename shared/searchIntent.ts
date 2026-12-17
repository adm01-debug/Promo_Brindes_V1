/**
 * Z-291 · Busca por intenção
 *
 * Duas etapas: (1) o dicionário do site traduz o que já conhece e, quando a
 * frase inteira está coberta, acaba aí — sem IA nem rede nova; (2) sobra palavra
 * desconhecida, então um agente do Fator X devolve as expressões de catálogo que
 * enxerga. Mesmo aí, só sobrevive expressão do léxico (`SEARCH_LEXICON`): a IA
 * escolhe entre termos reais, nunca inventa. Sem IA ou com falha, a palavra
 * original continua valendo — a busca por palavra é o fallback honesto.
 *
 * Este módulo não chama rede: recebe o que o dicionário achou e a resposta do
 * agente, para o teste cobrir as regras sem depender de modelo.
 */

import { isSearchIntentNumber, isSearchLexiconTerm, SEARCH_LEXICON } from './searchLexicon.js';

export interface SearchIntentAnswer {
  /** Expressões de catálogo que o agente enxerga na frase. */
  termos?: readonly unknown[];
  /** "fora-do-tema": produto não é brinde/campanha. */
  foraDoTema?: boolean;
}

export interface SearchIntentPlan {
  /** Grupos que o dicionário já formou (cada grupo é um "ou" de sinônimos). */
  groups: readonly (readonly string[])[];
  /** Palavras que o dicionário não conseguiu explicar. */
  unknown: readonly string[];
}

export interface SearchIntentResult {
  /** Grupos finais: dicionário + termos da IA que passaram no léxico. */
  groups: string[][];
  /** `false` quando a IA viu assunto fora de brinde/campanha. */
  inScope: boolean;
  /** `'dictionary'` quando a IA nem foi necessária. */
  source: 'dictionary' | 'assisted' | 'fallback';
  /** Termos da IA que o léxico recusou — para o log, não para a tela. */
  rejected: string[];
}

export const SEARCH_INTENT_LIMIT = 3;

/** Instrução do agente: vocabulário fechado e saída curta. */
export function buildSearchIntentMessage(query: string, unknown: readonly string[]): string {
  return [
    'Você ajuda a busca do site de brindes corporativos da Promo Brindes.',
    'Leia a consulta e diga quais itens de catálogo ela está procurando, usando SOMENTE termos desta lista:',
    SEARCH_LEXICON.join(', '),
    `Consulta: ${query.slice(0, 200)}`,
    `Palavras que o dicionário do site não reconheceu: ${unknown.slice(0, 8).join(', ') || 'nenhuma'}`,
    'Responda JSON: {"termos": ["..."], "foraDoTema": false}.',
    'No máximo três termos, os mais prováveis, sem repetir. Se a consulta não for sobre brinde ou campanha, devolva termos vazio e foraDoTema true.',
  ].join('\n');
}

/** Normaliza para comparar com o léxico (minúsculo, sem acento, hífen vira espaço). */
export function normalizeIntentTerm(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Aplica a resposta do agente sobre o plano do dicionário.
 *
 * Regras que não se negociam: termo fora do léxico é descartado; número e
 * palavra de preço nunca entram; nada é duplicado com o que o dicionário já
 * achou; foraDoTema limpa os grupos, porque responder com produto aleatório
 * esconde que não havia o que mostrar.
 */
export function applySearchIntent(plan: SearchIntentPlan, answer: SearchIntentAnswer | null): SearchIntentResult {
  const groups = plan.groups.map((group) => [...group]);
  const known = new Set(groups.flat().map(normalizeIntentTerm));
  if (!answer) return { groups, inScope: true, source: 'fallback', rejected: [] };
  if (answer.foraDoTema) return { groups: [], inScope: false, source: 'assisted', rejected: [] };

  const rejected: string[] = [];
  const added: string[][] = [];
  const raw = Array.isArray(answer.termos) ? answer.termos : [];
  for (const item of raw) {
    if (added.length >= SEARCH_INTENT_LIMIT) break;
    if (typeof item !== 'string') continue;
    const term = normalizeIntentTerm(item);
    if (!term || isSearchIntentNumber(term)) { rejected.push(item); continue; }
    if (!isSearchLexiconTerm(term)) { rejected.push(item); continue; }
    if (known.has(term)) continue;
    known.add(term);
    added.push([term]);
  }
  return {
    groups: [...groups, ...added],
    inScope: true,
    source: added.length ? 'assisted' : 'fallback',
    rejected,
  };
}
