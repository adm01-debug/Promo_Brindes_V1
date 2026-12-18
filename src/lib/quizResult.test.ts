import { beforeEach, describe, expect, it } from 'vitest';
import { loadQuizResult, quizResultForCampaign } from './quizResult';
import { campaignResult } from './campaignResult';
import { STORAGE_KEYS } from './storageKeys';
import type { CampaignSelection } from './campaignPresets';

const selection: CampaignSelection = { moment: 'onboarding', audience: 'colaboradores', scale: '51-200', quantity: '50-200', mood: 'sustentavel' };

function storeQuiz(overrides: Record<string, unknown> = {}) {
  window.localStorage.setItem(STORAGE_KEYS.quizAnswers.name, JSON.stringify({ selection, deadline: '', campaignName: '', budgetRange: '', budgetScope: '', step: 7, done: true, ...overrides }));
}

beforeEach(() => window.localStorage.clear());

describe('quizResult (Z-224)', () => {
  it('devolve o nome sugerido quando a campanha ainda carrega as respostas do quiz', () => {
    storeQuiz();
    const expected = campaignResult(selection).suggestedName;
    expect(loadQuizResult()).toEqual({ selection, suggestedName: expected });
    expect(quizResultForCampaign({ source: 'finder', ...selection })).toBe(expected);
  });

  it('nao acompanha uma campanha diferente ou um quiz nao concluido', () => {
    storeQuiz();
    expect(quizResultForCampaign({ source: 'finder', ...selection, mood: 'premium' })).toBeUndefined();
    expect(quizResultForCampaign({ source: 'finder', moment: 'evento', audience: 'colaboradores' })).toBeUndefined();
    expect(quizResultForCampaign(undefined)).toBeUndefined();
    storeQuiz({ done: false });
    expect(quizResultForCampaign({ source: 'finder', ...selection })).toBeUndefined();
  });

  it('descarta respostas fora das faixas conhecidas', () => {
    window.localStorage.setItem(STORAGE_KEYS.quizAnswers.name, JSON.stringify({ done: true, selection: { moment: 'onboarding', mood: 'forjado', scale: 'invalida' } }));
    expect(loadQuizResult()?.selection).toEqual({ moment: 'onboarding', audience: undefined, scale: undefined, quantity: undefined, mood: undefined });
  });

  it('sem armazenamento ou com lixo devolve null', () => {
    window.localStorage.setItem(STORAGE_KEYS.quizAnswers.name, '{quebrado');
    expect(loadQuizResult()).toBeNull();
    expect(quizResultForCampaign({ source: 'finder', ...selection })).toBeUndefined();
  });
});
