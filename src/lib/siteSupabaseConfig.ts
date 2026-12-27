const SITE_PROJECT_ID = 'xlzmclcjdncjfdrjxclt';
const INTERNAL_PROJECT_ID = 'doufsxqlfjyuvxuezpln';
export const SITE_SUPABASE_URL = `https://${SITE_PROJECT_ID}.supabase.co`;

export function resolveSiteSupabaseUrl(
  candidate?: string,
  deploymentEnv: string = import.meta.env.VITE_SITE_DEPLOYMENT_ENV || 'production',
  previewProjectRef: string = import.meta.env.VITE_SITE_PREVIEW_PROJECT_REF || '',
): string {
  const value = candidate?.trim();
  const expectedRef = deploymentEnv === 'preview' ? previewProjectRef.trim() : SITE_PROJECT_ID;
  if (!/^[a-z0-9]{20}$/.test(expectedRef) || (deploymentEnv === 'preview' && [SITE_PROJECT_ID, INTERNAL_PROJECT_ID].includes(expectedRef))) return '';
  if (!value) return deploymentEnv === 'preview' ? '' : SITE_SUPABASE_URL;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && url.hostname === `${expectedRef}.supabase.co` && !url.username && !url.password) {
      return url.origin;
    }
  } catch {
    return '';
  }
  return '';
}
export function resolveSitePublishableKey(candidate?: string, expectedProjectRef: string = SITE_PROJECT_ID): string {
  const value = candidate?.trim() || '';
  if (!value || value.startsWith('sb_secret_')) return '';
  if (value.startsWith('sb_publishable_')) return value;
  const parts = value.split('.');
  if (parts.length !== 3) return '';
  try {
    const tokenPayload = parts[1];
    if (!tokenPayload) return '';
    const encoded = tokenPayload.replaceAll('-', '+').replaceAll('_', '/');
    const payload = JSON.parse(atob(encoded.padEnd(Math.ceil(encoded.length / 4) * 4, '='))) as { role?: string; ref?: string };
    return payload.role === 'anon' && (!payload.ref || payload.ref === expectedProjectRef) ? value : '';
  } catch {
    return '';
  }
}

/**
 * E-168: URL, projeto e chave publicável do banco do site derivados num só
 * lugar — o cliente Supabase e a checagem de configuração usam o mesmo cálculo.
 */
export function resolveSiteSupabaseRuntimeConfig(
  urlCandidate: string | undefined = import.meta.env.VITE_SITE_SUPABASE_URL,
  keyCandidate: string | undefined = import.meta.env.VITE_SITE_SUPABASE_PUBLISHABLE_KEY,
): { url: string; projectRef: string; publishableKey: string } {
  const url = resolveSiteSupabaseUrl(urlCandidate);
  const projectRef = url ? new URL(url).hostname.split('.')[0] || '' : '';
  const publishableKey = projectRef ? resolveSitePublishableKey(keyCandidate, projectRef) : '';
  return { url, projectRef, publishableKey };
}

/** Chave em que o SDK guarda a sessão; quem só precisa saber se há conta aberta lê daqui, sem baixar o SDK. */
export const CUSTOMER_SESSION_STORAGE_KEY = 'promo-brindes-customer-session';

export function hasSiteAuthConfiguration(): boolean {
  const { url, publishableKey } = resolveSiteSupabaseRuntimeConfig();
  return Boolean(url && publishableKey);
}
