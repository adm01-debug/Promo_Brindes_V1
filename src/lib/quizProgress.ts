import type { CampaignAudience } from '../types';
import { STORAGE_KEYS } from './storageKeys';

/**
 * Z-102: a resposta do feed é a pergunta 1 do quiz. Grava o público no mesmo
 * estado que o quiz lê, já na pergunta 2, para ela não se repetir.
 */
export function saveFirstQuizAnswer(audience: CampaignAudience): void {
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.quizAnswers.name) ?? 'null');
    const current: Record<string, unknown> = stored && typeof stored === 'object' ? stored : {};
    const selection =
      current.selection && typeof current.selection === 'object'
        ? (current.selection as Record<string, unknown>)
        : {};
    const step = typeof current.step === 'number' ? current.step : 0;
    const done = current.done === true;
    window.localStorage.setItem(
      STORAGE_KEYS.quizAnswers.name,
      JSON.stringify({
        deadline: typeof current.deadline === 'string' ? current.deadline : '',
        campaignName: typeof current.campaignName === 'string' ? current.campaignName : '',
        ...current,
        selection: { ...selection, audience },
        step: !done && step === 0 ? 1 : step,
        done,
      }),
    );
  } catch {
    // Sem storage o quiz continua na aba; só não retoma depois de recarregar.
  }
}
