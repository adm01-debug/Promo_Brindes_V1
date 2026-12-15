// Z-007: ligar e desligar experiências por ambiente, sem redeploy de código.
// Todas nascem desligadas: a experiência só entra em produção quando a flag do
// projeto (Preview ou Production) recebe `on`, e a janela de mudança é terça a
// quinta de manhã com smoke e /api/health acompanhados por 60 min (Q13).
//
// Q12: experiência ligada que não move briefing/visita nem tempo por visita em
// 10% depois de 30 dias é desligada pela flag e volta para "adiada".
export type FeatureFlag =
  | 'feedMobile'
  | 'quizV2'
  | 'swipe'
  | 'ideasAi'
  | 'magazine'
  | 'brandStudio'
  | 'trendsFeed'
  | 'catalogoContinuo';

export const FEATURE_FLAG_VALUES = {
  feedMobile: 'VITE_FEED_MOBILE',
  quizV2: 'VITE_QUIZ_V2',
  swipe: 'VITE_SWIPE',
  ideasAi: 'VITE_IDEAS_AI',
  magazine: 'VITE_MAGAZINE',
  brandStudio: 'VITE_BRAND_STUDIO',
  trendsFeed: 'VITE_TRENDS_FEED',
  // Z-060: catalogo do celular em rolagem continua, sem paginacao numerada.
  catalogoContinuo: 'VITE_CATALOGO_CONTINUO',
} as const satisfies Record<FeatureFlag, string>;

const TRUTHY = new Set(['on', 'true', '1', 'yes']);

function readEnv(name: string): string | undefined {
  const env = import.meta.env as unknown as Record<string, unknown>;
  const value = env[name];
  return typeof value === 'string' ? value.trim().toLowerCase() : undefined;
}

/** `on`, `true`, `1` e `yes` ligam; qualquer outro valor (inclusive vazio) desliga. */
export function featureFlagEnabled(flag: FeatureFlag): boolean {
  const value = readEnv(FEATURE_FLAG_VALUES[flag]);
  return value !== undefined && TRUTHY.has(value);
}

/** Fotografia das oito flags para o painel interno e para os testes. */
export function featureFlagsSnapshot(): Record<FeatureFlag, boolean> {
  return Object.fromEntries(
    (Object.keys(FEATURE_FLAG_VALUES) as FeatureFlag[]).map((flag) => [flag, featureFlagEnabled(flag)]),
  ) as Record<FeatureFlag, boolean>;
}

/** Nenhuma experiência nova pode ligar sozinha: usado pelo aviso de ambiente. */
export function allFeatureFlagsOff(): boolean {
  return Object.values(featureFlagsSnapshot()).every((enabled) => !enabled);
}
