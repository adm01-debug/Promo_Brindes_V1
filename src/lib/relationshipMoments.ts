import { getLocal, removeLocal, setLocal } from './localStore';
import { siteSupabase } from './siteSupabase';
import { runSiteRpc } from './siteRpc';

/**
 * Z-225 (CA030): alem das datas publicas do calendario, a pessoa registra os
 * momentos que so ela conhece -- aniversario de contrato, meta batida,
 * aniversario de casa. `customer_occasion_favorites` nao serve porque so aceita
 * o slug de uma data publica. Logado vai para site_private.customer_moments
 * (RPC save_my_moment); visitante fica neste navegador, como as selecoes.
 */
export const MOMENT_LIMIT = 50;
export const MOMENT_TITLE_MAX = 100;
const STORAGE_KEY = 'relationship-moments';

export interface RelationshipMoment {
  id: string;
  titulo: string;
  /** `YYYY-MM-DD`, sem fuso: o dia do momento e o dia no calendario. */
  data: string;
  remindAt: string | null;
  origem: string | null;
  createdAt: string;
}

export type MomentDraft = {
  titulo: string;
  data: string;
  /** Opcional: nada e enviado sem a pessoa pedir (D7). */
  remindAt?: string | null;
  origem?: string | null;
};

function client() {
  if (!siteSupabase) throw new Error('Entre na sua conta para guardar momentos.');
  return siteSupabase;
}

function rpcError(message?: string): Error {
  if (message?.includes('moment_title_invalid')) return new Error(`Escreva um nome de até ${MOMENT_TITLE_MAX} caracteres, sem quebras de linha.`);
  if (message?.includes('moment_date_invalid')) return new Error('Escolha uma data entre um ano atrás e dez anos à frente.');
  if (message?.includes('moment_origin_invalid')) return new Error('A origem do momento passou de 80 caracteres.');
  if (message?.includes('moment_reminder_invalid')) return new Error('O lembrete não pode estar no passado.');
  if (message?.includes('moment_limit_reached')) return new Error(`Você chegou a ${MOMENT_LIMIT} momentos. Apague um para guardar outro.`);
  if (message?.includes('moment_rate_limited')) return new Error('Aguarde alguns minutos e tente de novo.');
  if (message?.includes('moment_id_invalid')) return new Error('Este momento não foi encontrado. Recarregue a página.');
  if (message?.includes('verified_email_required')) return new Error('Confirme seu e-mail para guardar momentos na conta.');
  if (message?.includes('authentication_required')) return new Error('Sua sessão expirou. Entre de novo para continuar.');
  return new Error('Não foi possível concluir agora. Tente de novo em instantes.');
}

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

function normalizeMoment(value: unknown): RelationshipMoment | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const item = value as Record<string, unknown>;
  if (typeof item.id !== 'string' || typeof item.titulo !== 'string') return null;
  if (typeof item.data !== 'string' || !DATE_KEY.test(item.data)) return null;
  return {
    id: item.id,
    titulo: item.titulo,
    data: item.data,
    remindAt: typeof item.remindAt === 'string' ? item.remindAt : null,
    origem: typeof item.origem === 'string' ? item.origem : null,
    createdAt: String(item.createdAt ?? ''),
  };
}

/** Valida antes de sair do navegador: mesma regra da RPC, mensagem imediata. */
export function validateMomentDraft(draft: MomentDraft, today: Date): string | null {
  const titulo = draft.titulo.trim().replace(/\s+/g, ' ');
  if (titulo.length < 1) return 'Dê um nome ao momento.';
  if (titulo.length > MOMENT_TITLE_MAX) return `O nome vai só até ${MOMENT_TITLE_MAX} caracteres.`;
  if (!DATE_KEY.test(draft.data)) return 'Escolha a data do momento.';
  const parsed = Date.parse(`${draft.data}T00:00:00Z`);
  if (Number.isNaN(parsed)) return 'Essa data não existe no calendário.';
  const day = new Date(parsed);
  const limiteInferior = Date.UTC(today.getUTCFullYear() - 1, today.getUTCMonth(), today.getUTCDate());
  const limiteSuperior = Date.UTC(today.getUTCFullYear() + 10, today.getUTCMonth(), today.getUTCDate());
  if (parsed < limiteInferior || parsed > limiteSuperior) return 'Escolha uma data entre um ano atrás e dez anos à frente.';
  if (draft.remindAt && Date.parse(draft.remindAt) < today.getTime() - 86_400_000) return 'O lembrete não pode estar no passado.';
  return null;
}

/** Mesmo id para o mesmo nome no mesmo dia, igual ao servidor: sem duplicata local. */
export function momentKey(titulo: string, data: string): string {
  return `${data}|${titulo.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR')}`;
}

/**
 * Guarda local do visitante. Reaproveita momentKey para nao duplicar o mesmo
 * nome no mesmo dia, o que mantem os dois caminhos (logado/anonimo) iguais.
 */
function readLocalMoments(): RelationshipMoment[] {
  const raw = getLocal(STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeMoment).filter((item): item is RelationshipMoment => item !== null);
  } catch {
    return [];
  }
}

function writeLocalMoments(moments: RelationshipMoment[]) {
  if (!moments.length) {
    removeLocal(STORAGE_KEY);
    return;
  }
  setLocal(STORAGE_KEY, JSON.stringify(sortMoments(moments)));
}

/** Proximos primeiro dentro do ano; passados vao para o fim sem sumir. */
export function sortMoments(moments: RelationshipMoment[], today = new Date()): RelationshipMoment[] {
  const todayKey = today.toISOString().slice(0, 10);
  return [...moments].sort((a, b) => {
    const aPast = a.data < todayKey;
    const bPast = b.data < todayKey;
    if (aPast !== bPast) return aPast ? 1 : -1;
    if (a.data !== b.data) return a.data < b.data ? -1 : 1;
    return a.titulo.localeCompare(b.titulo, 'pt-BR');
  });
}

export function localMoments(): RelationshipMoment[] {
  return sortMoments(readLocalMoments());
}

export function saveLocalMoment(draft: MomentDraft): RelationshipMoment[] {
  const titulo = draft.titulo.trim().replace(/\s+/g, ' ');
  const current = readLocalMoments();
  const key = momentKey(titulo, draft.data);
  const existing = current.find((moment) => momentKey(moment.titulo, moment.data) === key);
  const next: RelationshipMoment[] = existing
    ? current.map((moment) => (moment === existing ? { ...moment, remindAt: draft.remindAt ?? null, origem: draft.origem ?? null } : moment))    : [
        ...current,
        {
          id: `local-${crypto.randomUUID?.() ?? String(Date.now())}`,
          titulo,
          data: draft.data,
          remindAt: draft.remindAt ?? null,
          origem: draft.origem ?? null,
          createdAt: new Date().toISOString(),
        },
      ];
  writeLocalMoments(next);
  return sortMoments(next);
}

export function removeLocalMoment(id: string): RelationshipMoment[] {
  const next = readLocalMoments().filter((moment) => moment.id !== id);
  writeLocalMoments(next);
  return sortMoments(next);
}

export async function listMyMoments(): Promise<RelationshipMoment[]> {
  const { data, error } = await runSiteRpc(client().rpc('list_my_moments'));
  if (error) throw rpcError(error.message);
  if (!Array.isArray(data)) return [];
  const items = data.map(normalizeMoment).filter((item): item is RelationshipMoment => item !== null);
  return sortMoments(items);
}

export async function saveMyMoment(draft: MomentDraft): Promise<RelationshipMoment> {
  const { data, error } = await runSiteRpc(
    client().rpc('save_my_moment', {
      p_titulo: draft.titulo.trim().replace(/\s+/g, ' '),
      p_data: draft.data,
      p_remind_at: draft.remindAt ?? undefined,
      p_origem: draft.origem ?? undefined,
    }),
  );
  if (error) throw rpcError(error.message);
  const moment = normalizeMoment(data);
  if (!moment) throw new Error('O momento foi gravado, mas não voltou na resposta. Recarregue a página.');
  return moment;
}

export async function deleteMyMoment(id: string): Promise<boolean> {
  const { data, error } = await runSiteRpc(client().rpc('delete_my_moment', { p_id: id }));
  if (error) throw rpcError(error.message);
  return data === true;
}

/** "Contrato assinado em 12/03" -- o rotulo que a lista mostra. */
export function momentDateLabel(data: string, today = new Date()): string {
  const date = new Date(`${data}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return data;
  const format = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', timeZone: 'UTC' });
  const label = format.format(date);
  const todayKey = today.toISOString().slice(0, 10);
  if (data === todayKey) return `Hoje · ${label}`;
  const difference = Math.round((date.getTime() - Date.parse(`${todayKey}T00:00:00Z`)) / 86_400_000);
  if (difference === 1) return `Amanhã · ${label}`;
  if (difference > 1) return `Faltam ${difference} dias · ${label}`;
  return `Aconteceu · ${label}`;
}

/** Origens oferecidas no formulario; texto livre continua aceito pela RPC. */
export const momentOrigins = [
  'contrato',
  'meta',
  'tempo de casa',
  'lancamento',
  'outro',
] as const;

export type MomentOrigin = (typeof momentOrigins)[number];

export const momentOriginLabels: Record<MomentOrigin, string> = {
  contrato: 'Aniversário de contrato',
  meta: 'Meta batida',
  'tempo de casa': 'Tempo de casa',
  lancamento: 'Lançamento',
  outro: 'Outro momento',
};
