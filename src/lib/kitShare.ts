export interface KitShareGroup {
  name: string;
  items: { name: string; quantity: number }[];
  /** Z-174: recado que a pessoa escreveu para ir dentro da tampa. */
  message?: string;
}

/**
 * Z-176: o que abre quando um link compartilhado tem kit. Um kit por grupo
 * (`kitGroupId`); o kit avulso continua na grade normal. Devolve `null` quando
 * o link nao tem kit — ai a pagina nao mostra caixa nenhuma.
 */
type KitShareCandidate = { kitGroupId?: string | null; kitName?: string | null; kitMessage?: string | null; name: string; quantity: number };

export function kitShareItems(items: KitShareCandidate[]): KitShareGroup | null {
  const doKit = items.filter((item) => Boolean(item.kitGroupId));
  if (!doKit.length) return null;
  const nome = doKit.find((item) => item.kitName && item.kitName.trim())?.kitName ?? 'Sua composição';
  const recado = doKit.find((item) => item.kitMessage && item.kitMessage.trim())?.kitMessage?.trim();
  return {
    name: nome.trim(),
    items: doKit.map((item) => ({ name: item.name, quantity: item.quantity })),
    ...(recado ? { message: recado } : {}),
  };
}
