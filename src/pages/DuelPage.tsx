import { ArrowRight, Scale, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { ReturnActions } from '../components/ReturnActions';
import { useQuoteCart } from '../context/quoteCart';
import { trackFunnelEvent, type PositionBand } from '../lib/analytics';
import { loadCatalogComparison, saveCatalogComparison } from '../lib/catalogComparison';
import { duelProducts, type DuelCriterion } from '../lib/duel';
import { loadProductContent } from '../lib/productContent';
import { replaceBrokenProductImage } from '../lib/images';
import { usageIndex } from '../lib/usageIndex';
import { publicPageMeta } from '../../shared/pageMeta';
import type { CatalogProduct } from '../types';
import './duel.css';

type Decisao = 'a' | 'b' | 'ambos' | 'empate';

/** A tabela mostra o que o catálogo publica; os pontos do cálculo só destacam a célula. */
function valorPublicado(criterio: DuelCriterion, produto: CatalogProduct, pontos: number): string {
  const contagem = (total: number) => (total ? total.toLocaleString('pt-BR') : 'A confirmar');
  switch (criterio.id) {
    case 'usage': return `${pontos} de 5`;
    case 'minimum': return produto.minQuantity > 1 ? `${produto.minQuantity.toLocaleString('pt-BR')} un.` : 'A confirmar';
    case 'customization':
    case 'engraving': return pontos ? 'Publicada' : 'Não publicada';
    case 'colors': return contagem(produto.colors.length);
    case 'materials': return contagem(produto.materials.length);
    default: return pontos ? 'Sim' : 'Não';
  }
}

function faixaDaQuantidade(a: CatalogProduct, b: CatalogProduct): PositionBand {
  const menor = Math.min(a.minQuantity, b.minQuantity);
  return menor <= 5 ? '1-5' : menor <= 20 ? '6-20' : '21+';
}

/**
 * Z-128: o duelo compara as duas primeiras referências da comparação local e
 * decide com o que o catálogo publica (Z-127). Estado efêmero: a página não é
 * indexada e o par vive no armazenamento da própria comparação.
 */
export default function DuelPage() {
  const cart = useQuoteCart();
  const [par, setPar] = useState<CatalogProduct[]>([]);
  const [uso, setUso] = useState<{ a: number | null; b: number | null }>({ a: null, b: null });
  const [decidido, setDecidido] = useState<Decisao | null>(null);

  useEffect(() => {
    const escolhidos = loadCatalogComparison().slice(0, 2);
    setPar(escolhidos);
    if (escolhidos.length === 2) trackFunnelEvent('duel_open', { origem: 'catalogo' });
    let ativo = true;
    void Promise.all(escolhidos.map((item) => loadProductContent(item.sku))).then((fichas) => {
      if (!ativo) return;
      setUso({ a: usageIndex(fichas[0])?.valor ?? null, b: usageIndex(fichas[1])?.valor ?? null });
    }).catch(() => { if (ativo) setUso({ a: null, b: null }); });
    return () => { ativo = false; };
  }, []);

  const [a, b] = par;
  const duelo = useMemo(
    () => (a && b ? duelProducts(a, b, { usage: uso }) : null),
    [a, b, uso],
  );

  const decidir = useCallback((escolha: Decisao) => {
    if (!a || !b) return;
    setDecidido(escolha);
    trackFunnelEvent('duel_decide', { escolha, posicao_faixa: faixaDaQuantidade(a, b) });
    // "Levar os dois" e "levar o vencedor" usam o mesmo carrinho da seleção.
    if (escolha === 'a') cart.addProduct(a, a.minQuantity, undefined, { quiet: true });
    if (escolha === 'b') cart.addProduct(b, b.minQuantity, undefined, { quiet: true });
    if (escolha === 'ambos') {
      cart.addProduct(a, a.minQuantity, undefined, { quiet: true });
      cart.addProduct(b, b.minQuantity, undefined, { quiet: true });
    }
  }, [a, b, cart]);

  if (!a || !b) {
    return (
      <div className="container duel-state">
        <Seo title={publicPageMeta.duelo.title} description={publicPageMeta.duelo.description} path="/duelo" noIndex />
        <Scale size={42} aria-hidden="true" />
        <span>FALTA UM LADO</span>
        <h1>O duelo precisa de duas referências.</h1>
        <p>Marque dois brindes na comparação do catálogo e volte para cá — o duelo lê os dois primeiros.</p>
        <ReturnActions fallbackTo="/catalogo" fallbackLabel="Abrir catálogo" backLabel="Voltar à página anterior" />
      </div>
    );
  }

  const { winner, tie, headline, reasons, criteria } = duelo!;

  return (
    <div className="container duel">
      <Seo title={publicPageMeta.duelo.title} description={publicPageMeta.duelo.description} path="/duelo" noIndex />
      <header className="duel__head">
        <span>DUELO</span>
        <h1>{headline}</h1>
        {reasons.length > 0 && (
          <ul className="duel__reasons">{reasons.map((motivo) => <li key={motivo}>{motivo}</li>)}</ul>
        )}
        <p className="duel__note">Recomendação a partir do que o catálogo publica. Preço e prazo entram no briefing.</p>
      </header>

      <div className="duel__lado-a-lado" role="group" aria-label="Os dois brindes do duelo">
        {[a, b].map((item, indice) => {
          const lados = indice === 0 ? 'a' : 'b';
          const ganhou = winner?.id === item.id;
          return (
            <article key={item.id} className={`duel__card${ganhou ? ' is-winner' : ''}`}>
              <img src={item.imageUrl} alt="" width="200" height="200" referrerPolicy="no-referrer" onError={replaceBrokenProductImage} />
              {ganhou && <p className="duel__crown"><Sparkles size={14} aria-hidden="true" /> Leva para a sua campanha</p>}
              <h2><Link to={`/produto/${item.slug}`}>{item.name}</Link></h2>
              <p className="duel__meta">Cód. {item.sku} · mín. {item.minQuantity.toLocaleString('pt-BR')} un.</p>
              <button type="button" className="duel__pick" onClick={() => decidir(lados)} aria-pressed={decidido === lados}>
                Levar este
              </button>
            </article>
          );
        })}
      </div>

      <table className="duel__tabela">
        <caption>O que decidiu o duelo</caption>
        <thead><tr><th scope="col">Critério</th><th scope="col">{a.name}</th><th scope="col">{b.name}</th></tr></thead>
        <tbody>
          {criteria.map((criterio) => (
            <tr key={criterio.id}>
              <th scope="row">{criterio.label}</th>
              <td className={criterio.a > criterio.b ? 'is-best' : undefined}>{valorPublicado(criterio, a, criterio.a)}</td>
              <td className={criterio.b > criterio.a ? 'is-best' : undefined}>{valorPublicado(criterio, b, criterio.b)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="duel__acoes">
        <button type="button" onClick={() => decidir('ambos')} aria-pressed={decidido === 'ambos'}>Levar os dois</button>
        {!tie && <button type="button" onClick={() => decidir(winner === a ? 'a' : 'b')}>Levar o vencedor</button>}
        <Link to="/orcamento">Pedir preço <ArrowRight size={15} aria-hidden="true" /></Link>
      </div>
      <p className="duel__status" role="status">
        {decidido === 'ambos' ? 'Os dois foram para a sua seleção.' : decidido ? 'O brinde escolhido foi para a sua seleção.' : ''}
      </p>
      <button
        type="button"
        className="duel__encerrar"
        onClick={() => { saveCatalogComparison([]); setPar([]); }}
      >
        Encerrar o duelo e limpar a comparação
      </button>
      <ReturnActions fallbackTo="/catalogo" fallbackLabel="Voltar ao catálogo" backLabel="Voltar" />
    </div>
  );
}
