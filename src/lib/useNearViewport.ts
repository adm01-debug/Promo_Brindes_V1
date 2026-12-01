import { type RefCallback, useEffect, useState } from 'react';

/**
 * Marca quando o elemento chega perto da área visível e para de observar.
 * Serve para adiar consultas de seções abaixo da dobra (capas, prévias de
 * categoria, relacionados). Sem IntersectionObserver, considera visível.
 */
export function useNearViewport<T extends Element>(rootMargin = '180px 0px'): [RefCallback<T>, boolean] {
  const [node, setNode] = useState<T | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!node || visible) return;
    if (!('IntersectionObserver' in window)) { setVisible(true); return; }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      setVisible(true);
      observer.disconnect();
    }, { rootMargin });
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, rootMargin, visible]);

  return [setNode, visible];
}
