/**
 * E-150: quando o visitante digita uma quantidade abaixo do mínimo, o carrinho
 * eleva o valor ao mínimo. Esta frase diz o que aconteceu, em vez de corrigir em silêncio.
 */
export function minimumQuantityNotice(requested: number, minimum: number, unit: 'un.' | 'kits' = 'un.'): string | null {
  if (!Number.isFinite(requested) || minimum <= 1 || requested >= minimum) return null;
  const formatted = minimum.toLocaleString('pt-BR');
  return `Ajustamos para o mínimo de ${formatted} ${unit}`;
}
