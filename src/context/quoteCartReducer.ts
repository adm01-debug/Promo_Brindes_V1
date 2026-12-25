import { STORAGE_KEYS } from '../lib/storageKeys';
import { clampQuoteQuantity, MAX_QUOTE_ITEMS, normalizeQuoteItems, normalizeQuoteReason } from '../lib/quoteItems';
import { normalizeCampaignBrief } from '../lib/campaignBrief';
import type { CampaignBrief, QuoteItem } from '../types';

const STORAGE_KEY = STORAGE_KEYS.quoteSelection.name;

/** Z-207: a ideia da campanha em uma frase cabe no mesmo limite da capa (140). */
export const SELECTION_IDEA_LIMIT = 140;

export interface CartState {
  items: QuoteItem[];
  campaign?: CampaignBrief;
  /** Z-207: nome da campanha na selecao (vem do "Como voce chama esta acao?"). */
  selectionTitle?: string;
  /** Z-207: a ideia da campanha em uma frase, que viaja na capa do link (?c=). */
  selectionIdea?: string;
}

export type CartAction =
  | { type: 'add'; item: QuoteItem }
  | { type: 'remove'; key: string }
  | { type: 'quantity'; key: string; quantity: number }
  | { type: 'kit-quantity'; kitGroupId: string; quantity: number }
  | { type: 'clear' }
  | { type: 'reset' }
  | { type: 'replace'; items: QuoteItem[] }
  | { type: 'replace-selection'; items: QuoteItem[] }
  | { type: 'restore-saved-selection'; items: QuoteItem[]; campaign?: CampaignBrief; title?: string }
  | { type: 'restore-selection'; state: CartState }
  | { type: 'restore'; item: QuoteItem; index: number }
  | { type: 'campaign'; campaign?: CampaignBrief }
  | { type: 'selection-title'; title?: string }
  | { type: 'selection-idea'; idea?: string }
  | { type: 'decision-group'; key: string; group: 'primary' | 'alternative' }
  /** Z-073: motivo opcional do item, guardado só na seleção local. */
  | { type: 'reason'; key: string; motivo?: string }
  /** Z-193: ordem dos itens na selecao e na revista (G14). */
  | { type: 'move'; key: string; delta: 1 | -1 };

const initialState: CartState = { items: [] };

export function loadInitialQuoteCartState(): CartState {
  if (typeof window === 'undefined') return initialState;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]') as unknown;
    if (Array.isArray(parsed)) return { items: normalizeQuoteItems(parsed) };
    if (parsed && typeof parsed === 'object') {
      const stored = parsed as { items?: unknown; campaign?: unknown; selectionTitle?: unknown; selectionIdea?: unknown };
      return {
        items: normalizeQuoteItems(stored.items),
        campaign: normalizeCampaignBrief(stored.campaign),
        selectionTitle: typeof stored.selectionTitle === 'string' ? stored.selectionTitle.trim().slice(0, 100) || undefined : undefined,
        selectionIdea: typeof stored.selectionIdea === 'string' ? stored.selectionIdea.trim().slice(0, SELECTION_IDEA_LIMIT) || undefined : undefined,
      };
    }
    return initialState;
  } catch {
    return initialState;
  }
}

export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'add': {
      const normalizedItem = normalizeQuoteItems([action.item])[0];
      if (!normalizedItem) return state;
      const existing = state.items.find((item) => item.key === normalizedItem.key);
      if (!existing) return state.items.length >= MAX_QUOTE_ITEMS ? state : { ...state, items: [...state.items, normalizedItem] };
      return {
        ...state,
        items: state.items.map((item) => item.key === normalizedItem.key ? { ...item, quantity: Math.max(item.quantity, normalizedItem.quantity) } : item),
      };
    }
    case 'remove': {
      const removed = state.items.find((item) => item.key === action.key);
      const remaining = state.items.filter((item) => item.key !== action.key);
      if (!removed?.kitGroupId || remaining.filter((item) => item.kitGroupId === removed.kitGroupId).length !== 1) {
        return { ...state, items: remaining };
      }
      return { ...state, items: remaining.map((item) => {
        if (item.kitGroupId !== removed.kitGroupId) return item;
        const { kitGroupId: _group, kitName: _name, kitQuantity: _quantity, unitsPerKit: _units, kitBoxName: _boxName, kitMessage: _message, kitCustomPackaging: _custom, ...standalone } = item;
        return standalone;
      }) };
    }
    case 'quantity': {
      const target = state.items.find((item) => item.key === action.key);
      if (target?.kitGroupId && target.unitsPerKit) {
        return cartReducer(state, { type: 'kit-quantity', kitGroupId: target.kitGroupId, quantity: action.quantity / target.unitsPerKit });
      }
      return { ...state, items: state.items.map((item) => item.key === action.key ? { ...item, quantity: clampQuoteQuantity(action.quantity, item.minQuantity) } : item) };
    }
    case 'kit-quantity': {
      const components = state.items.filter((item) => item.kitGroupId === action.kitGroupId && item.unitsPerKit);
      if (!components.length) return state;
      const minimum = components.reduce((value, item) => Math.max(value, Math.ceil(item.minQuantity / (item.unitsPerKit || 1))), 1);
      const maximum = components.reduce((value, item) => Math.min(value, Math.floor(999_999 / (item.unitsPerKit || 1))), 999_999);
      const kitQuantity = Math.max(minimum, Math.min(maximum, Math.round(action.quantity) || minimum));
      return { ...state, items: state.items.map((item) => item.kitGroupId === action.kitGroupId && item.unitsPerKit
        ? { ...item, kitQuantity, quantity: kitQuantity * item.unitsPerKit }
        : item) };
    }
    case 'clear': return { ...state, items: [] };
    case 'reset': return initialState;
    case 'replace': return { ...state, items: normalizeQuoteItems(action.items) };
    case 'replace-selection': return { items: normalizeQuoteItems(action.items) };
    case 'restore-saved-selection': return {
      items: normalizeQuoteItems(action.items),
      campaign: normalizeCampaignBrief(action.campaign),
      selectionTitle: action.title?.trim().slice(0, 100) || undefined,
    };
    case 'restore-selection': return {
      items: normalizeQuoteItems(action.state.items),
      campaign: normalizeCampaignBrief(action.state.campaign),
      selectionTitle: action.state.selectionTitle?.trim().slice(0, 100) || undefined,
      selectionIdea: action.state.selectionIdea?.trim().slice(0, SELECTION_IDEA_LIMIT) || undefined,
    };
    case 'restore': {
      const restored = normalizeQuoteItems([action.item])[0];
      if (!restored || state.items.some((item) => item.key === restored.key)) return state;
      const index = Math.max(0, Math.min(action.index, state.items.length));
      return { ...state, items: [...state.items.slice(0, index), restored, ...state.items.slice(index)].slice(0, MAX_QUOTE_ITEMS) };
    }
    case 'campaign':
      if (JSON.stringify(state.campaign) === JSON.stringify(action.campaign)) return state;
      return { ...state, campaign: action.campaign };
    case 'selection-title': {
      // E-064: guarda o texto como digitado (com espaços) para o campo controlado
      // não engolir o espaço entre palavras; a normalização acontece ao restaurar
      // e ao usar o nome (pedido e briefing).
      const raw = action.title?.slice(0, 100);
      const title = raw?.trim() ? raw : undefined;
      return state.selectionTitle === title ? state : { ...state, selectionTitle: title };
    }
    case 'selection-idea': {
      // Mesmo contrato do nome: guarda como digitado e normaliza ao usar.
      const raw = action.idea?.slice(0, SELECTION_IDEA_LIMIT);
      const idea = raw?.trim() ? raw : undefined;
      return state.selectionIdea === idea ? state : { ...state, selectionIdea: idea };
    }
    case 'reason': {
      const motivo = normalizeQuoteReason(action.motivo);
      let changed = false;
      const items = state.items.map((item) => {
        if (item.key !== action.key || item.motivo === motivo) return item;
        changed = true;
        if (!motivo) {
          const { motivo: _motivo, ...rest } = item;
          return rest;
        }
        return { ...item, motivo };
      });
      return changed ? { ...state, items } : state;
    }
    case 'move': {
      // Os componentes de um mesmo kit andam juntos: a revista nunca separa o kit.
      type Bloco = { chave: string; itens: QuoteItem[] };
      const blocos = state.items.reduce<Bloco[]>((lista, item) => {
        const chave = item.kitGroupId ? `kit:${item.kitGroupId}` : `item:${item.key}`;
        const atual = lista[lista.length - 1];
        if (atual && atual.chave === chave) atual.itens.push(item);
        else lista.push({ chave, itens: [item] });
        return lista;
      }, []);
      const posicao = blocos.findIndex((bloco) => bloco.itens.some((item) => item.key === action.key));
      if (posicao < 0) return state;
      const destino = posicao + action.delta;
      if (destino < 0 || destino >= blocos.length) return state;
      const reordenados = blocos.map((bloco, indice) => {
        if (indice === posicao) return blocos[destino] ?? bloco;
        if (indice === destino) return blocos[posicao] ?? bloco;
        return bloco;
      });
      return { ...state, items: reordenados.flatMap((bloco) => bloco.itens) };
    }
    case 'decision-group':
      return {
        ...state,
        items: state.items.map((item) => {
          if (item.key !== action.key) return item;
          if (action.group === 'alternative') return { ...item, decisionGroup: 'alternative' };
          const { decisionGroup: _decisionGroup, ...primaryItem } = item;
          return primaryItem;
        }),
      };
    default: return state;
  }
}
