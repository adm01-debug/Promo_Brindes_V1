import { describe, expect, it } from 'vitest';
import { brandingWithLogoConsent, canConsentLogo } from './magazineLogo';

const logo = '66666666-6666-4666-8666-666666666666';

describe('logo do titular no link (Z-194)', () => {
  it('mantém a marca sem o logo enquanto o consentimento não é marcado', () => {
    expect(brandingWithLogoConsent({ marca: 'Atelie Aurora' }, logo, false)).toEqual({ marca: 'Atelie Aurora' });
    expect(brandingWithLogoConsent({ marca: 'Atelie Aurora' }, logo, true)).toEqual({ marca: 'Atelie Aurora', logo });
  });

  it('não inventa marca quando a conta não tem nada aplicado', () => {
    expect(brandingWithLogoConsent(null, logo, false)).toBeNull();
    expect(brandingWithLogoConsent(undefined, null, true)).toBeNull();
  });

  it('com consentimento e sem logo guardado mantém apenas as cores da conta', () => {
    expect(brandingWithLogoConsent({ paleta: ['#112233'] }, null, true)).toEqual({ paleta: ['#112233'] });
  });

  it('só oferece o consentimento quando existe logo guardado na conta', () => {
    expect(canConsentLogo(logo)).toBe(true);
    expect(canConsentLogo(null)).toBe(false);
    expect(canConsentLogo('')).toBe(false);
  });
});