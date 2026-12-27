/** E-001 — `zod` é dependência direta desde a E-011; toda validação de API usa `zod`. */
import { z } from 'zod';
import { allowedSiteOrigins } from '../siteOrigin.js';
import { PRIVACY_NOTICE_VERSION, PREVIOUS_PRIVACY_NOTICE_VERSIONS, type PreviousPrivacyNoticeVersion } from '../../../shared/privacyNotice.js';
import { emailIsValid, PHONE_MAX_CHARS } from '../../../shared/contactRules.js';

/**
 * E-006/E-007: espelho em Zod das regras de `NormalizedQuotePayload` e
 * `NormalizedContactPayload` (`api/_lib/contracts.ts`). As mensagens em
 * português continuam no `contracts.ts`; aqui só vive a forma do payload.
 */
const MAX = { name: 100, company: 150, message: 800, phoneChars: PHONE_MAX_CHARS, quantity: 999_999 } as const;

const calendarDate = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
});

const imageUrl = z.union([
  z.string().trim().refine((value) => value === '' || value.startsWith('/')),
  z.string().trim().pipe(z.url()).refine((value) => {
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
    } catch {
      return false;
    }
  }),
]);

const colorHex = z.string().trim().refine((value) => !value || /^(#[0-9a-f]{3,8}|[a-z]{3,20})$/i.test(value));

const variantId = z.string().trim().max(100).refine((value) => !value || /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,99}$/.test(value));

/** Referência enviada pelo navegador: vira `new Date()` no normalizador por E-188. */
const instanteEnviado = z.string().trim().min(20).max(40).refine((value) => !Number.isNaN(new Date(value).getTime()));

export const leadConsentSchema = z.object({
  accepted: z.literal(true),
  // D8: a forma aceita a vigente e as anteriores; a data-limite de cada uma é
  // responsabilidade do normalizador (api/_lib/contracts.ts), não do schema.
  noticeVersion: z.enum([PRIVACY_NOTICE_VERSION, ...(Object.keys(PREVIOUS_PRIVACY_NOTICE_VERSIONS) as PreviousPrivacyNoticeVersion[])]),
  acceptedAt: instanteEnviado.optional(),
});

const contactFields = {
  name: z.string().trim().min(2).max(MAX.name),
  // E-166: mesma regra do front (`shared/contactRules.ts`), senão o formulário
  // aceita o que a função recusa e o visitante só descobre no envio.
  email: z.string().trim().min(5).max(160).refine(emailIsValid, { message: 'E-mail inválido.' }),
  phone: z.string().trim().max(MAX.phoneChars).refine((value) => !value || /^\+?[\d\s().-]+$/.test(value)),
};

const quoteItemSchema = z.looseObject({
  key: z.string().trim().min(1).max(220),
  productId: z.string().trim().regex(/^[a-zA-Z0-9-]+$/),
  slug: z.string().trim().min(1).max(180),
  name: z.string().trim().min(1).max(240),
  sku: z.string().trim().min(1).max(120),
  imageUrl,
  quantity: z.number().int().min(1).max(MAX.quantity),
  minQuantity: z.number().int().min(1).max(MAX.quantity),
  variantId: variantId.optional(),
  colorName: z.string().trim().max(120).optional(),
  colorHex: colorHex.optional(),
  decisionGroup: z.enum(['primary', 'alternative']).optional(),
  kitGroupId: z.uuid().optional(),
  kitName: z.string().trim().min(1).max(100).optional(),
  kitQuantity: z.number().int().min(1).max(MAX.quantity).optional(),
  unitsPerKit: z.number().int().min(1).max(100).optional(),
  kitBoxName: z.string().trim().min(1).max(60).optional(),
  kitMessage: z.string().trim().min(1).max(140).optional(),
  kitCustomPackaging: z.boolean().optional(),
}).refine(
  (item) => item.quantity >= item.minQuantity,
  { path: ['quantity'], message: 'A quantidade está abaixo do mínimo.' },
);

const campaignSchema = z.object({
  source: z.enum(['finder', 'commemorative_date', 'feed']),
  moment: z.enum(['onboarding', 'evento', 'relacionamento', 'reconhecimento', 'sazonal']).optional(),
  audience: z.enum(['clientes', 'colaboradores', 'lideranca', 'parceiros', 'publico-evento']).optional(),
  scale: z.enum(['ate-50', '51-200', '201-500', '500-mais']).optional(),
  mood: z.enum(['util', 'premium', 'sustentavel', 'tech', 'afetivo', 'divertido']).optional(),
  occasion: z.object({
    id: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/i),
    name: z.string().trim().min(1).max(120),
    date: calendarDate,
  }).optional(),
});

const briefingSchema = z.object({
  actionName: z.string().trim().max(100).optional(),
  budgetRange: z.enum(['ate-25', '26-50', '51-100', '101-200', 'acima-200', 'a-definir']).optional(),
  budgetScope: z.enum(['por-pessoa', 'total']).optional(),
  eventDate: calendarDate.optional(),
  deadlineFlexibility: z.enum(['flexivel', 'data-fixa']).optional(),
  responseChannel: z.enum(['whatsapp', 'email', 'telefone', 'sem-preferencia']).optional(),
  brandAssetStatus: z.enum(['logo-pronto', 'identidade-em-criacao', 'preciso-de-ajuda']).optional(),
});

const pageUrlSchema = z.string().trim().max(500).refine((value) => {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return ['http:', 'https:'].includes(parsed.protocol) && allowedSiteOrigins().has(parsed.origin);
  } catch {
    return false;
  }
});

const commonFields = {
  submittedAt: instanteEnviado,
  pageUrl: pageUrlSchema,
  clientRequestId: z.string().trim().min(8).max(100).regex(/^[a-zA-Z0-9][a-zA-Z0-9:._-]*$/),
  consent: leadConsentSchema,
};

/** E-006: payload do pedido de orçamento. */
export const quotePayloadSchema = z.looseObject({
  ...commonFields,
  source: z.literal('site-promo-brindes'),
  contact: z.looseObject({
    ...contactFields,
    phone: contactFields.phone.min(10),
    company: z.string().trim().min(2).max(MAX.company),
    city: z.string().trim().max(100).optional(),
    deadline: calendarDate.optional(),
    notes: z.string().trim().max(MAX.message).optional(),
  }),
  items: z.array(quoteItemSchema).min(1).max(50),
  campaign: campaignSchema.optional(),
  briefing: briefingSchema.optional(),
  notificationPreferences: z.looseObject({
    emailCopy: z.literal(true).optional(),
    whatsappCopy: z.boolean(),
  }).optional(),
});

/** E-007: payload do pedido de contato. */
export const contactPayloadSchema = z.looseObject({
  ...commonFields,
  source: z.literal('site-promo-brindes-contact'),
  contact: z.looseObject({
    ...contactFields,
    message: z.string().trim().max(MAX.message).optional(),
    responseChannel: z.enum(['whatsapp', 'email', 'telefone', 'sem-preferencia']).optional(),
  }).refine(
    // D6: telefone passa a ser obrigatório quando o canal escolhido é WhatsApp ou telefone.
    (contact) => !(['whatsapp', 'telefone'] as const).includes(contact.responseChannel as never) || Boolean(contact.phone),
    { path: ['phone'], message: 'Informe um telefone com DDD para o canal escolhido, ou escolha outro canal.' },
  ),
});

/** Resultado do parse da forma: `ok: false` traz o caminho do primeiro campo inválido. */
export type LeadShapeResult =
  | { ok: true }
  | { ok: false; field: string; message: string };

function firstIssue(error: z.ZodError): { field: string; message: string } {
  const issue = error.issues[0];
  const path = issue?.path.map(String).join('.') || 'payload';
  return { field: path, message: issue?.message ?? 'O payload é inválido.' };
}

export function checkLeadShape(kind: 'quote' | 'contact', body: unknown): LeadShapeResult {
  const result = (kind === 'quote' ? quotePayloadSchema : contactPayloadSchema).safeParse(body);
  return result.success ? { ok: true } : { ok: false, ...firstIssue(result.error) };
}
