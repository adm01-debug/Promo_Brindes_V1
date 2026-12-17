import { useState } from 'react';
import {
  fraseDoUso,
  PERGUNTAS_USO,
  toquesFaltando,
  type RespostasUso,
} from '../../lib/usageQuickCheck';

/**
 * Z-125: tres toques que so trocam a frase de uso ("aqui ele fica na mesa e
 * volta todo dia"). O indice continua o do conteudo: quem responde e a pessoa
 * pensando no proprio caso, nao uma avaliacao do produto.
 */
export function UsageQuickCheck() {
  const [respostas, setRespostas] = useState<Partial<RespostasUso>>({});
  const faltando = toquesFaltando(respostas);
  const completa = faltando === 0 ? (respostas as RespostasUso) : null;

  return (
    <details className="usage-check">
      <summary>Onde ele vai viver? (3 toques)</summary>
      <div className="usage-check__corpo">
        {PERGUNTAS_USO.map((pergunta) => (
          <fieldset key={pergunta.id} className="usage-check__pergunta">
            <legend>{pergunta.titulo}</legend>
            <div className="usage-check__opcoes">
              {pergunta.opcoes.map((opcao) => (
                <button
                  key={opcao.valor}
                  type="button"
                  className={respostas[pergunta.id] === opcao.valor ? 'is-on' : undefined}
                  aria-pressed={respostas[pergunta.id] === opcao.valor}
                  onClick={() => setRespostas((atual) => ({ ...atual, [pergunta.id]: opcao.valor }))}
                >
                  {opcao.rotulo}
                </button>
              ))}
            </div>
          </fieldset>
        ))}
        <p className="usage-check__frase" role="status">
          {completa ? fraseDoUso(completa) : `Faltam ${faltando} ${faltando === 1 ? 'toque' : 'toques'}.`}
        </p>
      </div>
    </details>
  );
}
