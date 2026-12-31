export interface KitShareGroup {
  id: string;
  name: string;
  items: { name: string; quantity: number }[];
  /** Z-174: recado que a pessoa escreveu para ir dentro da tampa. */
  message?: string;
}

/**
 * Z-176: o que abre quando um link compartilhado tem kit. Uma caixa por grupo
 * (`kitGroupId`), na ordem do link; o item avulso continua na grade normal.
 * Lista vazia quando o link nao tem kit — ai a pagina nao mostra caixa nenhuma.
 */
type KitShareCandidate = { kitGroupId?: string | null; kitName?: string | null; kitMessage?: string | null; name: string; quantity: number };

export function kitShareGroups(items: KitShareCandidate[]): KitShareGroup[] {
  const groups = new Map<string, KitShareCandidate[]>();
  for (const item of items) {
    if (item.kitGroupId) groups.set(item.kitGroupId, [...(groups.get(item.kitGroupId) ?? []), item]);
  }
  return Array.from(groups, ([id, doKit]) => {
    const nome = doKit.find((item) => item.kitName?.trim())?.kitName ?? 'Sua composição';
    const recado = doKit.find((item) => item.kitMessage?.trim())?.kitMessage?.trim();
    return {
      id,
      name: nome.trim(),
      items: doKit.map((item) => ({ name: item.name, quantity: item.quantity })),
      ...(recado ? { message: recado } : {}),
    };
  });
}
