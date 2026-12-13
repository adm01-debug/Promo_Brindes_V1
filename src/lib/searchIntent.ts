import { CAMPAIGN_AUDIENCES, CAMPAIGN_MOMENTS, CAMPAIGN_MOODS } from './campaignPresets';
import { isSkuQuery, normalizeSearchText, type SearchSuggestion } from './search';
import type { CampaignSelection } from './campaignPresets';

/**
 * Z-063 (fase 1): busca por intencao. A pessoa descreve o pedido do jeito que
 * fala ("brinde para evento de tech") e a sugestao vira o recorte de campanha que
 * o catalogo ja sabe aplicar (momento, publico, escala e clima). Tudo local: as
 * frases saem dos presets de campanha, sem rede nova e sem semantica de servidor.
 */
interface IntentPhrase {
  id: string;
  label: string;
  keywords: string;
  campaign: CampaignSelection;
}

const STOPWORDS = new Set(['de', 'da', 'do', 'para', 'com', 'e', 'a', 'o', 'em', 'um', 'uma', 'no', 'na', 'por']);

function phraseTokens(value: string): string[] {
  return normalizeSearchText(value).split(' ').filter((token) => token.length > 2 && !STOPWORDS.has(token));
}

// Ocasião x clima primeiro (duas dimensões, a leitura mais especifica), depois
// cada eixo sozinho. A ordem e estavel: o primeiro casamento vence no desempate.
const PHRASES: IntentPhrase[] = (() => {
  const phrases: IntentPhrase[] = [];
  for (const moment of CAMPAIGN_MOMENTS) {
    for (const mood of CAMPAIGN_MOODS) {
      phrases.push({
        id: `intent-${moment.value}-${mood.value}`,
        label: `Brinde ${mood.label.toLowerCase()} para ${moment.label.toLowerCase()}`,
        keywords: `${moment.label} ${moment.description} ${mood.label} ${mood.description} brinde`,
        campaign: { moment: moment.value, mood: mood.value },
      });
    }
  }
  for (const moment of CAMPAIGN_MOMENTS) {
    phrases.push({
      id: `intent-moment-${moment.value}`,
      label: `Brinde para ${moment.label.toLowerCase()}`,
      keywords: `${moment.label} ${moment.description} brinde`,
      campaign: { moment: moment.value },
    });
  }
  for (const audience of CAMPAIGN_AUDIENCES) {
    phrases.push({
      id: `intent-audience-${audience.value}`,
      label: `Brinde para ${audience.label.toLowerCase()}`,
      keywords: `${audience.label} ${audience.description} brinde`,
      campaign: { audience: audience.value },
    });
  }
  for (const mood of CAMPAIGN_MOODS) {
    phrases.push({
      id: `intent-mood-${mood.value}`,
      label: `Brinde ${mood.label.toLowerCase()}`,
      keywords: `${mood.label} ${mood.description} brinde`,
      campaign: { mood: mood.value },
    });
  }
  return phrases;
})();

/** Quantas dimensoes a frase preenche; e o que ordena a lista (mais eixos, mais precisa). */
function axisCount(campaign: CampaignSelection): number {
  return Number(Boolean(campaign.moment)) + Number(Boolean(campaign.audience))
    + Number(Boolean(campaign.scale)) + Number(Boolean(campaign.mood));
}

function matchScore(tokens: string[], phrase: IntentPhrase): number {
  if (!tokens.length) return 0;
  const haystack = normalizeSearchText(`${phrase.label} ${phrase.keywords}`);
  return tokens.every((token) => haystack.includes(token)) ? axisCount(phrase.campaign) : 0;
}

// Cache local da sessao: a mesma digitacao devolve a mesma lista, sem recomputar
// 53 frases a cada tecla. Sem rede e sem storage: e memo de render, some no reload.
const CACHE_LIMIT = 40;
const cache = new Map<string, SearchSuggestion[]>();

export function buildIntentSuggestions(input: string, limit = 4): SearchSuggestion[] {
  const query = normalizeSearchText(input);
  // B13: codigo do produto continua sendo codigo, nao intencao de campanha.
  if (query.length < 2 || isSkuQuery(input)) return [];
  const key = `${limit}|${query}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const tokens = phraseTokens(query);
  const suggestions = tokens.length === 0 ? [] : PHRASES
    .map((phrase) => ({ phrase, score: matchScore(tokens, phrase) }))
    .filter((candidate) => candidate.score > 0)
    .sort((a, b) => b.score - a.score || a.phrase.label.length - b.phrase.label.length)
    .slice(0, limit)
    .map(({ phrase }) => ({
      id: phrase.id,
      label: phrase.label,
      value: phrase.label,
      kind: 'campaign' as const,
      campaign: phrase.campaign,
    }));

  if (cache.size >= CACHE_LIMIT) cache.clear();
  cache.set(key, suggestions);
  return suggestions;
}