import { useEffect, useRef, useState } from 'react';
import { PackageOpen } from 'lucide-react';

export interface BoxOpeningProps {
  /** Nome do kit: e o que aparece na tampa fechada. */
  kitName: string;
  /** Itens que saem da caixa, na ordem do briefing. */
  items: { name: string; quantity: number }[];
  /** Mensagem impressa dentro da tampa, quando o kit tem uma. */
  message?: string;
  /** Z-181: `kit_open_box` com `pulou` quando a animacao nao roda. */
  onOpen?: (pulou: 'sim' | 'nao') => void;
}

/**
 * Z-175: abertura da caixa em 4 s — fechada, tampa, itens um a um, mensagem.
 *
 * O estado final (itens + mensagem) ja esta no HTML e no CSS. GSAP e so o
 * aprimoramento: quem pediu movimento reduzido, quem esta em rede lenta ou
 * quem nao tem o chunk ve a caixa ja aberta, nao um vazio animado.
 */
export default function BoxOpening({ kitName, items, message, onOpen }: BoxOpeningProps) {
  const [opened, setOpened] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (opened) return;
    if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setOpened(true);
      onOpen?.('sim');
      return;
    }
    let disposed = false;
    let kill = () => {};
    void import('gsap').then(({ gsap }) => {
      if (disposed || !rootRef.current) return;
      const lid = rootRef.current.querySelector('.box-opening__lid');
      const rows = rootRef.current.querySelectorAll('.box-opening__item');
      // No fim, a tampa volta ao estado do CSS: a caixa aberta mostra o nome do kit, legível.
      const note = rootRef.current.querySelector('.box-opening__message');
      const timeline = gsap.timeline({ onComplete: () => {
        if (lid) gsap.set(lid, { clearProps: 'transform,transformOrigin' });
        // A caixa abriu sozinha: a dica deixa de pedir o toque.
        setOpened(true);
        onOpen?.('nao');
      } });
      if (lid) timeline.to(lid, { rotateX: -110, transformOrigin: 'top center', duration: 0.7, ease: 'power2.out' }, 0.3);
      if (rows.length) timeline.fromTo(rows, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, stagger: 0.45, ease: 'power1.out' }, 1);
      // A mensagem entra depois dos itens: com a caixa fechada ela não aparece antes deles.
      if (note) timeline.fromTo(note, { opacity: 0 }, { opacity: 1, duration: 0.35 }, '>');
      // revert, não kill: tocar no meio da animação deixava os itens invisíveis.
      kill = () => { timeline.revert(); };
    }).catch(() => {
      if (disposed) return;
      setOpened(true);
      onOpen?.('sim');
    });
    return () => { disposed = true; kill(); };
  }, [opened, onOpen]);

  return (
    <div ref={rootRef} className={`box-opening${opened ? ' is-open' : ''}`}>
      <button type="button" className="box-opening__box" onClick={() => { if (!opened) onOpen?.('nao'); setOpened(true); }} aria-expanded={opened}>
        <PackageOpen aria-hidden="true" />
        <span className="box-opening__lid">{kitName}</span>
        <span className="box-opening__hint">{opened ? 'Caixa aberta' : 'Toque para abrir a caixa'}</span>
      </button>
      <ul className="box-opening__items" aria-live="polite">
        {items.map((item) => (
          <li key={item.name} className="box-opening__item">
            <span>{item.name}</span>
            <strong>{item.quantity.toLocaleString('pt-BR')} un.</strong>
          </li>
        ))}
      </ul>
      {message ? <p className="box-opening__message">{message}</p> : null}
    </div>
  );
}
