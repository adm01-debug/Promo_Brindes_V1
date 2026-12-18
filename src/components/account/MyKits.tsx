import { Archive, Copy, Link2, Package, PencilRuler, RotateCcw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCustomerAuth } from '../../context/customerAuth';
import { trackFunnelEvent } from '../../lib/analytics';
import {
  KIT_BOX_MAX,
  KIT_ITEMS_MAX,
  KIT_LINK_ITEMS_MAX,
  KIT_MESSAGE_MAX,
  deleteMyKit,
  duplicateMyKit,
  kitItemsFrom,
  listMyKits,
  setMyKitArchived,
  type SavedKit,
  type SavedKitItem,
} from '../../lib/customerKits';
import { createPersistentSharedSelectionFromReferences } from '../../lib/sharedSelection';
import { kitBuilderUrl } from '../../lib/kitRoutes';
import { fetchCatalog, fetchProductsByIds } from '../../lib/catalog';
import { CURADOS_SKUS } from '../../lib/feedCurados';
import { checkKitCopy, kitSubstitute } from '../../lib/kitCopy';
import { kitImageFor, rememberKitImages } from '../../lib/kitImage';
import './my-kits.css';

/** Z-248: o cartao e um resumo; cinco fotos ja dizem o que tem dentro, o resto vira contagem. */
const KIT_THUMBS_VISIVEIS = 5;

function dateLabel(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' }).format(date);
}

function errorLabel(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'Não conseguimos concluir esta ação agora. Seus kits continuam guardados.';
}

function unitsLabel(items: readonly SavedKitItem[]): string {
  const total = items.reduce((soma, item) => soma + (Number(item.q) || 0), 0);
  return `${total.toLocaleString('pt-BR')} peça(s)`;
}

function nameLabel(kit: SavedKit): string {
  return `"${kit.nome}"`;
}

/**
 * Z-248: a cópia avisa o que ficou de fora e sugere substituto da mesma
 * categoria entre os 40 curados. O kit original nunca é alterado.
 */
function OutOfStockNote({ ids, categorias, onClose }: { ids: string[]; categorias: string[]; onClose: () => void }) {
  const [sugestao, setSugestao] = useState<{ nome: string; slug: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const carregar = async () => {
      try {
        const curados = await fetchCatalog({ profile: 'all', skus: CURADOS_SKUS, pageSize: 40 }).catch(() => null);
        if (cancelled) return;
        rememberKitImages(curados?.products ?? []);
        const substituto = kitSubstitute(curados?.products ?? [], categorias, ids);
        setSugestao(substituto ? { nome: substituto.name, slug: substituto.slug } : null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void carregar();
    return () => {
      cancelled = true;
    };
  }, [ids, categorias]);

  return (
    <div className="my-kits__out-of-stock" role="status">
      <p>
        {ids.length === 1 ? '1 produto da cópia saiu de linha.' : `${ids.length} produtos da cópia saíram de linha.`}{' '}
        Eles continuam no kit original.
      </p>
      {loading ? null : sugestao ? (
        <p>
          Sugestão no lugar: <Link to={`/produto/${sugestao.slug}`}>{sugestao.nome}</Link>.
        </p>
      ) : (
        <p>Não achei substituto da mesma categoria entre os curados. O montador abre a cópia para você escolher outro.</p>
      )}
      <button type="button" className="text-button" onClick={onClose}>Entendi</button>
    </div>
  );
}

export function MyKits() {
  const { user } = useCustomerAuth();
  const [kits, setKits] = useState<SavedKit[]>([]);
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const busyRef = useRef<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null);
  // Z-248: o que a cópia não conseguiu levar (produto saiu de linha).
  const [outOfStock, setOutOfStock] = useState<{ ids: string[]; categorias: string[] } | null>(null);
  // Z-248: foto de cada item, pelo id, vinda do catalogo.
  const [fotos, setFotos] = useState<Record<string, string>>({});
  // Recarregar depois de arquivar/duplicar nao pode trocar a lista por "carregando".
  const loadedRef = useRef(false);

  useEffect(() => {
    if (!user) {
      setKits([]);
      setLoading(false);
      return;
    }
    let active = true;
    if (!loadedRef.current) setLoading(true);
    setError('');
    void listMyKits(showArchived)
      .then((guardados) => { if (active) setKits(guardados); })
      .catch((failure: unknown) => { if (active) setError(errorLabel(failure)); })
      .finally(() => { loadedRef.current = true; if (active) setLoading(false); });
    return () => { active = false; };
  }, [showArchived, retryKey, user]);

  // Z-248: `rememberKitImages` so era alimentado ao duplicar um kit, entao na
  // visita normal a memoria de fotos ficava vazia e `kitImageFor` nunca era
  // lida: o cartao prometia a foto do catalogo e mostrava so texto. A lista
  // busca, numa requisicao so, as fotos dos itens que ela mesma esta exibindo.
  useEffect(() => {
    const ids = [...new Set(kits.flatMap((kit) => kitItemsFrom(kit.items).map((item) => item.id)))].slice(0, KIT_ITEMS_MAX);
    if (ids.length === 0) return;
    let active = true;
    void fetchProductsByIds(ids, undefined, KIT_ITEMS_MAX)
      .then((produtos) => {
        if (!active) return;
        rememberKitImages(produtos);
        const encontradas: Record<string, string> = {};
        for (const id of ids) {
          const foto = kitImageFor(id);
          if (foto) encontradas[id] = foto;
        }
        setFotos(encontradas);
      })
      .catch(() => {
        // Catalogo fora do ar nao tira o cartao do ar: o kit fica sem foto.
      });
    return () => { active = false; };
  }, [kits]);

  const run = useCallback(async (action: string, work: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = action;
    setBusy(action);
    setError('');
    setNotice('');
    try {
      await work();
    } catch (failure) {
      setError(errorLabel(failure));
    } finally {
      busyRef.current = null;
      setBusy(null);
      setConfirmingDelete(null);
    }
  }, []);

  function toggleArchived(kit: SavedKit) {
    void run(`archive:${kit.id}`, async () => {
      const ok = await setMyKitArchived(kit.id, !kit.archived);
      if (!ok) throw new Error('Não conseguimos arquivar este kit agora.');
      setNotice(kit.archived ? 'Kit restaurado na sua lista.' : 'Kit arquivado. Ele continua guardado e pode ser restaurado.');
      setRetryKey((key) => key + 1);
    });
  }

  function duplicate(kit: SavedKit) {
    void run(`duplicate:${kit.id}`, async () => {
      // Z-248: confere o que ainda existe antes de copiar — o original não muda.
      const ids = kitItemsFrom(kit.items).map((item) => item.id);
      let faltando: string[] = [];
      const categorias = new Set<string>();
      try {
        const encontrados = ids.length ? await fetchProductsByIds(ids, undefined, 50) : [];
        rememberKitImages(encontrados);
        faltando = checkKitCopy(ids, encontrados).foraDeLinha;
        for (const produto of encontrados) {
          for (const grupo of [produto.mainCategoryId, produto.categoryId]) if (grupo) categorias.add(grupo);
        }
      } catch {
        // Catálogo fora do ar não impede duplicar: só não há o que avisar.
      }
      const copia = await duplicateMyKit(kit.id);
      if (!copia) throw new Error('Não conseguimos duplicar este kit agora.');
      trackFunnelEvent('kit_save', { item_count: copia.itemCount });
      setOutOfStock(faltando.length ? { ids: faltando, categorias: [...categorias] } : null);
      setNotice(
        faltando.length
          ? `Cópia criada com ${copia.itemCount - faltando.length} de ${ids.length} produto(s). O kit original continua completo.`
          : 'Cópia criada na sua conta.',
      );
      setRetryKey((key) => key + 1);
    });
  }

  function remove(kit: SavedKit) {
    void run(`delete:${kit.id}`, async () => {
      const ok = await deleteMyKit(kit.id);
      if (!ok) throw new Error('Não conseguimos excluir este kit agora.');
      setNotice('Kit excluído da conta.');
      setRetryKey((key) => key + 1);
    });
  }

  /**
   * Compartilhar reusa a selecao compartilhada que ja existe no site: o kit vira
   * um link de catalogo aberto por quem recebeu, sem preço nem estoque.
   */
  function share(kit: SavedKit) {
    void run(`share:${kit.id}`, async () => {
      const itens = kitItemsFrom(kit.items);
      if (!itens.length) throw new Error('Este kit não tem produtos para compartilhar.');
      if (itens.length > KIT_LINK_ITEMS_MAX) {
        throw new Error(`O link compartilhado aceita até ${KIT_LINK_ITEMS_MAX} produtos. Este kit tem ${itens.length}.`);
      }
      const { url } = await createPersistentSharedSelectionFromReferences(itens, undefined, false);
      await navigator.clipboard?.writeText(url).catch(() => undefined);
      trackFunnelEvent('kit_share', { mode: 'copy' });
      setNotice(`Link do kit copiado: ${url}`);
    });
  }

  return (
    <section className="my-kits" aria-labelledby="my-kits-title">
      <header>
        <Package aria-hidden="true" size={20} />
        <div>
          <h3 id="my-kits-title">Meus kits</h3>
          <p>As composições que você guardou no montador. Reabra, duplique para outra campanha ou compartilhe.</p>
        </div>
      </header>

      {notice ? <p className="my-kits__notice" role="status">{notice}</p> : null}
      {error ? <p className="my-kits__error" role="alert">{error}</p> : null}

      {outOfStock ? (
        <OutOfStockNote ids={outOfStock.ids} categorias={outOfStock.categorias} onClose={() => setOutOfStock(null)} />
      ) : null}

      {loading ? <p role="status">Carregando seus kits.</p> : null}

      {!loading && !user ? <p>Entre na sua conta para guardar kits.</p> : null}

      {!loading && user ? (
        <div className="my-kits__list-header">
          <strong>{kits.length} kit(s)</strong>
          <label className="my-kits__filter">
            <input type="checkbox" checked={showArchived} onChange={(event) => setShowArchived(event.target.checked)} />
            Mostrar arquivados
          </label>
        </div>
      ) : null}

      {!loading && user && kits.length === 0 ? (
        <div className="my-kits__empty">
          <p>{showArchived ? 'Nenhum kit arquivado.' : 'Nenhum kit guardado ainda. Monte um kit e clique em “Guardar na conta”.'}</p>
          {showArchived ? null : <Link to="/montar-kit">Montar um kit</Link>}
        </div>
      ) : null}

      {!loading && user && kits.length > 0 ? (
        <ul className="my-kits__items">
          {kits.map((kit) => {
            const itens = kitItemsFrom(kit.items);
            const semProduto = itens.length === 0;
            const fotosDoKit = itens.map((item) => fotos[item.id]).filter((foto): foto is string => Boolean(foto));
            return (
              <li key={kit.id} className={kit.archived ? 'is-archived' : undefined}>
                {fotosDoKit.length > 0 ? (
                  <p className="my-kits__thumbs" aria-hidden="true">
                    {fotosDoKit.slice(0, KIT_THUMBS_VISIVEIS).map((foto) => (
                      <img key={foto} src={foto} alt="" loading="lazy" width={44} height={44} />
                    ))}
                    {fotosDoKit.length > KIT_THUMBS_VISIVEIS ? <span>+{fotosDoKit.length - KIT_THUMBS_VISIVEIS}</span> : null}
                  </p>
                ) : null}
                <div className="my-kits__info">
                  <strong>{kit.nome}</strong>
                  <span>
                    {kit.itemCount} produto(s) · {semProduto ? 'sem peças disponíveis' : unitsLabel(itens)} · {dateLabel(kit.createdAt)}
                  </span>
                  {kit.box || kit.mensagem ? (
                    <span className="my-kits__briefing">
                      {kit.box ? `Caixa: ${kit.box.slice(0, KIT_BOX_MAX)}` : null}
                      {kit.box && kit.mensagem ? ' · ' : null}
                      {kit.mensagem ? `Recado: “${kit.mensagem.slice(0, KIT_MESSAGE_MAX)}”` : null}
                    </span>
                  ) : null}
                  {kit.identity.tag || kit.identity.cor ? (
                    <span className="my-kits__identity">
                      {kit.identity.cor ? <i aria-hidden="true" style={{ backgroundColor: kit.identity.cor }} /> : null}
                      {kit.identity.tag ?? ''}
                    </span>
                  ) : null}
                </div>
                <div className="my-kits__actions">
                  {semProduto ? null : (
                    <Link to={kitBuilderUrl(kit.id)} aria-label={`Abrir o kit ${kit.nome} no montador`}>
                      <PencilRuler aria-hidden="true" size={15} /> Abrir no montador
                    </Link>
                  )}
                  <button type="button" aria-label={`Duplicar o kit ${nameLabel(kit)}`} onClick={() => duplicate(kit)} disabled={Boolean(busy)} title={busy ? undefined : (kit.items[0] ? 'Para outra campanha. O original fica como está.' : undefined)}>
                    <Copy aria-hidden="true" size={15} /> Duplicar
                  </button>
                  <button type="button" aria-label={`${kit.archived ? 'Restaurar' : 'Arquivar'} o kit ${nameLabel(kit)}`} onClick={() => toggleArchived(kit)} disabled={Boolean(busy)}>
                    {kit.archived ? <RotateCcw aria-hidden="true" size={15} /> : <Archive aria-hidden="true" size={15} />}
                    {busy === `archive:${kit.id}` ? 'Salvando' : kit.archived ? 'Restaurar' : 'Arquivar'}
                  </button>
                  {semProduto ? null : (
                    <button type="button" aria-label={`Compartilhar o kit ${nameLabel(kit)}`} onClick={() => share(kit)} disabled={Boolean(busy)}>
                      <Link2 aria-hidden="true" size={15} /> {busy === `share:${kit.id}` ? 'Gerando' : 'Compartilhar'}
                    </button>
                  )}
                  {confirmingDelete === kit.id ? (
                    <>
                      <button type="button" className="is-danger" aria-label={`Confirmar exclusão do kit ${nameLabel(kit)}`} onClick={() => remove(kit)} disabled={Boolean(busy)}>
                        <Trash2 aria-hidden="true" size={15} /> {busy === `delete:${kit.id}` ? 'Excluindo' : 'Confirmar exclusão'}
                      </button>
                      <button type="button" aria-label={`Cancelar exclusão do kit ${nameLabel(kit)}`} onClick={() => setConfirmingDelete(null)} disabled={Boolean(busy)}>Cancelar</button>
                    </>
                  ) : (
                    <button type="button" aria-label={`Excluir o kit ${nameLabel(kit)}`} onClick={() => setConfirmingDelete(kit.id)} disabled={Boolean(busy)}>
                      <Trash2 aria-hidden="true" size={15} /> Excluir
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

export default MyKits;
