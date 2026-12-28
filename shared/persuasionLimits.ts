// Z-009: as oito regras de persuasão e de resultado saem do script e passam a
// morar aqui, porque o verificador varre `src/`, `api/` e `content/` e a função
// de IA do Z-269 precisa das mesmas regras sem importar um script de linha de
// comando. O script continua sendo quem reprova; este arquivo só declara.
//
// Limites 1 a 6 são de texto: padrões proibidos na interface e no conteúdo.
// Limites 7 e 8 são estruturais: forma obrigatória da experiência (saída
// visível) e vocabulário proibido no resultado de quiz/swipe.

export interface PersuasionLimit {
  readonly id: string;
  readonly title: string;
  readonly why: string;
  readonly patterns: readonly RegExp[];
}

export const TEXT_LIMITS: readonly PersuasionLimit[] = [
  {
    id: 'urgencia-ficticia',
    title: 'urgencia ficticia',
    why: 'prazo ou escassez inventados pressionam uma decisao que o negocio nao impoe',
    patterns: [
      /ultimas unidades/i,
      /so hoje/i,
      /ultima chance/i,
      /oferta acaba/i,
      /vagas limitadas/i,
      /tempo restante/i,
      /expira em/i,
    ],
  },
  {
    id: 'culpa-ao-recusar',
    title: 'culpa ao recusar',
    why: 'sair, pular ou escolher outro produto nao pode gerar mensagem depreciativa',
    patterns: [
      /vai se arrepender/i,
      /nao deixe para depois/i,
      /vai perder (essa|a) (chance|oportunidade)/i,
      /voce esta deixando/i,
    ],
  },
  {
    id: 'elogio-automatico',
    title: 'elogio automatico exagerado',
    why: 'elogiar a escolha do visitante sem conhecer o pedido e adulacao vazia',
    patterns: [
      /excelente escolha/i,
      /otima escolha/i,
      /perfeita escolha/i,
      /voce tem bom gosto/i,
      /escolha inteligente/i,
    ],
  },
  {
    id: 'prova-social-inventada',
    title: 'prova social inventada',
    why: 'numero de clientes, nota e depoimento so podem aparecer se forem reais e verificaveis',
    patterns: [
      // "9 mil clientes" e "1.000 empresas" tambem sao numero inventado: o padrao antigo
      // exigia dois digitos e deixava passar contagem escrita por extenso/milhar.
      /\d{1,3}(?:\.\d{3})*\s*mil clientes/i,
      /mais de \d{1,3}(?:\.\d{3})* (clientes|empresas)/i,
      // Nota pode vir com ponto (4.9) ou virgula (4,9) e com decimais variaveis.
      /nota \d{1,2}([.,]\d{1,2})? de 5/i,
      /5 estrelas/i,
      /melhor do mercado/i,
    ],
  },
  {
    id: 'dado-presumido',
    title: 'dado presumido',
    why: 'campo de formulario so pode vir do visitante ou da conta dele, nunca de suposicao',
    patterns: [/supomos que/i, /provavelmente voce/i, /sabemos que voce/i, /como voce sempre/i],
  },
  {
    id: 'consentimento-disfarcado',
    title: 'consentimento disfarcado',
    why: 'aceite de contato ou marketing precisa de acao explicita do visitante',
    patterns: [
      /ao continuar voce (aceita|concorda) receber/i,
      /ja aceitou/i,
    ],
  },
];

/**
 * Z-096: pergunta capciosa traz a resposta embutida. Vale só para os textos do
 * quiz; fora dele "Por que não mostramos preço?" é título legítimo de ajuda.
 */
export const LEADING_QUESTION_LIMIT: PersuasionLimit = {
  id: 'pergunta-capciosa',
  title: 'pergunta capciosa',
  why: 'pergunta do quiz nao pode empurrar a resposta do visitante',
  patterns: [
    /\bnao (voce )?(acha|concorda)\b[^?.!]*\?/i,
    /\b(nao seria|nao e melhor|nao vale a pena)\b[^?.!]*\?/i,
    /\b(quem|por que) nao\b[^?.!]*\?/i,
    /\b(claro|obvio|com certeza) que\b[^?.!]*\?/i,
    /,\s*(ne|certo|verdade|concorda|nao e( mesmo| verdade)?|nao acha|nao quer)\s*\?/i,
  ],
};

/** Atributo que marca uma experiência nova (feed, quiz, swipe, revista, estúdio). */
export const EXPERIENCE_ATTRIBUTE = 'data-experiencia';
/** Toda experiência precisa de uma saída visível para o catálogo ou o contato. */
export const EXPERIENCE_EXIT_ATTRIBUTE = 'data-saida';
export const EXPERIENCE_EXIT_VALUES = ['catalogo', 'contato'] as const;

/** Limite 7: experiência sem saída vira armadilha de navegação. */
export const EXPERIENCE_EXIT_LIMIT = {
  id: 'saida-de-experiencia',
  title: 'saida de experiencia',
  why: 'quem entra numa experiencia nova precisa de link visivel de volta ao catalogo ou ao contato; sem isso a pagina prende o visitante',
} as const;

/**
 * Limite 8: resultado de quiz/swipe não classifica a pessoa. "básico",
 * "sem graça" e "errado" dizem que a escolha foi inferior — a regra é descrever
 * o que combina, nunca o que "falhou".
 */
export const NEGATIVE_RESULT_LIMIT = {
  id: 'rotulo-resultado-negativo',
  title: 'rotulo de resultado negativo',
  why: 'resultado de quiz/swipe descreve o que combina com o pedido; rotulo que rebaixa a escolha do visitante e proibido',
} as const;

export const NEGATIVE_RESULT_LABELS: readonly RegExp[] = [
  /\bbasico\b/i,
  /\bsem graca\b/i,
  /\berrad[oa]\b/i,
  /\bescolha fraca\b/i,
  /\bnao combina\b/i,
  /\bnivel iniciante\b/i,
];
