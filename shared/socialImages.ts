import type { CatalogEditorialId } from './catalogEditorial.js';

// Capa social (1200x630) de cada coleção de /catalogos. O Record é exaustivo
// por tipo de propósito: uma coleção nova quebra o typecheck até ganhar card,
// em vez de cair em silêncio na capa genérica. Os arquivos são gerados por
// scripts/generate-social-cards.mjs a partir da paleta de src/lib/catalogLibrary.ts.
export const catalogSocialImages: Record<CatalogEditorialId, string> = {
  'onboarding-com-cultura': '/images/og/colecao-onboarding-com-cultura.png',
  'eventos-que-continuam': '/images/og/colecao-eventos-que-continuam.png',
  'reconhecimento-com-desejo': '/images/og/colecao-reconhecimento-com-desejo.png',
  'relacionamento-que-fica': '/images/og/colecao-relacionamento-que-fica.png',
  'novas-tendencias': '/images/og/colecao-novas-tendencias.png',
  'escolhas-de-menor-impacto': '/images/og/colecao-escolhas-de-menor-impacto.png',
  'tech-que-resolve': '/images/og/colecao-tech-que-resolve.png',
  'celebracoes-com-significado': '/images/og/colecao-celebracoes-com-significado.png',
  'kits-prontos-para-combinar': '/images/og/colecao-kits-prontos-para-combinar.png',
  'sua-marca-em-cena': '/images/og/colecao-sua-marca-em-cena.png',
};

export function catalogSocialImage(id: CatalogEditorialId | null | undefined): string | undefined {
  return id ? catalogSocialImages[id] : undefined;
}
// Capa social (1200x630) de cada data da agenda aberta em
// /datas-comemorativas?data=<id>. O caminho e derivado do id: a fonte dos ids e
// api/_lib/curatedPagePreviews.ts, que tambem alimenta o HTML inicial de
// api/site-page.ts. O teste tests/api/site-page.test.ts percorre essa lista e
// falha se um id publicado ficar sem arquivo. Os arquivos saem de
// scripts/generate-social-cards.mjs.
export function occasionSocialImage(id: string | null | undefined): string | undefined {
  return id ? `/images/og/data-${id}.png` : undefined;
}

// Z-191: capa social da revista compartilhada (/revista/:token). O card e unico
// porque o link anonimo guarda so o token: o servidor nao conhece empresa nem
// selecao, entao a capa conta o formato e a assinatura fica com o titulo do Seo.
// O arquivo sai de scripts/generate-social-cards.mjs (lista `magazines`).
export const magazineSocialImage = '/images/og/revista-capa.png';

// Z-092: capa social do resultado da campanha (/campanha/:token). Mesmo motivo
// da revista: o link carrega so o token, entao a capa conta o formato e o nome
// da campanha vai no <title> quando o SPA abre o resultado.
// O arquivo sai de scripts/generate-social-cards.mjs (lista `campaigns`).
export const campaignSocialImage = '/images/og/campanha-capa.png';

/**
 * Z-243: cartao da campanha desenhado na hora (`api/og-card.ts`) para o link
 * que leva a marca da conta. Sem token valido o cartao responde 404; nesse caso
 * `campaignCardImage` devolve a capa padrao.
 */
export function campaignCardImage(token: string | null | undefined): string {
  return token ? `/api/og-card?token=${encodeURIComponent(token)}` : campaignSocialImage;
}

// Z-092: a mesma capa na vertical (1080x1920) para stories e status; e a
// imagem que o cartao "Baixar cartao" do quiz espelha no navegador.
// O arquivo sai de scripts/generate-social-cards.mjs (lista `campaigns`).
export const campaignStoriesSocialImage = '/images/og/campanha-stories.png';

// Z-212: capa social da pagina de aprovacao (/aprovar/:token). Mesmo motivo da
// revista e da campanha — o link guarda so o token —, mas sem nome de pessoa: o
// card conta o formato, e o nome da campanha vai no <title> do shell.
// O arquivo sai de scripts/generate-social-cards.mjs (lista `approvals`).
export const approvalSocialImage = '/images/og/aprovacao-capa.png';

// Z-212: card da pagina de aprovacao desenhado na hora a partir da capa
// assinada (`?c=`): nome da campanha e ate 3 itens, nunca nome de pessoa. Sem
// capa valida o card responde 404 e a pagina volta para a capa fixa.
export function approvalCardImage(coverToken: string | null | undefined): string {
  return coverToken ? `/api/og-card?tipo=aprovacao&token=${encodeURIComponent(coverToken)}` : approvalSocialImage;
}

// Z-176: capa social do link de selecao compartilhada com kit. O card e a caixa
// fechada — o mesmo desenho que o visitante ve antes de tocar — e o nome do kit
// chega no <title>, lido do token pelo shell. O arquivo sai de
// scripts/generate-social-cards.mjs (lista `kits`).
export const kitBoxSocialImage = '/images/og/kit-caixa.png';
