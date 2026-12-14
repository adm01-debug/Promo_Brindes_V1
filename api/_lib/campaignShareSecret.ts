/**
 * Z-092/Z-093: segredo do token da campanha compartilhada.
 *
 * Cai para um valor derivado do que o deploy ja tem quando o segredo dedicado
 * nao existe, para o cartao social e o link do resultado nascerem funcionando
 * na primeira publicacao. Quando `CAMPAIGN_SHARE_SECRET` entrar no Vercel, os
 * dois lados ja leem dele sem mudanca de codigo.
 */
const FALLBACK_PREFIX = 'promo-brindes-campanha-compartilhada-v1:';

export function campaignShareSecret(env: NodeJS.ProcessEnv = process.env): string {
  const explicit = env.CAMPAIGN_SHARE_SECRET?.trim();
  if (explicit) return explicit;
  // O servico roda preso ao proprio site; o par publishable/url e estavel por deploy.
  const seed = [env.VITE_PUBLIC_URL, env.VITE_SUPABASE_URL, env.SUPABASE_URL, 'promo-brindes-v1'].find((value) =>
    typeof value === 'string' && value.trim().length > 0,
  );
  return `${FALLBACK_PREFIX}${seed ?? 'site'}`;
}
