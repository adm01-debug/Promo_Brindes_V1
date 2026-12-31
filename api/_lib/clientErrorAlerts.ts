import { requestSiteRpc, getSiteDatabaseConfig } from "./siteDatabase.js";
import { sendOperationalAlert } from "./operationalAlerts.js";

/**
 * E140: o painel de Analytics da Vercel está pausado, então o navegador não
 * tinha para onde mandar o erro. `site_private.client_errors` guarda a
 * ocorr?ncia e esta checagem vira alerta para o operador quando o volume passa
 * do limite, por uma rota do site.
 */
export const LIMITE_DE_ERROS_POR_JANELA = 25;
export const JANELA_DE_MINUTOS = 60;

export type ErroDoClienteAgrupado = {
  error_class: string;
  route: string;
  total: number;
  last_at: string;
};

export async function readClientErrors(
  signal: AbortSignal,
  p_minutes: number = JANELA_DE_MINUTOS,
): Promise<ErroDoClienteAgrupado[]> {
  return requestSiteRpc(
    "client_errors_since",
    { p_minutes },
    async (response) => {
      if (!response.ok) {
        throw new Error(`client_errors_since_${response.status}`);
      }
      const rows = (await response.json()) as ErroDoClienteAgrupado[];
      return Array.isArray(rows) ? rows : [];
    },
    { signal },
  );
}

/** S? o que passou do limite; vazio = nada a avisar. */
export function errosQueAvisam(
  rows: ErroDoClienteAgrupado[],
  limite: number = LIMITE_DE_ERROS_POR_JANELA,
): ErroDoClienteAgrupado[] {
  return rows.filter((row) => row.total >= limite);
}

/** Avisa o operador uma vez por hora e por conjunto de rotas (chave do provedor). */
export async function alertarErrosDoCliente(rows: ErroDoClienteAgrupado[]): Promise<boolean> {
  const acima = errosQueAvisam(rows);
  if (!acima.length) return true;
  return sendOperationalAlert("client_errors_high", {
    windowMinutes: JANELA_DE_MINUTOS,
    limit: LIMITE_DE_ERROS_POR_JANELA,
    routes: acima.slice(0, 10).map((row) => ({
      route: row.route,
      errorClass: row.error_class,
      total: row.total,
      lastAt: row.last_at,
    })),
  });
}

export function clientErrorsConfigurado(): boolean {
  try {
    getSiteDatabaseConfig();
    return true;
  } catch {
    return false;
  }
}
