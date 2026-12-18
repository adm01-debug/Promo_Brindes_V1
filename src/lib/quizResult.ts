import type { CampaignBrief, CampaignMood, CampaignQuantity } from '../types';
import { campaignResult } from './campaignResult';
import {
  CAMPAIGN_AUDIENCES,
  CAMPAIGN_MOODS,
  CAMPAIGN_MOMENTS,
  CAMPAIGN_QUANTITIES,
  CAMPAIGN_SCALES,
  type CampaignSelection,
} from './campaignPresets';
import { normalizeCampaignBrief } from './campaignBrief';
import { STORAGE_KEYS } from './storageKeys';
import type { CampaignAudience, CampaignMoment, CampaignScale } from '../types';

/**
 * Z-224 · resultado do quiz no briefing
 *
 * O quiz continua guardando as respostas em `quizAnswers` mesmo depois que a
 * pessoa segue para a seleção. Quando ela chega ao briefing com uma campanha que
 * ainda carrega essas respostas, o nome sugerido pelo resultado viaja junto —
 * sem pedir para refazer o quiz e sem obrigar a escolher.
 */

interface QuizAnswers {
  done?: unknown;
  selection?: unknown;
}

function pickValue<Value extends string>(value: unknown, options: ReadonlyArray<{ value: Value }>): Value | undefined {
  return typeof value === 'string' && options.some((option) => option.value === value) ? value as Value : undefined;
}

export function loadQuizResult(): { selection: CampaignSelection; suggestedName: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.quizAnswers.name) ?? 'null');
    if (!stored || typeof stored !== 'object' || (stored as QuizAnswers).done !== true) return null;
    const raw = (stored as QuizAnswers).selection;
    const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw as Record<string, unknown> : {};
    const selection: CampaignSelection = {
      moment: pickValue<CampaignMoment>(source.moment, CAMPAIGN_MOMENTS),
      audience: pickValue<CampaignAudience>(source.audience, CAMPAIGN_AUDIENCES),
      scale: pickValue<CampaignScale>(source.scale, CAMPAIGN_SCALES),
      quantity: pickValue<CampaignQuantity>(source.quantity, CAMPAIGN_QUANTITIES),
      mood: pickValue(source.mood, CAMPAIGN_MOODS),
    };
    return { selection, suggestedName: campaignResult(selection).suggestedName };
  } catch {
    return null;
  }
}

/** Devolve o nome sugerido pelo quiz só quando a campanha atual ainda é a mesma do quiz. */
export function quizResultForCampaign(campaign: CampaignBrief | undefined): string | undefined {
  const quiz = loadQuizResult();
  const brief = normalizeCampaignBrief(campaign);
  if (!quiz || !brief) return undefined;
  const keys = ['moment', 'audience', 'scale', 'quantity', 'mood'] as const;
  const matches = keys.every((key) => (quiz.selection[key] ?? undefined) === (brief[key] ?? undefined));
  const hasAnswers = keys.some((key) => quiz.selection[key] !== undefined);
  return matches && hasAnswers ? quiz.suggestedName : undefined;
}
