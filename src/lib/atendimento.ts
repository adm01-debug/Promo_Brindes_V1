/**
 * Z-220: quem atende você. Fonte única do bloco de atendimento da pagina de
 * contato.
 *
 * - `content/atendimento.json` traz a foto e o primeiro nome de quem atende,
 *   somente com autorizacao por escrito (D12). Sem o arquivo, ou sem
 *   autorizacao registrada, o bloco do nome nao aparece.
 * - A nota do Google so entra quando lida por `scripts/google-rating.mjs`
 *   (Places API, semanal). Nota digitada a mao nunca e exibida; leitura com
 *   mais de 30 dias tambem some (G19).
 * - Horario e prazo vem de `shared/businessHours` e `commercialSla` (D12, D4).
 */
import { BUSINESS_CLOSE_HOUR, BUSINESS_OPEN_HOUR } from '../../shared/businessHours';
import { FIRST_REPLY_SLA_BUSINESS_HOURS } from './commercialSla';
import atendimentoData from '../../content/atendimento.json';
export const GOOGLE_RATING_MAX_AGE_DAYS = 30;
export const GOOGLE_RATING_MIN_COUNT = 1;

export interface WhoAnswersPerson {
  name: string;
  role: string;
  photo: string | null;
  /** Nome do arquivo de autorizacao por escrito em `content/` (D12). */
  consent: string;
}

export interface GoogleRating {
  /** Nota media do perfil, 1 a 5. */
  rating: number;
  count: number;
  /** Link do perfil no Google. */
  profileUrl: string;
  /** ISO da ultima leitura feita pelo script semanal. */
  readAt: string;
  /** `places_api` = lido pelo script; qualquer outro valor nao e exibido. */
  source: string;
}

const CONSENT_PATTERN = /\.(pdf|txt|md)$/i;
const PROFILE_URL_PATTERN = /^https:\/\/[a-z.]*google\.[a-z.]+\//i;

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function asText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** Primeiro nome, que e o que a pagina mostra (G03). */
export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? '';
}

/**
 * Devolve a pessoa que atende ou `null` quando falta nome, foto ou
 * autorizacao por escrito no `content` (Z-220).
 */
export function whoAnswersPerson(raw: unknown = atendimentoData): WhoAnswersPerson | null {
  const root = asRecord(raw);
  const source = asRecord(root?.whoAnswers);
  if (!source) return null;
  const name = asText(source.name);
  const consent = asText(source.consent);
  const photo = asText(source.photo);
  if (!name || !CONSENT_PATTERN.test(consent) || !photo) return null;
  return {
    name,
    role: asText(source.role),
    photo: photo.startsWith('/') ? photo : null,
    consent,
  };
}

/**
 * Nota do Google valida agora, ou `null` quando a leitura tem mais de 30
 * dias, nao veio do script semanal, a nota esta fora de 1..5 ou nao ha
 * contagem de avaliacoes (G19: sem dado confiavel, o bloco some).
 */
export function googleRating(raw: unknown = atendimentoData, now: number = Date.now()): GoogleRating | null {
  const root = asRecord(raw);
  const source = asRecord(root?.google);
  if (!source) return null;
  if (asText(source.source) !== 'places_api') return null;
  const rating = typeof source.rating === 'number' ? source.rating : Number.NaN;
  const count = typeof source.count === 'number' ? source.count : Number.NaN;
  const profileUrl = asText(source.profileUrl);
  const readAt = asText(source.readAt);
  const readMs = Date.parse(readAt);
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) return null;
  if (!Number.isFinite(count) || count < GOOGLE_RATING_MIN_COUNT) return null;
  if (!PROFILE_URL_PATTERN.test(profileUrl)) return null;
  if (Number.isNaN(readMs)) return null;
  const ageDays = (now - readMs) / 86_400_000;
  if (ageDays < 0 || ageDays > GOOGLE_RATING_MAX_AGE_DAYS) return null;
  return { rating, count, profileUrl, readAt, source: 'places_api' };
}

/** Horario oficial (D12) em texto curto. */
export function businessHoursLabel(): string {
  return `segunda a sexta, das ${BUSINESS_OPEN_HOUR}h às ${BUSINESS_CLOSE_HOUR}h`;
}

/** Prazo de primeira resposta (D4). */
export function firstReplyLabel(): string {
  return `respondemos em até ${FIRST_REPLY_SLA_BUSINESS_HOURS} horas úteis`;
}
