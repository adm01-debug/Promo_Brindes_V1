import { Archive, BookOpen, Copy, ExternalLink, Link2, RotateCcw, Trash2 } from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCustomerAuth } from '../../context/customerAuth';
import { trackFunnelEvent } from '../../lib/analytics';
import { useBrandKit } from '../../context/brandKit';
import { listMySelections, type SavedSelection } from '../../lib/customerSelections';
import { magazineOpenDay, magazineRecentOpensLabel } from '../../lib/magazineOpenDays';
import {
  MAGAZINE_LINK_ITEMS_MAX,
  MAGAZINE_MODELS,
  deleteMyMagazine,
  duplicateMyMagazine,
  listMyMagazines,
  magazineItemsFrom,
  magazineLinkUrl,
  magazineModel,
  magazineNameError,
  saveMyMagazine,
  setMyMagazineArchived,
  type MagazineBranding,
  type MagazineModelId,
  type SavedMagazine,
} from '../../lib/magazines';
import MagazineItemTuning from '../magazine/MagazineItemTuning';
import { useMagazineItemTuning } from '../../lib/magazineItemTuning';
import type { SharedSelectionItem } from '../../lib/sharedSelection';
import { createPersistentSharedSelectionFromReferences } from '../../lib/sharedSelection';
import LogoConsentField from '../magazine/LogoConsentField';
import { brandingWithLogoConsent, canConsentLogo } from '../../lib/magazineLogo';
import './my-magazines.css';

const VAZIO: MagazineBranding = { marca: null, paleta: [], principal: null, secundaria: null };

/** Z-203: aberturas dos últimos 7 dias; a janela é fechada uma vez por render. */
function recentOpenLabel(revista: SavedMagazine): string {
  return magazineRecentOpensLabel(revista.openDays, 7, magazineOpenDay());
}

function dateLabel(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' }).format(date);
}

function errorLabel(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'Não conseguimos concluir esta ação agora. Suas revistas continuam guardadas.';
}

export function MyMagazines() {
  const { user } = useCustomerAuth();
  const [magazines, setMagazines] = useState<SavedMagazine[]>([]);
  const [selections, setSelections] = useState<SavedSelection[]>([]);
  const { kits, active, setActiveKit } = useBrandKit();
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [selectionId, setSelectionId] = useState('');
  const [nome, setNome] = useState('');
  const [modelo, setModelo] = useState<MagazineModelId>(MAGAZINE_MODELS[0].id);
  const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null);
  // Z-194: sem esta caixa o logo da conta não entra no link público. Nasce desmarcada.
  const [logoConsent, setLogoConsent] = useState(false);
  // Recarregar depois de arquivar/duplicar nao pode trocar a lista por "carregando".
  const loadedRef = useRef(false);

  useEffect(() => {
    if (!user) {
      setMagazines([]);
      setSelections([]);
      setLoading(false);
      return;
    }
    let active = true;
    if (!loadedRef.current) setLoading(true);
    setError('');
    void Promise.all([listMyMagazines(showArchived), listMySelections(true)])
      .then(([revistas, salvas]) => {
        if (!active) return;
        setMagazines(revistas);
        setSelections(salvas.filter((item) => !item.archivedAt));
      })
      .catch((failure: unknown) => { if (active) setError(errorLabel(failure)); })
      .finally(() => { loadedRef.current = true; if (active) setLoading(false); });
    return () => { active = false; };
  }, [showArchived, retryKey, user]);

  const selected = selections.find((item) => item.id === selectionId) ?? null;
  const items = selected ? magazineItemsFrom(selected.references) : [];
  // Z-193: reordenar e ocultar valem so para esta revista; a selecao salva nao muda.
  const chaveDoItem = useCallback((item: SharedSelectionItem) => `${item.id}:${item.v ?? ''}`, []);
  const rotuloDoItem = useCallback((item: SharedSelectionItem) => item.kn ?? item.k ?? item.id, []);
  const magazineTuning = useMagazineItemTuning(items, chaveDoItem);
  const itensRevista = magazineTuning.visible;
  const comLink = itensRevista.length > 0 && itensRevista.length <= MAGAZINE_LINK_ITEMS_MAX;
  // Z-243: a revista guarda a marca da campanha. Com mais de um kit (agência com
  // vários clientes) a pessoa escolhe qual entra na capa; sem kit, sem marca.
  const kitDaCampanha = kits.find((kit) => kit.id === active?.id) ?? kits[0] ?? null;
  const branding: MagazineBranding = kitDaCampanha
    ? {
        marca: kitDaCampanha.nome,
        paleta: kitDaCampanha.cores.paleta,
        principal: kitDaCampanha.cores.principal,
        secundaria: kitDaCampanha.cores.secundaria,
      }
    : VAZIO;

  function chooseSelection(id: string) {
    setSelectionId(id);
    const alvo = selections.find((item) => item.id === id);
    if (alvo && !nome.trim()) setNome(alvo.title.slice(0, 100));
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError('');
    setNotice('');
    const nomeErro = magazineNameError(nome);
    if (nomeErro) { setError(nomeErro); return; }
    if (!itensRevista.length) { setError('Escolha uma seleção com produtos para virar revista.'); return; }
    setBusy('save');
    let token: string | null = null;
    let linkFalhou = false;
    if (comLink) {
      try {
        token = (await createPersistentSharedSelectionFromReferences(
          itensRevista,
          brandingWithLogoConsent(branding, kitDaCampanha?.logoAssetId, logoConsent),
          logoConsent,
        )).token;
      } catch {
        linkFalhou = true;
      }
    }
    try {
      const revista = await saveMyMagazine({ nome: nome.trim(), modelo, items: itensRevista, branding, selectionToken: token });
      trackFunnelEvent('magazine_save', { template: magazineModel(revista.modelo).template });
      setNotice(token
        ? 'Revista guardada na conta com link público.'
        : linkFalhou
          ? 'Revista guardada na conta. O link público não pôde ser criado agora.'
          : `Revista guardada na conta. Acima de ${MAGAZINE_LINK_ITEMS_MAX} produtos ela fica sem link público.`);
      setNome('');
      setSelectionId('');
      setRetryKey((key) => key + 1);
    } catch (failure) {
      setError(errorLabel(failure));
    } finally {
      setBusy(null);
    }
  }

  async function run(action: string, work: () => Promise<void>) {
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
  }

  function toggleArchived(revista: SavedMagazine) {
    void run(`archive:${revista.id}`, async () => {
      const ok = await setMyMagazineArchived(revista.id, !revista.archived);
      if (!ok) throw new Error('Não conseguimos arquivar esta revista agora.');
      setNotice(revista.archived ? 'Revista restaurada na sua lista.' : 'Revista arquivada. Ela para de contar aberturas.');
      setRetryKey((key) => key + 1);
    });
  }

  function duplicate(revista: SavedMagazine) {
    void run(`duplicate:${revista.id}`, async () => {
      const copia = await duplicateMyMagazine(revista.id);
      if (!copia) throw new Error('Não conseguimos duplicar esta revista agora.');
      trackFunnelEvent('magazine_create', { template: magazineModel(copia.modelo).template });
      setNotice('Cópia criada na sua conta, sem link público.');
      setRetryKey((key) => key + 1);
    });
  }

  function remove(revista: SavedMagazine) {
    void run(`delete:${revista.id}`, async () => {
      const ok = await deleteMyMagazine(revista.id);
      if (!ok) throw new Error('Não conseguimos excluir esta revista agora.');
      setNotice('Revista excluída da conta.');
      setRetryKey((key) => key + 1);
    });
  }

  function copyLink(revista: SavedMagazine) {
    if (!revista.linkToken) return;
    const url = magazineLinkUrl(revista.linkToken, revista.modelo);
    void navigator.clipboard?.writeText(url).then(
      () => setNotice('Link da revista copiado.'),
      () => setNotice(url),
    );
  }

  return (
    <section className="my-magazines" aria-labelledby="my-magazines-title">
      <header>
        <BookOpen aria-hidden="true" size={20} />
        <div>
          <h3 id="my-magazines-title">Minhas revistas</h3>
          <p>Salve uma seleção como revista com a sua marca e veja quantas vezes o cliente abriu.</p>
        </div>
      </header>

      {notice ? <p className="my-magazines__notice" role="status">{notice}</p> : null}
      {error ? <p className="my-magazines__error" role="alert">{error}</p> : null}

      {loading ? <p role="status">Carregando suas revistas.</p> : null}

      {!loading && !user ? <p>Entre na sua conta para guardar revistas.</p> : null}

      {!loading && user ? (
        <form className="my-magazines__save" onSubmit={(event) => { void handleSave(event); }} noValidate>
          <label>
            Seleção salva
            <select value={selectionId} onChange={(event) => chooseSelection(event.target.value)}>
              <option value="">Escolha uma seleção</option>
              {selections.map((selecao) => (
                <option key={selecao.id} value={selecao.id}>{selecao.title}</option>
              ))}
            </select>
          </label>
          <label>
            Nome da revista
            <input type="text" value={nome} maxLength={100} onChange={(event) => setNome(event.target.value)} placeholder="Ex.: Campanha de fim de ano" />
          </label>
          <label>
            Modelo
            <select value={modelo} onChange={(event) => setModelo(event.target.value as MagazineModelId)}>
              {MAGAZINE_MODELS.map((opcao) => (
                <option key={opcao.id} value={opcao.id}>{opcao.label}</option>
              ))}
            </select>
          </label>
          {kits.length > 1 ? (
            <label>
              Marca desta campanha
              <select value={kitDaCampanha?.id ?? ''} onChange={(event) => setActiveKit(event.target.value)}>
                {kits.map((kit) => (
                  <option key={kit.id} value={kit.id}>{kit.nome}</option>
                ))}
              </select>
            </label>
          ) : null}
          <p className="my-magazines__hint">
            {itensRevista.length
              ? `${itensRevista.length} produto(s) na revista.${comLink ? '' : ` Acima de ${MAGAZINE_LINK_ITEMS_MAX} produtos ela fica sem link público.`}`
              : 'Escolha uma seleção salva para ver os produtos.'}
            {branding.marca ? ` Marca aplicada: ${branding.marca}.` : ''}
          </p>
          <MagazineItemTuning
            items={magazineTuning.all}
            hiddenKeys={magazineTuning.hiddenKeys}
            keyOf={chaveDoItem}
            labelOf={rotuloDoItem}
            onMove={magazineTuning.move}
            onToggle={magazineTuning.toggleHidden}
          />
          {comLink && canConsentLogo(kitDaCampanha?.logoAssetId) ? (
            <LogoConsentField
              checked={logoConsent}
              onChange={setLogoConsent}
              marca={kitDaCampanha?.nome ?? null}
            />
          ) : null}
          <button type="submit" className="button button--green my-magazines__submit" disabled={Boolean(busy) || !itensRevista.length}>
            <Archive aria-hidden="true" size={16} /> {busy === 'save' ? 'Guardando' : 'Guardar revista'}
          </button>
        </form>
      ) : null}

      {!loading && user ? (
        <div className="my-magazines__list-header">
          <strong>{magazines.length} revista(s)</strong>
          <label className="my-magazines__filter">
            <input type="checkbox" checked={showArchived} onChange={(event) => setShowArchived(event.target.checked)} />
            Mostrar arquivadas
          </label>
        </div>
      ) : null}

      {/* Z-255: seção vazia sugere o proximo passo com um link; sem tour. */}
      {!loading && user && magazines.length === 0 ? (
        <div className="my-magazines__empty">
          <p>{showArchived ? 'Nenhuma revista arquivada.' : 'Nenhuma revista ainda. Guarde a primeira acima.'}</p>
          {showArchived ? null : <Link to="/catalogo">Explorar catálogo para salvar uma seleção</Link>}
        </div>
      ) : null}

      {!loading && user && magazines.length > 0 ? (
        <ul className="my-magazines__items">
          {magazines.map((revista) => (
            <li key={revista.id} className={revista.archived ? 'is-archived' : undefined}>{(() => { const recentes = recentOpenLabel(revista); return (<>
              <div className="my-magazines__info">
                <strong>{revista.nome}</strong>
                <span>{magazineModel(revista.modelo).label} · {dateLabel(revista.createdAt)} · {revista.itemCount} produto(s) · {revista.openCount} abertura(s){revista.lastOpenAt ? ` · última abertura em ${dateLabel(revista.lastOpenAt)}` : ''}{recentes ? ` · ${recentes}` : ''}</span>
                {revista.hasLink ? <span className="my-magazines__link">Com link público</span> : <span className="my-magazines__link is-private">Só na conta</span>}
              </div>
              <div className="my-magazines__actions">
                <button type="button" onClick={() => duplicate(revista)} disabled={Boolean(busy)}>
                  <Copy aria-hidden="true" size={15} /> Duplicar
                </button>
                <button type="button" onClick={() => toggleArchived(revista)} disabled={Boolean(busy)}>
                  {revista.archived ? <RotateCcw aria-hidden="true" size={15} /> : <Archive aria-hidden="true" size={15} />}
                  {busy === `archive:${revista.id}` ? 'Salvando' : revista.archived ? 'Restaurar' : 'Arquivar'}
                </button>
                {revista.hasLink && revista.linkToken ? (
                  <>
                    <a
                      href={magazineLinkUrl(revista.linkToken, revista.modelo)}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Abrir a revista ${revista.nome}`}
                    >
                      <ExternalLink aria-hidden="true" size={15} /> Abrir
                    </a>
                    <button type="button" onClick={() => copyLink(revista)} disabled={Boolean(busy)}>
                      <Link2 aria-hidden="true" size={15} /> Copiar link
                    </button>
                  </>
                ) : null}
                {confirmingDelete === revista.id ? (
                  <>
                    <button type="button" className="is-danger" onClick={() => remove(revista)} disabled={Boolean(busy)}>
                      <Trash2 aria-hidden="true" size={15} /> {busy === `delete:${revista.id}` ? 'Excluindo' : 'Confirmar exclusão'}
                    </button>
                    <button type="button" onClick={() => setConfirmingDelete(null)} disabled={Boolean(busy)}>Cancelar</button>
                  </>
                ) : (
                  <button type="button" onClick={() => setConfirmingDelete(revista.id)} disabled={Boolean(busy)}>
                    <Trash2 aria-hidden="true" size={15} /> Excluir
                  </button>
                )}
              </div>
              </>); })()}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
