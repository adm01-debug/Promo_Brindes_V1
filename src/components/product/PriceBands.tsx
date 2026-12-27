// Z-154: "a partir de" por volume, com o aviso aprovado (G04) sempre visível.
// A faixa menor nunca aparece como preço único: é referência de volume, não
// oferta. Sem faixa publicada para o SKU, a seção inteira desaparece.
import { useEffect, useMemo, useState } from 'react';
import { Calculator } from 'lucide-react';
import {
  PRICE_BAND_NOTICE,
  PRICE_BAND_QUANTITIES,
  estimateForQuantity,
  fetchPriceBands,
  formatarMoeda,
  type PriceBand,
} from '../../lib/pg4/pricing/priceBands';

export interface PriceBandsProps {
  sku: string;
  /** Faixas prontas (teste/SSR); quando ausente, busca na view do BD Gold. */
  faixas?: PriceBand[];
  /** Quantidade inicial da calculadora; padrão = primeira faixa de volume. */
  quantidadeInicial?: number;
}

export function PriceBands({ sku, faixas, quantidadeInicial }: PriceBandsProps) {
  const [carregadas, setCarregadas] = useState<PriceBand[] | null>(faixas ?? null);
  const [quantidade, setQuantidade] = useState(quantidadeInicial ?? PRICE_BAND_QUANTITIES[0]);

  useEffect(() => {
    if (faixas) {
      setCarregadas(faixas);
      return;
    }
    let vivo = true;
    const controller = new AbortController();
    void fetchPriceBands(sku, { signal: controller.signal }).then((lista) => {
      if (vivo) setCarregadas(lista);
    });
    return () => {
      vivo = false;
      controller.abort();
    };
  }, [sku, faixas]);

  const estimativa = useMemo(() => estimateForQuantity(carregadas ?? [], quantidade), [carregadas, quantidade]);
  if (!carregadas?.length) return null;
  const lista = carregadas;
  // Só promete desconto por volume quando a tabela publicada o mostra: há faixas com o mesmo valor em todos os volumes.
  const caiComVolume = new Set(lista.map((faixa) => faixa.aPartirDe)).size > 1
    && lista.every((faixa, i) => faixa.aPartirDe <= (lista[i - 1]?.aPartirDe ?? Infinity));

  return (
    <section className="price-bands section" aria-labelledby="price-bands-title">
      <div className="container">
        <div className="section-heading">
          <span className="section-kicker">Por volume</span>
          <h2 id="price-bands-title">Quanto custa, a partir de.</h2>
          <p>{caiComVolume && 'Quanto maior a quantidade, menor o valor unitário. '}São faixas de referência.</p>
        </div>

        <ul className="price-bands__lista">
          {lista.map((faixa) => (
            <li
              className={`price-bands__faixa${faixa.quantidade === estimativa?.quantidade ? ' price-bands__faixa--atual' : ''}`}
              key={faixa.quantidade}
            >
              <span className="price-bands__qtd">{faixa.quantidade} un.</span>
              <span className="price-bands__valor">
                a partir de {formatarMoeda(faixa.aPartirDe, faixa.moeda)}
              </span>
              {faixa.validoAte && (
                <span className="price-bands__validade">vale até {faixa.validoAte.split('-').reverse().join('/')}</span>
              )}
            </li>
          ))}
        </ul>

        <div className="price-bands__calculadora">
          <label htmlFor="price-bands-qtd">
            <Calculator size={16} aria-hidden="true" /> Quantas unidades você precisa?
          </label>
          <input
            id="price-bands-qtd"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            value={quantidade}
            onChange={(evento) => {
              const valor = Number(evento.target.value);
              setQuantidade(Number.isFinite(valor) && valor > 0 ? Math.floor(valor) : 0);
            }}
          />
          <p className="price-bands__resultado" aria-live="polite">
            {estimativa
              ? `${formatarMoeda(estimativa.aPartirDe, estimativa.moeda)} por unidade na faixa de ${estimativa.quantidade} un.`
              : 'Para essa quantidade, nos diga o que precisa: a gente monta a faixa certa.'}
          </p>
        </div>

        <p className="price-bands__aviso">{PRICE_BAND_NOTICE}</p>
      </div>
    </section>
  );
}
