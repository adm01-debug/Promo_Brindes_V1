/**
 * Z-125: pergunta rapida "onde ele vai viver?" — tres toques, so palavra.
 *
 * A pessoa nao avalia o brinde; ela conta onde e como vai usar. As respostas so
 * reescrevem a frase de uso, nunca o indice: o indice continua saindo do tempo
 * de vida declarado no conteudo (Z-121), porque numero que a pessoa mesma
 * "ajustou" nao e prova de nada. E tambem nao existe resultado ruim — a frase
 * final sempre descreve a situacao, sem nota e sem "vai pra gaveta" (D09).
 */

export type Onde = 'mesa' | 'bolso' | 'casa' | 'evento';
export type Frequencia = 'todo-dia' | 'toda-semana' | 'as-vezes';
export type Visivel = 'sim' | 'so-quem-usa';

export interface RespostasUso {
  onde: Onde;
  frequencia: Frequencia;
  visivel: Visivel;
}

export interface PerguntaRapida<T extends string> {
  id: keyof RespostasUso;
  titulo: string;
  opcoes: ReadonlyArray<{ valor: T; rotulo: string }>;
}

export const PERGUNTA_ONDE: PerguntaRapida<Onde> = {
  id: 'onde',
  titulo: 'Onde ele vai ficar?',
  opcoes: [
    { valor: 'mesa', rotulo: 'Na mesa, à vista' },
    { valor: 'bolso', rotulo: 'No bolso ou na bolsa' },
    { valor: 'casa', rotulo: 'Em casa, guardado' },
    { valor: 'evento', rotulo: 'Só no dia do evento' },
  ],
};

export const PERGUNTA_FREQUENCIA: PerguntaRapida<Frequencia> = {
  id: 'frequencia',
  titulo: 'Com que frequência?',
  opcoes: [
    { valor: 'todo-dia', rotulo: 'Todo dia' },
    { valor: 'toda-semana', rotulo: 'Alguma vez na semana' },
    { valor: 'as-vezes', rotulo: 'De vez em quando' },
  ],
};

export const PERGUNTA_VISIVEL: PerguntaRapida<Visivel> = {
  id: 'visivel',
  titulo: 'Outras pessoas veem a marca?',
  opcoes: [
    { valor: 'sim', rotulo: 'Sim, dá para ver' },
    { valor: 'so-quem-usa', rotulo: 'Só quem usa' },
  ],
};

export const PERGUNTAS_USO = [PERGUNTA_ONDE, PERGUNTA_FREQUENCIA, PERGUNTA_VISIVEL] as const;

const ONDE_FRASE: Record<Onde, string> = {
  mesa: 'fica na mesa',
  bolso: 'anda no bolso',
  casa: 'guarda em casa',
  evento: 'aparece no evento',
};

const FREQUENCIA_FRASE: Record<Frequencia, string> = {
  'todo-dia': 'e volta todo dia',
  'toda-semana': 'e reaparece na semana',
  'as-vezes': 'e sai de vez em quando',
};

/** Frase no vocabulario da selecao: descreve a rotina, nao julga a escolha. */
export function fraseDoUso(respostas: RespostasUso): string {
  const base = `Aqui, ele ${ONDE_FRASE[respostas.onde]} ${FREQUENCIA_FRASE[respostas.frequencia]}.`;
  return respostas.visivel === 'sim' ? `${base} A marca fica à vista de quem passa.` : base;
}

/** Quantos toques faltam para a frase fechar (0 a 3). */
export function toquesFaltando(respostas: Partial<RespostasUso>): number {
  return PERGUNTAS_USO.filter((pergunta) => !respostas[pergunta.id]).length;
}
