import { X } from 'lucide-react';
import { forwardRef, type ButtonHTMLAttributes } from 'react';

/**
 * N-114: uma única forma de fechar sobreposições — mesmo tamanho, mesmo nome e
 * mesmo lugar. O rótulo recebe o contexto (`aria-label="Fechar seleção"`).
 */
export const OverlayCloseButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { size?: number }>(
  function OverlayCloseButton({ size = 22, className = '', ...props }, ref) {
    return (
      <button ref={ref} type="button" className={`overlay-close ${className}`.trim()} {...props}>
        <X size={size} aria-hidden="true" />
      </button>
    );
  },
);
