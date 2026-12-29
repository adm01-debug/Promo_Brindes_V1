import { X } from 'lucide-react';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { productLinkState } from '../lib/catalogReturn';
import { duelProducts } from '../lib/duel';
import { replaceBrokenProductImage } from '../lib/images';
import { useDuelUsage } from '../lib/useDuelUsage';
import type { CatalogProduct } from '../types';

function comparisonDimensions(product: CatalogProduct): string {
  const values = [product.dimensions.lengthCm, product.dimensions.widthCm, product.dimensions.heightCm]
    .filter((value): value is number => typeof value === 'number' && Number.isFinite(value));
  return values.length ? `${values.map((value) => value.toLocaleString('pt-BR')).join(' × ')} cm` : 'A confirmar';
}

interface CatalogComparisonTrayProps {
  comparison: CatalogProduct[];
  expanded: boolean;
  notice: string;
  noticeAttempt?: number;
  onToggleExpanded(): void;
  onClear(): void;
  onRemove(product: CatalogProduct): void;
}

/** Painel local de decisão separado do radar para manter a página focada na busca. */
export function CatalogComparisonTray({ comparison, expanded, notice, noticeAttempt, onToggleExpanded, onClear, onRemove }: CatalogComparisonTrayProps) {
  const location = useLocation();
  // E-100: a página desconta esta altura no fim e a rolagem automática para sob a bandeja.
  // Mede o rodapé que segura a bandeja: um `ResizeObserver` na própria bandeja
  // mediria o efeito que ela provoca no `padding` do rodapé e ficaria em laço.
  const trayRef = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const element = trayRef.current;
    const ancora = element?.closest('.catalog-compare-tail')?.querySelector('.compare-tray-anchor');
    if (!(element instanceof HTMLElement) || !(ancora instanceof HTMLElement)) return undefined;
    const publish = () => document.documentElement.style.setProperty('--compare-tray-height', `${Math.ceil(element.getBoundingClientRect().height)}px`);
    publish();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(publish);
    observer.observe(ancora);
    return () => observer.disconnect();
  }, [expanded, comparison.length]);
  useLayoutEffect(() => () => { document.documentElement.style.removeProperty('--compare-tray-height'); }, []);
  const [first, second] = comparison;
  const usage = useDuelUsage(first?.sku, second?.sku);
  const duel = useMemo(() => (first && second ? duelProducts(first, second, { usage }) : null), [first, second, usage]);
  if (!comparison.length) return null;
  const linkState = productLinkState(location.pathname, location.search);
  return (
    <aside ref={trayRef} className={`compare-tray ${expanded ? 'is-expanded' : ''}`} aria-labelledby="compare-tray-title">
      <div className="container compare-tray__inner">
        <div className="compare-tray__header">
          <div><span>Comparação local</span><h2 id="compare-tray-title">{comparison.length} de 3 referências lado a lado</h2></div>
          <div className="compare-tray__header-actions">
            <button className="compare-tray__toggle" type="button" onClick={onToggleExpanded} aria-expanded={expanded} aria-controls="compare-tray-body">{expanded ? 'Ocultar comparação' : 'Ver comparação'}</button>
            <button type="button" onClick={onClear}>Limpar comparação</button>
          </div>
        </div>
        {/* E-099: a região viva fica sempre montada e fora do corpo recolhível; fora de uso, `sr-only` não ocupa a grade. */}
        <div role="status" className={notice && expanded ? undefined : 'sr-only'}>
          {/* -1px: soma com o vão de 13px da grade para manter os 12px de antes. */}
          {notice && <p key={noticeAttempt} className="compare-tray__notice" style={{ marginBottom: -1 }}>{notice}</p>}
        </div>
        <div id="compare-tray-body" className="compare-tray__body">
          <div className="compare-tray__items">
            {comparison.map((item) => (
              <article key={item.id} className="compare-tray__item">
                <img src={item.imageUrl} alt="" width="72" height="72" referrerPolicy="no-referrer" onError={replaceBrokenProductImage} />
                <div><Link to={`/produto/${item.slug}`} state={linkState}>{item.name}</Link><p>Cód. {item.sku} · {item.minQuantity > 1 ? `mín. ${item.minQuantity.toLocaleString('pt-BR')} un.` : 'quantidade a confirmar'}</p></div>
                <button type="button" onClick={() => onRemove(item)} aria-label={`Remover ${item.name} da comparação`}><X size={17} /></button>
              </article>
            ))}
          </div>
          {comparison.length > 1 && (
            <div className="compare-tray__table-wrap" role="region" tabIndex={0} aria-label="Tabela de comparação; deslize horizontalmente em telas pequenas">
              <table>
                <caption>Comparação de informações publicadas no catálogo</caption>
                <thead><tr><th scope="col">Critério</th>{comparison.map((item) => <th scope="col" key={item.id}><Link to={`/produto/${item.slug}`}>{item.name}</Link></th>)}</tr></thead>
                <tbody>
                  {([
                    ['Quantidade mínima', comparison.map((item) => item.minQuantity > 1 ? `${item.minQuantity.toLocaleString('pt-BR')} un.` : 'A confirmar')],
                    ['Personalização', comparison.map((item) => item.allowsPersonalization ? 'A confirmar com o briefing' : 'Consulte nosso time de especialistas')],
                    ['Cores publicadas', comparison.map((item) => item.colors.length ? `${item.colors.length} ${item.colors.length === 1 ? 'opção' : 'opções'}` : 'A confirmar')],
                    ['Materiais publicados', comparison.map((item) => item.materials.length ? item.materials.join(', ') : 'A confirmar')],
                    ['Dimensões', comparison.map(comparisonDimensions)],
                    ['Capacidade', comparison.map((item) => item.dimensions.capacityMl ? `${item.dimensions.capacityMl.toLocaleString('pt-BR')} ml` : 'Não publicada')],
                    ['Embalagem', comparison.map((item) => item.hasCommercialPackaging ? 'Individual publicada' : 'A confirmar')],
                  ] as Array<[string, string[]]>).map(([label, values]) => <tr key={label}><th scope="row">{label}</th>{values.map((value, index) => {
                    const compared = comparison[index];
                    const different = new Set(values).size > 1;
                    // E-095: a diferença não fica só na cor de fundo.
                    return compared ? <td key={compared.id} className={different ? 'is-different' : undefined}>{value}{different && <span className="sr-only"> (difere)</span>}</td> : null;
                  })}</tr>)}
                </tbody>
              </table>
            </div>
          )}
          {duel && (
            <div className="compare-tray__duel" role="note">
              <p className="compare-tray__duel-headline">{duel.headline}</p>
              {duel.reasons.length > 0 && <ul>{duel.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>}
              <p className="compare-tray__duel-note">Recomendação a partir do que o catálogo publica. Preço, prazo e amostra são confirmados no briefing.</p>
              {/* Z-129: com três referências, o duelo usa as duas primeiras (limite de 3 preservado). */}
              <Link className="compare-tray__duel-link" to="/duelo">
                Abrir o duelo {comparison.length > 2 ? 'dos dois primeiros' : 'lado a lado'}
              </Link>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
