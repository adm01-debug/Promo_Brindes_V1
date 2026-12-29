// Z-156: lê uma vez por SKU a faixa "a partir de" mais baixa da view
// `v_site_price_bands` para o card do feed e a carta do swipe. A leitura é
// compartilhada (promessa em cache) para a rolagem não repetir a consulta; sem
// faixa publicada, devolve `null` e a linha de preço simplesmente não existe.
import { useEffect, useState } from 'react';
import { fetchPriceBands, type PriceBand } from './pg4/pricing/priceBands';

const cache = new Map<string, Promise<PriceBand[]>>();

function faixasDoSku(sku: string): Promise<PriceBand[]> {
  const chave = sku.trim();
  const guardada = cache.get(chave);
  if (guardada) return guardada;
  const consulta = fetchPriceBands(chave).catch(() => [] as PriceBand[]);
  // Ficha que ainda nao tem faixa nao fica gravada: a proxima montagem tenta de
  // novo (a view pode ter sido publicada depois). Sucesso fica no cache.
  void consulta.then((lista) => {
    if (!lista.length) cache.delete(chave);
  });
  cache.set(chave, consulta);
  return consulta;
}

/** Menor faixa publicada do SKU (a de 100 un. quando existe), ou `null`. */
export function useMenorPriceBand(sku: string | null | undefined): PriceBand | null {
  const [faixa, setFaixa] = useState<PriceBand | null>(null);

  useEffect(() => {
    const chave = sku?.trim();
    if (!chave) {
      setFaixa(null);
      return;
    }
    let vivo = true;
    void faixasDoSku(chave).then((lista) => {
      if (!vivo) return;
      const menor = lista.reduce<PriceBand | null>(
        (atual, candidata) => (atual === null || candidata.quantidade < atual.quantidade ? candidata : atual),
        null,
      );
      setFaixa(menor);
    });
    return () => {
      vivo = false;
    };
  }, [sku]);

  return faixa;
}
