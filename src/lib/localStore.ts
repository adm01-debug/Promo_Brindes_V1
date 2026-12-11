// Z-013: tudo que o site guarda de anônimo no navegador tem prefixo e prazo.
// Antes desta etapa cada módulo escolhia o próprio prefixo (`promo-brindes:`,
// `pb-`, nenhum) e nada expirava: uma chave de 2024 continuava valendo em 2026.
// Aqui o prefixo é único (`pb:`) e o padrão é expirar em 30 dias. A varredura de
// expirados roda na carga do módulo, então visita nova já limpa o que venceu.
//
// I20/A03: webview restrita e cota cheia fazem `localStorage` lançar exceção até
// no acesso. Nenhuma tela pode quebrar por isso: quando o storage real falha,
// este módulo cai para memória da sessão e avisa uma única vez no console.

const PREFIX = 'pb:';
const TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface Envelope {
  v: string;
  e: number;
}

const memory = new Map<string, Envelope>();
let fallbackWarned = false;
let storageBroken = false;

function rawStorage(): Storage | null {
  if (storageBroken) return null;
  if (typeof window === 'undefined') return null;
  try {
    const storage = window.localStorage;
    // Só o acesso não prova que grava: webview restrita lança no setItem.
    storage.setItem(`${PREFIX}__probe`, '1');
    storage.removeItem(`${PREFIX}__probe`);
    return storage;
  } catch {
    storageBroken = true;
    if (!fallbackWarned) {
      fallbackWarned = true;
      console.warn('[localStore] localStorage indisponível; usando memória desta sessão.');
    }
    return null;
  }
}

function keyOf(key: string): string {
  return key.startsWith(PREFIX) ? key : `${PREFIX}${key}`;
}

function parse(value: string | null): Envelope | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as Envelope;
    if (typeof parsed?.v !== 'string' || typeof parsed?.e !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getLocal(key: string): string | null {
  const full = keyOf(key);
  const storage = rawStorage();
  const envelope = storage ? parse(storage.getItem(full)) : (memory.get(full) ?? null);
  if (!envelope) {
    if (!storage) memory.delete(full);
    return null;
  }
  if (envelope.e <= Date.now()) {
    if (storage) storage.removeItem(full);
    memory.delete(full);
    return null;
  }
  return envelope.v;
}

export function setLocal(key: string, value: string, ttlMs: number = TTL_MS): void {
  const full = keyOf(key);
  const envelope: Envelope = { v: value, e: Date.now() + Math.max(0, ttlMs) };
  const storage = rawStorage();
  memory.set(full, envelope);
  if (!storage) return;
  try {
    storage.setItem(full, JSON.stringify(envelope));
  } catch {
    // Cota cheia no meio da sessão: memória continua servindo até o recarregar.
    memory.set(full, envelope);
  }
}

export function removeLocal(key: string): void {
  const full = keyOf(key);
  memory.delete(full);
  try {
    rawStorage()?.removeItem(full);
  } catch {
    /* storage indisponível: só a memória importava */
  }
}

/** Varredura de expirados, chamada na carga do módulo e ao abrir a área privada. */
export function sweepExpiredLocal(now: number = Date.now()): number {
  let removed = 0;
  for (const [full, envelope] of [...memory]) {
    if (envelope.e <= now) {
      memory.delete(full);
      removed += 1;
    }
  }
  const storage = rawStorage();
  if (!storage) return removed;
  try {
    for (let index = storage.length - 1; index >= 0; index -= 1) {
      const full = storage.key(index);
      if (!full?.startsWith(PREFIX)) continue;
      const envelope = parse(storage.getItem(full));
      if (envelope && envelope.e > now) continue;
      storage.removeItem(full);
      removed += 1;
    }
  } catch {
    /* storage quebrou no meio da varredura: o que já saiu, saiu */
  }
  return removed;
}

/** Botão "apagar meus dados locais" (personalDataReset) alcança o prefixo inteiro. */
export function clearLocalPrefix(): number {
  const before = memory.size;
  memory.clear();
  const storage = rawStorage();
  if (!storage) return before;
  const doomed: string[] = [];
  try {
    for (let index = 0; index < storage.length; index += 1) {
      const full = storage.key(index);
      if (full?.startsWith(PREFIX)) doomed.push(full);
    }
    for (const full of doomed) storage.removeItem(full);
  } catch {
    /* nada a fazer: o que sobrou sai na próxima varredura */
  }
  return doomed.length;
}

export const LOCAL_STORE_PREFIX = PREFIX;
export const LOCAL_STORE_TTL_MS = TTL_MS;
sweepExpiredLocal();
