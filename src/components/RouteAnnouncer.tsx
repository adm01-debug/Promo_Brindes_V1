import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { TITLE_APPLIED_EVENT, TITLE_FALLBACK_MS } from '../lib/routeAnnouncement';

/**
 * N-127 (WCAG 4.1.3), equivalente a N-055.
 *
 * N-055 (WCAG 4.1.3): numa aplicação de página única o navegador não anuncia a
 * navegação. Quem usa leitor de tela só ouvia o aviso de carregamento da rota
 * (`RouteFallback` em src/App.tsx) e nunca soube para onde foi: o foco ia para
 * o conteúdo ainda vazio e o título da aba mudava depois, fora de qualquer
 * região de status.
 *
 * Esta região anuncia o título **depois** de ele ser aplicado, não antes: o
 * `Seo` avisa pelo evento abaixo quando gravou `document.title`. Sem essa
 * espera, o anúncio sairia com o título da rota anterior.
 */
export function RouteAnnouncer() {
  const { pathname } = useLocation();
  const [message, setMessage] = useState('');
  const firstRender = useRef(true);

  useEffect(() => {
    // A carga inicial é anunciada pelo próprio navegador. Repetir aqui faria o
    // leitor de tela ler o título duas vezes ao abrir o site.
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    // Limpar antes é necessário: região de status com o mesmo texto de antes
    // não é reanunciada, e duas rotas podem compartilhar o título.
    setMessage('');
    let announced = false;
    const announce = (title: string) => {
      if (announced) return;
      announced = true;
      setMessage(title);
    };
    const onTitleApplied = (event: Event) => {
      const detail = (event as CustomEvent<{ title?: string }>).detail;
      announce(detail?.title || document.title);
    };
    window.addEventListener(TITLE_APPLIED_EVENT, onTitleApplied);
    const fallback = window.setTimeout(() => announce(document.title), TITLE_FALLBACK_MS);
    return () => {
      window.removeEventListener(TITLE_APPLIED_EVENT, onTitleApplied);
      window.clearTimeout(fallback);
    };
  }, [pathname]);

  // `sr-only` já é a classe usada pelas outras regiões de status do projeto
  // (ex.: src/components/QuoteDrawer.tsx:244): nada novo no estilo.
  return <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{message}</p>;
}
