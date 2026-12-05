import { useEffect, useRef } from 'react';
import { backdropDismissProps } from '../lib/overlayDismiss';

export interface ClearSelectionConfirmProps {
  open: boolean;
  itemCount: number;
  onCancel: () => void;
  onConfirm: () => void;
  /** Ids exclusivos para o dialog e para o texto descritivo. */
  idSuffix?: string;
}

/**
 * Confirmação obrigatória para limpar a seleção. Aparece antes da limpeza em
 * qualquer tela, para que a seleção nunca seja apagada por um clique acidental.
 */
export function ClearSelectionConfirm({ open, itemCount, onCancel, onConfirm, idSuffix = 'quote' }: ClearSelectionConfirmProps) {
  const dialogRef = useRef<HTMLElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const keepFocus = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onCancel(); return; }
      if (event.key !== 'Tab') return;
      const focusable = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled])') || []);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', keepFocus);
    return () => window.removeEventListener('keydown', keepFocus);
  }, [onCancel, open]);

  if (!open) return null;

  const titleId = `${idSuffix}-clear-title`;
  const descriptionId = `${idSuffix}-clear-description`;

  return (
    <div className="quote-clear-backdrop" role="presentation" {...backdropDismissProps(onCancel)}>
      <section ref={dialogRef} className="quote-clear-confirmation" role="alertdialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={descriptionId}>
        <span className="section-kicker">MINHA SELEÇÃO</span>
        <h3 id={titleId}>Limpar todos os produtos?</h3>
        <p id={descriptionId}>Você vai remover {itemCount === 1 ? 'o único produto selecionado' : `os ${itemCount} produtos selecionados`}. A direção de campanha e os dados de contato continuam preenchidos.</p>
        <div>
          <button ref={cancelRef} className="button button--outline" type="button" onClick={onCancel}>Manter seleção</button>
          <button className="button button--dark" type="button" onClick={onConfirm}>Limpar produtos</button>
        </div>
      </section>
    </div>
  );
}
