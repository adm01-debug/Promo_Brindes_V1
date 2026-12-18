import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { trackFunnelEvent } from '../lib/analytics';
import {
  approvalReason,
  approvalSummary,
  readApprovalCover,
} from '../lib/approval';
import { fetchProductsByIds } from '../lib/catalog';
import { readableMagazineAccent } from '../lib/magazineAccent';
import { linkBrand } from '../lib/sharedBrand';
import { replaceBrokenProductImage } from '../lib/images';
import { loadProductContent } from '../lib/productContent';
import { fetchPersistentSharedSelection, hydrateSharedSelectionDetails, type SharedSelectionBranding } from '../lib/sharedSelection';
import { persistentSharedSelectionsEnabled } from '../lib/siteFeatureFlags';
import { usageIndex } from '../lib/usageIndex';
import type { QuoteItem } from '../types';
import './approval-print.css';

type Phase = 'carregando' | 'pronto' | 'indisponivel' | 'erro';

/** Mesma regra da revista: espera as fotos decodificarem, sem segurar para sempre. */
async function waitForImages(root: HTMLElement | null) {
  if (!root) return;
  const pending = Array.from(root.querySelectorAll('img')).map((image) =>
    image.complete
      ? Promise.resolve()
      : new Promise<void>((resolve) => {
          image.addEventListener('load', () => resolve(), { once: true });
          image.addEventListener('error', () => resolve(), { once: true });
        }),
  );
  await Promise.race([
    Promise.all(pending),
    new Promise<void>((resolve) => {
      window.setTimeout(resolve, 4000);
    }),
  ]);
}

/**
 * Z-209: a aprovação em papel.
 *
 * Quem leva a campanha para a diretoria imprime ou salva em PDF. A4, capa com
 * os mesmos fatos da página, um item por bloco com a foto e o "por que da
 * curadoria". Sem preço, sem botão de ação — o papel pede a decisão.
 */
export default function ApprovalPrintPage() {
  const { token = '' } = useParams<{ token: string }>();
  const [params] = useSearchParams();
  const coverToken = params.get('c');
  const cover = readApprovalCover(coverToken);
  const [phase, setPhase] = useState<Phase>('carregando');
  const [items, setItems] = useState<QuoteItem[]>([]);
  const [unavailable, setUnavailable] = useState(0);
  // Z-243: marca que viaja no link (nome, acento e logo consentido).
  const [linkBranding, setLinkBranding] = useState<SharedSelectionBranding | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [autoPrinted, setAutoPrinted] = useState(false);
  const sheetsRef = useRef<HTMLElement | null>(null);
  const summary = approvalSummary(items, cover);

  useEffect(() => {
    if (!persistentSharedSelectionsEnabled) {
      setPhase('indisponivel');
      return;
    }
    let active = true;
    const controller = new AbortController();
    void fetchPersistentSharedSelection(token)
      .then(async (selection) => {
        if (!active) return;
        if (!selection || !selection.items.length) {
          setPhase('indisponivel');
          return;
        }
        const products = await fetchProductsByIds(selection.items.map((item) => item.id), controller.signal, selection.items.length);
        if (!active || controller.signal.aborted) return;
        const hydration = hydrateSharedSelectionDetails(selection.items, products);
        setItems(hydration.items);
        setLinkBranding(selection.branding ?? null);
        setLogoUrl(selection.logoUrl ?? null);
        setUnavailable(hydration.unavailableProductReferences.length + hydration.unavailableVariantReferences.length);
        setPhase('pronto');
      })
      .catch(() => {
        if (active && !controller.signal.aborted) setPhase('erro');
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [token]);

  useEffect(() => {
    if (phase !== 'pronto' || !items.length) return;
    let active = true;
    const skus = [...new Set(items.map((item) => item.sku))].slice(0, 50);
    void Promise.all(skus.map(async (sku) => [sku, await loadProductContent(sku)] as const))
      .then((entries) => {
        if (!active) return;
        const next: Record<string, string> = {};
        for (const [sku, content] of entries) {
          const reason = approvalReason(usageIndex(content)?.porque);
          if (reason) next[sku] = reason;
        }
        setReasons(next);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [items, phase]);

  const print = useCallback(async () => {
    await waitForImages(sheetsRef.current);
    trackFunnelEvent('approval_print', { item_count: items.length });
    window.print();
  }, [items.length]);

  // A página existe para virar papel: assim que as fotos chegam, abre a caixa
  // de impressão. O toque de botão continua ali para reimprimir ou salvar.
  useEffect(() => {
    if (phase !== 'pronto' || !items.length || autoPrinted) return;
    setAutoPrinted(true);
    void print();
  }, [autoPrinted, items.length, phase, print]);

  const title = cover.name || 'Campanha para o seu time';
  const brand = linkBrand(linkBranding, logoUrl);
  const brandAccent = readableMagazineAccent(brand?.accent);
  const brandName = brand?.name ?? 'Promo Brindes';

  return (
    <main
      className={brandAccent ? 'approval-sheet approval-sheet--brand' : 'approval-sheet'}
      style={brandAccent ? ({ '--approval-brand': brandAccent } as CSSProperties) : undefined}
      ref={sheetsRef}
    >
      <Seo
        title={`${title} | Aprovação em PDF`}
        description={cover.idea || 'Campanha para aprovação, pronta para imprimir.'}
        path={`/aprovar/${token}/imprimir`}
        noIndex
      />
      <div className="approval-sheet__bar">
        <p>{title}</p>
        <button type="button" className="magazine-reader__button" onClick={() => void print()}>
          Imprimir ou salvar PDF
        </button>
      </div>

      {phase === 'carregando' ? (
        <div className="approval-sheet__state" role="status" aria-label="Preparando a campanha para impressão">
          Preparando a campanha para impressãoâ€¦
        </div>
      ) : null}

      {phase === 'indisponivel' ? (
        <div className="approval-sheet__state" role="status">
          <h1>Esta campanha não está mais disponível</h1>
          <p>O link expirou ou foi revogado por quem compartilhou.</p>
        </div>
      ) : null}

      {phase === 'erro' ? (
        <div className="approval-sheet__state" role="alert">
          <h1>Não conseguimos preparar a campanha agora</h1>
          <p>A conexão falhou. Tente de novo em instantes.</p>
        </div>
      ) : null}

      {phase === 'pronto' && items.length ? (
        <>
          <section className="approval-sheet__cover">
            {brand ? (
              <div className="approval-sheet__brand">
                {brand.logoUrl ? (
                  <img
                    className="approval-sheet__logo"
                    src={brand.logoUrl}
                    alt={brand.name ? `Logotipo de ${brand.name}` : 'Logotipo da marca'}
                    decoding="async"
                    onError={(event) => { event.currentTarget.style.display = 'none'; }}
                  />
                ) : null}
              </div>
            ) : null}
            <p className="approval-sheet__kicker">{brandName} · Para aprovar</p>
            <h1>{title}</h1>
            {cover.idea ? <p className="approval-sheet__idea">“{cover.idea}â€</p> : null}
            <ul className="approval-sheet__facts">
              <li>
                <strong>{summary.units.toLocaleString('pt-BR')}</strong> {summary.units === 1 ? 'peça' : 'peças'} em {summary.items}{' '}
                {summary.items === 1 ? 'item' : 'itens'}
              </li>
              {summary.kits ? (
                <li>
                  <strong>{summary.kits}</strong> {summary.kits === 1 ? 'kit montado' : 'kits montados'}
                </li>
              ) : null}
              {summary.deadlineLabel ? (
                <li>
                  Prazo pretendido: <strong>{summary.deadlineLabel}</strong>
                </li>
              ) : null}
              {cover.author ? (
                <li>
                  Montado por <strong>{cover.author}</strong>
                </li>
              ) : null}
              {cover.version ? (
                <li>
                  Versão <strong>{cover.version}</strong>
                  {summary.issuedLabel ? ` · gerada em ${summary.issuedLabel}` : ''}
                </li>
              ) : null}
            </ul>
            {unavailable > 0 ? (
              <p className="approval-sheet__note">
                {unavailable === 1 ? 'Uma referência não está mais publicada' : `${unavailable} referências não estão mais publicadas`}
                . A aprovação vale para o que aparece neste documento.
              </p>
            ) : null}
            <p className="approval-sheet__note">
              O que está sendo aprovado: as referências e as quantidades desta campanha. Preço, prazo de produção e personalização
              são confirmados no briefing.
            </p>
          </section>

          <ol className="approval-sheet__items">
            {items.map((item, index) => (
              <li key={item.key} className="approval-sheet__item">
                <span className="approval-sheet__index">{String(index + 1).padStart(2, '0')}</span>
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  width="220"
                  height="220"
                  referrerPolicy="no-referrer"
                  onError={replaceBrokenProductImage}
                />
                <div className="approval-sheet__copy">
                  <p className="approval-sheet__sku">{item.sku}</p>
                  <h2>{item.name}</h2>
                  {item.colorName ? <p className="approval-sheet__meta">Cor: {item.colorName}</p> : null}
                  {item.kitGroupId ? (
                    <p className="approval-sheet__meta">
                      {item.kitName} · {item.kitQuantity} kits × {item.unitsPerKit} un.
                    </p>
                  ) : null}
                  {reasons[item.sku] ? (
                    <p className="approval-sheet__why">
                      <strong>Por que:</strong> {reasons[item.sku]}
                    </p>
                  ) : null}
                </div>
                <strong className="approval-sheet__quantity">
                  {item.quantity.toLocaleString('pt-BR')}
                  <small> un.</small>
                </strong>
              </li>
            ))}
          </ol>

          <p className="approval-sheet__counter" aria-live="polite">
            {items.length} {items.length === 1 ? 'item' : 'itens'} · {brandName}
          </p>
        </>
      ) : null}
    </main>
  );
}
