/**
 * Z-291 · Léxico da busca: o que a IA amplia e o que o código decide
 *
 * O código continua traduzindo palavra conhecida (`buildCatalogSearchGroups`),
 * porque é determinístico e não gasta IA. A IA entra só quando sobra palavra
 * que o dicionário não conhece — "brinde para evento de tech" — e devolve as
 * expressões de catálogo que enxerga na frase. Mesmo assim, só vale expressão
 * que exista no léxico abaixo: o modelo escolhe, não inventa termo.
 *
 * Quantidade, preço e "barato" nunca entram na expansão: são do briefing, não
 * do produto (mesma regra dos julgamentos de `searchRelevance.ts`).
 */

/** Palavras que descrevem o pedido, não o produto: nunca viram termo de busca. */
export const SEARCH_INTENT_FILLERS: readonly string[] = [
  'a', 'as', 'o', 'os', 'um', 'uma', 'uns', 'umas', 'de', 'da', 'das', 'do', 'dos', 'para', 'pra', 'por',
  'com', 'sem', 'e', 'ou', 'em', 'no', 'na', 'nos', 'nas', 'num', 'numa', 'que', 'meu', 'minha',
  'brinde', 'brindes', 'presente', 'presentes', 'lembranca', 'lembrancas', 'gift', 'gifts',
  'evento', 'eventos', 'campanha', 'campanhas', 'acao', 'acoes', 'corporativo', 'corporativos',
  'empresa', 'empresas', 'time', 'equipe', 'pessoal', 'pessoa', 'pessoas', 'cliente', 'clientes',
  'colaborador', 'colaboradores', 'funcionario', 'funcionarios', 'profissional', 'profissionais',
  'personalizado', 'personalizada', 'personalizados', 'personalizadas', 'sob medida',
  'bonito', 'bonita', 'legal', 'bacana', 'diferente', 'criativo', 'criativa',
  'aquele', 'aquela', 'aquilo', 'algo', 'coisa', 'negocio', 'negócio', 'tipo', 'assim', 'tambem',
  'tech', 'tecnologia', 'onboarding', 'congresso', 'feira', 'convencao', 'confraternizacao',
  'treinamento', 'aniversario', 'natal', 'copa', 'gincana', 'home', 'office', 'viagem',
  'gen', 'z', 'y', 'baby', 'boomer', 'jovem', 'jovens', 'executivo', 'executivos',
  'sustentavel', 'sustentaveis', 'reciclavel', 'reciclaveis', 'reciclado', 'recicladas', 'reutilizavel',
];

/** Léxico de catálogo: só o que o resultado pode devolver como termo. */
export const SEARCH_LEXICON: readonly string[] = [
  'caneca', 'copo', 'copo termico', 'squeeze', 'garrafa', 'garrafa termica', 'cambuca',
  'caderno', 'agenda', 'bloco de notas', 'caneta', 'lapiseira', 'marcador', 'estojo',
  'camiseta', 'polo', 'moletom', 'bone', 'avental', 'sacochila', 'mochila', 'necessaire',
  'ecobag', 'sacola', 'bolsa', 'carteira', 'porta-cartao', 'chaveiro', 'lanyard', 'cordao',
  'powerbank', 'carregador', 'cabo', 'fone', 'caixa de som', 'mousepad', 'pen drive', 'usb',
  'guarda chuva', 'sombrinha', 'toalha', 'necessaire de viagem', 'kit', 'kit corporativo',
  'garrafinha', 'lancheira', 'marmita', 'petisqueira', 'tábua', 'taça', 'abridor',
  'celular', 'telefone', 'notebook', 'computador', 'tomada', 'pilha', 'carregador portatil',
  'relogio', 'oculos', 'leque', 'ventilador', 'lanterna', 'kit de costura', 'espelho',
];

const LEXICON_SET = new Set(SEARCH_LEXICON);
const FILLER_SET = new Set(SEARCH_INTENT_FILLERS);

export function isSearchLexiconTerm(term: string): boolean {
  return LEXICON_SET.has(term);
}

export function stripSearchIntentFillers(tokens: readonly string[]): string[] {
  return tokens.filter((token) => token.length > 1 && !FILLER_SET.has(token));
}

/** Quantidade, preço e afins nunca entram: são do briefing, não do produto. */
export function isSearchIntentNumber(token: string): boolean {
  return /^\d+$/.test(token) || /^(r\$|real|reais|barato|barata|baratos|baratas|caro|cara|premium|preco|preço)$/i.test(token);
}
