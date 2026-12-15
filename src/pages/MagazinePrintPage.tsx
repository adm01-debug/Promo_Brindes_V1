import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Seo } from '../components/Seo';
import MagazineSheet from '../components/magazine/MagazineSheet';
import '../components/magazine/magazine.css';
import { trackFunnelEvent } from '../lib/analytics';
import { fetchProductsByIds } from '../lib/catalog';
import { magazineFromQuoteItems } from '../lib/magazineFromSelection';
import { magazineModelSpec } from '../lib/pg4/magazine/models';
import type { MagazineEdition } from '../lib/pg4/magazine/types';
import { fetchPersistentSharedSelection, hydrateSharedSelectionDetails } from '../lib/sharedSelection';
import { persistentSharedSelectionsEnabled } from '../lib/siteFeatureFlags';

type Phase = 'carregando' | 'pronto' | 'indisponivel' | 'erro';

/** O print espera as fotos decodificarem, mas nunca segura a pessoa para sempre. */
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
      window.setTimeout(resolve, 2000);
    }),
  ]);
}

export default function MagazinePrintPage() {
  const { token = '' } = useParams<{ token: string }>();
  const [searchParams] = useSearchParams();
  const spec = magazineModelSpec(searchParams.get('modelo'));
  const [phase, setPhase] = useState<Phase>('carregando');
  const [edition, setEdition] = useState<MagazineEdition | null>(null);
  // Z-194: o mesmo logo autorizado do link aparece na versão de impressão.
  const [linkLogo, setLinkLogo] = useState<string | null>(null);
  const sheetsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!token) {
      setPhase('indisponivel');
      return;
    }
    const controller = new AbortController();
    setPhase('carregando');
    void (async () => {
      try {
        if (!persistentSharedSelectionsEnabled) {
          if (!controller.signal.aborted) setPhase('indisponivel');
          return;
        }
        const shared = await fetchPersistentSharedSelection(token);
        if (controller.signal.aborted) return;
        if (!shared) {
          setPhase('indisponivel');
          return;
        }
        const products = await fetchProductsByIds(shared.items.map((item) => item.id), controller.signal, 50);
        if (controller.signal.aborted) return;
        const hydration = hydrateSharedSelectionDetails(shared.items, products);
        setLinkLogo(shared.logoUrl ?? null);
        setEdition(magazineFromQuoteItems({
          items: hydration.items,
          model: spec.id,
          unavailable: hydration.unavailableProductReferences.length + hydration.unavailableVariantReferences.length,
        }));
        setPhase('pronto');
      } catch {
        if (!controller.signal.aborted) setPhase('erro');
      }
    })();
    return () => controller.abort();
  }, [token, spec.id]);

  const print = useCallback(async () => {
    await waitForImages(sheetsRef.current);
    if (edition) trackFunnelEvent('magazine_print', { pages: edition.pages.length });
    window.print();
  }, [edition]);

  const total = edition?.pages.length ?? 0;

  return (
    <main className="magazine-reader magazine-print">
      <Seo
        title={`${edition?.title ?? 'Revista'} para impressão | Promo Brindes`}
        description="Versão para impressão e PDF da revista de brindes."
        path={`/revista/${token}/imprimir`}
        noIndex
      />
      {phase === 'carregando' ? (
        <div className="magazine-reader__skeleton" role="status" aria-label="Preparando a revista para impressão">
          <span /> <span /> <span /> <span />
        </div>
      ) : null}

      {phase === 'indisponivel' ? (
        <div className="magazine-reader__state" role="status">
          <h1>Esta revista não está mais disponível</h1>
          <p>O link expirou, foi revogado por quem compartilhou ou a seleção está vazia.</p>
          <p><Link to="/catalogo">Ver o catálogo</Link></p>
        </div>
      ) : null}

      {phase === 'erro' ? (
        <div className="magazine-reader__state" role="alert">
          <h1>Não conseguimos preparar a revista agora</h1>
          <p>A conexão falhou. Tente de novo em instantes.</p>
        </div>
      ) : null}

      {phase === 'pronto' && edition ? (
        <>
          <div className="magazine-print__bar">
            <p className="magazine-reader__title">{edition.title}</p>
            <div className="magazine-reader__actions">
              <button type="button" className="magazine-reader__button" onClick={() => void print()}>
                Imprimir ou salvar PDF
              </button>
              <Link className="magazine-reader__button" to={`/revista/${token}?modelo=${spec.id}`}>
                Voltar à revista
              </Link>
            </div>
          </div>
          <div className="magazine-print__sheets" ref={sheetsRef}>
            {edition.pages.map((page) => (
              <MagazineSheet key={page.index} page={page} edition={edition} total={total} logoSrc={linkLogo} />
            ))}
          </div>
          <p className="magazine-reader__counter" aria-live="polite">
            {total} {total === 1 ? 'página' : 'páginas'} em A4
          </p>
        </>
      ) : null}
    </main>
  );
}