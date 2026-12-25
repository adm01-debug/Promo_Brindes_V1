/**
 * Z-179 · "Monte seu kit em uma frase"
 *
 * Campo com exemplo, botão e resultado em forma de sugestão. A tela nunca
 * decide sozinha: aplica o que passou pelo filtro do servidor (Z-177) e diz em
 * voz alta que é só uma sugestão — a pessoa muda o que quiser. Quando o modelo
 * não está configurado, a resposta vem `fallback` e a tela explica que as
 * estruturas continuam ali embaixo.
 *
 * O texto não é guardado: vai para `api/kit-ai` e morre aqui.
 */

import { Sparkles } from 'lucide-react';
import { useState } from 'react';
import { KIT_AI_TEXT_LIMIT, type KitSuggestion } from '../../../shared/kitAi';
import { trackFunnelEvent } from '../../lib/analytics';

export interface KitPromptResult extends KitSuggestion { mode: 'kit' }

interface KitPromptProps {
  /** Aplica a sugestão na estrutura atual; recebe o que passou pelo filtro. */
  onSuggest: (result: KitPromptResult) => void;
  /** Texto de exemplo que muda com o momento da campanha, quando houver. */
  example?: string;
}

const DEFAULT_EXAMPLE = 'Quero um mimo para receber os novos estagiários em março, algo que eles usem no escritório.';

export default function KitPrompt({ onSuggest, example }: KitPromptProps) {
  const [texto, setTexto] = useState('');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [resultado, setResultado] = useState<KitPromptResult | null>(null);

  const curto = texto.trim().length < 12;

  async function pedirSugestao() {
    if (curto || loading) return;
    setLoading(true);
    setErro('');
    setResultado(null);
    try {
      const response = await fetch('/api/kit-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'kit', texto }),
      });
      if (response.status === 400) {
        setErro('Escreva um pouco mais sobre o kit para a sugestão fazer sentido.');
        return;
      }
      if (!response.ok) {
        setErro('A sugestão não respondeu agora. As estruturas continuam aqui embaixo.');
        return;
      }
      const body = (await response.json()) as KitPromptResult;
      trackFunnelEvent('kit_ai_request', { item_count: body.categorias.length });
      setResultado(body);
      if (body.source === 'model') onSuggest(body);
      else setErro('Não deu para sugerir com segurança desta vez. Escolha a estrutura abaixo; você continua no controle.');
    } catch {
      setErro('Sem conexão com a sugestão. Escolha a estrutura abaixo; o kit funciona igual.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="kit-prompt">
      <label htmlFor="kit-prompt-texto">Ou descreva em uma frase</label>
      <div className="kit-prompt__row">
        <textarea
          id="kit-prompt-texto"
          value={texto}
          maxLength={KIT_AI_TEXT_LIMIT}
          rows={2}
          placeholder={example || DEFAULT_EXAMPLE}
          onChange={(event) => { setTexto(event.target.value); setErro(''); }}
          onKeyDown={(event) => { if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) void pedirSugestao(); }}
        />
        <button type="button" className="button button--dark" onClick={() => void pedirSugestao()} disabled={curto || loading}>
          <Sparkles aria-hidden="true" size={15} /> {loading ? 'Pensando…' : 'Sugerir kit'}
        </button>
      </div>
      <p className="kit-prompt__hint">É só uma sugestão: mude o que quiser depois. Nada do que você escreve fica guardado.</p>
      {erro ? <p className="kit-prompt__erro" role="alert">{erro}</p> : null}
      {resultado?.source === 'model' ? (
        <div className="kit-prompt__resultado" role="status">
          {resultado.justificativa ? <p>{resultado.justificativa}</p> : null}
          <ul>
            {resultado.categorias.length ? <li>Comece por: {resultado.categorias.join(', ')}.</li> : null}
            {resultado.caixa ? <li>A caixa sugerida já foi selecionada.</li> : null}
          </ul>
          <small>Aplicamos a sugestão na tela. Troque qualquer parte — a decisão é sua.</small>
        </div>
      ) : null}
    </div>
  );
}
