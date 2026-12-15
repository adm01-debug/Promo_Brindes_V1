import { useCallback, useEffect, useRef, useState } from 'react';
import { STORAGE_KEYS } from '../../lib/storageKeys';

/**
 * Z-051/Z03: quantos vizinhos ficam montados de cada lado do item atual. Cinco
 * itens no DOM (atual + dois de cada lado) mantêm o custo constante e o
 * `scroll-snap` estável.
 */
export const FEED_OVERSCAN = 2;

export interface FeedWindow {
  start: number;
  end: number;
}

export interface FeedPosition {
  /** Ref de callback: a medida só existe quando o contêiner entra no DOM. */
  containerRef: (element: HTMLDivElement | null) => void;
  /** Altura de um item, medida no contêiner: é também o fallback de `dvh` (B30). */
  itemHeight: number;
  activeIndex: number;
  window: FeedWindow;
  goTo: (index: number) => void;
}

function readSavedPosition(): number {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEYS.feedPosition.name);
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  } catch {
    return 0;
  }
}

function savePosition(index: number) {
  try {
    window.sessionStorage.setItem(STORAGE_KEYS.feedPosition.name, String(index));
  } catch {
    // Sem armazenamento (modo privado de alguns navegadores) o feed só não lembra a posição.
  }
}

function prefersReducedMotion() {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Z-051: posição, janela virtual e altura do item num lugar só. A altura vem do
 * contêiner medido — não de `100dvh` — porque Chrome < 108 e iOS < 15.4 não
 * conhecem `dvh` e a correção por JS é o que evita o item cortado (B30).
 */
export function useFeedPosition(count: number): FeedPosition {
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const [itemHeight, setItemHeight] = useState(0);
  const [activeIndex, setActiveIndex] = useState(() => (typeof window === 'undefined' ? 0 : readSavedPosition()));
  const restoredRef = useRef(false);
  // Navegação programática em rolagem suave: os quadros intermediários não podem
  // regravar a posição, senão a seta seguinte parte do item errado.
  const pendingRef = useRef<{ index: number; expiresAt: number } | null>(null);

  // O feed abre com esqueleto e só depois monta o contêiner; sem a ref de
  // callback a medida ficaria presa no primeiro commit (altura zero).
  const containerRef = useCallback((element: HTMLDivElement | null) => setNode(element), []);

  useEffect(() => {
    if (!node) return;
    const measure = () => setItemHeight(node.clientHeight);
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);

  // A posição salva só pode ser aplicada depois de a altura existir: rolar
  // antes da medida levaria o visitante para o item errado.
  useEffect(() => {
    if (!node || itemHeight <= 0 || restoredRef.current) return;
    restoredRef.current = true;
    const saved = readSavedPosition();
    if (saved <= 0) return;
    const target = Math.min(count - 1, saved);
    node.scrollTop = target * itemHeight;
    setActiveIndex(target);
  }, [count, itemHeight, node]);

  useEffect(() => {
    if (!node || itemHeight <= 0) return;
    const onScroll = () => {
      const pending = pendingRef.current;
      if (pending) {
        const reached = Math.abs(node.scrollTop - pending.index * itemHeight) <= 1;
        if (!reached && Date.now() < pending.expiresAt) return;
        pendingRef.current = null;
      }
      const index = Math.min(count - 1, Math.max(0, Math.round(node.scrollTop / itemHeight)));
      setActiveIndex(index);
      savePosition(index);
    };
    node.addEventListener('scroll', onScroll, { passive: true });
    return () => node.removeEventListener('scroll', onScroll);
  }, [count, itemHeight, node]);

  const goTo = useCallback((index: number) => {
    if (!node || itemHeight <= 0) return;
    const target = Math.min(count - 1, Math.max(0, index));
    const top = target * itemHeight;
    // `scrollTo` com opções não existe em navegador antigo nem no jsdom; o
    // caminho direto por `scrollTop` mantém a navegação por teclado funcionando.
    if (typeof node.scrollTo === 'function') {
      const smooth = !prefersReducedMotion();
      pendingRef.current = smooth ? { index: target, expiresAt: Date.now() + 800 } : null;
      node.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' });
    } else {
      node.scrollTop = top;
      pendingRef.current = null;
    }
    setActiveIndex(target);
    savePosition(target);
  }, [count, itemHeight, node]);

  return {
    containerRef,
    itemHeight,
    activeIndex,
    window: {
      start: Math.max(0, activeIndex - FEED_OVERSCAN),
      end: Math.min(Math.max(0, count - 1), activeIndex + FEED_OVERSCAN),
    },
    goTo,
  };
}