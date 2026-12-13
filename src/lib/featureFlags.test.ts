import { afterEach, describe, expect, it, vi } from 'vitest';
import { allFeatureFlagsOff, FEATURE_FLAG_VALUES, featureFlagEnabled, featureFlagsSnapshot } from './featureFlags';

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
});
