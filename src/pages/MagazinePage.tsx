import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Seo } from '../components/Seo';
import ApprovalPriceSum from '../components/approval/ApprovalPriceSum';
import MagazineSheet from '../components/magazine/MagazineSheet';
import '../components/magazine/magazine.css';
import { trackFunnelEvent } from '../lib/analytics';
import { fetchAllCategories, fetchProductsByIds } from '../lib/catalog';
import { misuseReportHref } from '../lib/contactEmail';
import { magazineFromQuoteItems } from '../lib/magazineFromSelection';
import { MAGAZINE_MODEL_SPECS, magazineModelSpec } from '../lib/pg4/magazine/models';
import type { MagazineEdition } from '../lib/pg4/magazine/types';
import { fetchPersistentSharedSelection, hydrateSharedSelectionDetails, managedSharedSelectionTokens } from '../lib/sharedSelection';
import type { SharedSelectionBranding } from '../lib/sharedSelection';
import { persistentSharedSelectionsEnabled } from '../lib/siteFeatureFlags';
import { STORAGE_KEYS } from '../lib/storageKeys';
import { magazineSocialImage } from '../../shared/socialImages';

type Phase = 'carregando' | 'pronto' | 'indisponivel' | 'erro';

const MAGAZINE_ZOOM_STEPS = [1, 1.15, 1.3] as const;

function readFavoriteMap(): Record<string, number[]> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.magazineFavorites.name);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== 'object') return {};
    return Object.fromEntries(
      Object.entries(parsed as Record<string, unknown>)
        .filter(([, value]) => Array.isArray(value))
        .map(([token, value]) => [token, (value as unknown[]).filter((index): index is number => Number.isInteger(index))]),
    );
  } catch {
    return {};
  }
}

function rememberLastPage(token: string, index: number) {
  try {
    window.sessionStorage.setItem(STORAGE_KEYS.magazineLastPage.name, JSON.stringify({ token, index }));
  } catch {
    /* navegador sem armazenamento: a revista continua legível */
  }
}

function lastPageFor(token: string): number {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEYS.magazineLastPage.name);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && parsed.token === token && Number.isInteger(parsed.index) ? parsed.index : 0;
  } catch {
    return 0;
  }
}

export default function MagazinePage() {
  const { token = '' } = useParams<{ token: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const spec = magazineModelSpec(searchParams.get('modelo'));
  const [phase, setPhase] = useState<Phase>('carregando');
  const [edition, setEdition] = useState<MagazineEdition | null>(null);
  // Z-243: marca que veio no link, para a capa assinar com quem enviou.
  const [linkBranding, setLinkBranding] = useState<SharedSelectionBranding | null>(null);
  // Z-194: logo autorizado do link; sem consentimento o servidor não devolve URL.
  const [linkLogo, setLinkLogo] = useState<string | null>(null);
  const [current, setCurrent] = useState(0);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [feedback, setFeedback] = useState('');
  const [zoomIndex, setZoomIndex] = useState(0);
  const zoom = MAGAZINE_ZOOM_STEPS[zoomIndex] ?? 1;
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pageRefs = useRef<(HTMLElement | null)[]>([]);
  const openedRef = useRef(false);
  // Z-196: o banco diz se o link nasceu de quem tem conta; o navegador sozinho esquecia isso.
  const [createdWithAccount, setCreatedWithAccount] = useState(false);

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
        // Z-187: o modelo de grade abre folha por categoria; sem os nomes, tudo
        // cai em "Outros". As categorias vem da mesma fonte cacheada do catalogo
        // e a falha delas nao derruba a revista.
        const [products, categories] = await Promise.all([
          fetchProductsByIds(shared.items.map((item) => item.id), controller.signal, 50),
          fetchAllCategories(controller.signal).catch(() => []),
        ]);
        if (controller.signal.aborted) return;
        const hydration = hydrateSharedSelectionDetails(shared.items, products);
        setCreatedWithAccount(shared.criadoPelaConta === true);
        setLinkBranding(shared.branding);
        setLinkLogo(shared.logoUrl ?? null);
        const categoryByProduct = new Map(products.map((product) => [product.id, product.categoryId ?? '']));
        const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
        setEdition(magazineFromQuoteItems({
          // A selecao compartilhada nao guarda a categoria; ela vem do catalogo
          // publicado agora, para a folha de secao nascer com o nome real.
          items: hydration.items.map((item) => {
            const categoryId = item.categoryId || categoryByProduct.get(item.productId);
            return categoryId ? { ...item, categoryId } : item;
          }),
          categories: categoryNames,
          expiresAt: shared.expiresAt || null,
          // Z-243: a marca que veio no link veste a revista, sem depender de conta.
          accent: shared.branding?.principal ?? shared.branding?.paleta?.[0] ?? null,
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

  useEffect(() => {
    setFavorites(readFavoriteMap()[token] ?? []);
  }, [token]);

  useEffect(() => {
    if (phase !== 'pronto' || !edition || !trackRef.current) return;
    // Navegador antigo sem IntersectionObserver: a revista continua navegável pelos botões.
    if (typeof IntersectionObserver === 'undefined') return;
    // O `data-index` mora no invólucro de cada folha, não na folha.
    const target = trackRef.current.querySelectorAll<HTMLElement>(':scope > [data-index]');
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const index = Number((entry.target as HTMLElement).dataset.index);
          if (Number.isInteger(index)) {
            setCurrent(index);
            rememberLastPage(token, index);
          }
        }
      },
      // A folha atual é a que cruza o meio da trilha: uma folha mais alta que a tela
      // nunca atinge uma fração mínima visível.
      { root: trackRef.current, rootMargin: '-50% 0px -50% 0px', threshold: 0 },
    );
    target.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [phase, edition, token]);

  useEffect(() => {
    if (phase !== 'pronto' || openedRef.current) return;
    openedRef.current = true;
    // Z-196: quem montou e abre a propria revista veio do gerenciamento do link;
    // qualquer outra abertura e de quem recebeu o link.
    const origem = createdWithAccount || managedSharedSelectionTokens().includes(token) ? 'propria' : 'link';
    trackFunnelEvent('magazine_open', { template: spec.template, origem });
  }, [createdWithAccount, phase, spec.template, token]);

  const total = edition?.pages.length ?? 0;

  const goTo = useCallback((index: number) => {
    const bounded = Math.max(0, Math.min(index, total - 1));
    const node = pageRefs.current[bounded];
    node?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    setCurrent(bounded);
  }, [total]);

  useEffect(() => {
    if (phase !== 'pronto' || !edition) return;
    const saved = lastPageFor(token);
    if (saved > 0 && saved < edition.pages.length) {
      const node = pageRefs.current[saved];
      node?.scrollIntoView?.({ block: 'start' });
      setCurrent(saved);
    }
  }, [phase, edition, token]);

  const toggleFavorite = useCallback((index: number) => {
    setFavorites((previous) => {
      const next = previous.includes(index) ? previous.filter((value) => value !== index) : [...previous, index].sort((a, b) => a - b);
      try {
        // O token vem da URL: escrever direto em `map[token]` deixaria `__proto__`
        // ou `constructor` virar propriedade perigosa (prototype pollution).
        if (!/^[A-Za-z0-9_-]{1,64}$/.test(token)) return previous;
        const map = readFavoriteMap();
        Object.defineProperty(map, token, { value: next, enumerable: true, configurable: true, writable: true });
        window.localStorage.setItem(STORAGE_KEYS.magazineFavorites.name, JSON.stringify(map));
      } catch {
        /* favoritar é conveniência: sem armazenamento a sessão continua */
      }
      return next;
    });
  }, [token]);

  const share = useCallback(async () => {
    const url = window.location.href;
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: edition?.title ?? 'Revista Promo Brindes', url });
        trackFunnelEvent('magazine_share', { mode: 'native' });
        setFeedback('Revista compartilhada.');
        return;
      }
      await navigator.clipboard.writeText(url);
      trackFunnelEvent('magazine_share', { mode: 'copy' });
      setFeedback('Link copiado.');
    } catch {
      setFeedback('Copie o endereço da barra do navegador para compartilhar.');
    }
  }, [edition]);

  const modelOptions = useMemo(
    () => Object.values(MAGAZINE_MODEL_SPECS).map((option) => option.id),
    [],
  );

  function chooseModel(id: string) {
    const next = new URLSearchParams(searchParams);
    next.set('modelo', id);
    setSearchParams(next, { replace: true });
  }

  const title = edition?.title ?? 'Revista';

  return (
    <main className="magazine-reader" style={{ '--magazine-zoom': zoom } as CSSProperties}>
      <Seo
        title={`${title} | Promo Brindes`}
        description="Revista de brindes montada a partir de uma seleção compartilhada."
        path={`/revista/${token}`}
        image={magazineSocialImage}
        noIndex
      />
      {phase === 'carregando' ? (
        <>
          <div className="magazine-reader__bar">
            <p className="magazine-reader__eyebrow">Revista</p>
          </div>
          <div className="magazine-reader__skeleton" role="status" aria-label="Carregando a revista">
            <span /> <span /> <span /> <span />
          </div>
        </>
      ) : null}

      {phase === 'indisponivel' ? (
        <div className="magazine-reader__state" role="status">
          <h1>Esta revista não está mais disponível</h1>
          <p>O link expirou, foi revogado por quem compartilhou ou a seleção está vazia.</p>
          <p><Link to="/catalogo">Ver o catálogo</Link> · <Link to="/montar-kit">Montar a minha</Link></p>
        </div>
      ) : null}

      {phase === 'erro' ? (
        <div className="magazine-reader__state" role="alert">
          <h1>Não conseguimos abrir a revista agora</h1>
          <p>A conexão falhou no meio da leitura. Tente de novo em instantes.</p>
          <button type="button" className="magazine-reader__button" onClick={() => window.location.reload()}>
            Tentar de novo
          </button>
        </div>
      ) : null}

      {phase === 'pronto' && edition ? (
        <>
          <div className="magazine-reader__bar">
            <div className="magazine-reader__identity">
              <p className="magazine-reader__eyebrow">Revista</p>
              <p className="magazine-reader__title">{title}</p>
            </div>
            <div className="magazine-reader__actions">
              {modelOptions.map((id) => (
                <button
                  key={id}
                  type="button"
                  className="magazine-reader__button"
                  aria-pressed={spec.id === id}
                  onClick={() => chooseModel(id)}
                >
                  {MAGAZINE_MODEL_SPECS[id].label}
                </button>
              ))}
              <div className="magazine-reader__zoom" role="group" aria-label="Tamanho do texto">
                <button
                  type="button"
                  className="magazine-reader__button"
                  aria-label="Diminuir o texto"
                  onClick={() => setZoomIndex((index) => Math.max(0, index - 1))}
                  disabled={zoomIndex === 0}
                >
                  A−
                </button>
                <button
                  type="button"
                  className="magazine-reader__button"
                  aria-label="Aumentar o texto"
                  onClick={() => setZoomIndex((index) => Math.min(MAGAZINE_ZOOM_STEPS.length - 1, index + 1))}
                  disabled={zoomIndex === MAGAZINE_ZOOM_STEPS.length - 1}
                >
                  A+
                </button>
              </div>
              <button type="button" className="magazine-reader__button" onClick={() => void share()}>
                Compartilhar
              </button>
              <a
                className="magazine-reader__button"
                href={`https://wa.me/?text=${encodeURIComponent(`${title} — ${window.location.href}`)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp
              </a>
              <Link
                className="magazine-reader__button"
                to={`/revista/${token}/imprimir?modelo=${spec.id}`}
              >
                Imprimir
              </Link>
              <Link className="magazine-reader__button" to="/montar-kit">
                Monte a sua
              </Link>
            </div>
            {feedback ? <p className="magazine-reader__feedback" role="status">{feedback}</p> : null}
            <p className="sr-only" aria-live="polite">{`Texto em ${Math.round(zoom * 100)}%`}</p>
          </div>
          <div className="magazine-reader__track" ref={trackRef} role="region" tabIndex={0} aria-label="Páginas da revista; role ou deslize para folhear">
            {edition.pages.map((page) => (
              <div
                key={page.index}
                data-index={page.index}
                ref={(node) => { pageRefs.current[page.index] = node; }}
              >
                <MagazineSheet
                  page={page}
                  edition={edition}
                  total={total}
                  brand={linkBranding?.marca ?? null}
                  logoSrc={linkLogo}
                  favorite={favorites.includes(page.index)}
                  onToggleFavorite={toggleFavorite}
                  priceSum={<ApprovalPriceSum items={edition.items} variant="revista" />}
                />
              </div>
            ))}
          </div>
          <div className="magazine-reader__nav">
            <button
              type="button"
              className="magazine-reader__button"
              onClick={() => goTo(current - 1)}
              disabled={current <= 0}
            >
              Página anterior
            </button>
            <p className="magazine-reader__counter" aria-live="polite">
              {current + 1} / {total}
            </p>
            <button
              type="button"
              className="magazine-reader__button"
              onClick={() => goTo(current + 1)}
              disabled={current >= total - 1}
            >
              Próxima página
            </button>
          </div>
          <p className="magazine-reader__report">
            <a href={misuseReportHref(token)}>Denunciar uso indevido de marca</a>
          </p>
        </>
      ) : null}
    </main>
  );
}