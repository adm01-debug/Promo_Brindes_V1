import type { ReactNode } from 'react';

// N-087: todo esqueleto nasce anunciado pelo mesmo contrato. Os quadros internos
// são decorativos; a região carrega o texto que o leitor de tela lê.
export function LoadingSurface({ label, busy = true, className, children }: { label: string; busy?: boolean; className?: string; children: ReactNode }) {
  return (
    <div className={className} role="status" aria-live="polite" aria-busy={busy} aria-label={label}>
      <span className="sr-only">{label}…</span>
      <div aria-hidden="true" className="loading-surface__frames">{children}</div>
    </div>
  );
}
