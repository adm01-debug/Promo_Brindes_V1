import { ArrowUp } from 'lucide-react';
import { useEffect, useState } from 'react';

/** Rolagem a partir da qual o atalho compensa a viagem de volta. */
const REVEAL_AT = 900;

/**
 * N-064 — volta ao topo.
 *
 * No celular, depois de quatro fileiras de cartões, subir até o menu custa
 * várias passadas de dedo. O botão só aparece depois de uma rolagem real,
 * então não cobre a primeira tela, e devolve o foco ao início do conteúdo
 * (`#conteudo`) para o teclado não ficar preso no fim do documento (WCAG 2.4.3).
 */
export function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const update = () => setVisible(window.scrollY > REVEAL_AT);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  if (!visible) return null;
  return (
    <button
      type="button"
      className="back-to-top"
      aria-label="Voltar ao topo e ao início do conteúdo"
      onClick={() => {
        const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
        document.getElementById('conteudo')?.focus({ preventScroll: true });
      }}
    >
      <ArrowUp aria-hidden="true" size={20} />
    </button>
  );
}
