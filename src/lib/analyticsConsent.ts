// N-200 / decisão D18 (lote L20-analytics-gpc): medir sem perguntar ignorava
// Global Privacy Control e Do Not Track. Esta é a única porta de saída: quem
// recusa não gera evento de funil nem erro de frontend, e a recusa sobrevive
// entre visitas porque fica no armazenamento local (não pessoal).
import { STORAGE_KEYS } from './storageKeys';

const OPT_OUT_KEY = STORAGE_KEYS.analyticsOptOut.name;

type PrivacyNavigator = Navigator & { globalPrivacyControl?: boolean; msDoNotTrack?: string };

/** Sinal do navegador (GPC ou DNT) pedindo para não ser medido. */
export function navigationRefusesMeasurement(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as PrivacyNavigator;
  if (nav.globalPrivacyControl === true) return true;
  const windowSignal = typeof window === 'undefined' ? undefined : (window as { doNotTrack?: string }).doNotTrack;
  return [nav.doNotTrack, windowSignal, nav.msDoNotTrack].some((signal) => signal === '1' || signal === 'yes');
}

export function measurementRefused(): boolean {
  if (navigationRefusesMeasurement()) return true;
  // O acesso a `window.localStorage` lança quando o navegador bloqueia dados do
  // site, e lança já na leitura — inclusive no `typeof`. Tudo dentro do try.
  try {
    return localStorage.getItem(OPT_OUT_KEY) === '1';
  } catch {
    return false;
  }
}

export function setMeasurementRefused(refused: boolean): void {
  try {
    if (refused) localStorage.setItem(OPT_OUT_KEY, '1');
    else localStorage.removeItem(OPT_OUT_KEY);
  } catch {
    // Modo privado com armazenamento bloqueado: a escolha vale só nesta página.
  }
}
