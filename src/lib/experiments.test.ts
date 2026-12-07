import { afterEach, describe, expect, it, vi } from 'vitest';
import { cohortFor, experimentCohort, experimentProperties, experimentsEnabled } from './experiments';

afterEach(() => {
  vi.unstubAllEnvs();
  localStorage.clear();
});

describe('N-199: experimentos determinísticos', () => {
  it('a mesma pessoa cai sempre na mesma faixa', () => {
    expect(cohortFor('visitante-1')).toBe(cohortFor('visitante-1'));
  });

  it('distribui identificadores diferentes nas duas faixas', () => {
    const cohorts = new Set(Array.from({ length: 40 }, (_, index) => cohortFor(`visitante-${index}`)));
    expect([...cohorts].sort()).toEqual(['a', 'b']);
  });

  it('desligado por padrão: nenhuma variante entra no evento', () => {
    expect(experimentsEnabled()).toBe(false);
    expect(experimentCohort()).toBeNull();
    expect(experimentProperties()).toEqual({});
  });

  it('ligado: cria o identificador local uma vez e devolve a faixa', () => {
    vi.stubEnv('VITE_EXPERIMENTS_ENABLED', 'true');
    expect(experimentsEnabled()).toBe(true);
    const first = experimentCohort();
    const second = experimentCohort();
    expect(first).not.toBeNull();
    expect(second).toBe(first);
    expect(localStorage.getItem('promo-brindes:experiment-visitor:v1')).toBeTruthy();
    expect(experimentProperties()).toEqual({ experiment_cohort: first });
  });
});
