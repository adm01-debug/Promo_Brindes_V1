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
import './mockup-gallery.css';

function errorLabel(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'Não conseguimos concluir esta ação agora. Seus mockups continuam guardados.';
}

function productUrl(sku: string): string {
  return `/produto/${encodeURIComponent(sku.toLowerCase())}`;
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
                <div className="mockup-gallery__thumb">
                  {url ? (
                    <img src={url} alt={`Prévia do mockup de ${nome ?? mockup.sku}`} loading="lazy" />
                  ) : (
                    <span className="mockup-gallery__missing">
                      <ImageIcon aria-hidden="true" size={18} />
                      {mockup.imageAvailable ? 'Imagem indisponível' : 'Imagem expirou'}
                    </span>
                  )}
                </div>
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
