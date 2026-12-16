import { Archive, Copy, Link2, Package, PencilRuler, RotateCcw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCustomerAuth } from '../../context/customerAuth';
import { trackFunnelEvent } from '../../lib/analytics';
import {
  KIT_BOX_MAX,
  KIT_LINK_ITEMS_MAX,
  KIT_MESSAGE_MAX,
  KIT_NAME_MAX,
  deleteMyKit,
  duplicateMyKit,
  kitItemsFrom,
  listMyKits,
  setMyKitArchived,
  type SavedKit,
  type SavedKitItem,
} from '../../lib/customerKits';
import { createPersistentSharedSelectionFromReferences } from '../../lib/sharedSelection';
import './my-kits.css';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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

/**
 * Z-248: abre o kit guardado no montador. O montador restaura composicoes a partir
 * de `?kit=<id>`; o id so chega aqui quando o snapshot e do proprio titular.
 */
export function kitBuilderUrl(id: string): string {
  return `/montar-kit?kit=${encodeURIComponent(id)}`;
}

function nameLabel(kit: SavedKit): string {
  return `"${kit.nome}"`;
}

export function MyKits() {
  const { user } = useCustomerAuth();
  const [kits, setKits] = useState<SavedKit[]>([]);
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null);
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

  const run = useCallback(async (action: string, work: () => Promise<void>) => {
    if (busy) return;
    setBusy(action);
    setError('');
    setNotice('');
    try {
      await work();
    } catch (failure) {
      setError(errorLabel(failure));
    } finally {
      setBusy(null);
      setConfirmingDelete(null);
    }
  }, [busy]);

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
      const copia = await duplicateMyKit(kit.id);
      if (!copia) throw new Error('Não conseguimos duplicar este kit agora.');
      trackFunnelEvent('kit_save', { item_count: copia.itemCount });
      setNotice('Cópia criada na sua conta.');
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
            return (
              <li key={kit.id} className={kit.archived ? 'is-archived' : undefined}>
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
                  <button type="button" aria-label={`Duplicar o kit ${nameLabel(kit)}`} onClick={() => duplicate(kit)} disabled={Boolean(busy)}>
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

/** `true` quando o valor e um id de kit aceitavel para a rota do montador. */
export function isKitRouteParam(value: string | null): value is string {
  return Boolean(value && UUID.test(value));
}

export default MyKits;
