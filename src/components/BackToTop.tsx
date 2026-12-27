import { ArrowUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { scrollToTop } from '../lib/scrollBehavior';

/** Rolagem a partir da qual o atalho compensa a viagem de volta. */
const REVEAL_AT = 900;

/** Campos em que se digita ou escolhe: com um deles focado e à vista, o botão sai da frente. */
const TYPING_FIELDS = 'textarea, select, input:not([type="checkbox"], [type="radio"], [type="button"], [type="submit"])';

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
    // Campo que já saiu da tela não é coberto por nada: aí o atalho continua disponível.
    const typing = () => {
      const field = document.activeElement;
      if (!field?.matches(TYPING_FIELDS)) return false;
      const { top, bottom } = field.getBoundingClientRect();
      return bottom >= 0 && top <= window.innerHeight;
    };
    const update = () => setVisible(window.scrollY > REVEAL_AT && !typing());
    update();
    window.addEventListener('scroll', update, { passive: true });
    document.addEventListener('focusin', update);
    document.addEventListener('focusout', update);
    return () => {
      window.removeEventListener('scroll', update);
      document.removeEventListener('focusin', update);
      document.removeEventListener('focusout', update);
    };
  }, []);

  if (!visible) return null;
  return (
    <button
      type="button"
      className="back-to-top"
      aria-label="Voltar ao topo e ao início do conteúdo"
      onClick={() => {
        scrollToTop();
        document.getElementById('conteudo')?.focus({ preventScroll: true });
      }}
    >
      <ArrowUp aria-hidden="true" size={20} />
    </button>
  );
}
