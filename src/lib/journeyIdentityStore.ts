/**
 * Z-250: a identidade que o site lembra — nome e empresa de quem já está na
 * conta têm precedência sobre o que foi digitado no aparelho (Z-058), para o
 * feed e o quiz não pedirem de novo o que a conta já sabe.
 */
import { fetchMyDataAccess } from './customerAccount';
import { loadJourneyIdentity, type JourneyIdentity } from './feedJourneyIdentity';

const KEY = 'feed:jornada-conta';

/** Lido uma vez por sessão de aba: o feed monta um item por vez e cada um
 * consultaria o servidor de novo sem necessidade. */
let emMemoria: { name?: string; company?: string } | null = null;
let carregando: Promise<void> | null = null;

function limpo(valor: string | null | undefined): string | undefined {
  const texto = (valor ?? '').trim().replace(/\s+/g, ' ');
  return texto ? texto.slice(0, 80) : undefined;
}

/** Guarda a identidade vinda da conta (chamada quando o perfil é carregado). */
export function rememberAccountIdentity(perfil: { displayName: string | null; company: string | null } | null): void {
  emMemoria = perfil ? { name: limpo(perfil.displayName), company: limpo(perfil.company) } : {};
}

function lerDaSessao(): { name?: string; company?: string } {
  try {
    const bruto = sessionStorage.getItem(KEY);
    return bruto ? (JSON.parse(bruto) as { name?: string; company?: string }) : {};
  } catch {
    return {};
  }
}

function gravarNaSessao(valor: { name?: string; company?: string }): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(valor));
  } catch {
    /* navegador sem storage: segue com a memória desta tela. */
  }
}

/**
 * Carrega o perfil da conta quando há sessão e mescla com o aparelho. A falha
 * de rede nunca trava o feed: a identidade do aparelho continua valendo.
 */
export async function loadKnownIdentity(options: {
  signedIn: boolean;
  /** Injetável em teste; em produção lê o perfil da própria conta. */
  fetchProfile?: () => Promise<{ displayName: string | null; company: string | null }>;
}): Promise<JourneyIdentity> {
  const buscarPerfil = options.fetchProfile ?? (async () => (await fetchMyDataAccess()).profile);
  const local = loadJourneyIdentity();
  if (!options.signedIn) return local;
  if (!emMemoria) emMemoria = lerDaSessao();
  if (!emMemoria || (!emMemoria.name && !emMemoria.company)) {
    if (!carregando) {
      carregando = buscarPerfil()
        .then((perfil) => { rememberAccountIdentity(perfil); gravarNaSessao(emMemoria ?? {}); })
        .catch(() => { /* sem perfil agora: o aparelho responde */ })
        .finally(() => { carregando = null; });
    }
    await carregando;
  }
  const conta = emMemoria ?? {};
  return { name: conta.name ?? local.name, company: conta.company ?? local.company };
}

/** Só para teste: zera a memória de módulo. */
export function resetAccountIdentityCache(): void {
  emMemoria = null;
  carregando = null;
}
