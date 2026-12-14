import { useCallback, useMemo, useState } from 'react';

/**
 * Z-193: a revista tem ordem e itens proprios. A selecao continua intacta - quem
 * oculta um produto aqui esta tirando ele da vitrine, nao do orcamento (G14, G24).
 */
export interface TuneableMagazineItem {
  key: string;
}

/** Chave do item. O orcamento ja traz `key`; a selecao salva usa produto + variante. */
export type MagazineItemKeyOf<T> = (item: T) => string;

const defaultKeyOf = <T,>(item: T): string => (item as TuneableMagazineItem).key;

/**
 * Combina a ordem escolhida com as chaves que existem hoje: preserva a escolha da
 * pessoa, poe item novo no fim e descarta chave que saiu da selecao.
 */
export function reconcileMagazineOrder(order: readonly string[], keys: readonly string[]): string[] {
  const valid = new Set(keys);
  const kept = order.filter((key) => valid.has(key));
  const known = new Set(kept);
  return [...kept, ...keys.filter((key) => !known.has(key))];
}

/** Move um item uma posicao; fora das bordas devolve a mesma lista. */
export function moveMagazineItem<T>(
  items: readonly T[],
  key: string,
  delta: -1 | 1,
  keyOf: MagazineItemKeyOf<T> = defaultKeyOf,
): T[] {
  const index = items.findIndex((item) => keyOf(item) === key);
  const target = index + delta;
  if (index < 0 || target < 0 || target >= items.length) return [...items];
  const next = [...items];
  const [moved] = next.splice(index, 1);
  if (!moved) return [...items];
  next.splice(target, 0, moved);
  return next;
}

/** Aplica a ordem guardada sobre a lista atual. */
export function applyMagazineOrder<T>(
  items: readonly T[],
  order: readonly string[],
  keyOf: MagazineItemKeyOf<T> = defaultKeyOf,
): T[] {
  const byKey = new Map(items.map((item) => [keyOf(item), item]));
  return reconcileMagazineOrder(order, items.map(keyOf))
    .map((key) => byKey.get(key))
    .filter((item): item is T => Boolean(item));
}

export interface MagazineItemTuning<T> {
  /** Ordem escolhida incluindo os ocultos: e o que a lista de ajuste mostra. */
  all: T[];
  /** O que entra na revista - e isto que vai para o link e para a revista guardada. */
  visible: T[];
  hiddenKeys: readonly string[];
  move: (key: string, delta: -1 | 1) => void;
  toggleHidden: (key: string) => void;
  reset: () => void;
}

export function useMagazineItemTuning<T>(
  source: readonly T[],
  keyOf: MagazineItemKeyOf<T> = defaultKeyOf,
): MagazineItemTuning<T> {
  const [order, setOrder] = useState<string[]>([]);
  const [hiddenKeys, setHiddenKeys] = useState<string[]>([]);

  const all = useMemo(() => applyMagazineOrder(source, order, keyOf), [source, order, keyOf]);
  const hiddenSet = useMemo(() => new Set(hiddenKeys), [hiddenKeys]);
  const visible = useMemo(() => all.filter((item) => !hiddenSet.has(keyOf(item))), [all, hiddenSet, keyOf]);

  const move = useCallback((key: string, delta: -1 | 1) => {
    setOrder((current) => moveMagazineItem(applyMagazineOrder(source, current, keyOf), key, delta, keyOf).map(keyOf));
  }, [source, keyOf]);

  const toggleHidden = useCallback((key: string) => {
    setHiddenKeys((current) => {
      const next = new Set(current);
      if (next.delete(key)) return [...next];
      // Revista sem nenhum produto nao existe: a ultima pagina visivel fica.
      if (all.filter((item) => !next.has(keyOf(item))).length <= 1) return current;
      next.add(key);
      return [...next];
    });
  }, [all, keyOf]);

  const reset = useCallback(() => { setOrder([]); setHiddenKeys([]); }, []);

  return { all, visible, hiddenKeys, move, toggleHidden, reset };
}
