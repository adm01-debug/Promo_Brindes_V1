// Z-157: a soma estimada por quantidade, com o mesmo aviso da ficha (G04).
// Nunca é preço fechado: o orçamento confirma. A pessoa pode desligar, e a
// escolha fica guardada no aparelho. Sem faixa publicada para nenhum item, o
// bloco inteiro não aparece.
import { ShoppingBasket } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { getLocal, setLocal } from '../../lib/localStore';
import { fetchPriceBands, formatarMoeda, estimateForQuantity, PRICE_BAND_NOTICE, type PriceBand } from '../../lib/pg4/pricing/priceBands';

const STORE_KEY = 'approval-price-sum';
const STORE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export interface ApprovalPriceSumItem {
  sku: string;
  name: string;
  quantity: number;
}

interface ApprovalPriceSumProps {
  items: readonly ApprovalPriceSumItem[];
  /** `revista` usa o mesmo bloco dentro da revista, com estilo proprio. */
  variant?: 'pagina' | 'revista';
}

interface ItemSum {
  sku: string;
  name: string;
  quantidade: number;
  faixa: PriceBand;
  total: number;
}

/** Soma linha a linha: cada item usa a MAIOR faixa cabível à sua quantidade (Z-154). */
export function sumPriceBands(itens: readonly ApprovalPriceSumItem[], faixasPorSku: Record<string, PriceBand[]>): ItemSum[] {
  const somas: ItemSum[] = [];
  for (const item of itens) {
    const faixa = estimateForQuantity(faixasPorSku[item.sku] ?? [], item.quantity);
    if (!faixa) continue;
    somas.push({ sku: item.sku, name: item.name, quantidade: Number(item.quantity), faixa, total: Number((faixa.aPartirDe * Number(item.quantity)).toFixed(2)) });
  }
  return somas;
}

export default function ApprovalPriceSum({ items, variant = 'pagina' }: ApprovalPriceSumProps) {
  const [faixas, setFaixas] = useState<Record<string, PriceBand[]>>({});
  const [ligado, setLigado] = useState(() => getLocal(STORE_KEY) !== 'off');
  const skus = useMemo(() => [...new Set(items.map((item) => item.sku).filter(Boolean))], [items]);

  useEffect(() => {
    if (!skus.length) return;
    let active = true;
    const controller = new AbortController();
    void Promise.all(skus.map((sku) => fetchPriceBands(sku, { signal: controller.signal }).then((lista) => [sku, lista] as const)))
      .then((pares) => { if (active) setFaixas(Object.fromEntries(pares)); })
      .catch(() => { if (active) setFaixas({}); });
    return () => { active = false; controller.abort(); };
  }, [skus]);

  const somas = useMemo(() => sumPriceBands(items, faixas), [items, faixas]);
  const total = useMemo(() => somas.reduce((soma, item) => soma + item.total, 0), [somas]);
  const moeda = somas[0]?.faixa.moeda ?? 'BRL';

  function alternar() {
    const proximo = !ligado;
    setLigado(proximo);
    setLocal(STORE_KEY, proximo ? 'on' : 'off', STORE_TTL_MS);
  }

  if (!somas.length) return null;
  // A revista nao leva a classe `price-sum`: o CSS da aprovacao fica carregado
  // quando a pessoa navega entre as duas telas e vazaria para a folha.
  const revista = variant === 'revista';
  const classe = revista ? 'price-sum--revista' : 'approval__price-sum price-sum';
  const Titulo = revista ? 'h3' : 'h2';

  return (
    <aside className={classe} aria-labelledby={`price-sum-${variant}`}>
      <Titulo id={`price-sum-${variant}`}>{revista ? null : <ShoppingBasket size={18} />} Soma estimada</Titulo>
      <button className="price-sum__toggle" type="button" onClick={alternar} aria-pressed={ligado}>
        {ligado ? 'Ocultar a soma' : 'Mostrar a soma'}
      </button>
      {ligado ? (
        <>
          <ul className="price-sum__lines">
            {somas.map((item, posicao) => (
              <li key={`${item.sku}-${posicao}`}>
                <span className="price-sum__name">{item.name}</span>
                <span className="price-sum__qty">{item.quantidade} un. {item.quantidade < item.faixa.quantidade ? `(faixa de ${item.faixa.quantidade})` : null}</span>
                <span className="price-sum__value">{formatarMoeda(item.total, item.faixa.moeda)}</span>
              </li>
            ))}
          </ul>
          <p className="price-sum__total">
            <span>A partir de</span>
            <strong>{formatarMoeda(total, moeda)}</strong>
          </p>
          <p className="price-sum__notice">{PRICE_BAND_NOTICE}</p>
        </>
      ) : null}
      {somas.length < items.length ? (
        <p className="price-sum__partial">
          {items.length - somas.length} {items.length - somas.length === 1 ? 'peça fica' : 'peças ficam'} fora da soma: sem faixa publicada para o volume pedido.
        </p>
      ) : null}
    </aside>
  );
}