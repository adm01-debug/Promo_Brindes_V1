import { useEffect, type RefObject } from 'react';

/**
 * N-095: ao chegar à confirmação, a página ia para o topo mas o foco continuava
 * onde estava — no botão de enviar, que acabou de desaparecer. Quem usa teclado
 * ou leitor de tela perdia a posição e não ouvia a confirmação. Passando o
 * título, ele recebe o foco junto com a rolagem, no mesmo efeito.
 */
export function useInitialSuccessScroll(active: boolean, titleRef?: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!active) return;
    const root = document.documentElement;
    const previousScrollBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    let readerTookControl = false;
    const scrollToTop = () => {
      if (!readerTookControl) window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    };
    let secondFrame: number | undefined;
    const removeIntentListeners = () => {
      window.removeEventListener('wheel', stopRetries);
      window.removeEventListener('touchstart', stopRetries);
      window.removeEventListener('pointerdown', stopRetries);
      window.removeEventListener('keydown', stopRetries);
    };
    const stopRetries = () => {
      readerTookControl = true;
      window.cancelAnimationFrame(firstFrame);
      if (secondFrame !== undefined) window.cancelAnimationFrame(secondFrame);
      window.clearTimeout(settledLayoutTimer);
      root.style.scrollBehavior = previousScrollBehavior;
      removeIntentListeners();
    };
    window.addEventListener('wheel', stopRetries, { passive: true });
    window.addEventListener('touchstart', stopRetries, { passive: true });
    window.addEventListener('pointerdown', stopRetries);
    window.addEventListener('keydown', stopRetries);
    scrollToTop();
    // preventScroll: o foco não pode disputar a rolagem com scrollToTop.
    titleRef?.current?.focus({ preventScroll: true });
    const firstFrame = window.requestAnimationFrame(() => {
      scrollToTop();
      secondFrame = window.requestAnimationFrame(scrollToTop);
    });
    const settledLayoutTimer = window.setTimeout(() => {
      scrollToTop();
      root.style.scrollBehavior = previousScrollBehavior;
      removeIntentListeners();
    }, 200);
    return () => {
      stopRetries();
    };
  }, [active, titleRef]);
}
