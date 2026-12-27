import { ArrowRight, BookOpen, Check, PackagePlus, Plus, QrCode, Save, Search, ShoppingBag, Sparkles, Trash2 } from 'lucide-react';
import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { publicPageMeta } from '../../shared/pageMeta';
import { useQuoteCart } from '../context/quoteCart';
import { positionBand, trackFunnelEvent } from '../lib/analytics';
import { fetchProduct } from '../lib/catalog';
import { listMyKits, kitNameError, saveMyKit, type SavedKit, type SavedKitItem } from '../lib/customerKits';
import { useCustomerAuth } from '../context/customerAuth';
import { useCatalog } from '../lib/hooks';
import { replaceBrokenProductImage } from '../lib/images';
import { buildKitQuoteItems, kitBoxes, kitBoxEstimate, kitPackagingAdvice, kitTemplates, kitTemplateIdForBrief, kitTotalUnits, mergeKitIntoSelection, minimumKitQuantity, missingRequiredKitSlots } from '../lib/kitBuilder';
import { componentesEmConflito, componentesRepetidos, MAX_QUOTE_ITEMS } from '../lib/quoteItems';
import type { CatalogProduct } from '../types';
import { InternalBreadcrumbs } from '../components/InternalBreadcrumbs';
import { BackLink } from '../components/BackLink';
import { randomUuid } from '../lib/browserCompat';
import { navLabelFor } from '../lib/navigation';
import { loadKnownIdentity } from '../lib/journeyIdentityStore';
import './kit-builder.css';
import { hasSeenKitDraftNotice, kitDraftFromState, loadKitDraft, markKitDraftNoticeSeen, saveKitDraft } from '../lib/kitDraft';
import { readMagazineModel } from '../lib/magazineModelPreference';
import { createPersistentSharedSelection, MAX_SHARED_SELECTION_ITEMS } from '../lib/sharedSelection';
import { persistentSharedSelectionsEnabled } from '../lib/siteFeatureFlags';
import KitPrompt, { type KitPromptResult } from '../components/kit/KitPrompt';
import KitIdentity, { type KitIdentityValue } from '../components/kit/KitIdentity';
import PresentQr from '../components/kit/PresentQr';
import { createPresentLink } from '../lib/presentLink';

interface SelectedComponent { product: CatalogProduct; unitsPerKit: number; }

// E-089: teto que `fetchCatalog` aplica ao `pageSize`; pedir mais devolveria os mesmos itens.
const KIT_SEARCH_MAX_PAGE_SIZE = 48;

// Espacos escolhidos que a estrutura nova nao tem: e o que o aviso lista antes de trocar (N-146).
function escolhidosParaTroca(next: { slots: { id: string }[] }, escolhidos: string[]) {
  const kept: string[] = [];
  next.slots.forEach((slot) => { kept.push(slot.id); });
  return escolhidos.filter((slotId) => !kept.includes(slotId));
}

// As categorias sugeridas são termos sem acento (também vão ao servidor); na tela saem em português.
const CATEGORY_LABELS: Record<string, string> = { acessorios: 'acessórios', eletronicos: 'eletrônicos' };

const contar = (total: number, um: string, varios: string) => `${total.toLocaleString('pt-BR')} ${total === 1 ? um : varios}`;

export default function KitBuilderPage() {
  const cart = useQuoteCart();
  const navigate = useNavigate();
  const { user } = useCustomerAuth();
  // Z-095: o kit completo chama pelo primeiro nome (um dos três pontos).
  const [primeiroNome, setPrimeiroNome] = useState('');
  useEffect(() => {
    let vivo = true;
    void loadKnownIdentity({ signedIn: Boolean(user) }).then((conhecida) => {
      if (vivo) setPrimeiroNome(conhecida.name?.split(' ')[0] ?? '');
    });
    return () => { vivo = false; };
  }, [user]);
  // Z-059: o item "kit" do feed chega com `?modelo=`; o rascunho da sessão
  // manda mais, porque trocar a estrutura apagaria o que já foi escolhido.
  const [searchParams] = useSearchParams();
  const requestedTemplate = kitTemplates.find((item) => item.id === searchParams.get('modelo'));
  const [pendingTemplate, setPendingTemplateState] = useState<{ id: string; lostSlotIds: string[] } | null>(null);
  // N-146: o estado e unico (estrutura + espacos + produtos) para o clique do produto e a troca
  // de estrutura nao se perderem entre lotes de eventos.
  // N-142: a composição volta do rascunho de sessão quando existe e ainda cabe na estrutura.
  const [restoredDraft] = useState(loadKitDraft);
  // Z-091: chegando do quiz, o momento respondido escolhe a estrutura do kit.
  const briefTemplate = kitTemplates.find((item) => item.id === kitTemplateIdForBrief(cart.campaign));
  const [{ templateId, activeSlotId, selected }, setKitState] = useState(() => ({
    templateId: restoredDraft?.templateId ?? requestedTemplate?.id ?? briefTemplate?.id ?? kitTemplates[1]!.id,
    activeSlotId: restoredDraft?.activeSlotId ?? requestedTemplate?.slots[0]?.id ?? briefTemplate?.slots[0]?.id ?? kitTemplates[1]!.slots[0]!.id,
    selected: {} as Record<string, SelectedComponent>,
  }));
  const template = kitTemplates.find((item) => item.id === templateId) || kitTemplates[1]!;
  // Z-178: identidade do kit (nome, cor, icone). Editavel; a sugestao so preenche.
  const [identidade, setIdentidade] = useState<KitIdentityValue>({ nome: '', cor: null, icone: null });
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const templateRef = useRef(templateId);
  templateRef.current = templateId;
  // Espelho sincrono do espaco ativo e dos espacos da estrutura: o handler le o estado mais novo
  // mesmo quando o React agrupa este clique com o anterior (destaque + produto no mesmo lote).
  const activeSlotIdRef = useRef(activeSlotId);
  activeSlotIdRef.current = activeSlotId;
  // Z-160: "montar kit com esses" chega com `?itens=SKU,SKU`. Cada referência entra no
  // primeiro espaço obrigatório ainda vazio; o que a pessoa já escolheu nunca é trocado.
  const requestedItems = useMemo(
    () => (searchParams.get('itens') || '').split(',').map((sku) => sku.trim()).filter(Boolean).slice(0, 8),
    [searchParams],
  );
  const requestedItemsKey = requestedItems.join(',');
  useEffect(() => {
    const list = requestedItemsKey ? requestedItemsKey.split(',') : [];
    const controller = new AbortController();
    if (!list.length) return () => controller.abort();
    void Promise.all(list.map((sku) => fetchProduct(sku, controller.signal).catch(() => null)))
      .then((found) => {
        if (controller.signal.aborted) return;
        const products = found.filter((item): item is CatalogProduct => Boolean(item));
        if (!products.length) return;
        setKitState((current) => {
          const structure = kitTemplates.find((item) => item.id === current.templateId) || kitTemplates[1]!;
          const selected = { ...current.selected };
          const used = new Set(Object.values(selected).map((item) => item.product.id));
          const emptySlots = structure.slots.filter((slot) => !slot.optional && !selected[slot.id]);
          for (const product of products) {
            if (used.has(product.id)) continue;
            const slot = emptySlots.shift();
            if (!slot) break;
            selected[slot.id] = { product, unitsPerKit: 1 };
            used.add(product.id);
          }
          return { ...current, selected };
        });
      });
    return () => controller.abort();
  }, [requestedItemsKey]);
  const templateRefSlots = useRef(template.slots);
  templateRefSlots.current = template.slots;
  // Z-248: "Meus kits" abre o montador com `?kit=<id>`. O snapshot da conta entra nos
  // mesmos espacos da estrutura; o que nao cabe ou saiu de linha e contado numa frase,
  // nunca descartado em silencio. Roda uma vez por id.
  const requestedKitId = searchParams.get('kit');
  const [kitRestoreNotice, setKitRestoreNotice] = useState('');
  const [savedKitId, setSavedKitId] = useState<string | null>(null);
  const [savingKit, setSavingKit] = useState(false);
  const [kitSaveStatus, setKitSaveStatus] = useState('');
  const restoredKitRef = useRef<string | null>(null);
  const patchKitRef = useRef<(patch: Partial<{ templateId: string; activeSlotId: string; selected: Record<string, SelectedComponent> }>) => void>(() => undefined);
  useEffect(() => {
    if (!user || !requestedKitId || restoredKitRef.current === requestedKitId) return;
    restoredKitRef.current = requestedKitId;
    const controller = new AbortController();
    void listMyKits(true)
      .then(async (guardados) => {
        const kit: SavedKit | undefined = guardados.find((item) => item.id === requestedKitId);
        if (!kit) {
          if (!controller.signal.aborted) setKitRestoreNotice('Este kit não está mais na sua conta.');
          return;
        }
        const itens = kit.items.filter((item): item is SavedKitItem => Boolean(item?.id));
        const produtos = await Promise.all(itens.slice(0, 8).map((item) => fetchProduct(item.id, controller.signal).catch(() => null)));
        if (controller.signal.aborted) return;
        const encontrados = produtos.filter((produto): produto is CatalogProduct => Boolean(produto));
        const estrutura = kitTemplates.reduce((melhor, atual) =>
          encontrados.length >= atual.slots.length && atual.slots.length > melhor.slots.length ? atual : melhor,
          kitTemplates[0]!);
        const selected: Record<string, SelectedComponent> = {};
        const usados = new Set<string>();
        const espacos = estrutura.slots.filter((slot) => !selected[slot.id]);
        encontrados.forEach((produto, index) => {
          if (usados.has(produto.id)) return;
          const espaco = espacos[index];
          const unidades = Math.max(1, Math.min(100, Math.round(itens[index]?.u ?? 1)));
          if (!espaco) return;
          selected[espaco.id] = { product: produto, unitsPerKit: unidades };
          usados.add(produto.id);
        });
        if (Object.keys(selected).length) {
          patchKitRef.current({ templateId: estrutura.id, activeSlotId: Object.keys(selected)[0]!, selected });
        }
        setKitName(kit.nome.slice(0, 100));
        const caixa = kitBoxes.find((item) => item.name === kit.box);
        if (caixa) setKitBoxId(caixa.id);
        if (kit.mensagem) setKitMessage(kit.mensagem.slice(0, 140));
        const perdidos = encontrados.length - Object.keys(selected).length;
        setKitRestoreNotice(perdidos > 0
          ? `Abrimos “${kit.nome}” com ${Object.keys(selected).length} de ${encontrados.length} produtos: ${perdidos} saiu de linha ou não cabe na estrutura.`
          : `Abrimos “${kit.nome}” do seu kit guardado.`);
      })
      .catch(() => { if (!controller.signal.aborted) setKitRestoreNotice('Não foi possível abrir o kit guardado agora. Tente de novo.'); });
    return () => controller.abort();
    // patchKit mantem as referencias sincronas; o id e a unica dependencia que importa.
  }, [requestedKitId, user]);
  const patchKit = (patch: Partial<{ templateId: string; activeSlotId: string; selected: Record<string, SelectedComponent> }>) => {
    // A estrutura exibida e a clicada: sem isso o primeiro clique depois de escolher produtos e um no-op.
    setKitState((current) => {
      const next = { ...current, ...patch };
      selectedRef.current = next.selected;
      return next;
    });
  };
  patchKitRef.current = patchKit;
  const updateSelected = (update: (current: Record<string, SelectedComponent>) => Record<string, SelectedComponent>) => {
    setKitState((current) => {
      const next = { ...current, selected: update(current.selected) };
      selectedRef.current = next.selected;
      return next;
    });
  };
  const [kitName, setKitName] = useState(restoredDraft?.kitName ?? 'Minha composição');
  const [kitQuantity, setKitQuantity] = useState(restoredDraft?.kitQuantity ?? 100);
  // Z-174: caixa escolhida, recado de ate 140 caracteres e pedido de embalagem
  // personalizada. 'auto' = o time escolhe a menor caixa que serve.
  const [kitBoxId, setKitBoxId] = useState(restoredDraft?.kitBoxId ?? 'auto');
  const [kitMessage, setKitMessage] = useState(restoredDraft?.kitMessage ?? '');
  const [kitCustomPackaging, setKitCustomPackaging] = useState(restoredDraft?.kitCustomPackaging ?? false);
  // N-160: o início da composição é anunciado uma vez por visita à tela.
  const compositionStartedRef = useRef(false);
  // E-065: texto livre enquanto digita; o limite é aplicado ao sair do campo.
  const [kitQuantityDraft, setKitQuantityDraft] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  // E-089: a busca do kit entregava só 12 resultados sem aviso. O lote cresce
  // por clique e o total da consulta diz se ainda há mais.
  const [resultadosVisiveis, setResultadosVisiveis] = useState(12);
  const [error, setError] = useState('');
  // Z-195: a composição termina numa seleção, então também abre a revista.
  const [openingMagazine, setOpeningMagazine] = useState(false);
  const [magazineStatus, setMagazineStatus] = useState('');
  // Z-290: o QR impresso na caixa sai do mesmo kit, mas com um envelope proprio
  // (so campanha, frase e pecas) em vez do token da selecao compartilhada.
  const [presentQrLink, setPresentQrLink] = useState<{ token: string; path: string } | null>(null);
  const [openingPresentQr, setOpeningPresentQr] = useState(false);
  const [presentQrStatus, setPresentQrStatus] = useState('');
  // N-155: remover um componente tem volta, como a seleção de produtos.
  const [removido, setRemovido] = useState<{ slotId: string; product: SelectedComponent['product']; unitsPerKit: number } | null>(null);
  const slotButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const components = template.slots.flatMap((slot) => {
    const choice = selected[slot.id];
    return choice ? [{ slotId: slot.id, slotLabel: slot.label, ...choice }] : [];
  });
  const catalog = useCatalog({ search: query || undefined, pageSize: resultadosVisiveis, sort: 'curated' });
  // E-089: termo dos resultados em maos. Enquanto um termo novo esta em voo, a contagem e o botao
  // descreveriam o anterior; no "carregar mais" o termo e o mesmo e o botao focado permanece.
  const [termoCarregado, setTermoCarregado] = useState(query);
  if (!catalog.stale && !catalog.loading && termoCarregado !== query) setTermoCarregado(query);
  const buscandoOutroTermo = termoCarregado !== query;
  // N-142: o rascunho já entra no estado inicial (acima); o catálogo atual completa
  // os campos do produto e o que saiu de linha é descartado no carregamento.
  // N-142: o aviso de retomada é por sessão, não por montagem da tela. Sem isto
  // ele voltava a cada visita ao montador e a única saída era "Começar do zero",
  // que apaga justamente a composição que o aviso acabou de anunciar.
  const [draftRestoredAt, setDraftRestoredAt] = useState(hasSeenKitDraftNotice() ? undefined : restoredDraft?.updatedAt);
  useEffect(() => {
    const draft = kitDraftFromState({
      templateId, activeSlotId, selected, kitName, kitQuantity, kitBoxId, kitMessage, kitCustomPackaging,
    });
    // Apagar a composição também apaga o rascunho e o aviso de retomada.
    if (saveKitDraft(draft) && Object.keys(draft.selected).length === 0) setDraftRestoredAt(undefined);
  }, [templateId, activeSlotId, selected, kitName, kitQuantity, kitBoxId, kitMessage, kitCustomPackaging]);
  // Marca como visto exatamente quando o recado aparece: a condição é a mesma do
  // parágrafo lá embaixo, para não queimar o aviso de uma composição que nem
  // chegou a ser mostrada.
  useEffect(() => {
    if (draftRestoredAt && Object.keys(selected).length > 0) markKitDraftNoticeSeen();
  }, [draftRestoredAt, selected]);
  const minimum = minimumKitQuantity(components);
  const maximum = components.reduce((value, component) => Math.min(value, Math.floor(999_999 / Math.max(1, component.unitsPerKit))), 999_999);
  const missingSlots = missingRequiredKitSlots(template, components);
  const complete = components.length >= 2 && missingSlots.length === 0;
  const usedProducts = new Set(components.map((item) => item.product.id));
  // N-156: os rótulos numerados passam a dizer também o que já está concluído.
  const filledSlots = template.slots.filter((slot) => selected[slot.id]);
  const packaging = kitPackagingAdvice(kitQuantity, components);
  // Z-172/Z-173: cabe ou nao cabe e afirmacao sobre o catalogo real, nao sobre
  // uma caixa inventada: usa as medidas de cada produto e diz quando falta.
  const box = kitBoxEstimate(components);
  // Z-171: o modelo sugere CATEGORIA no espaco ativo, nunca um SKU.
  const suggestedCategories = template.suggests?.[activeSlotId] ?? [];
  const selectedBox = kitBoxes.find((item) => item.id === kitBoxId) ?? null;
  // O aviso fala da caixa escolhida; sem escolha, da menor que serve.
  const chosenBox = selectedBox ? kitBoxEstimate(components, [selectedBox]) : box;
  const wideBox = kitBoxes.find((item) => item.id === 'ampla')!;
  // Só recomenda a ampla quando ela é maior que a caixa apertada e sobra folga de verdade.
  const wideBoxHelps = Boolean(chosenBox.smallest) && wideBox.usableVolumeLiters > chosenBox.smallest!.usableVolumeLiters
    && chosenBox.usedLiters <= wideBox.usableVolumeLiters * 0.85;

  useEffect(() => {
    setKitQuantity((current) => Math.max(minimum, Math.min(maximum, Math.round(current) || minimum)));
  }, [maximum, minimum]);

  // N-146: o aviso nomeia o que sai antes de trocar a estrutura, em vez de descartar em silencio.
  // A decisao le os espelhos sincronos porque um clique seguido do anterior (escolher o produto e ja
  // pedir outra estrutura) chega aqui antes de o React commitar o estado novo.
  function selectTemplate(id: string) {
    const next = kitTemplates.find((item) => item.id === id);
    if (!next) return;
    if (pendingTemplate?.id === id) {
      applyPending(id);
      return;
    }
    // So o espaco ativo e a vista: os demais precisam de aviso quando a estrutura nova os remove.
    const espacoAtivo = activeSlotIdRef.current;
    if (next.slots.some((slot) => slot.id === espacoAtivo)) {
      applyPending(id);
      return;
    }
    const lostSlotIds = escolhidosParaTroca(next, Object.keys(selectedRef.current));
    if (lostSlotIds.length) setPendingTemplateState({ id, lostSlotIds });
    else applyPending(id);
  }

  // Aplica a troca ja decidida: o que a estrutura nova nao tem sai da composicao e o espaco ativo
  // passa para o primeiro obrigatorio ainda vazio.
  function applyPending(id: string) {
    const next = kitTemplates.find((item) => item.id === id);
    if (!next) { setPendingTemplateState(null); return; }
    // Z-181: qual estrutura as pessoas escolhem, na ordem em que aparece na tela.
    if (next.id !== templateRef.current) {
      trackFunnelEvent('kit_template_pick', { posicao_faixa: positionBand(kitTemplates.findIndex((item) => item.id === next.id) + 1) });
    }
    const espacosDaNova = next.slots.map((slot) => slot.id);
    updateSelected((current) => {
      const kept: Record<string, SelectedComponent> = {};
      espacosDaNova.forEach((slotId) => { if (current[slotId]) kept[slotId] = current[slotId]!; });
      return kept;
    });
    patchKit({ templateId: next.id, activeSlotId: next.slots.find((slot) => !slot.optional && !selectedRef.current[slot.id])?.id || next.slots[0]!.id });
    setError('');
    setPendingTemplateState(null);
  }

  function chooseProduct(product: CatalogProduct) {
    if (usedProducts.has(product.id) && selected[activeSlotId]?.product.id !== product.id) {
      setError('Este produto já ocupa outro espaço. Ajuste as unidades por kit ou escolha outra referência.');
      return;
    }
    // N-160: a composição de kit só aparecia no funil quando era CONCLUÍDA
    // (kit_composition_added, abaixo). Sem o início, não havia como saber
    // quantas pessoas começam a montar e desistem. `component_count` aqui é o
    // tamanho da estrutura escolhida — quantos espaços ela pede —, que é o
    // número que se compara com o de kit_composition_added no fim.
    if (!compositionStartedRef.current) {
      compositionStartedRef.current = true;
      trackFunnelEvent('kit_composition_started', { component_count: template.slots.length });
    }
    updateSelected((current) => ({ ...current, [activeSlotId]: { product, unitsPerKit: current[activeSlotId]?.unitsPerKit || 1 } }));
    const currentIndex = templateRefSlots.current.findIndex((slot) => slot.id === activeSlotIdRef.current);
    const isEmpty = (slot: typeof template.slots[number]) => slot.id !== activeSlotIdRef.current && !selectedRef.current[slot.id];
    const nextEmpty = templateRefSlots.current.find((slot) => !slot.optional && isEmpty(slot))
      || templateRefSlots.current.slice(currentIndex + 1).find(isEmpty) || templateRefSlots.current.find(isEmpty);
    // O espaco avancado entra no mesmo lote do produto: o proximo clique ja le o espaco certo.
    patchKit({ activeSlotId: nextEmpty ? nextEmpty.id : activeSlotIdRef.current });
    if (nextEmpty) window.requestAnimationFrame(() => slotButtonRefs.current[nextEmpty.id]?.focus());
    setError('');
  }

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    setQuery(searchInput.trim().slice(0, 80));
    setResultadosVisiveis(12);
  }

  // Z-195: a revista da composição usa o mesmo link persistente do Compartilhar,
  // no modelo já escolhido na prévia, sem gravar nada na seleção de quem olha.
  async function openCompositionMagazine() {
    if (openingMagazine) return;
    const items = buildKitQuoteItems({
      id: randomUuid(),
      name: kitName.trim() || 'Composição do kit',
      quantity: kitQuantity,
      components,
      boxName: selectedBox?.name,
      message: kitMessage,
      customPackaging: kitCustomPackaging,
    });
    if (!items.length) {
      setMagazineStatus('Confira a composição e a quantidade: a revista precisa do kit completo.');
      return;
    }
    if (items.length > MAX_SHARED_SELECTION_ITEMS) {
      setMagazineStatus(`A revista aceita até ${MAX_SHARED_SELECTION_ITEMS} itens.`);
      return;
    }
    try {
      setOpeningMagazine(true);
      setMagazineStatus('Preparando a revista.');
      const persistent = await createPersistentSharedSelection(items);
      void navigate(`/revista/${persistent.token}?modelo=${encodeURIComponent(readMagazineModel())}`);
    } catch {
      setMagazineStatus('Não foi possível abrir a revista agora. Tente de novo.');
    } finally {
      setOpeningMagazine(false);
    }
  }

  // Z-290: o QrCode do presente leva so o que a caixa precisa contar.
  async function openPresentQr() {
    if (openingPresentQr) return;
    const kitItems = components.map((component) => ({
      n: component.product.name,
      ...(component.product.imageUrl ? { i: component.product.imageUrl } : {}),
      ...(component.unitsPerKit > 1 ? { q: component.unitsPerKit } : {}),
    }));
    if (!kitItems.length) {
      setPresentQrStatus('Escolha os produtos do kit para gerar o QR.');
      return;
    }
    try {
      setOpeningPresentQr(true);
      setPresentQrStatus('Gerando o QR para imprimir.');
      const link = await createPresentLink({
        campaign: kitName.trim() || 'Composição do kit',
        items: kitItems,
      });
      setPresentQrLink(link);
      setPresentQrStatus('');
    } catch {
      setPresentQrStatus('Não foi possível gerar o QR agora. Tente de novo.');
    } finally {
      setOpeningPresentQr(false);
    }
  }

  async function copyPresentLink() {
    if (!presentQrLink) return;
    const url = `${window.location.origin}${presentQrLink.path}`;
    try {
      await navigator.clipboard.writeText(url);
      setPresentQrStatus('Link copiado.');
    } catch {
      // Navegador sem permissao de area de transferencia: o link fica visivel na tela.
      setPresentQrStatus(url);
    }
  }

  // Z-248: guardar a composição na conta. A RPC recebe o snapshot ja multiplicado
  // (quantidade de kits x unidades por kit) com `u` para reabrir o montador igual.
  async function saveKitToAccount() {
    if (savingKit) return;
    if (!complete || kitQuantity < minimum) {
      setKitSaveStatus('Escolha um produto para cada espaço obrigatório antes de guardar.');
      return;
    }
    const nomeErro = kitNameError(kitName);
    if (nomeErro) { setKitSaveStatus(nomeErro); return; }
    const items: SavedKitItem[] = components.map((component) => ({
      id: component.product.id,
      q: kitQuantity * component.unitsPerKit,
      u: component.unitsPerKit,
    }));
    try {
      setSavingKit(true);
      setKitSaveStatus('Guardando o kit.');
      const kit = await saveMyKit({
        nome: kitName,
        items,
        box: selectedBox?.name ?? null,
        mensagem: kitMessage,
      });
      trackFunnelEvent('kit_save', { item_count: kit.itemCount });
      setSavedKitId(kit.id);
      setKitSaveStatus('Kit guardado na sua conta.');
      // Reabre pelos mesmos parametros que "Meus kits" usa: recarregar a pagina
      // continua recuperando o kit guardado, nao o rascunho da sessao.
      void navigate(`/montar-kit?kit=${encodeURIComponent(kit.id)}`, { replace: true });
    } catch (failure) {
      setKitSaveStatus(failure instanceof Error && failure.message
        ? failure.message
        : 'Não foi possível guardar o kit agora. Tente de novo.');
    } finally {
      setSavingKit(false);
    }
  }

  function addKitToBriefing() {

    if (!complete) { setError('Escolha um produto para cada espaço obrigatório da composição.'); return; }
    if (!kitName.trim()) { setError('Dê um nome para reconhecer esta composição.'); return; }
    if (kitQuantity < minimum) { setError(`A composição precisa de pelo menos ${minimum.toLocaleString('pt-BR')} kits para respeitar os mínimos dos componentes.`); return; }
    const items = buildKitQuoteItems({
      id: randomUuid(), name: kitName, quantity: kitQuantity, components,
      boxName: selectedBox?.name, message: kitMessage, customPackaging: kitCustomPackaging,
    });
    // N-157: o erro de saída diz o que fazer; cada causa tem a sua frase e o produto.
    if (!items.length) {
      const repetido = componentesRepetidos(components);
      setError(repetido
        ? `O produto ${repetido} está em mais de um espaço da composição. Cada produto pode ocupar um espaço só.`
        : 'Confira as quantidades: cada unidade por kit vai de 1 a 100 e a quantidade de kits não pode passar de 999.999.');
      return;
    }
    if (!mergeKitIntoSelection(cart.items, items)) {
      const conflito = componentesEmConflito(cart.items, items);
      const limite = cart.items.length + items.length > MAX_QUOTE_ITEMS;
      setError(conflito
        ? `A sua seleção já tem ${conflito} fora do kit. Um produto não pode estar no kit e avulso na mesma seleção: remova-o da seleção e tente de novo.`
        : limite
          ? `A seleção aceita até ${MAX_QUOTE_ITEMS} itens e este kit levaria para ${cart.items.length + items.length}. Reduza o número de componentes ou envie o que já está selecionado em outro orçamento.`
          : 'Não foi possível juntar este kit à seleção agora. Tente de novo em instantes.');
      return;
    }
    const merged = mergeKitIntoSelection(cart.items, items)!;
    cart.replaceItems(merged);
    cart.setSelectionTitle(kitName);
    trackFunnelEvent('kit_composition_added', { component_count: items.length, kit_quantity: kitQuantity });
    // N-007: a seleção informa que nasceu no montar kit, para o orçamento
    // oferecer o retorno à composição em vez do catálogo.
    void navigate('/orcamento', { state: { quoteOrigin: { path: '/montar-kit', label: 'Voltar ao kit' } } });
  }


  // Z-179: aplica a sugestao que passou pelo filtro do servidor. Troca a estrutura
  // pela mesma regra do clique (avisa o que se perde); a caixa e as categorias
  // viram o foco do catalogo, nunca uma escolha de SKU.
  function aplicarSugestao(result: KitPromptResult) {
    if (result.templateId && result.templateId !== templateId) selectTemplate(result.templateId);
    if (result.categorias.length) setQuery(result.categorias[0]!);
    if (result.caixa) setKitBoxId(result.caixa);
  }

  return (
    <>
      <Seo title={publicPageMeta.montarKit.title} description={publicPageMeta.montarKit.description} path="/montar-kit" />
      <div className="container"><InternalBreadcrumbs steps={[{ label: "Catálogo", to: "/catalogo" }, { label: "Montar kit" }]} /></div>
      <header className="kit-builder-hero"><div className="container">{/* N-023 */}<BackLink to="/catalogo?origem=home" label="Voltar ao catálogo" /><span className="section-kicker">{navLabelFor('/montar-kit')} · mix &amp; match</span><h1>Monte um kit que<br /><em>faça sentido.</em></h1>
        {primeiroNome ? <p className="kit-builder-hero__saudacao" role="status">Sua vez, {primeiroNome}: a gente monta junto.</p> : null}<p>Escolha a estrutura, substitua cada componente e veja a conta completa antes de pedir uma proposta. Sem preço ou estoque fictício.</p></div></header>
      <div className="container kit-builder">
        <section className="kit-builder__config" aria-labelledby="kit-config-title">
          <div className="section-heading"><span className="section-kicker"><Check aria-hidden="true" size={13} /> 01 · Estrutura <small className="kit-step-state">{template.name}</small></span><h2 id="kit-config-title">Comece pelo tamanho da experiência.</h2></div>
          <KitPrompt onSuggest={aplicarSugestao} />
          <KitIdentity value={identidade} onChange={setIdentidade} nomeComposicao={kitName} />
          <div className="kit-template-grid">
            {pendingTemplate && (() => {
              const next = kitTemplates.find((item) => item.id === pendingTemplate.id);
              if (!next) return null;
              const lost = pendingTemplate.lostSlotIds;
              return (
                <div className="kit-template-warning" role="alert">
                  <p>
                    Trocar para <strong>{next.name}</strong> remove {lost.length === 1 ? 'este componente' : `estes ${lost.length} componentes`}:{' '}
                    {lost.map((slotId) => selected[slotId]?.product.name).filter(Boolean).join(', ')}.
                  </p>
                  <div className="kit-template-warning__actions">
                    <button type="button" className="button button--dark" onClick={() => pendingTemplate && applyPending(pendingTemplate.id)}>Trocar e remover</button>
                    <button type="button" onClick={() => setPendingTemplateState(null)}>Manter a estrutura atual</button>
                  </div>
                </div>
              );
            })()}
            {kitTemplates.map((item) => {
              // Destaque para a estrutura pedida enquanto o aviso espera a decisao: a tela nao pode
              // parecer travada depois do clique (N-146).
              const destacada = item.id === template.id;
              return <button key={item.id} type="button" className={destacada ? 'is-active' : ''} onClick={() => selectTemplate(item.id)} aria-pressed={destacada}><span>{item.slots.some((slot) => slot.optional) ? `${item.slots.filter((slot) => !slot.optional).length} a ${item.slots.length}` : item.slots.length} itens</span><strong>{item.name}</strong><small>{item.description}</small>{item.occasion ? <em>{item.occasion}</em> : null}{item.id === template.id && <Check aria-hidden="true" />}</button>;
            })}
          </div>
          <div className="kit-builder__identity"><label>Nome da composição<input value={kitName} maxLength={100} onChange={(event) => { setKitName(event.target.value); setError(''); }} /></label><label>Quantidade de kits<input type="number" step="1" min={minimum} max={maximum} value={kitQuantityDraft ?? kitQuantity} onChange={(event) => setKitQuantityDraft(event.target.value.replace(/\D/g, ''))} onBlur={() => { if (kitQuantityDraft === null) return; setKitQuantity(Math.max(minimum, Math.min(maximum, Math.round(Number(kitQuantityDraft)) || minimum))); setKitQuantityDraft(null); }} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }} /></label></div>
          <div className="kit-slots">
            {template.slots.map((slot, index) => {
              const choice = selected[slot.id];
              return <article key={slot.id} className={`${activeSlotId === slot.id ? 'is-active' : ''} ${choice ? 'is-filled' : ''}`}>
                <button ref={(element) => { slotButtonRefs.current[slot.id] = element; }} type="button" className="kit-slot__main" onClick={() => patchKit({ activeSlotId: slot.id })} aria-pressed={activeSlotId === slot.id}>
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  {choice ? <img src={choice.product.imageUrl} alt="" width="90" height="90" onError={replaceBrokenProductImage} referrerPolicy="no-referrer" /> : <PackagePlus aria-hidden="true" />}
                  <div><small>{slot.label}{slot.optional ? ' · opcional' : ''}</small><strong>{choice?.product.name || (slot.optional ? 'Adicionar se fizer sentido' : 'Escolher produto')}</strong>{choice && <em>Cód. {choice.product.sku} · mín. {choice.product.minQuantity.toLocaleString('pt-BR')}</em>}</div>
                </button>
                {choice && <div className="kit-slot__controls"><label><span>Un. por kit</span><input aria-label={`Unidades por kit de ${choice.product.name}`} type="number" step="1" min="1" max="100" value={choice.unitsPerKit} onChange={(event) => updateSelected((current) => ({ ...current, [slot.id]: { ...choice, unitsPerKit: Math.max(1, Math.min(100, Math.round(Number(event.target.value)) || 1)) } }))} /></label><button type="button" onClick={() => { updateSelected((current) => { const next = { ...current }; delete next[slot.id]; return next; }); patchKit({ activeSlotId: slot.id }); setRemovido({ slotId: slot.id, product: choice.product, unitsPerKit: choice.unitsPerKit }); setError(''); }} aria-label={`Remover ${choice.product.name}`}><Trash2 /></button></div>}
              </article>;
            })}
          </div>
          <div className="kit-builder__packaging">
            <div className="section-heading"><span className="section-kicker">03 · Caixa e recado</span><h2>Como a caixa chega.</h2></div>
            <label className="kit-builder__box"><span>Caixa</span><select value={kitBoxId} onChange={(event) => {
              setKitBoxId(event.target.value);
              trackFunnelEvent('kit_box_pick', { quantity: components.length });
            }}>
              <option value="auto">{box.smallest ? `Deixar o time escolher (sugerimos ${box.smallest.id === 'envelope' ? 'o' : 'a'} ${box.smallest.name.toLowerCase()})` : 'Deixar o time escolher'}</option>
              {kitBoxes.map((item) => <option key={item.id} value={item.id}>{`${item.name} — ${item.usableVolumeLiters.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} L úteis`}</option>)}
            </select></label>
            <label className="kit-builder__message"><span>Mensagem na caixa <small>{kitMessage.length}/140</small></span>
              <textarea value={kitMessage} maxLength={140} rows={3} placeholder="Um recado curto para quem recebe. Ex.: Bem-vindo ao time!" onChange={(event) => { setKitMessage(event.target.value); setError(''); }} />
            </label>
            <label className="kit-builder__custom"><input type="checkbox" checked={kitCustomPackaging} onChange={(event) => setKitCustomPackaging(event.target.checked)} /><span>Quero embalagem personalizada <small>O time confirma o que dá para fazer e o custo na proposta.</small></span></label>
          </div>
        </section>

        <section className="kit-builder__catalog" aria-labelledby="kit-catalog-title">
          <div className="section-heading"><span className="section-kicker">{filledSlots.length === template.slots.length ? <Check aria-hidden="true" size={13} /> : null} 02 · Produtos reais <small className="kit-step-state">{filledSlots.length} de {template.slots.length} espaços preenchidos</small></span><h2 id="kit-catalog-title">Escolha para “{template.slots.find((slot) => slot.id === activeSlotId)?.label}”.</h2></div>
          {suggestedCategories.length > 0 && (
            <p className="kit-builder__suggestion">Para este espaço, este modelo costuma pedir {suggestedCategories.map((category) => CATEGORY_LABELS[category] ?? category).join(', ')}. A busca mostra o catálogo inteiro — o espaço aceita qualquer referência.</p>
          )}
          <form className="kit-builder-search" role="search" onSubmit={submitSearch}><Search aria-hidden="true" /><input aria-label="Buscar produtos para o kit" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Busque caderno, garrafa, tech…" maxLength={80} /><button type="submit">Buscar</button></form>
          {catalog.loading && <div className="kit-builder-state" role="status">Buscando referências…</div>}
          {catalog.error && <div className="kit-builder-state" role="alert">{catalog.error}</div>}
          {!catalog.loading && !catalog.error && <div className="kit-product-grid">{catalog.data.products.map((product) => <button key={product.id} type="button" disabled={usedProducts.has(product.id) && selected[activeSlotId]?.product.id !== product.id} onClick={() => chooseProduct(product)} aria-pressed={selected[activeSlotId]?.product.id === product.id}><img src={product.imageUrl} alt="" width="150" height="150" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={replaceBrokenProductImage} /><span>Cód. {product.sku}</span><strong>{product.name}</strong><small>Mín. {product.minQuantity.toLocaleString('pt-BR')} un.</small><em><Plus /> Usar neste espaço</em><span className="sr-only">em {template.slots.find((slot) => slot.id === activeSlotId)?.label}</span></button>)}</div>}
          {!catalog.loading && !catalog.error && !catalog.data.products.length && <div className="kit-builder-state"><strong>Nenhuma referência encontrada.</strong><span>Tente outro termo ou abra o catálogo completo.</span><Link to="/catalogo">Explorar catálogo</Link></div>}
          {!catalog.error && catalog.data.products.length > 0 && (
            <div className="kit-builder-more">
              <p role="status">{buscandoOutroTermo ? '' : `Mostrando ${catalog.data.products.length} de ${catalog.data.total} ${catalog.data.total === 1 ? 'referência' : 'referências'}`}</p>
              {!buscandoOutroTermo && catalog.data.products.length < catalog.data.total && catalog.data.pageSize < KIT_SEARCH_MAX_PAGE_SIZE && (
                <button type="button" className="button button--outline" onClick={() => setResultadosVisiveis((current) => Math.min(KIT_SEARCH_MAX_PAGE_SIZE, current + 12))}>
                  Carregar mais <ArrowRight aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </section>

        <aside className="kit-builder-summary" aria-label="Resumo da composição">
          {removido && (
            <p className="kit-builder-summary__undo" role="status">
              {removido.product.name} saiu da composição.{' '}
              <button type="button" className="text-button" onClick={() => {
                const alvo = removido;
                updateSelected((current) => ({ ...current, [alvo.slotId]: { product: alvo.product, unitsPerKit: alvo.unitsPerKit } }));
                setRemovido(null);
                setError('');
              }}>Desfazer</button>
            </p>
          )}
          {draftRestoredAt && Object.keys(selected).length > 0 && (
            <p className="kit-builder-summary__draft" role="status">
              Retomamos a composição que você deixou em {new Date(draftRestoredAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}.{' '}
              <button type="button" className="text-button" onClick={() => patchKit({ selected: {} })}>Começar do zero</button>{' '}
              <button type="button" className="text-button" onClick={() => { markKitDraftNoticeSeen(); setDraftRestoredAt(undefined); }}>Descartar aviso</button>
            </p>
          )}
          <div><Sparkles aria-hidden="true" /><span><strong>{complete ? 'Composição pronta para revisar' : `${contar(missingSlots.length, 'espaço obrigatório', 'espaços obrigatórios')} para completar`}</strong><small>{contar(components.length, 'componente', 'componentes')} · mínimo calculado: {contar(minimum, 'kit', 'kits')}</small></span></div>
          <dl><div><dt>Kits</dt><dd>{kitQuantity.toLocaleString('pt-BR')}</dd></div><div><dt>Unidades totais</dt><dd>{kitTotalUnits(kitQuantity, components).toLocaleString('pt-BR')}</dd></div></dl>
          {kitQuantity < minimum && <p>Aumente para pelo menos {minimum.toLocaleString('pt-BR')} kits para respeitar todos os mínimos.</p>}
          {components.length > 0 && (
            <div className="kit-packaging-note">
              <strong>Como isso chega na mão</strong>
              <p>Cada kit é uma embalagem: {packaging.individualPackages.toLocaleString('pt-BR')} embalagens para {packaging.piecesNeeded.toLocaleString('pt-BR')} peças no total, não uma caixa por item.</p>
              {packaging.packagedComponents.length > 0 && <p>Com embalagem própria: {packaging.packagedComponents.join(', ')}.</p>}
              {packaging.unpackagedComponents.length > 0 && <p>Embalagem a confirmar com nosso time: {packaging.unpackagedComponents.join(', ')}.</p>}
              {chosenBox.fit === 'cabe' && chosenBox.smallest && <p role="status"><strong>Cabe {chosenBox.smallest.id === 'envelope' ? 'no' : 'na'} {chosenBox.smallest.name.toLowerCase()}.</strong> Os itens ocupam {chosenBox.usedLiters.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} L e sobram {chosenBox.spareLiters?.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} L.</p>}
              {chosenBox.fit === 'apertado' && chosenBox.smallest && <p role="status"><strong>Fica apertado {chosenBox.smallest.id === 'envelope' ? 'no' : 'na'} {chosenBox.smallest.name.toLowerCase()}.</strong> Os itens ocupam {chosenBox.usedLiters.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} L de {chosenBox.smallest.usableVolumeLiters.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} L.{wideBoxHelps ? ' Nossa caixa ampla acomoda com folga.' : ''}</p>}
              {chosenBox.fit === 'nao-cabe' && selectedBox && box.smallest && <p role="status"><strong>Não cabe {selectedBox.id === 'envelope' ? 'no' : 'na'} {selectedBox.name.toLowerCase()}.</strong> Os itens ocupam {chosenBox.usedLiters.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} L; a menor caixa que serve é a {box.smallest.name.toLowerCase()}.</p>}
              {chosenBox.fit === 'nao-cabe' && !box.smallest && <p role="status"><strong>Nenhuma caixa padrão comporta esta composição.</strong> Nosso time monta a embalagem sob medida — ou divida em dois kits menores, com uma caixa para cada.</p>}
              {chosenBox.fit === 'sem-medida' && <p role="status"><strong>Ainda não dá para dizer se cabe.</strong> Nenhum componente tem medida publicada no catálogo; nosso time monta a embalagem com você.</p>}
              {box.fit !== 'sem-medida' && box.unmeasured.length > 0 && <p>Sem medida no catálogo (fora do volume): {box.unmeasured.join(', ')}.</p>}
              <p>Os kits começam em {minimum.toLocaleString('pt-BR')} para respeitar o mínimo de cada componente.</p>
            </div>
          )}
          {error && <p className="kit-builder-summary__error" role="alert">{error}</p>}
          {kitRestoreNotice ? <p className="kit-builder-summary__error" role="status">{kitRestoreNotice}</p> : null}
          <button className="button button--green button--large" type="button" onClick={addKitToBriefing} disabled={!complete || kitQuantity < minimum}><ShoppingBag /> Levar para o briefing <ArrowRight /></button>
          {user ? (
            <button
              className="button button--outline"
              type="button"
              onClick={() => void saveKitToAccount()}
              disabled={savingKit || !complete || kitQuantity < minimum}
            >
              <Save size={16} aria-hidden="true" /> {savingKit ? 'Guardando…' : savedKitId ? 'Guardar de novo na conta' : 'Guardar na conta'}
            </button>
          ) : (
            <Link className="button button--outline" to="/minha-conta">Entrar para guardar este kit</Link>
          )}
          {savedKitId ? <Link className="text-button" to="/minha-conta">Ver meus kits na conta</Link> : null}
          {kitSaveStatus ? <p role="status">{kitSaveStatus}</p> : null}
          {persistentSharedSelectionsEnabled && components.length > 1 && (
            <div className="kit-builder-summary__actions">
            <button className="button button--outline" type="button" onClick={() => void openCompositionMagazine()} disabled={openingMagazine || !complete || kitQuantity < minimum}>
              <BookOpen size={16} aria-hidden="true" /> {openingMagazine ? 'Preparando a revista…' : 'Ver a composição como revista'}
            </button>
            <button className="button button--outline" type="button" onClick={() => void openPresentQr()} disabled={openingPresentQr}>
              <QrCode size={16} aria-hidden="true" /> {openingPresentQr ? 'Gerando o QR…' : 'Gerar QR do presente'}
            </button>
            </div>
          )}
          {presentQrLink && (
            <div className="kit-present-qr">
              <PresentQr
                url={`${window.location.origin}${presentQrLink.path}`}
                caption={'Imprima e cole na caixa: quem receber abre o QR e vê este kit.'}
              />
              <a className="text-button" href={presentQrLink.path}>Abrir a página do presente</a>
              <button type="button" className="text-button" onClick={() => void copyPresentLink()}>Copiar o link</button>
            </div>
          )}
          <span className="sr-only" role="status" aria-live="polite">{magazineStatus}{presentQrStatus ? ` ${presentQrStatus}` : ''}</span>
        </aside>
      </div>
    </>
  );
}
