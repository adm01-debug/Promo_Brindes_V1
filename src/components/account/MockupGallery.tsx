import { ImageIcon, Link2, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCustomerAuth } from '../../context/customerAuth';
import {
  MOCKUP_LIMIT,
  deleteMyMockup,
  listMyMockups,
  mockupImageUrl,
  type SavedMockup,
} from '../../lib/customerMockups';
import { fetchProductsBySkus } from '../../lib/catalog';
import { prefersReducedMotion, startParticleReveal } from '../../lib/mockup/particleReveal';
import './mockup-gallery.css';

function errorLabel(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'Não conseguimos concluir esta ação agora. Seus mockups continuam guardados.';
}

function productUrl(sku: string): string {
  return `/produto/${encodeURIComponent(sku.toLowerCase())}`;
}

/** Ritmo aprovado para as miniaturas: mais curto e com menos pontos que a janela do produto. */
const THUMB_REVEAL = { seconds: 1.6, share: 0.45, tileColor: '#fffef8' } as const;
const THUMB_STAGGER_MS = 150;

/** Estado comum da galeria: quem já tocou não repete, e as miniaturas entram em fila. */
interface RevealQueue {
  done: Set<string>;
  nextStart: number;
}

/**
 * Miniatura que se forma em pontos uma vez, quando aparece na tela. A imagem é
 * pedida com CORS só para o efeito ler os pixels; se o servidor recusar, ela é
 * pedida de novo do jeito de sempre e aparece direto, sem animação.
 */
function MockupThumb({ id, url, alt, queue }: { id: string; url: string; alt: string; queue: RevealQueue }) {
  const [cobrindo, setCobrindo] = useState(() => !queue.done.has(id) && !prefersReducedMotion());
  const [pediuCors] = useState(cobrindo);
  const [semCors, setSemCors] = useState(false);
  const [carregada, setCarregada] = useState(false);
  const [naTela, setNaTela] = useState(() => typeof IntersectionObserver !== 'function');
  const caixaRef = useRef<HTMLDivElement>(null);
  const imagemRef = useRef<HTMLImageElement>(null);
  const pontosRef = useRef<HTMLCanvasElement>(null);
  const usarCors = pediuCors && !semCors;

  useEffect(() => {
    const imagem = imagemRef.current;
    if (imagem?.complete && imagem.naturalWidth > 0) setCarregada(true);
  }, []);

  useEffect(() => {
    const caixa = caixaRef.current;
    if (!cobrindo || naTela || !caixa) return undefined;
    const observador = new IntersectionObserver((entradas) => {
      if (entradas.some((entrada) => entrada.isIntersecting)) setNaTela(true);
    });
    observador.observe(caixa);
    return () => observador.disconnect();
  }, [cobrindo, naTela]);

  useEffect(() => {
    if (!cobrindo || !carregada || !naTela) return undefined;
    const pontos = pontosRef.current;
    const imagem = imagemRef.current;
    if (!pontos || !imagem) {
      setCobrindo(false);
      return undefined;
    }
    queue.done.add(id);
    const agora = Date.now();
    const inicio = Math.max(agora, queue.nextStart);
    queue.nextStart = inicio + THUMB_STAGGER_MS;
    let cancelar: (() => void) | null = null;
    const espera = window.setTimeout(() => {
      cancelar = startParticleReveal(pontos, imagem, () => setCobrindo(false), THUMB_REVEAL);
      if (cancelar) pontos.dataset.playing = 'true';
      else setCobrindo(false);
    }, inicio - agora);
    return () => {
      window.clearTimeout(espera);
      cancelar?.();
    };
  }, [cobrindo, carregada, naTela, id, queue]);

  return (
    <div className="mockup-gallery__thumb" ref={caixaRef}>
      <img
        ref={imagemRef}
        src={url}
        alt={alt}
        loading="lazy"
        crossOrigin={usarCors ? 'anonymous' : undefined}
        onLoad={() => setCarregada(true)}
        onError={() => {
          if (!usarCors) return;
          setSemCors(true);
          setCobrindo(false);
        }}
      />
      {cobrindo ? <canvas ref={pontosRef} className="mockup-gallery__reveal" aria-hidden="true" /> : null}
    </div>
  );
}

export function MockupGallery() {
  const { user } = useCustomerAuth();
  const [mockups, setMockups] = useState<SavedMockup[]>([]);
  const [urls, setUrls] = useState<Record<string, string | null>>({});
  const [nomes, setNomes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null);
  const loadedRef = useRef(false);
  const [revealQueue] = useState<RevealQueue>(() => ({ done: new Set(), nextStart: 0 }));

  useEffect(() => {
    if (!user) {
      setMockups([]);
      setLoading(false);
      return;
    }
    let active = true;
    if (!loadedRef.current) setLoading(true);
    setError('');
    void listMyMockups()
      .then(async (guardados) => {
        if (!active) return;
        setMockups(guardados);
        const skus = [...new Set(guardados.map((item) => item.sku))];
        // Produto fora do catalogo nao apaga o mockup: mostramos a imagem com o SKU (I11).
        void fetchProductsBySkus(skus)
          .then((produtos) => {
            if (!active) return;
            const mapa: Record<string, string> = {};
            produtos.forEach((produto) => { mapa[produto.sku.toLowerCase()] = produto.name; });
            setNomes(mapa);
          })
          .catch(() => undefined);
        const pares = await Promise.all(guardados.map(async (item) => [item.id, await mockupImageUrl(item)] as const));
        if (active) setUrls(Object.fromEntries(pares));
      })
      .catch((failure: unknown) => { if (active) setError(errorLabel(failure)); })
      .finally(() => { loadedRef.current = true; if (active) setLoading(false); });
    return () => { active = false; };
  }, [retryKey, user]);

  const remove = useCallback((mockup: SavedMockup) => {
    if (busy) return;
    setBusy(mockup.id);
    setError('');
    setNotice('');
    void deleteMyMockup(mockup.id)
      .then((ok) => {
        if (!ok) throw new Error('Este mockup não foi encontrado. Recarregue a página.');
        setNotice('Mockup excluído da conta.');
      })
      .catch((failure: unknown) => setError(errorLabel(failure)))
      .finally(() => {
        setBusy(null);
        setConfirmingDelete(null);
        setRetryKey((key) => key + 1);
      });
  }, [busy]);

  return (
    <section className="mockup-gallery" aria-labelledby="mockup-gallery-title">
      <header>
        <ImageIcon aria-hidden="true" size={20} />
        <div>
          <h3 id="mockup-gallery-title">Meus mockups</h3>
          <p>As prévias de “veja com a sua marca” que você salvou. Reabra o produto para gerar de novo ou apague.</p>
        </div>
      </header>

      {notice ? <p className="mockup-gallery__notice" role="status">{notice}</p> : null}
      {error ? <p className="mockup-gallery__error" role="alert">{error}</p> : null}

      {loading ? <p role="status">Carregando seus mockups.</p> : null}

      {!loading && !user ? <p>Entre na sua conta para guardar mockups.</p> : null}

      {!loading && user ? <strong className="mockup-gallery__count">{mockups.length} de {MOCKUP_LIMIT} mockups</strong> : null}

      {!loading && user && mockups.length === 0 ? (
        <div className="mockup-gallery__empty">
          <p>Nenhuma prévia salva ainda. Abra um produto e clique em “Salvar na conta”.</p>
          <Link to="/catalogo">Ver o catálogo</Link>
        </div>
      ) : null}

      {!loading && user && mockups.length > 0 ? (
        <ul className="mockup-gallery__items">
          {mockups.map((mockup) => {
            const chave = mockup.sku.toLowerCase();
            const nome = nomes[chave];
            const url = urls[mockup.id];
            return (
              <li key={mockup.id}>
                {url ? (
                  <MockupThumb id={mockup.id} url={url} alt={`Prévia do mockup de ${nome ?? mockup.sku}`} queue={revealQueue} />
                ) : (
                  <div className="mockup-gallery__thumb">
                    <span className="mockup-gallery__missing">
                      <ImageIcon aria-hidden="true" size={18} />
                      {mockup.imageAvailable ? 'Imagem indisponível' : 'Imagem expirou'}
                    </span>
                  </div>
                )}
                <div className="mockup-gallery__info">
                  <strong>{nome ?? 'Produto indisponível'}</strong>
                  <span>{mockup.sku}</span>
                </div>
                <div className="mockup-gallery__actions">
                  <Link to={productUrl(mockup.sku)}>
                    <Link2 aria-hidden="true" size={16} /> Refazer
                  </Link>
                  {confirmingDelete === mockup.id ? (
                    <>
                      <button type="button" disabled={busy === mockup.id} onClick={() => remove(mockup)}>
                        Excluir agora
                      </button>
                      <button type="button" onClick={() => setConfirmingDelete(null)}>Cancelar</button>
                    </>
                  ) : (
                    <button type="button" onClick={() => setConfirmingDelete(mockup.id)}>
                      <Trash2 aria-hidden="true" size={16} /> Apagar
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
