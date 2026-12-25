import { beforeEach, describe, expect, it } from 'vitest';
import { saveFirstQuizAnswer } from './quizProgress';
import { STORAGE_KEYS } from './storageKeys';

const KEY = STORAGE_KEYS.quizAnswers.name;

describe('saveFirstQuizAnswer (Z-102)', () => {
  beforeEach(() => window.localStorage.clear());

  it('grava o público do feed já na pergunta 2', () => {
    saveFirstQuizAnswer('colaboradores');
    const saved = JSON.parse(window.localStorage.getItem(KEY) ?? '{}');
    expect(saved.selection).toEqual({ audience: 'colaboradores' });
    expect(saved.step).toBe(1);
    expect(saved.done).toBe(false);
  });

  it('preserva o que o quiz já tinha respondido', () => {
    window.localStorage.setItem(KEY, JSON.stringify({
      selection: { moment: 'onboarding' },
      deadline: '2027-03-10',
      campaignName: 'Kickoff',
      step: 3,
      done: false,
    }));
    saveFirstQuizAnswer('clientes');
    const saved = JSON.parse(window.localStorage.getItem(KEY) ?? '{}');
    expect(saved.selection).toEqual({ moment: 'onboarding', audience: 'clientes' });
    expect(saved.step).toBe(3);
    expect(saved.deadline).toBe('2027-03-10');
    expect(saved.campaignName).toBe('Kickoff');
  });

  it('não reabre um resultado já concluído', () => {
    window.localStorage.setItem(KEY, JSON.stringify({ selection: { moment: 'evento' }, step: 5, done: true }));
    saveFirstQuizAnswer('parceiros');
    const saved = JSON.parse(window.localStorage.getItem(KEY) ?? '{}');
    expect(saved.step).toBe(5);
    expect(saved.done).toBe(true);
  });
});
