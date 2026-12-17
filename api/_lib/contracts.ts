import { ApiError, type FieldIssue, type FieldIssueCode } from './apiError.js';
import { checkLeadShape } from './schemas/lead.js';
import { allowedSiteOrigins } from './siteOrigin.js';
import { isValidCnpj } from '../cnpj.js';
import {
  PRIVACY_NOTICE_VERSION, PREVIOUS_PRIVACY_NOTICE_VERSION, PREVIOUS_PRIVACY_NOTICE_VERSION_ACCEPTED_UNTIL,
  type AcceptedPrivacyNoticeVersion,
} from '../../shared/privacyNotice.js';

export type LeadKind = 'quote' | 'contact';

export interface NormalizedQuoteItem {
  key: string;
  productId: string;
  slug: string;
  name: string;
  sku: string;
  imageUrl: string;
  quantity: number;
  minQuantity: number;
  variantId?: string;
  colorName?: string;
  colorHex?: string;
  decisionGroup: 'primary' | 'alternative';
  kitGroupId?: string;
  kitName?: string;
  kitQuantity?: number;
  unitsPerKit?: number;
  /** Z-174: caixa escolhida, recado da caixa e pedido de embalagem personalizada. */
  kitBoxName?: string;
  kitMessage?: string;
  kitCustomPackaging?: boolean;
}

interface NormalizedConsent {
  accepted: true;
  noticeVersion: AcceptedPrivacyNoticeVersion;
  acceptedAt: string;
}

interface NormalizedCommon {
  submittedAt: string;
  pageUrl: string;
  clientRequestId: string;
  consent: NormalizedConsent;
}

interface NormalizedContactPayload extends NormalizedCommon {
  source: 'site-promo-brindes-contact';
  contact: { name: string; email: string; phone: string; message: string; responseChannel?: 'whatsapp' | 'email' | 'telefone' };
}

export interface NormalizedCampaignBrief {
  source: 'finder' | 'commemorative_date' | 'feed';
  moment?: 'onboarding' | 'evento' | 'relacionamento' | 'reconhecimento' | 'sazonal';
  audience?: 'clientes' | 'colaboradores' | 'lideranca' | 'parceiros' | 'publico-evento';
  scale?: 'ate-50' | '51-200' | '201-500' | '500-mais';
  mood?: 'util' | 'premium' | 'sustentavel' | 'tech' | 'afetivo' | 'divertido';
  occasion?: { id: string; name: string; date: string };
}

export interface NormalizedQuoteBriefing {
  actionName?: string;
  budgetRange?: 'ate-25' | '26-50' | '51-100' | '101-200' | 'acima-200' | 'a-definir';
  budgetScope?: 'por-pessoa' | 'total';
  eventDate?: string;
  deadlineFlexibility?: 'flexivel' | 'data-fixa';
  responseChannel?: 'whatsapp' | 'email' | 'telefone' | 'sem-preferencia';
  brandAssetStatus?: 'logo-pronto' | 'identidade-em-criacao' | 'preciso-de-ajuda';
}

export interface NormalizedQuotePayload extends NormalizedCommon {
  source: 'site-promo-brindes';
  contact: { name: string; company: string; cnpj?: string; sector?: string; email: string; phone: string; city: string; deadline: string; notes: string };
  items: NormalizedQuoteItem[];
  campaign?: NormalizedCampaignBrief;
  briefing?: NormalizedQuoteBriefing;
  notificationPreferences: { emailCopy: true; whatsappCopy: boolean };
}

export type NormalizedLeadPayload = NormalizedQuotePayload | NormalizedContactPayload;

export class RequestValidationError extends ApiError {
  constructor(message: string, status = 400, code = 'invalid_request', fields: FieldIssue[] = [], shape = false) {
    super(message, status, code, fields, shape);
  }
}

/** Rótulos em português usados nas mensagens → caminho do campo no payload (E-003). */
const FIELD_PATHS: Record<string, string> = {
  nome: 'contact.name',
  'e-mail': 'contact.email',
  telefone: 'contact.phone',
  mensagem: 'contact.message',
  empresa: 'contact.company',
  cidade: 'contact.city',
  observações: 'contact.notes',
  'canal de retorno': 'contact.responseChannel',
};

function fieldPath(label: string): string {
  return FIELD_PATHS[label] ?? label;
}

/** Erro de um campo: mensagem idêntica à da v1, mais campo e código para a v2. */
function fieldError(label: string, code: FieldIssueCode, message: string, status = 400, errorCode = 'invalid_request'): RequestValidationError {
  return new RequestValidationError(message, status, errorCode, [{ field: fieldPath(label), code, message }]);
}

function missing(value: unknown): boolean {
  return value === undefined || value === null;
}

function object(value: unknown, field: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    const error = fieldError(field, missing(value) ? 'required' : 'invalid_type', `O campo ${field} é inválido.`);
    if (field === 'payload') throw new RequestValidationError(error.message, 400, 'invalid_request', [], true);
    throw error;
  }
  return value as Record<string, unknown>;
}

function text(value: unknown, field: string, min: number, max: number, optional = false): string {
  if (value == null && optional) return '';
  if (typeof value !== 'string') throw fieldError(field, missing(value) ? 'required' : 'invalid_type', `O campo ${field} é inválido.`);
  const normalized = value.trim();
  if (optional && !normalized) return '';
  if (normalized.length < min || normalized.length > max) {
    throw fieldError(field, normalized.length === 0 ? 'required' : 'out_of_range', `O campo ${field} deve ter entre ${min} e ${max} caracteres.`);
  }
  return normalized;
}

/** Z-251: CNPJ opcional — vazio passa, preenchido precisa ter 14 dígitos válidos. */
function optionalCnpj(value: unknown): string {
  if (value == null) return '';
  if (typeof value !== 'string') throw fieldError('cnpj', 'invalid_type', 'O campo cnpj é inválido.');
  const digits = value.replace(/\D/g, '');
  if (!digits) return '';
  if (!isValidCnpj(digits)) throw fieldError('cnpj', 'invalid_format', 'Esse CNPJ não confere; confira os números.');
  return digits;
}

function boolean(value: unknown, field: string): boolean {  if (typeof value !== 'boolean') throw fieldError(field, missing(value) ? 'required' : 'invalid_type', `O campo ${field} é inválido.`);
  return value;
}

function notificationPreferences(value: unknown): NormalizedQuotePayload['notificationPreferences'] {
  if (value == null) return { emailCopy: true, whatsappCopy: false };
  const raw = object(value, 'notificationPreferences');
  if (raw.emailCopy !== true) throw fieldError('notificationPreferences.emailCopy', 'invalid_value', 'A cópia de confirmação por e-mail é obrigatória para este fluxo.');
  return { emailCopy: true, whatsappCopy: boolean(raw.whatsappCopy, 'notificationPreferences.whatsappCopy') };
}

function email(value: unknown): string {
  const normalized = text(value, 'e-mail', 5, 160).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    throw fieldError('e-mail', 'invalid_format', 'Informe um e-mail válido.');
  }
  return normalized;
}

function phone(value: unknown, required: boolean): string {
  const normalized = text(value, 'telefone', required ? 10 : 0, 24, !required);
  if (normalized && !/^\+?[\d\s().-]+$/.test(normalized)) {
    throw fieldError('telefone', 'invalid_format', 'Informe um telefone válido.');
  }
  const digits = normalized.replace(/\D/g, '');
  if (normalized && (digits.length < 10 || digits.length > 15)) {
    throw fieldError('telefone', 'invalid_format', 'Informe um telefone com DDD válido.');
  }
  return normalized;
}

function isoInstant(value: unknown, field: string): string {
  const normalized = text(value, field, 20, 40);
  const instant = new Date(normalized);
  if (Number.isNaN(instant.getTime())) throw fieldError(field, 'invalid_format', `O campo ${field} é inválido.`);
  const difference = instant.getTime() - Date.now();
  if (difference > 10 * 60_000 || difference < -7 * 24 * 60 * 60_000) {
    throw fieldError(field, 'out_of_range', `O campo ${field} está fora da janela permitida.`);
  }
  return instant.toISOString();
}

function pageUrl(value: unknown): string {
  const normalized = text(value, 'pageUrl', 0, 500, true);
  if (!normalized) return '';
  try {
    const parsed = new URL(normalized);
    if (!['http:', 'https:'].includes(parsed.protocol) || !allowedSiteOrigins().has(parsed.origin)) throw new Error();
    parsed.username = '';
    parsed.password = '';
    parsed.hash = '';
    parsed.search = '';
    return parsed.href;
  } catch {
    throw fieldError('pageUrl', 'invalid_value', 'O campo pageUrl é inválido.');
  }
}

function businessCalendarDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
}

function deadline(value: unknown, path = 'contact.deadline'): string {
  const raise = (code: FieldIssueCode, message: string) => new RequestValidationError(message, 400, 'invalid_request', [{ field: path, code, message }]);
  const normalized = (() => {
    try {
      return text(value, 'prazo', 0, 10, true);
    } catch (error) {
      if (error instanceof RequestValidationError) throw raise(error.fields[0]?.code ?? 'invalid_value', error.message);
      throw error;
    }
  })();
  if (!normalized) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(normalized)) throw raise('invalid_format', 'O campo prazo é inválido.');
  const date = new Date(`${normalized}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== normalized) {
    throw raise('invalid_format', 'O campo prazo é inválido.');
  }
  if (normalized < businessCalendarDate()) {
    throw raise('out_of_range', 'O prazo não pode estar no passado.');
  }
  return normalized;
}

function validCalendarDate(value: string, field: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw fieldError(field, 'invalid_format', `O campo ${field} é inválido.`);
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw fieldError(field, 'invalid_format', `O campo ${field} é inválido.`);
  }
  return value;
}

function optionalEnum<Value extends string>(value: unknown, field: string, values: readonly Value[]): Value | undefined {
  if (value == null || value === '') return undefined;
  if (typeof value !== 'string' || !values.includes(value as Value)) {
    throw fieldError(field, typeof value === 'string' ? 'invalid_value' : 'invalid_type', `O campo ${field} é inválido.`);
  }
  return value as Value;
}

function campaignBrief(value: unknown): NormalizedCampaignBrief | undefined {
  if (value == null) return undefined;
  const raw = object(value, 'campaign');
  const source = optionalEnum(raw.source, 'campaign.source', ['finder', 'commemorative_date', 'feed'] as const);
  if (!source) throw fieldError('campaign.source', 'required', 'O campo campaign.source é inválido.');
  const moment = optionalEnum(raw.moment, 'campaign.moment', ['onboarding', 'evento', 'relacionamento', 'reconhecimento', 'sazonal'] as const);
  const audience = optionalEnum(raw.audience, 'campaign.audience', ['clientes', 'colaboradores', 'lideranca', 'parceiros', 'publico-evento'] as const);
  const scale = optionalEnum(raw.scale, 'campaign.scale', ['ate-50', '51-200', '201-500', '500-mais'] as const);
  const mood = optionalEnum(raw.mood, 'campaign.mood', ['util', 'premium', 'sustentavel', 'tech', 'afetivo', 'divertido'] as const);
  let occasion: NormalizedCampaignBrief['occasion'];
  if (raw.occasion != null) {
    const rawOccasion = object(raw.occasion, 'campaign.occasion');
    const id = text(rawOccasion.id, 'campaign.occasion.id', 2, 80);
    if (!/^[a-z0-9-]+$/i.test(id)) throw fieldError('campaign.occasion.id', 'invalid_format', 'O campo campaign.occasion.id é inválido.');
    occasion = {
      id,
      name: text(rawOccasion.name, 'campaign.occasion.name', 1, 120),
      date: validCalendarDate(text(rawOccasion.date, 'campaign.occasion.date', 10, 10), 'campaign.occasion.date'),
    };
  }
  if (!moment && !audience && !scale && !mood && !occasion) {
    throw fieldError('campaign', 'empty', 'O contexto da campanha está vazio.');
  }
  return { source, moment, audience, scale, mood, occasion };
}

function quoteBriefing(value: unknown): NormalizedQuoteBriefing | undefined {
  if (value == null) return undefined;
  const raw = object(value, 'briefing');
  const actionName = text(raw.actionName, 'briefing.actionName', 0, 100, true) || undefined;
  const budgetRange = optionalEnum(raw.budgetRange, 'briefing.budgetRange', ['ate-25', '26-50', '51-100', '101-200', 'acima-200', 'a-definir'] as const);
  const budgetScope = optionalEnum(raw.budgetScope, 'briefing.budgetScope', ['por-pessoa', 'total'] as const);
  const eventDate = deadline(raw.eventDate, 'briefing.eventDate') || undefined;
  const deadlineFlexibility = optionalEnum(raw.deadlineFlexibility, 'briefing.deadlineFlexibility', ['flexivel', 'data-fixa'] as const);
  const responseChannel = optionalEnum(raw.responseChannel, 'briefing.responseChannel', ['whatsapp', 'email', 'telefone', 'sem-preferencia'] as const);
  const brandAssetStatus = optionalEnum(raw.brandAssetStatus, 'briefing.brandAssetStatus', ['logo-pronto', 'identidade-em-criacao', 'preciso-de-ajuda'] as const);
  if (budgetRange && budgetRange !== 'a-definir' && !budgetScope) {
    throw fieldError('briefing.budgetScope', 'required', 'Informe se a faixa de investimento é por pessoa ou para o total da ação.');
  }
  if (budgetScope && !budgetRange) {
    throw fieldError('briefing.budgetRange', 'required', 'Escolha uma faixa de investimento para o contexto informado.');
  }
  if (!actionName && !budgetRange && !budgetScope && !eventDate && !deadlineFlexibility && !responseChannel && !brandAssetStatus) {
    throw fieldError('briefing', 'empty', 'O complemento do briefing está vazio.');
  }
  return { actionName, budgetRange, budgetScope, eventDate, deadlineFlexibility, responseChannel, brandAssetStatus };
}

function imageUrl(value: unknown, field: string): string {
  const normalized = text(value, field, 0, 1000, true);
  if (!normalized || normalized.startsWith('/')) return normalized;
  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) throw new Error();
    parsed.hash = '';
    return parsed.href;
  } catch {
    throw fieldError(field, 'invalid_format', `O campo ${field} é inválido.`);
  }
}

function colorHex(value: unknown, field: string): string {
  const normalized = text(value, field, 0, 32, true);
  if (normalized && !/^(#[0-9a-f]{3,8}|[a-z]{3,20})$/i.test(normalized)) {
    throw fieldError(field, 'invalid_format', `O campo ${field} é inválido.`);
  }
  return normalized;
}

function variantId(value: unknown, field: string): string | undefined {
  const normalized = text(value, field, 0, 100, true);
  if (normalized && !/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,99}$/.test(normalized)) {
    throw fieldError(field, 'invalid_format', `O campo ${field} é inválido.`);
  }
  return normalized || undefined;
}

function clientRequestId(value: unknown): string {
  const normalized = text(value, 'clientRequestId', 8, 100);
  if (!/^[a-zA-Z0-9][a-zA-Z0-9:._-]*$/.test(normalized)) {
    throw fieldError('clientRequestId', 'invalid_format', 'O campo clientRequestId é inválido.');
  }
  return normalized;
}

function consent(value: unknown) {
  const receipt = object(value, 'consent');
  if (!boolean(receipt.accepted, 'consent.accepted')) {
    throw fieldError('consent', 'consent_required', 'O consentimento de privacidade é obrigatório.', 422, 'consent_required');
  }
  // D8: a vigente é sempre aceita; a anterior só até a mesma data-limite que a
  // migration 20261209180000 grava em site_private.privacy_notice_versions.
  const noticeVersionAccepted = receipt.noticeVersion === PRIVACY_NOTICE_VERSION
    || (receipt.noticeVersion === PREVIOUS_PRIVACY_NOTICE_VERSION
      && Date.now() < new Date(PREVIOUS_PRIVACY_NOTICE_VERSION_ACCEPTED_UNTIL).getTime());
  if (!noticeVersionAccepted) {
    throw fieldError('consent', 'invalid_value', 'A versão do aviso de privacidade é inválida.');
  }
  // E-188: o recibo de consentimento é datado pela hora do servidor. Um
  // acceptedAt enviado pelo cliente só é aceito quando é coerente com o
  // relógio do servidor — relógio adiantado ou valor antigo é descartado, e
  // nunca impede o registro do pedido.
  const clientAcceptedAt = receipt.acceptedAt === undefined
    ? undefined
    : (() => {
      try {
        // O aceite só é plausível no minuto corrente do servidor; qualquer
        // relógio adiantado ou valor antigo do cliente é descartado.
        const parsed = isoInstant(receipt.acceptedAt, 'consent.acceptedAt');
        return Math.abs(new Date(parsed).getTime() - Date.now()) <= 5 * 60_000 ? parsed : undefined;
      } catch {
        return undefined;
      }
    })();
  return {
    accepted: true as const,
    noticeVersion: receipt.noticeVersion as AcceptedPrivacyNoticeVersion,
    acceptedAt: clientAcceptedAt ?? new Date().toISOString(),
  };
}

function integer(value: unknown, field: string, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    const code: FieldIssueCode = missing(value) ? 'required' : typeof value !== 'number' || !Number.isInteger(value) ? 'invalid_type' : 'out_of_range';
    throw fieldError(field, code, `O campo ${field} é inválido.`);
  }
  return value;
}

function quoteItem(value: unknown, index: number): NormalizedQuoteItem {
  const item = object(value, `items[${index}]`);
  const productId = text(item.productId, `items[${index}].productId`, 8, 100);
  if (!/^[a-zA-Z0-9-]+$/.test(productId)) throw fieldError(`items[${index}].productId`, 'invalid_format', `O produto ${index + 1} é inválido.`);
  const quantity = integer(item.quantity, `items[${index}].quantity`, 1, 999_999);
  const minQuantity = integer(item.minQuantity, `items[${index}].minQuantity`, 1, 999_999);
  if (quantity < minQuantity) throw fieldError(`items[${index}].quantity`, 'below_minimum', `A quantidade do produto ${index + 1} está abaixo do mínimo.`);
  const hasKit = ['kitGroupId', 'kitName', 'kitQuantity', 'unitsPerKit'].some((field) => item[field] !== undefined);
  let kit: Pick<NormalizedQuoteItem, 'kitGroupId' | 'kitName' | 'kitQuantity' | 'unitsPerKit' | 'kitBoxName' | 
'kitMessage' | 'kitCustomPackaging'> = {};
  if (hasKit) {
    const kitGroupId = text(item.kitGroupId, `items[${index}].kitGroupId`, 36, 36);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(kitGroupId)) {
      throw fieldError(`items[${index}].kitGroupId`, 'invalid_format', `A composição do produto ${index + 1} é inválida.`);
    }
    const kitName = text(item.kitName, `items[${index}].kitName`, 1, 100);
    const kitQuantity = integer(item.kitQuantity, `items[${index}].kitQuantity`, 1, 999_999);
    const unitsPerKit = integer(item.unitsPerKit, `items[${index}].unitsPerKit`, 1, 100);
    if (quantity !== kitQuantity * unitsPerKit) throw fieldError(`items[${index}].quantity`, 'invalid_value', `A aritmética do kit no produto ${index + 1} é inválida.`);
    // Z-174: opcionais e curtos. Ausentes no payload antigo, nunca obrigatorios.
    const kitBoxName = item.kitBoxName === undefined ? undefined
      : text(item.kitBoxName, `items[${index}].kitBoxName`, 1, 60);
    const kitMessage = item.kitMessage === undefined ? undefined
      : text(item.kitMessage, `items[${index}].kitMessage`, 1, 140);
    kit = {
      kitGroupId, kitName, kitQuantity, unitsPerKit,
      ...(kitBoxName ? { kitBoxName } : {}),
      ...(kitMessage ? { kitMessage } : {}),
      ...(item.kitCustomPackaging === true ? { kitCustomPackaging: true } : {}),
    };
  }
  return {
    key: text(item.key, `items[${index}].key`, 1, 220),
    productId,
    slug: text(item.slug, `items[${index}].slug`, 1, 180),
    name: text(item.name, `items[${index}].name`, 1, 240),
    sku: text(item.sku, `items[${index}].sku`, 1, 120),
    imageUrl: imageUrl(item.imageUrl, `items[${index}].imageUrl`),
    quantity,
    minQuantity,
    variantId: variantId(item.variantId, `items[${index}].variantId`),
    colorName: text(item.colorName, `items[${index}].colorName`, 0, 120, true) || undefined,
    colorHex: colorHex(item.colorHex, `items[${index}].colorHex`) || undefined,
    decisionGroup: optionalEnum(item.decisionGroup, `items[${index}].decisionGroup`, ['primary', 'alternative'] as const) || 'primary',
    ...kit,
  };
}

/**
 * E-005: acumula os erros de campo na ordem em que a validação sempre os
 * avaliou. A v1 continua recebendo exatamente o primeiro erro (mesma mensagem,
 * status e código de antes); a v2 recebe todos em `fields`.
 */
class IssueCollector {
  private readonly errors: RequestValidationError[] = [];

  run<T>(validate: () => T): T | undefined {
    try {
      return validate();
    } catch (error) {
      if (error instanceof RequestValidationError && !error.shape) {
        this.errors.push(error);
        return undefined;
      }
      throw error;
    }
  }

  get empty(): boolean {
    return this.errors.length === 0;
  }

  throwIfAny(): void {
    const first = this.errors[0];
    if (!first) return;
    const fields = this.errors.flatMap((error) => error.fields.length
      ? error.fields
      : [{ field: 'payload', code: 'invalid_value' as const, message: error.message }]);
    throw new RequestValidationError(first.message, first.status, first.code, fields);
  }
}

/**
 * E-006/E-007: o schema Zod confere a forma do payload. A resposta em produção
 * continua a do normalizador (paridade garantida pelos testes); `LEAD_SCHEMA_STRICT=1`
 * faz o schema decidir, para o corte ser verificável e reversível.
 */
function shapeIssues(kind: LeadKind, body: unknown): FieldIssue[] {
  const shape = checkLeadShape(kind, body);
  // O build da Vercel compila a função isolada e não estreita a união aqui;
  // o cast só nomeia o ramo de falha, que `ok: true` já descartou.
  if (shape.ok) return [];
  const failure = shape as { field: string; message: string };
  const fields: FieldIssue[] = [{ field: failure.field, code: 'invalid_value', message: failure.message }];
  if (process.env.LEAD_SCHEMA_STRICT === '1') {
    throw new RequestValidationError('O payload da solicitação é inválido.', 400, 'invalid_request', fields);
  }
  return fields;
}

export function normalizeLeadPayload(kind: LeadKind, body: unknown): NormalizedLeadPayload {
  if (process.env.LEAD_SCHEMA_STRICT === '1') shapeIssues(kind, body);
  const payload = object(body, 'payload');
  const issues = new IssueCollector();
  const contact = issues.run(() => object(payload.contact, 'contact')) ?? {};
  // E-188: o instante do envio também é datado pelo servidor; a janela retroativa
  // do cliente continua validada para não aceitar formulário de dias atrás.
  issues.run(() => isoInstant(payload.submittedAt, 'submittedAt'));
  const submittedAt = new Date().toISOString();
  const normalizedPageUrl = issues.run(() => pageUrl(payload.pageUrl));
  const normalizedClientRequestId = issues.run(() => clientRequestId(payload.clientRequestId));
  const normalizedConsent = issues.run(() => consent(payload.consent));

  if (kind === 'contact') {
    issues.run(() => {
      if (payload.source !== 'site-promo-brindes-contact') throw fieldError('source', 'invalid_value', 'A origem da solicitação é inválida.');
    });
    const responseChannel = issues.run(() => optionalEnum(contact.responseChannel, 'canal de retorno', ['whatsapp', 'email', 'telefone', 'sem-preferencia'] as const));
    const name = issues.run(() => text(contact.name, 'nome', 2, 100));
    const normalizedEmail = issues.run(() => email(contact.email));
    const normalizedPhone = issues.run(() => phone(contact.phone, false));
    // D6: telefone passa a ser obrigatório quando o canal escolhido é WhatsApp ou telefone.
    issues.run(() => {
      const phoneProvided = typeof contact.phone === 'string' && contact.phone.trim().length > 0;
      if (!phoneProvided && (responseChannel === 'whatsapp' || responseChannel === 'telefone')) {
        throw fieldError('telefone', 'required', 'Informe um telefone com DDD para o canal escolhido, ou escolha outro canal.');
      }
    });
    const message = issues.run(() => text(contact.message, 'mensagem', 0, 800, true));
    issues.throwIfAny();
    return {
      submittedAt: submittedAt!,
      pageUrl: normalizedPageUrl!,
      clientRequestId: normalizedClientRequestId!,
      consent: normalizedConsent!,
      source: 'site-promo-brindes-contact',
      contact: {
        name: name!,
        email: normalizedEmail!,
        phone: normalizedPhone!,
        message: message!,
        responseChannel: responseChannel === 'sem-preferencia' ? undefined : responseChannel,
      },
    };
  }

  issues.run(() => {
    if (payload.source !== 'site-promo-brindes') throw fieldError('source', 'invalid_value', 'A origem da solicitação é inválida.');
  });
  const rawItems = issues.run(() => {
    if (!Array.isArray(payload.items) || payload.items.length < 1 || payload.items.length > 50) {
      throw fieldError('items', Array.isArray(payload.items) ? (payload.items.length ? 'out_of_range' : 'required') : (missing(payload.items) ? 'required' : 'invalid_type'), 'O orçamento deve conter entre 1 e 50 produtos.');
    }
    return payload.items as unknown[];
  });
  const normalizedBriefing = issues.run(() => quoteBriefing(payload.briefing));
  const normalizedDeadline = issues.run(() => deadline(contact.deadline));
  issues.run(() => {
    if (normalizedBriefing?.eventDate && normalizedDeadline && normalizedDeadline > normalizedBriefing.eventDate) {
      throw fieldError('contact.deadline', 'out_of_range', 'A data de recebimento não pode ficar depois da data do evento.');
    }
  });
  const mappedItems = (rawItems ?? []).map((item, index) => issues.run(() => quoteItem(item, index)));
  const items = mappedItems.filter((item): item is NormalizedQuoteItem => item !== undefined);
  if (rawItems && items.length === rawItems.length) {
    issues.run(() => {
      const logicalReferences = new Set<string>();
      items.forEach((item, index) => {
        const variantReference = item.variantId
          ? `variant:${item.variantId.toLowerCase()}`
          : `color:${(item.colorName || '').trim().normalize('NFC').toLocaleLowerCase('pt-BR') || 'sem-cor'}`;
        const logicalReference = `${item.productId.toLowerCase()}::${variantReference}`;
        if (logicalReferences.has(logicalReference)) {
          throw fieldError(`items[${index}]`, 'duplicate', 'A seleção contém o mesmo produto e variante mais de uma vez.', 422, 'duplicate_quote_item');
        }
        logicalReferences.add(logicalReference);
      });
    });
    issues.run(() => {
      const kitGroups = new Map<string, { name: string; quantity: number; count: number }>();
      items.forEach((item, index) => {
        if (!item.kitGroupId) return;
        const group = kitGroups.get(item.kitGroupId);
        if (group && (group.name !== item.kitName || group.quantity !== item.kitQuantity)) {
          throw fieldError(`items[${index}]`, 'invalid_value', 'Os componentes do kit precisam usar o mesmo nome e a mesma quantidade de conjuntos.');
        }
        kitGroups.set(item.kitGroupId, { name: item.kitName!, quantity: item.kitQuantity!, count: (group?.count || 0) + 1 });
      });
      if (Array.from(kitGroups.values()).some((group) => group.count < 2)) {
        throw fieldError('items', 'invalid_value', 'Cada kit precisa ter pelo menos dois componentes.');
      }
    });
  }
  const name = issues.run(() => text(contact.name, 'nome', 2, 100));
  const company = issues.run(() => text(contact.company, 'empresa', 2, 150));
  // Z-251: CNPJ e setor são opcionais; CNPJ válido guarda só os dígitos.
  const cnpj = issues.run(() => optionalCnpj(contact.cnpj));
  const sector = issues.run(() => text(contact.sector, 'setor', 0, 120, true));
  const normalizedEmail = issues.run(() => email(contact.email));
  const normalizedPhone = issues.run(() => phone(contact.phone, true));
  const city = issues.run(() => text(contact.city, 'cidade', 0, 100, true));
  const notes = issues.run(() => text(contact.notes, 'observações', 0, 800, true));
  const campaign = issues.run(() => campaignBrief(payload.campaign));
  const preferences = issues.run(() => notificationPreferences(payload.notificationPreferences));
  issues.throwIfAny();
  return {
    submittedAt: submittedAt!,
    pageUrl: normalizedPageUrl!,
    clientRequestId: normalizedClientRequestId!,
    consent: normalizedConsent!,
    source: 'site-promo-brindes',
    contact: {
      name: name!,
      company: company!,
      ...(cnpj ? { cnpj } : {}),
      ...(sector ? { sector } : {}),
      email: normalizedEmail!,
      phone: normalizedPhone!,
      city: city!,
      deadline: normalizedDeadline!,
      notes: notes!,
    },
    items,
    campaign,
    briefing: normalizedBriefing,
    notificationPreferences: preferences!,
  };
}
