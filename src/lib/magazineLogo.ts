import type { SharedSelectionBranding } from './sharedSelection';

/**
 * Z-194: o logo do titular só entra no link quando a pessoa marca, na tela de
 * compartilhar, que tem direito de usar a marca. Sem a caixa marcada (ou sem
 * logo guardado na conta) a marca viaja sem a chave do arquivo e a capa sai sem
 * logotipo — o link continua válido.
 */
export function brandingWithLogoConsent(
  branding: SharedSelectionBranding | null | undefined,
  logoAssetId: string | null | undefined,
  consent: boolean,
): SharedSelectionBranding | null {
  const base: SharedSelectionBranding = branding ? { ...branding } : {};
  if (!consent || !logoAssetId) return Object.keys(base).length ? base : null;
  return { ...base, logo: logoAssetId };
}

/** A caixa de consentimento só aparece quando existe logo guardado na conta. */
export function canConsentLogo(logoAssetId: string | null | undefined): boolean {
  return Boolean(logoAssetId);
}