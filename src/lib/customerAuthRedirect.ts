import { FALLBACK_SITE_ORIGIN } from '../../shared/siteOrigin';
// E-167: o literal vem do módulo compartilhado, mas esta trava NÃO passa a ler
// a variável de ambiente, de propósito: ela existe para manter magic link e
// recuperação de senha dentro do host aprovado. Resolver por variável deixaria
// um ambiente mal configurado redirecionar autenticação para outro domínio.
const CANONICAL_PUBLIC_ORIGIN = FALLBACK_SITE_ORIGIN;

/** Mantém magic links e recuperação dentro do host público aprovado. */
export function customerAuthRedirect(next: string): string {
  const url = new URL('/auth/confirm', CANONICAL_PUBLIC_ORIGIN);
  url.searchParams.set('next', next);
  return url.href;
}
