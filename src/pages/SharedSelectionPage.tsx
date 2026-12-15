<<<<<<< ours
import { ArrowRight, BookOpen, Copy, PackageOpen, Plus, ShieldCheck, ShoppingBag } from 'lucide-react';
=======
import { ArrowRight, BookOpen, Copy, History, PackageOpen, ShieldCheck, ShoppingBag } from 'lucide-react';
>>>>>>> theirs
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { ReturnActions } from '../components/ReturnActions';
import { DownloadPackLink } from '../components/product/DownloadPackLink';
import { useQuoteCart } from '../context/quoteCart';
import { trackFunnelEvent } from '../lib/analytics';
import { fetchProductsByIds } from '../lib/catalog';
import { decodeSharedSelection, fetchPersistentSharedSelection, hydrateSharedSelectionDetails, isPersistentSharedSelectionToken, type SharedSelectionItem } from '../lib/sharedSelection';
import { persistentSharedSelectionsEnabled } from '../lib/siteFeatureFlags';
import type { QuoteItem } from '../types';
import { replaceBrokenProductImage } from '../lib/images';
import { mergeSelectionItems } from '../lib/handoffLink';
import { decodeCampaignToken } from '../../shared/campaignToken';
import { readMagazineModel } from '../lib/magazineModelPreference';
import { backdropDismissProps, restoreFocus } from '../lib/overlayDismiss';
import { useDialogLayer } from '../lib/dialogLayer';
import BoxOpening from '../components/kit/BoxOpening';
import { kitShareItems } from '../lib/kitShare';
import { sharedSelectionDescription, sharedSelectionHeadline } from '../../shared/sharedSelectionPreview';
import { kitBoxSocialImage } from '../../shared/socialImages';
import { InternalBreadcrumbs } from '../components/InternalBreadcrumbs';
import './sharedselection.css';

function totalUnits(items: QuoteItem[]): number {
  return items.reduce((total, item) => total + item.quantity, 0);
}

// Z-176b: o link e um retrato do momento em que foi criado.
function formatSnapshot(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' }).format(date);
}

export default function SharedSelectionPage() {
  const [params] = useSearchParams();
  const cart = useQuoteCart();
  const rawToken = params.get('s');
  const legacyPayload = useMemo(() => decodeSharedSelection(rawToken), [rawToken]);
  const persistentToken = persistentSharedSelectionsEnabled && isPersistentSharedSelectionToken(rawToken) ? rawToken : null;
  const selectionKey = rawToken || '';
  const [payload, setPayload] = useState(legacyPayload);
  const [contentKey, setContentKey] = useState(selectionKey);
  const [itemsKey, setItemsKey] = useState(legacyPayload.length ? '' : selectionKey);
  const trackedSelectionRef = useRef('');
  const [items, setItems] = useState<QuoteItem[]>([]);
  const [unavailableProducts, setUnavailableProducts] = useState<SharedSelectionItem[]>([]);
  const [unavailableVariants, setUnavailableVariants] = useState<SharedSelectionItem[]>([]);
  const [invalidKitReferences, setInvalidKitReferences] = useState<SharedSelectionItem[]>([]);
  const [loading, setLoading] = useState(Boolean(legacyPayload.length || persistentToken));
  const [error, setError] = useState('');
  // UX57: expirado/revogado é estado final — repetir a consulta não resolve nada.
  const [terminalError, setTerminalError] = useState(false);
  // E-088: "Tentar novamente" refaz só as consultas, sem recarregar a página inteira.
  const [retryKey, setRetryKey] = useState(0);
  const [copyStatus, setCopyStatus] = useState('');
  const [snapshotAt, setSnapshotAt] = useState<string | null>(null);
  const [duplicateConfirmationOpen, setDuplicateConfirmationOpen] = useState(false);
  // Z-098: capa assinada (`?c=`) que veio junto com o link de retorno.
  const cover = useMemo(() => decodeCampaignToken(params.get('c')), [params]);
  const [mergeStatus, setMergeStatus] = useState('');
  const duplicateDialogRef = useRef<HTMLElement>(null);
  const duplicateCancelRef = useRef<HTMLButtonElement>(null);
  const duplicateTriggerRef = useRef<HTMLButtonElement>(null);
  const contentIsCurrent = contentKey === selectionKey;
  const visibleItems = contentIsCurrent && itemsKey === selectionKey ? items : [];
  const visiblePayload = contentIsCurrent ? payload : [];
  const visibleUnavailableProducts = contentIsCurrent ? unavailableProducts : [];
  const visibleUnavailableVariants = contentIsCurrent ? unavailableVariants : [];
  const visibleInvalidKitReferences = contentIsCurrent ? invalidKitReferences : [];
  const visibleError = contentIsCurrent ? error : '';
  const visibleTerminalError = contentIsCurrent && terminalError;
  const visibleLoading = loading || !contentIsCurrent || (visiblePayload.length > 0 && itemsKey !== selectionKey);
  // Z-176: um link com kit abre como caixa: o nome do kit e os itens que saem dela.
  const kitShare = kitShareItems(visibleItems);
  const snapshotLabel = snapshotAt ? formatSnapshot(snapshotAt) : '';
  const requiresSelectionReview = Boolean(visibleUnavailableProducts.length || visibleUnavailableVariants.length || visibleInvalidKitReferences.length);

  useEffect(() => {
    let active = true;
    setDuplicateConfirmationOpen(false);
    setCopyStatus('');
    setSnapshotAt(null);
    if (persistentToken) {
      setLoading(true);
      setError('');
      setTerminalError(false);
      setPayload([]);
      setContentKey(selectionKey);
      setItemsKey('');
      setItems([]);
      setUnavailableProducts([]);
      setUnavailableVariants([]);
      void fetchPersistentSharedSelection(persistentToken)
        .then((selection) => {
          if (!active) return;
          setPayload(selection?.items || []);
          setSnapshotAt(selection?.createdAt || null);
          if (!selection) {
            setItems([]);
            setUnavailableProducts([]);
            setUnavailableVariants([]);
            setTerminalError(true);
            setError('Este link expirou ou foi revogado.');
          }
        })
        .catch(() => { if (active) { setPayload([]); setItems([]); setUnavailableProducts([]); setUnavailableVariants([]); setTerminalError(false); setError('Não foi possível consultar esta seleção agora.'); } })
        .finally(() => { if (active) setLoading(false); });
      return () => { active = false; };
    }
    setItems([]);
    setUnavailableProducts([]);
    setUnavailableVariants([]);
    setError('');
    setTerminalError(false);
    setPayload(legacyPayload);
    setContentKey(selectionKey);
    setItemsKey(legacyPayload.length ? '' : selectionKey);
    setLoading(Boolean(legacyPayload.length));
  }, [legacyPayload, persistentToken, selectionKey, retryKey]);

  useEffect(() => {
    // Um token persistente começa sem payload e ainda está sendo consultado pelo
    // efeito acima. Não transformar essa espera em “link inválido”.
    if (contentKey !== selectionKey) return;
    setInvalidKitReferences([]);
    if (!payload.length) {
      if (persistentToken) return;
      setItems([]);
      setUnavailableProducts([]);
      setUnavailableVariants([]);
      setItemsKey(selectionKey);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError('');
    void fetchProductsByIds(payload.map((item) => item.id), controller.signal, payload.length)
      .then((products) => {
        if (!controller.signal.aborted) {
          const hydration = hydrateSharedSelectionDetails(payload, products);
          setItems(hydration.items);
          setUnavailableProducts(hydration.unavailableProductReferences);
          setUnavailableVariants(hydration.unavailableVariantReferences);
          setInvalidKitReferences(hydration.invalidKitReferences);
          setItemsKey(selectionKey);
          if (trackedSelectionRef.current !== selectionKey) {
            trackedSelectionRef.current = selectionKey;
            trackFunnelEvent('shared_selection_opened', {
              item_count: hydration.items.length,
              persistent: Boolean(persistentToken),
            });
          }
        }
      })
      .catch(() => { if (!controller.signal.aborted) setError('Não foi possível consultar esta seleção agora.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [contentKey, payload, persistentToken, selectionKey, retryKey]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopyStatus('Link copiado para a área de transferência.');
    } catch {
      setCopyStatus('Não foi possível copiar o link agora.');
    }
  }

  // N-032: mesma armadilha e mesma trava de rolagem das outras sobreposições.
  // A devolução de foco continua nas mãos de quem fecha (Manter minha seleção,
  // clique fora, escape): ao substituir, o painel de seleção assume o foco.
  useDialogLayer({
    open: duplicateConfirmationOpen,
    layerRef: duplicateDialogRef,
    onEscape: () => { setDuplicateConfirmationOpen(false); window.requestAnimationFrame(() => restoreFocus(duplicateTriggerRef.current)); },
    focusOnOpen: () => duplicateCancelRef.current?.focus(),
    onClosedFocus: () => undefined,
  });

  function applyDuplicate() {
    if (visibleLoading || visibleError || !visibleItems.length || requiresSelectionReview) return;
    cart.replaceSelection(visibleItems);
    setDuplicateConfirmationOpen(false);
    cart.setDrawerOpen(true, 'auto');
  }

  // Z-098/S08: "Juntar com a minha seleção" — união sem duplicar SKU.
  function mergeIntoSelection() {
    if (visibleLoading || visibleError || !visibleItems.length || requiresSelectionReview) return;
    const { items, somados, descartados } = mergeSelectionItems(cart.items, visibleItems);
    cart.replaceItems(items);
    const partes = [`${somados} ${somados === 1 ? 'referência somada à sua seleção' : 'referências somadas à sua seleção'}`];
    if (descartados) partes.push(`${descartados} ${descartados === 1 ? 'ficou de fora' : 'ficaram de fora'} pelo limite de itens`);
    setMergeStatus(`${partes.join('; ')}.`);
    cart.setDrawerOpen(true, 'auto');
  }

  function duplicate() {
    if (cart.itemCount > 0) {
      setDuplicateConfirmationOpen(true);
      return;
    }
    applyDuplicate();
  }

  if (!visibleLoading && !visiblePayload.length && !visibleError) {
    return <div className="shared-selection-state container"><Seo title="Seleção não encontrada" path="/selecoes/compartilhada" noIndex /><PackageOpen size={42} /><span>LINK INVÁLIDO</span><h1>Esta seleção não está disponível.</h1><p>Peça um novo link ou comece uma seleção pelo catálogo.</p>{/* N-024 */}<ReturnActions fallbackTo="/catalogo" fallbackLabel="Abrir catálogo" backLabel="Voltar à página anterior" /></div>;
  }

  // N-013: a seleção compartilhada é página de entrada; a saída para o catálogo
  // aparece no cabeçalho, não só no rodapé depois de rolar a lista inteira.
  return (
    <>
<<<<<<< ours
      <Seo title="Seleção compartilhada" description="Referências de brindes compartilhadas pela Promo Brindes." path="/selecoes/compartilhada" noIndex />
      <header className="shared-selection-hero"><div className="container"><span className="section-kicker">Seleção compartilhada</span><h1>Uma direção para<br /><em>começar a conversa.</em></h1><p>Estas referências refletem o catálogo público no momento da abertura. Disponibilidade, personalização e condições são confirmadas no briefing.</p><div className="shared-selection-hero__actions"><button ref={duplicateTriggerRef} className="button button--light" type="button" onClick={duplicate} disabled={visibleLoading || Boolean(visibleError) || !visibleItems.length || requiresSelectionReview}><ShoppingBag size={18} /> Duplicar e ajustar</button>{cart.itemCount > 0 && <button className="button button--ghost-light" type="button" onClick={mergeIntoSelection} disabled={visibleLoading || Boolean(visibleError) || !visibleItems.length || requiresSelectionReview}><Plus size={17} /> Juntar com a minha seleção</button>}{!visibleTerminalError && <>{persistentToken && <Link className="button button--ghost-light" to={`/revista/${persistentToken}?modelo=${readMagazineModel()}`}><BookOpen size={17} /> Ver como revista</Link>}<button className="button button--ghost-light" type="button" onClick={() => void copyLink()}><Copy size={17} /> {copyStatus.startsWith('Link copiado') ? 'Link copiado' : 'Copiar link'}</button></>}</div><span className="sr-only" role="status" aria-live="polite">{copyStatus}{mergeStatus ? ` ${mergeStatus}` : ''}</span></div></header>
      <div className="container"><InternalBreadcrumbs steps={[{ label: "Catálogo", to: "/catalogo" }, { label: "Seleção compartilhada" }]} /></div>
      <section className="section shared-selection"><div className="container">
        {cover && <aside className="shared-selection__cover" aria-label="Capa da campanha compartilhada"><span className="section-kicker">Capa da campanha</span><h2>{cover.n}</h2>{cover.r?.length ? <p>{cover.r.join(' · ')}</p> : null}{cover.s ? <p>{cover.s}</p> : null}{cover.d ? <p>Prazo: {new Date(`${cover.d}T12:00:00`).toLocaleDateString('pt-BR')}</p> : null}{cover.k?.length && cover.e?.some(Boolean) ? <ul>{cover.k.map((sku, index) => cover.e?.[index] ? <li key={sku}><strong>{sku}</strong>: {cover.e[index]}</li> : null)}</ul> : null}<small>Os motivos aparecem aqui como referência; eles não entram na seleção importada.</small></aside>}<aside className="shared-selection__privacy"><ShieldCheck size={19} /><p>Qualquer pessoa com este link pode ver os produtos, quantidades, variantes, alternativas e nomes dos kits. Contato e observações do briefing não são compartilhados.</p></aside>
=======
      <Seo
        title={sharedSelectionHeadline(kitShare?.name)}
        description={sharedSelectionDescription(kitShare?.message)}
        image={kitShare ? kitBoxSocialImage : undefined}
        path="/selecoes/compartilhada"
        noIndex
      />
      <header className="shared-selection-hero"><div className="container"><span className="section-kicker">Seleção compartilhada</span><h1>Uma direção para<br /><em>começar a conversa.</em></h1><p>Estas referências refletem o catálogo público no momento da abertura. Disponibilidade, personalização e condições são confirmadas no briefing.</p><div className="shared-selection-hero__actions"><button ref={duplicateTriggerRef} className="button button--light" type="button" onClick={duplicate} disabled={visibleLoading || Boolean(visibleError) || !visibleItems.length || requiresSelectionReview}><ShoppingBag size={18} /> Duplicar e ajustar</button>{!visibleTerminalError && <>{persistentToken && <Link className="button button--ghost-light" to={`/revista/${persistentToken}?modelo=${readMagazineModel()}`}><BookOpen size={17} /> Ver como revista</Link>}<button className="button button--ghost-light" type="button" onClick={() => void copyLink()}><Copy size={17} /> {copyStatus.startsWith('Link copiado') ? 'Link copiado' : 'Copiar link'}</button></>}</div><span className="sr-only" role="status" aria-live="polite">{copyStatus}</span></div></header>
      <div className="container"><InternalBreadcrumbs steps={[{ label: "Catálogo", to: "/catalogo" }, { label: "Seleção compartilhada" }]} /></div>
      <section className="section shared-selection"><div className="container">
        <aside className="shared-selection__privacy"><ShieldCheck size={19} /><p>Qualquer pessoa com este link pode ver os produtos, quantidades, variantes, alternativas e nomes dos kits. Contato e observações do briefing não são compartilhados.</p></aside>
        {!visibleLoading && !visibleError && snapshotLabel && <aside className="shared-selection__privacy"><History size={19} /><p><strong>Este link mostra a versão de {snapshotLabel}.</strong> Alterou o kit depois disso? Peça um link novo a quem compartilhou — este continua sendo o retrato daquele momento.</p></aside>}
>>>>>>> theirs
        {!visibleLoading && !visibleError && visibleInvalidKitReferences.length > 0 && <aside className="shared-selection__privacy shared-selection__privacy--warning" role="alert"><PackageOpen size={19} /><p><strong>A composição do kit precisa de revisão.</strong> Produtos ou mínimos mudaram desde a criação do link. Peça uma seleção atualizada para preservar a composição e as quantidades.</p></aside>}
        {!visibleLoading && !visibleError && (visibleUnavailableProducts.length > 0 || visibleUnavailableVariants.length > 0) && <aside className="shared-selection__privacy shared-selection__privacy--warning" role="alert"><PackageOpen size={19} /><p><strong>Esta seleção precisa de revisão.</strong> {visibleUnavailableProducts.length > 0 && `${visibleUnavailableProducts.length} ${visibleUnavailableProducts.length === 1 ? 'produto não está mais publicado' : 'produtos não estão mais publicados'}. `}{visibleUnavailableVariants.length > 0 && `${visibleUnavailableVariants.length} ${visibleUnavailableVariants.length === 1 ? 'variante não está mais disponível' : 'variantes não estão mais disponíveis'}. `}A duplicação fica protegida até você escolher alternativas atuais no catálogo.</p></aside>}
        {visibleLoading && <div className="shared-selection-state" role="status">Carregando referências…</div>}
        {visibleError && <div className="shared-selection-state" role="alert"><PackageOpen size={40} /><h2>Não deu para abrir agora.</h2><p>{visibleError}</p>{visibleTerminalError
          // UX57: link expirado ou revogado não volta ao tentar de novo; a saída é pedir outro ou seguir pelo catálogo.
          ? <><p>Peça um novo link a quem compartilhou esta seleção ou comece outra pelo catálogo.</p><Link className="button button--dark" to="/catalogo">Ver o catálogo</Link></>
          : <button className="button button--dark" type="button" onClick={() => setRetryKey((key) => key + 1)}>Tentar novamente</button>}</div>}
        {!visibleLoading && !visibleError && !visibleItems.length && <div className="shared-selection-state"><PackageOpen size={40} /><h2>Os produtos deste link não estão mais publicados.</h2><p>O catálogo muda; explore as alternativas disponíveis agora.</p><Link className="button button--dark" to="/catalogo">Ver alternativas</Link></div>}
        {!visibleLoading && !visibleError && kitShare ? <BoxOpening kitName={kitShare.name} items={kitShare.items} message={kitShare.message} onOpen={(pulou) => trackFunnelEvent('kit_open_box', { item_count: kitShare.items.length, pulou })} /> : null}
        {!visibleLoading && !visibleError && visibleItems.length > 0 && <><div className="shared-selection__heading"><div><span>{visibleItems.length} {visibleItems.length === 1 ? 'referência atual' : 'referências atuais'}</span><h2>{totalUnits(visibleItems).toLocaleString('pt-BR')} unidades estimadas</h2></div><p>{requiresSelectionReview ? 'Revise as referências sinalizadas e peça um link atualizado antes de duplicar esta seleção.' : 'Você pode duplicar esta base e ajustar quantidades antes de pedir uma proposta.'}</p></div><div className="shared-selection__grid">{visibleItems.map((item) => <article key={item.key}><img src={item.imageUrl} alt="" width="180" height="180" referrerPolicy="no-referrer" onError={replaceBrokenProductImage} /><div><p>Cód. {item.sku}</p><h2>{item.name}</h2>{item.decisionGroup === 'alternative' && <span>Alternativa para comparar</span>}{item.kitGroupId && <span>{item.kitName} · {item.kitQuantity} kits × {item.unitsPerKit} un.</span>}{item.colorName && <span>{item.colorName}</span>}{item.variantUnavailable && <span>Variante não publicada</span>}</div><strong>{item.quantity.toLocaleString('pt-BR')} un.</strong><Link to={`/produto/${item.slug}`}>Ver produto <ArrowRight size={16} /></Link>{!item.kitGroupId && !item.variantUnavailable && <DownloadPackLink productId={item.productId} slug={item.slug} name={item.name} colorName={item.colorName} colorHex={item.colorHex} />}</article>)}</div></>}
      </div></section>
      {duplicateConfirmationOpen && <div className="customer-confirmation-backdrop" role="presentation" {...backdropDismissProps(() => { setDuplicateConfirmationOpen(false); window.requestAnimationFrame(() => restoreFocus(duplicateTriggerRef.current)); })}><section ref={duplicateDialogRef} className="customer-confirmation" role="dialog" aria-modal="true" aria-labelledby="shared-selection-replace-title" aria-describedby="shared-selection-replace-description"><span className="section-kicker">SUA SELEÇÃO ATUAL</span><h2 id="shared-selection-replace-title">Substituir sua seleção atual?</h2><p id="shared-selection-replace-description">Você tem {cart.itemCount} {cart.itemCount === 1 ? 'produto salvo' : 'produtos salvos'}. Ao continuar, eles serão substituídos pelas {visibleItems.length} referências deste link. O contexto anterior será removido para não misturar campanhas.</p><div><button ref={duplicateCancelRef} className="button button--outline" type="button" onClick={() => { setDuplicateConfirmationOpen(false); window.requestAnimationFrame(() => duplicateTriggerRef.current?.focus()); }}>Manter minha seleção</button><button className="button button--green" type="button" onClick={applyDuplicate}>Substituir e ajustar <ShoppingBag size={17} /></button></div></section></div>}
    </>
  );
}
