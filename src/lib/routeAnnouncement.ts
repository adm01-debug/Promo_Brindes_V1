/**
 * N-055: contrato entre o `Seo`, que grava `document.title`, e o
 * `RouteAnnouncer`, que anuncia a troca de rota a leitor de tela. Fica fora do
 * componente para o arquivo do componente exportar só o componente (a regra
 * react-refresh/only-export-components reclama de módulo misto).
 */
export const TITLE_APPLIED_EVENT = 'promo:title-applied';

/** Rota sem `<Seo>`, ou que falhe ao montar, ainda precisa ser anunciada. */
export const TITLE_FALLBACK_MS = 1_200;
