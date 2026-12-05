/**
 * E-167: o endereço público de produção estava escrito à mão em cinco pontos
 * independentes — dois no cliente, um no servidor e um na trava de autenticação
 * — e cada um podia divergir dos outros numa troca de domínio. Aqui fica a
 * única cópia do literal.
 *
 * Isto NÃO é a origem a ser usada em runtime: quem resolve a origem é
 * `publicSiteOrigin()` no cliente (src/lib/siteOrigin.ts, lê
 * `VITE_PUBLIC_URL`) e `configuredSiteOrigin()` no servidor
 * (api/_lib/publicProductPage.ts, lê `VITE_PUBLIC_URL` ou
 * `SITE_PUBLIC_ORIGIN`). Este valor é só a reserva dos dois.
 */
export const FALLBACK_SITE_ORIGIN = 'https://promo-brindes-v1.vercel.app';
