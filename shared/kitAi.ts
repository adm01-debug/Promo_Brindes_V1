/**
 * Z-177/Z-178 · Kit por uma frase: contrato da sugestão
 *
 * O modelo (Fator X, agente `kit`) devolve texto livre com JSON. Nada do que ele
 * escreve vira verdade: `applyKitSuggestion` só aceita o que existe no site —
 * modelo de kit, categorias do catálogo, caixa de `kitBoxes` e ícone do lucide —
 * e descarta o resto. Preço, prazo e mínimo nunca passam porque o contrato não
 * tem esses campos e o prompt proíbe citá-los (Z-177).
 *
 * `KIT_AI_TEXT_LIMIT` e `KIT_IDENTITY_NAME_LIMIT` são os mesmos tetos que o
 * formulário aplica, para o servidor e a tela nunca divergirem.
 */

/** Mesmo teto do campo da tela; acima disso o pedido é recusado, não cortado. */
export const KIT_AI_TEXT_LIMIT = 280;
/** Z-178: o nome que a pessoa deu ao kit — limite de 40, como o rótulo do card. */
export const KIT_IDENTITY_NAME_LIMIT = 40;
/** Z-178: no máximo 8 sugestões; nenhuma delas é obrigatória. */
export const KIT_IDENTITY_SUGGESTIONS = 8;

/** Ícones do lucide que a Z-178 aceita. Lista fechada: nome fora dela é descartado. */
export const KIT_IDENTITY_ICONS = [
  'Gift', 'Package', 'Heart', 'Star', 'Sparkles', 'Coffee', 'Briefcase', 'Award',
  'Leaf', 'Sun', 'Home', 'Users', 'Rocket', 'BookOpen', 'Smile', 'Zap',
] as const;
export type KitIdentityIcon = (typeof KIT_IDENTITY_ICONS)[number];

/** Cores nomeadas; a tela mapeia para o token de tema, o modelo não escolhe hex. */
export const KIT_IDENTITY_COLORS = [
  'amarelo', 'azul', 'verde', 'laranja', 'rosa', 'roxo', 'turquesa', 'grafite',
] as const;
export type KitIdentityColor = (typeof KIT_IDENTITY_COLORS)[number];

export type KitAiMode = 'kit' | 'identity';

/** Resposta crua do modelo — os campos são opcionais porque ele pode errar. */
export interface KitAiRawAnswer {
  kitType?: unknown;
  justificativa?: unknown;
  categorias?: unknown;
  caixa?: unknown;
  nome?: unknown;
  cor?: unknown;
  icone?: unknown;
}

/** Saída limpa da Z-177. `source: 'fallback'` quando nada passou pelo filtro. */
export interface KitSuggestion {
  templateId: string | null;
  justificativa: string;
  categorias: string[];
  caixa: string | null;
  rejected: string[];
  source: 'model' | 'fallback';
}

/** Saída limpa da Z-178: tudo opcional, a pessoa troca o que quiser. */
export interface KitIdentitySuggestion {
  nome: string | null;
  cor: KitIdentityColor | null;
  icone: KitIdentityIcon | null;
  rejected: string[];
  source: 'model' | 'fallback';
}

/** O que o modelo vê das estruturas reais; nomes públicos, nunca SKU ou preço. */
export interface KitAiCatalogEntry {
  id: string;
  name: string;
  occasion: string;
  slots: string[];
  suggests: Record<string, string[]>;
}

function normalize(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Teto do texto que vai ao modelo. Não é validação de conteúdo — quem recusa
 * texto curto é a rota — aqui é só o corte de tamanho para o prompt.
 */
export function clampKitText(value: unknown): string {
  return typeof value === 'string' ? value.trim().slice(0, KIT_AI_TEXT_LIMIT) : '';
}

/** Palavras da frase já normalizadas, sem palavra vazia nem número solto. */
export function kitPromptTokens(text: string): string[] {
  return [...new Set(normalize(text).split(' ').filter((token) => token.length > 2 && !/^\d+$/.test(token)))];
}

/**
 * Filtro da Z-177. Recebe o que o modelo respondeu e devolve só o que existe.
 * Ordem de decisão do modelo de kit: `kitType` exato (id ou nome) e, se ele
 * errou, o que tiver mais palavra em comum com a frase.
 */
export function applyKitSuggestion(
  raw: KitAiRawAnswer | null,
  input: {
    text: string;
    templates: readonly KitAiCatalogEntry[];
    boxes: readonly { id: string; name: string }[];
    allowedCategories: readonly string[];
  },
): KitSuggestion {
  const rejected: string[] = [];
  const categoriesAllowed = new Set(input.allowedCategories.map(normalize));
  const categoriesByNormalized = new Map(input.allowedCategories.map((category) => [normalize(category), category]));
  const boxEntries: [string, string][] = input.boxes.flatMap((box) => [[normalize(box.id), box.id], [normalize(box.name), box.id]] as [string, string][]);
  const boxesByNormalized = new Map<string, string>(boxEntries);

  let templateId: string | null = null;
  const wanted = normalize(raw?.kitType);
  if (wanted) {
    const exact = input.templates.find((template) => normalize(template.id) === wanted || normalize(template.name) === wanted);
    if (exact) templateId = exact.id;
    else {
      const tokens = kitPromptTokens(input.text);
      let best: { id: string; score: number } | null = null;
      for (const template of input.templates) {
        const haystack = normalize(`${template.name} ${template.occasion} ${Object.values(template.suggests).flat().join(' ')}`);
        const score = tokens.filter((token) => haystack.includes(token)).length;
        if (score > 0 && (!best || score > best.score)) best = { id: template.id, score };
      }
      if (best) templateId = best.id;
      else rejected.push(`kitType:${typeof raw?.kitType === 'string' ? raw.kitType.slice(0, 40) : 'invalid'}`);
    }
  }

  const wantedCategories = Array.isArray(raw?.categorias) ? raw!.categorias : [];
  const categorias: string[] = [];
  for (const item of wantedCategories) {
    const key = normalize(item);
    const category = categoriesByNormalized.get(key);
    if (category && categoriesAllowed.has(key) && !categorias.includes(category)) categorias.push(category);
    else if (key) rejected.push(`categoria:${String(item).slice(0, 40)}`);
  }

  let caixa: string | null = null;
  const wantedBox = normalize(raw?.caixa);
  if (wantedBox) {
    const box = boxesByNormalized.get(wantedBox);
    if (box) caixa = box;
    else rejected.push(`caixa:${String(raw?.caixa).slice(0, 40)}`);
  }

  const justificativa = typeof raw?.justificativa === 'string' ? sanitizeJustification(raw.justificativa) : '';

  return {
    templateId,
    justificativa,
    categorias: categorias.slice(0, 6),
    caixa,
    rejected,
    source: templateId || categorias.length || caixa ? 'model' : 'fallback',
  };
}

/**
 * A justificativa é texto do modelo indo para a tela: sem número seguido de
 * moeda, "R$", prazo em dias e sem quebra de linha. O resto do texto passa.
 */
export function sanitizeJustification(value: string): string {
  return value
    .replace(/\s+/g, ' ')
    .replace(/R\$\s?[\d.,]+/gi, '')
    .replace(/\b\d+\s*(reais|dias?\s*uteis|dias?)\b/gi, '')
    .replace(/\b(preco|preço|prazo|desconto)\b\s*:?\s*[\d.,]+/gi, '')
    .trim()
    .slice(0, 240);
}

/**
 * Filtro da Z-178. O nome vem do modelo, mas o teto é o mesmo do formulário;
 * cor e ícone só da lista fechada. Nada de rótulo negativo: palavra que
 * desqualifica o resultado é vetada pelo prompt e recusada aqui.
 */
const NEGATIVE_LABEL = /\b(ruim|pessimo|péssimo|horrivel|horrível|feio|feia|chato|sem\s+graça|barato\s+demais)\b/i;

export function applyKitIdentitySuggestion(raw: KitAiRawAnswer | null): KitIdentitySuggestion {
  const rejected: string[] = [];
  let nome: string | null = null;
  if (typeof raw?.nome === 'string') {
    const clean = raw.nome.replace(/\s+/g, ' ').trim();
    if (clean && clean.length <= KIT_IDENTITY_NAME_LIMIT && !NEGATIVE_LABEL.test(clean)) nome = clean;
    else if (clean) rejected.push('nome');
  }
  let cor: KitIdentityColor | null = null;
  const wantedColor = normalize(raw?.cor);
  if (wantedColor) {
    const found = KIT_IDENTITY_COLORS.find((color) => normalize(color) === wantedColor);
    if (found) cor = found;
    else rejected.push(`cor:${String(raw?.cor).slice(0, 20)}`);
  }
  let icone: KitIdentityIcon | null = null;
  const wantedIcon = normalize(raw?.icone);
  if (wantedIcon) {
    const found = KIT_IDENTITY_ICONS.find((icon) => normalize(icon) === wantedIcon);
    if (found) icone = found;
    else rejected.push(`icone:${String(raw?.icone).slice(0, 20)}`);
  }
  return { nome, cor, icone, rejected, source: nome || cor || icone ? 'model' : 'fallback' };
}

/** Cores aceitas pela Z-178, para a tela validar o mesmo conjunto. */
export function isKitIdentityColor(value: string): value is KitIdentityColor {
  return (KIT_IDENTITY_COLORS as readonly string[]).includes(value);
}

/** Ícones aceitos pela Z-178. */
export function isKitIdentityIcon(value: string): value is KitIdentityIcon {
  return (KIT_IDENTITY_ICONS as readonly string[]).includes(value);
}
