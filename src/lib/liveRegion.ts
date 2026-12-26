import { useEffect, useState } from 'react';

/**
 * E-102 (mesmo anti-padrão descrito em E-097): o leitor de tela só anuncia uma
 * região viva (`role="status"`) quando ela já estava no DOM antes de o texto
 * chegar. Na abertura de página a região nasce junto com a mensagem — as
 * consultas de `src/lib/hooks.ts` já começam com `loading: true` —, e aí a
 * marcação correta não produz anúncio nenhum.
 *
 * Este hook só devolve a mensagem depois de um quadro: escrever no efeito não
 * basta, porque o commit seguinte pode acontecer antes de o navegador
 * renderizar e o leitor de tela já receber a região preenchida. O primeiro
 * `requestAnimationFrame` roda antes do quadro que mostra a região vazia; o
 * segundo, depois dele.
 */
export function useStatusAnnouncement(message: string): string {
  const [announced, setAnnounced] = useState('');
  useEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setAnnounced(message));
    });
    return () => cancelAnimationFrame(frame);
  }, [message]);
  return announced;
}
