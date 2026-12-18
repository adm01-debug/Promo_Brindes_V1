/**
 * Z-161/D15: camada "na vida real" ? fotos de quem ja usa o brinde.
 *
 * ZD-11 (02/12/2026): nenhum cliente nomeado por enquanto. A legenda publica
 * so a descricao anonima que a ficha traz; nome de empresa ou pessoa so entra
 * quando a autorizacao escrita estiver registrada, e isso e o validador que
 * confere, nao este componente.
 */
export interface RealLifePhoto {
  foto: string;
  origem: 'promo' | 'cliente-autorizado';
  legenda: string;
  autorizacao: { arquivo: string; data: string };
}

/** Fotos prontas para ir ao ar: so as que tem autorizacao registrada. */
export function realLifePhotos(fotos: RealLifePhoto[] | undefined): RealLifePhoto[] {
  if (!fotos?.length) return [];
  return fotos.filter((item) => Boolean(item.autorizacao?.arquivo && item.autorizacao?.data));
}

/**
 * Nome proprio de empresa ou pessoa na legenda (ZD-11). Compara com a legenda
 * em minusculas; termos genericos como "empresa de tecnologia" passam.
 */
const NOME_PROPRIO = /\b[A-Z][a-z]{2,}\b/;

export function legendaAnonima(legenda: string): boolean {
  return !NOME_PROPRIO.test(legenda.replace(/^\s*/, ''));
}
