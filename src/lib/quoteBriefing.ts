import type { QuoteBriefingDetails, QuoteBriefingForm } from '../types';
import type { CampaignTokenBriefing } from '../../shared/campaignToken';

const budgetRanges = new Set<NonNullable<QuoteBriefingDetails['budgetRange']>>([
  'ate-25', '26-50', '51-100', '101-200', 'acima-200', 'a-definir',
]);
const budgetScopes = new Set<NonNullable<QuoteBriefingDetails['budgetScope']>>(['por-pessoa', 'total']);
const deadlineFlexibilities = new Set<NonNullable<QuoteBriefingDetails['deadlineFlexibility']>>(['flexivel', 'data-fixa']);
const responseChannels = new Set<NonNullable<QuoteBriefingDetails['responseChannel']>>([
  'whatsapp', 'email', 'telefone', 'sem-preferencia',
]);
const brandAssetStatuses = new Set<NonNullable<QuoteBriefingDetails['brandAssetStatus']>>([
  'logo-pronto', 'identidade-em-criacao', 'preciso-de-ajuda',
]);

export const EMPTY_QUOTE_BRIEFING: QuoteBriefingForm = {
  actionName: '',
  budgetRange: '',
  budgetScope: '',
  eventDate: '',
  deadlineFlexibility: '',
  responseChannel: '',
  brandAssetStatus: '',
};

export const quoteBriefingLabels = {
  budgetRange: {
    'ate-25': 'Até R$ 25',
    '26-50': 'De R$ 26 a R$ 50',
    '51-100': 'De R$ 51 a R$ 100',
    '101-200': 'De R$ 101 a R$ 200',
    'acima-200': 'Acima de R$ 200',
    'a-definir': 'Verba a definir',
  },
  budgetScope: {
    'por-pessoa': 'por pessoa',
    total: 'no total da ação',
  },
  deadlineFlexibility: {
    flexivel: 'Recebimento com data flexível',
    'data-fixa': 'Recebimento em data fixa',
  },
  responseChannel: {
    whatsapp: 'WhatsApp',
    email: 'E-mail',
    telefone: 'Telefone',
    'sem-preferencia': 'Sem preferência',
  },
  brandAssetStatus: {
    'logo-pronto': 'Logo pronto para compartilhar',
    'identidade-em-criacao': 'Identidade visual em criação',
    'preciso-de-ajuda': 'Preciso de ajuda com o direcionamento visual',
  },
} as const;

/**
 * Z-087: faixas da verba para o quiz e a tela de orçamento. Os rótulos são os
 * mesmos de `quoteBriefingLabels.budgetRange`, então o que a pessoa escolha no
 * quiz aparece igual no pedido — a tabela por faixa é a ZD-03.
 */
export const BUDGET_RANGE_OPTIONS = [
  { value: 'ate-25', label: 'Até R$ 25', description: 'Lembranças simples, com boa presença.' },
  { value: '26-50', label: 'R$ 26 a R$ 50', description: 'O meio mais comum para times e eventos.' },
  { value: '51-100', label: 'R$ 51 a R$ 100', description: 'Peças com acabamento e personalização.' },
  { value: '101-200', label: 'R$ 101 a R$ 200', description: 'Kits com mais de um item.' },
  { value: 'acima-200', label: 'Acima de R$ 200', description: 'Presentes de destaque e reconhecimento.' },
  { value: 'a-definir', label: 'Quero orientação', description: 'O time propõe faixas a partir do objetivo.' },
] as const satisfies ReadonlyArray<{ value: NonNullable<QuoteBriefingDetails['budgetRange']>; label: string; description: string }>;

export const BUDGET_SCOPE_OPTIONS = [
  { value: 'por-pessoa', label: 'Por pessoa' },
  { value: 'total', label: 'Total da ação' },
] as const satisfies ReadonlyArray<{ value: NonNullable<QuoteBriefingDetails['budgetScope']>; label: string }>;

export interface QuoteBriefingValidationError {
  field: 'budgetRange' | 'budgetScope' | 'eventDate';
  message: string;
}

function optionalText(value: unknown, max: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const normalized = value.trim().slice(0, max);
  return normalized || undefined;
}

function optionalValue<Value extends string>(value: unknown, values: Set<Value>): Value | undefined {
  return typeof value === 'string' && values.has(value as Value) ? value as Value : undefined;
}

function optionalDate(value: unknown): string | undefined {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? undefined : value;
}

function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Data em São Paulo (YYYY-MM-DD) — o prazo é comercial, não depende do fuso do navegador. */
export function businessDay(value = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(value);
  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

function isWeekend(date: Date): boolean {
  const weekday = date.getUTCDay();
  return weekday === 0 || weekday === 6;
}

/** Soma dias úteis (segunda a sexta) a uma data comercial. Feriados ficam a cargo do time comercial. */
export function addBusinessDays(dateKey: string, days: number): string {
  const cursor = new Date(`${dateKey}T00:00:00.000Z`);
  let remaining = Math.max(0, Math.trunc(days));
  while (remaining > 0) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    if (!isWeekend(cursor)) remaining -= 1;
  }
  return isoDay(cursor);
}

export interface ShortDeadlineNotice {
  message: string;
  minimumDate: string;
  businessDays: number;
}

/**
 * Aviso de prazo curto: não bloqueia o pedido (a viabilidade é confirmada pelo time),
 * mas deixa claro que a data escolhida está abaixo do prazo de produção do item.
 *
 * UX63/ZD-11: o prazo vem do produto (lead_time_days), nunca de um número genérico.
 * Sem prazo publicado na seleção, não há aviso — inventar valor seria pior que calar.
 */
export function shortDeadlineNotice(
  dateKey: string | undefined,
  today = businessDay(),
  productionBusinessDays?: number | null,
): ShortDeadlineNotice | null {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  if (!productionBusinessDays || !Number.isFinite(productionBusinessDays) || productionBusinessDays < 1) return null;
  const minimumBusinessDays = Math.max(1, Math.trunc(productionBusinessDays));
  const minimumDate = addBusinessDays(today, minimumBusinessDays);
  if (dateKey >= minimumDate) return null;
  const businessDays = minimumBusinessDays === 1 ? '1 dia útil' : `${minimumBusinessDays} dias úteis`;
  return {
    message: `Prazo curto: o prazo de produção desta seleção é de ${businessDays}, então o time confirma a viabilidade e pode sugerir alternativas. O envio da solicitação continua garantido.`,
    minimumDate,
    businessDays: minimumBusinessDays,
  };
}

export function localizedDate(value: string): string {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', dateStyle: 'long' }).format(new Date(`${value}T12:00:00.000Z`));
}

/** Sanitiza o contexto opcional antes de ele sair do navegador. */
export function normalizeQuoteBriefing(value: unknown): QuoteBriefingDetails | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const raw = value as Record<string, unknown>;
  const result: QuoteBriefingDetails = {
    actionName: optionalText(raw.actionName, 100),
    budgetRange: optionalValue(raw.budgetRange, budgetRanges),
    budgetScope: optionalValue(raw.budgetScope, budgetScopes),
    eventDate: optionalDate(raw.eventDate),
    deadlineFlexibility: optionalValue(raw.deadlineFlexibility, deadlineFlexibilities),
    responseChannel: optionalValue(raw.responseChannel, responseChannels),
    brandAssetStatus: optionalValue(raw.brandAssetStatus, brandAssetStatuses),
  };
  return Object.values(result).some(Boolean) ? result : undefined;
}

/** Mantém o contexto útil sem transformar faixas de investimento em preço final. */
export function getQuoteBriefingValidationError(
  value: QuoteBriefingForm,
  desiredDeadline?: string,
  minimumDate?: string,
): QuoteBriefingValidationError | null {
  const normalized = normalizeQuoteBriefing(value);
  if (!normalized) return null;
  if (normalized.budgetRange && normalized.budgetRange !== 'a-definir' && !normalized.budgetScope) {
    return { field: 'budgetScope', message: 'Informe se a faixa de investimento é por pessoa ou para o total da ação.' };
  }
  if (normalized.budgetScope && !normalized.budgetRange) {
    return { field: 'budgetRange', message: 'Escolha também uma faixa de investimento ou deixe os dois campos para conversar com nosso time de especialistas.' };
  }
  if (normalized.eventDate && minimumDate && normalized.eventDate < minimumDate) {
    return { field: 'eventDate', message: 'Escolha uma data de evento a partir de hoje.' };
  }
  if (normalized.eventDate && desiredDeadline && desiredDeadline > normalized.eventDate) {
    return { field: 'eventDate', message: 'A data de recebimento não pode ficar depois da data do evento.' };
  }
  return null;
}

/** Compatibilidade para consumidores que só precisam da mensagem. */
export function quoteBriefingForm(value: unknown): QuoteBriefingForm {
  const normalized = normalizeQuoteBriefing(value);
  return {
    actionName: normalized?.actionName || '',
    budgetRange: normalized?.budgetRange || '',
    budgetScope: normalized?.budgetScope || '',
    eventDate: normalized?.eventDate || '',
    deadlineFlexibility: normalized?.deadlineFlexibility || '',
    responseChannel: normalized?.responseChannel || '',
    brandAssetStatus: normalized?.brandAssetStatus || '',
  };
}

export function quoteBriefingChannelNotice(value: unknown): string {
  const normalized = normalizeQuoteBriefing(value);
  if (!normalized?.responseChannel) return 'Sem preferência de canal: a equipe responde pelo contato que você informou.';
  const label = quoteBriefingLabels.responseChannel[normalized.responseChannel];
  if (normalized.responseChannel === 'sem-preferencia') return 'Sem preferência de canal: a equipe responde pelo contato que você informou.';
  return `A equipe combina os detalhes por ${label} e registra essa preferência no seu orçamento.`;
}

/**
 * Z-218: o briefing acompanha a seleção compartilhada no token do link
 * (`shared/campaignToken.ts`, chave `b`), para que quem abriu o link consiga
 * dizer "aprovo" com o mesmo contexto que o pedido de orçamento carrega.
 * Só o que a pessoa preencheu viaja; o nome da ação é a única linha curta.
 */
export function quoteBriefingForSharing(briefing?: QuoteBriefingDetails): QuoteBriefingDetails | undefined {
  return normalizeQuoteBriefing(briefing);
}

/**
 * Z-218: o briefing do pedido cabe no link compartilhado (`CampaignTokenBriefing`).
 * Assim quem abre o link de aprovacao ve a mesma verba, prazo e canal que a
 * solicitacao de orcamento carrega, sem criar uma segunda tela de briefing.
 */
export function briefingToToken(briefing?: QuoteBriefingDetails | QuoteBriefingForm): CampaignTokenBriefing | undefined {
  const normalized = normalizeQuoteBriefing(briefing);
  if (!normalized) return undefined;
  return {
    ...(normalized.actionName ? { a: normalized.actionName } : {}),
    ...(normalized.budgetRange ? { br: normalized.budgetRange } : {}),
    ...(normalized.budgetScope ? { bs: normalized.budgetScope } : {}),
    ...(normalized.eventDate ? { d: normalized.eventDate } : {}),
    ...(normalized.deadlineFlexibility ? { df: normalized.deadlineFlexibility } : {}),
    ...(normalized.responseChannel ? { rc: normalized.responseChannel } : {}),
    ...(normalized.brandAssetStatus ? { ba: normalized.brandAssetStatus } : {}),
  };
}

export function briefingFromToken(value: unknown): QuoteBriefingDetails | undefined {
  return normalizeQuoteBriefing(value && typeof value === 'object'
    ? {
      actionName: (value as CampaignTokenBriefing).a,
      budgetRange: (value as CampaignTokenBriefing).br,
      budgetScope: (value as CampaignTokenBriefing).bs,
      eventDate: (value as CampaignTokenBriefing).d,
      deadlineFlexibility: (value as CampaignTokenBriefing).df,
      responseChannel: (value as CampaignTokenBriefing).rc,
      brandAssetStatus: (value as CampaignTokenBriefing).ba,
    }
    : undefined);
}

/**
 * Z-218: uma linha so, para a mensagem do WhatsApp — o resumo inteiro nao cabe
 * em conversa. Mostra verba+praca, prazo e canal, nessa ordem de decisao.
 */
export function quoteBriefingLine(briefing?: QuoteBriefingDetails | QuoteBriefingForm): string {
  if (!briefing) return '';
  const verba = briefing.budgetRange
    ? `${quoteBriefingLabels.budgetRange[briefing.budgetRange]}${briefing.budgetScope ? ` ${quoteBriefingLabels.budgetScope[briefing.budgetScope]}` : ''}`
    : '';
  const prazo = briefing.eventDate
    ? `evento em ${localizedDate(briefing.eventDate)}`
    : (briefing.deadlineFlexibility ? quoteBriefingLabels.deadlineFlexibility[briefing.deadlineFlexibility] : '');
  return [verba, prazo, briefing.actionName ? `ação: ${briefing.actionName}` : ''].filter(Boolean).join(' · ');
}

export function quoteBriefingSummary(briefing?: QuoteBriefingDetails): string[] {
  if (!briefing) return [];
  return [
    briefing.actionName ? `Ação: ${briefing.actionName}` : '',
    briefing.budgetRange ? `${quoteBriefingLabels.budgetRange[briefing.budgetRange]}${briefing.budgetScope ? ` ${quoteBriefingLabels.budgetScope[briefing.budgetScope]}` : ''}` : '',
    briefing.eventDate ? `Evento em ${localizedDate(briefing.eventDate)}` : '',
    briefing.deadlineFlexibility ? quoteBriefingLabels.deadlineFlexibility[briefing.deadlineFlexibility] : '',
    briefing.responseChannel ? `Contato por ${quoteBriefingLabels.responseChannel[briefing.responseChannel]}` : '',
    briefing.brandAssetStatus ? quoteBriefingLabels.brandAssetStatus[briefing.brandAssetStatus] : '',
  ].filter(Boolean);
}
