import { useRef } from 'react';
import { useDialogLayer } from '../lib/dialogLayer';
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

  useDialogLayer({
    open,
    layerRef: dialogRef,
    onEscape: onCancel,
    focusOnOpen: () => cancelRef.current?.focus(),
    focusable: 'button:not([disabled])',
  });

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
