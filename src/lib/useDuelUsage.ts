import { useEffect, useState } from 'react';
import { loadProductContent } from './productContent';
import { usageIndex } from './usageIndex';

type DuelUsage = { a: number | null; b: number | null };

const SEM_USO: DuelUsage = { a: null, b: null };

/**
 * Índice de uso dos dois lados do duelo (Z-121). A bandeja do catálogo e a tela
 * do duelo leem daqui: com fontes diferentes, o motivo (e até o vencedor) mudava
 * de uma para a outra.
 */
export function useDuelUsage(skuA: string | undefined, skuB: string | undefined): DuelUsage {
  const [lido, setLido] = useState<{ par: string; uso: DuelUsage }>({ par: '', uso: SEM_USO });
  const par = skuA && skuB ? `${skuA}|${skuB}` : '';

  useEffect(() => {
    if (!skuA || !skuB) return;
    let ativo = true;
    void Promise.all([loadProductContent(skuA), loadProductContent(skuB)]).then(([a, b]) => {
      if (ativo) setLido({ par: `${skuA}|${skuB}`, uso: { a: usageIndex(a)?.valor ?? null, b: usageIndex(b)?.valor ?? null } });
    }).catch(() => {});
    return () => { ativo = false; };
  }, [skuA, skuB]);

  return lido.par === par ? lido.uso : SEM_USO;
}
