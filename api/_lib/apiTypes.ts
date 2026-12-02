/**
 * Formato mínimo de requisição e resposta HTTP usado pelas funções de api/.
 * Mora num módulo próprio (E-162) para que o cron de notificações e os demais
 * handlers não dependam do tratador de lead só por causa dos tipos — antes,
 * notifications.ts importava daqui de leadHandler.ts, que importa de
 * notifications.ts, fechando um ciclo no grafo de módulos.
 */
export interface ApiRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  socket?: { remoteAddress?: string };
}

export interface ApiResponse {
  setHeader(name: string, value: string): void;
  status(code: number): ApiResponse;
  json(body: unknown): void;
}
