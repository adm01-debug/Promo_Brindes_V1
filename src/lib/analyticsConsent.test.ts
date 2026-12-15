import { afterEach, describe, expect, it, vi } from 'vitest';
import { measurementRefused, navigationRefusesMeasurement, setMeasurementRefused } from './analyticsConsent';
import { trackFunnelEvent } from './analytics';

function withPrivacySignal(signal: { globalPrivacyControl?: boolean; doNotTrack?: string }) {
  vi.stubGlobal('navigator', { ...navigator, doNotTrack: null, ...signal });
}

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('N-200: recusa de medição', () => {
  it('reconhece Global Privacy Control', () => {
    withPrivacySignal({ globalPrivacyControl: true });
    expect(navigationRefusesMeasurement()).toBe(true);
  });

  it('reconhece Do Not Track 1 e "yes"', () => {
    withPrivacySignal({ doNotTrack: '1' });
    expect(navigationRefusesMeasurement()).toBe(true);
    withPrivacySignal({ doNotTrack: 'yes' });
    expect(navigationRefusesMeasurement()).toBe(true);
  });

  it('sem sinal do navegador não bloqueia', () => {
    withPrivacySignal({});
    expect(navigationRefusesMeasurement()).toBe(false);
    expect(measurementRefused()).toBe(false);
  });

  it('a recusa do visitante fica guardada entre visitas', () => {
    setMeasurementRefused(true);
    expect(measurementRefused()).toBe(true);
    setMeasurementRefused(false);
    expect(measurementRefused()).toBe(false);
  });

  it('não emite evento de funil quando o navegador pede para não medir', () => {
    withPrivacySignal({ globalPrivacyControl: true });
    const listener = vi.fn();
    window.addEventListener('promo:analytics', listener);
    trackFunnelEvent('catalog_result_viewed', { route: '/catalogo', result_count: 12 } as never);
    window.removeEventListener('promo:analytics', listener);
    expect(listener).not.toHaveBeenCalled();
  });

  it('armazenamento bloqueado não derruba a página nem a medição', () => {
    withPrivacySignal({});
    const descriptor = Object.getOwnPropertyDescriptor(window, 'localStorage');
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() { throw new DOMException('Acesso ao armazenamento bloqueado', 'SecurityError'); },
    });
    try {
      expect(measurementRefused()).toBe(false);
      const listener = vi.fn();
      window.addEventListener('promo:analytics', listener);
      trackFunnelEvent('catalog_result_viewed', { route: '/catalogo', result_count: 1 } as never);
      window.removeEventListener('promo:analytics', listener);
      expect(listener).toHaveBeenCalledTimes(1);
    } finally {
      if (descriptor) Object.defineProperty(window, 'localStorage', descriptor);
    }
  });

  it('emite normalmente quando a medição não foi recusada', () => {
    withPrivacySignal({});
    const listener = vi.fn();
    window.addEventListener('promo:analytics', listener);
    trackFunnelEvent('catalog_result_viewed', { route: '/catalogo', result_count: 12 } as never);
    window.removeEventListener('promo:analytics', listener);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
