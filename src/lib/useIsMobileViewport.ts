// Z-012: a decisão "é celular?" tem uma única fonte — a mesma media query que o
// CSS usa (`--bp-mobile`, 767px). Ler user-agent ou largura no `navigator`
// divergia do layout em tablet e em janela redimensionada.
//
// Valor inicial `false`: no servidor e antes do efeito não existe `window`, e
// chutar `true` faria o HTML do desktop nascer no layout mobile.
import { useEffect, useState } from 'react';

export const MOBILE_VIEWPORT_QUERY = '(max-width: 767px)';

function matches(query: string): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia(query).matches;
}

export function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState(() => matches(MOBILE_VIEWPORT_QUERY));

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const list = window.matchMedia(MOBILE_VIEWPORT_QUERY);
    const update = () => setIsMobile(list.matches);
    update();
    if (typeof list.addEventListener === 'function') {
      list.addEventListener('change', update);
      return () => list.removeEventListener('change', update);
    }
    // Safari antigo só tem addListener; sem isso a rotação do iPhone não atualiza.
    list.addListener(update);
    return () => list.removeListener(update);
  }, []);

  return isMobile;
}
