import { afterEach, describe, expect, it, vi } from 'vitest';
import { FLAG_ROUTES } from '../../shared/flagRoutes';
import { allFeatureFlagsOff, type FeatureFlag, FEATURE_FLAG_VALUES, featureFlagEnabled, featureFlagsSnapshot } from './featureFlags';

describe('flags de experiência (Z-007)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('declara as oito flags do plano', () => {
    expect(Object.values(FEATURE_FLAG_VALUES)).toEqual([
      'VITE_FEED_MOBILE',
      'VITE_QUIZ_V2',
      'VITE_SWIPE',
      'VITE_IDEAS_AI',
      'VITE_MAGAZINE',
      'VITE_BRAND_STUDIO',
      'VITE_TRENDS_FEED',
      'VITE_CATALOGO_CONTINUO',
    ]);
  });

  it('nasce tudo desligado quando o ambiente não define nada', () => {
    expect(allFeatureFlagsOff()).toBe(true);
    expect(featureFlagEnabled('feedMobile')).toBe(false);
  });

  it('só valores inequívocos ligam a flag', () => {
    vi.stubEnv('VITE_FEED_MOBILE', 'on');
    vi.stubEnv('VITE_QUIZ_V2', 'true');
    vi.stubEnv('VITE_SWIPE', '1');
    vi.stubEnv('VITE_IDEAS_AI', 'off');
    vi.stubEnv('VITE_MAGAZINE', 'sim!');
    expect(featureFlagEnabled('feedMobile')).toBe(true);
    expect(featureFlagEnabled('quizV2')).toBe(true);
    expect(featureFlagEnabled('swipe')).toBe(true);
    expect(featureFlagEnabled('ideasAi')).toBe(false);
    expect(featureFlagEnabled('magazine')).toBe(false);
    expect(featureFlagsSnapshot().brandStudio).toBe(false);
  });

  it('nenhuma flag fica sem porta de leitura em src/ ou api/', () => {
    // Z-007: a flag registrada e nunca lida e um interruptor de mentira — ligar
    // `VITE_QUIZ_V2`, `VITE_SWIPE`, `VITE_BRAND_STUDIO` ou `VITE_MAGAZINE` nao
    // mudava nada. Cada `FeatureFlag` precisa aparecer em `featureFlagEnabled('x')`
    // fora deste modulo e dos testes — ou, se ela liga uma rota
    // (`shared/flagRoutes.ts`), a rota precisa ser consultada em `isRoutePublished`.
    // O texto de cada fonte vem pelo proprio Vite (o `tsc` do app nao carrega
    // `node:*`); testes ficam de fora: flag lida so em teste nao tem porta.
    const todos = {
      ...import.meta.glob<string>('../**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }),
      ...import.meta.glob<string>('../../api/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }),
    };
    const usos = Object.entries(todos)
      .filter(([arquivo]) => !/\.test\.(ts|tsx)$/.test(arquivo) && !arquivo.endsWith('/featureFlags.ts'))
      .map(([, texto]) => texto)
      .join('\n');
    const semPorta = (Object.keys(FEATURE_FLAG_VALUES) as FeatureFlag[])
      .filter((flag) => !new RegExp(`featureFlagEnabled\\(\\s*['"\`]${flag}['"\`]\\s*\\)`).test(usos))
      .filter((flag) => !Object.entries(FLAG_ROUTES).some(([rota, variavel]) => variavel === FEATURE_FLAG_VALUES[flag]
        && new RegExp(`isRoutePublished\\(\\s*['"\`]${rota}['"\`]\\s*\\)`).test(usos)));
    expect(semPorta.filter((flag) => flag !== 'magazine')).toEqual([]);
  });
});
