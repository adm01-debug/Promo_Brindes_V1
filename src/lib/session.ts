// Z-019: medir "o visitante voltou" sem cookie e sem identificador. O analytics
// do site não tem cookie nem id de usuário; a única memória é a data da primeira
// visita guardada no navegador (`pb:returning`), que não identifica ninguém e
// expira em 12 meses — o evento que sai daqui só leva `retorno` e uma faixa de dias.
import { getLocal, setLocal, removeLocal } from './localStore';
import { trackFunnelEvent, type ReturnDayBand, type SessionReturn } from './analytics';

/** Y16: sessão nova depois de 30 min sem interação, ou em aba nova. */
export const SESSION_IDLE_MS = 30 * 60 * 1000;
/** A data da primeira visita precisa sobreviver à faixa "31+", por isso um ano. */
export const RETURNING_TTL_MS = 365 * 24 * 60 * 60 * 1000;
/** Chaves dentro do prefixo `pb:` do localStore. */
export const RETURNING_KEY = 'returning';
export const SESSION_KEY = 'session';
const SESSION_TAB_KEY = 'pb:session-tab';
/** Evita escrever no storage a cada toque: uma gravação por minuto basta. */
const ACTIVITY_WRITE_MS = 60 * 1000;

const DAY_MS = 24 * 60 * 60 * 1000;

interface SessionState {
  startedAt: number;
  lastActivityAt: number;
}

/** A sessão vive na aba (sessionStorage); aba nova começa sessão nova. */
function readSession(): SessionState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_TAB_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SessionState;
    if (typeof parsed?.startedAt !== 'number' || typeof parsed?.lastActivityAt !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeSession(state: SessionState): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(SESSION_TAB_KEY, JSON.stringify(state));
  } catch {
    // Webview restrita e cota cheia: sem sessão gravada, a próxima navegação
    // conta como sessão nova. Perder uma medição é melhor do que quebrar a tela.
  }
}

/** `1-7`, `8-30` ou `31+` dias desde a primeira visita. */
export function returnDayBand(days: number): ReturnDayBand {
  if (days <= 7) return '1-7';
  if (days <= 30) return '8-30';
  return '31+';
}

/**
 * Retorno do visitante. Primeira visita: `{ retorno: 'nao' }` e a data é gravada.
 * Visita seguinte: `{ retorno: 'sim', faixa_dias }`.
 */
export function returnState(now: number = Date.now()): { retorno: SessionReturn; faixa_dias?: ReturnDayBand } {
  const firstSeen = getLocal(RETURNING_KEY);
  const firstSeenAt = firstSeen ? Date.parse(firstSeen) : Number.NaN;
  if (!Number.isFinite(firstSeenAt)) {
    setLocal(RETURNING_KEY, new Date(now).toISOString(), RETURNING_TTL_MS);
    return { retorno: 'nao' };
  }
  const days = Math.floor(Math.max(0, now - firstSeenAt) / DAY_MS);
  // Mesmo dia ainda é primeira visita: quem recarrega a página não "voltou".
  if (days < 1) return { retorno: 'nao' };
  return { retorno: 'sim', faixa_dias: returnDayBand(days) };
}

/** Verdadeiro quando não existe sessão viva nesta aba. */
export function needsNewSession(now: number = Date.now()): boolean {
  const current = readSession();
  if (!current) return true;
  return now - current.lastActivityAt >= SESSION_IDLE_MS;
}

/** Marca atividade; a sessão só reinicia quando o intervalo de 30 min passou. */
export function markSessionActivity(now: number = Date.now()): void {
  const current = readSession();
  if (!current) {
    writeSession({ startedAt: now, lastActivityAt: now });
    return;
  }
  const sameSession = now - current.lastActivityAt < SESSION_IDLE_MS;
  if (sameSession && now - current.lastActivityAt < ACTIVITY_WRITE_MS) return;
  writeSession({ startedAt: sameSession ? current.startedAt : now, lastActivityAt: now });
}

/**
 * Emite `session_start` uma única vez por sessão (nunca por página) e devolve se
 * emitiu. Chamar de novo na mesma sessão não faz nada.
 */
export function trackSessionStartOnce(now: number = Date.now()): boolean {
  if (!needsNewSession(now)) {
    markSessionActivity(now);
    return false;
  }
  const state = returnState(now);
  markSessionActivity(now);
  trackFunnelEvent('session_start', state.faixa_dias ? state : { retorno: state.retorno });
  return true;
}

/** Apaga a memória de retorno (botão de apagar dados locais, Z-013). */
export function clearReturning(): void {
  removeLocal(RETURNING_KEY);
  removeLocal(SESSION_KEY);
}
