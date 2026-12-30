import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ApiRequest, ApiResponse } from "../../api/_lib/leadHandler.js";

type Handler = (request: ApiRequest, response: ApiResponse) => Promise<void>;

function respostaFalsa() {
  const estado: { status: number; corpo: unknown; cabecalhos: Record<string, string> } = {
    status: 0,
    corpo: undefined,
    cabecalhos: {},
  };
  const response = {
    setHeader: (nome: string, valor: string) => {
      estado.cabecalhos[nome] = valor;
    },
    status: (codigo: number) => ({
      json: (corpo: unknown) => {
        estado.status = codigo;
        estado.corpo = corpo;
      },
    }),
  };
  return { response, estado };
}

async function importar(): Promise<Handler> {
  vi.resetModules();
  const modulo = await import("../../api/funnel.js");
  return modulo.default as Handler;
}

const SEGREDO = "x".repeat(40);

const FUNIL = {
  janelaDias: 30,
  geradoEm: "2026-12-30T10:00:00.000Z",
  etapas: [
    { ordem: 1, etapa: "recebidos", total: 4, parados: 1, mediaSegundos: 3600 },
    { ordem: 5, etapa: "fechados", total: 1, parados: 0, mediaSegundos: 7200 },
  ],
  porStatus: { new: 1, closed: 1 },
};

describe("funil do site (E140)", () => {
  beforeEach(() => {
    vi.doMock("../../api/_lib/siteDatabase.js", () => ({
      requestSiteRpc: vi.fn(async () => FUNIL),
    }));
    vi.doMock("../../api/_lib/operationalAlerts.js", () => ({
      sendOperationalAlert: vi.fn(async () => true),
    }));
    vi.doMock("../../api/_lib/observability.js", () => ({
      errorClass: () => "Error",
      logServerInfo: () => {},
      logServerWarning: () => {},
      logServerError: () => {},
    }));
    process.env.CRON_SECRET = SEGREDO;
  });

  afterEach(() => {
    delete process.env.CRON_SECRET;
    vi.doUnmock("../../api/_lib/siteDatabase.js");
    vi.doUnmock("../../api/_lib/operationalAlerts.js");
    vi.doUnmock("../../api/_lib/observability.js");
  });

  it("recusa quem nao tem o segredo do cron", async () => {
    const handler = await importar();
    const { response, estado } = respostaFalsa();
    await handler({ method: "GET", headers: {}, query: {} }, response);
    expect(estado.status).toBe(401);
  });

  it("devolve o retrato do funil sem dado de pessoa", async () => {
    const handler = await importar();
    const { response, estado } = respostaFalsa();
    await handler(
      { method: "GET", headers: { authorization: `Bearer ${SEGREDO}` }, query: {} },
      response,
    );
    expect(estado.status).toBe(200);
    expect((estado.corpo as typeof FUNIL).etapas).toHaveLength(2);
    expect(JSON.stringify(estado.corpo)).not.toMatch(/@|nome|telefone/i);
  });

  it("respeita a janela pedida e limita o maximo", async () => {
    const { janelaValida, JANELA_MAXIMA_DIAS, JANELA_PADRAO_DIAS } = await import(
      "../../api/funnel.js"
    );
    expect(janelaValida("90")).toBe(90);
    expect(janelaValida("99999")).toBe(JANELA_MAXIMA_DIAS);
    expect(janelaValida(undefined)).toBe(JANELA_PADRAO_DIAS);
    expect(janelaValida(-5)).toBe(1);
  });

  it("falha do banco vira 503 com aviso de operacao, sem vazar detalhe", async () => {
    vi.doMock("../../api/_lib/siteDatabase.js", () => ({
      requestSiteRpc: vi.fn(async () => {
        throw new Error("site_funnel_500");
      }),
    }));
    const handler = await importar();
    const alerta = await import("../../api/_lib/operationalAlerts.js");
    const { response, estado } = respostaFalsa();
    await handler(
      { method: "GET", headers: { authorization: `Bearer ${SEGREDO}` }, query: {} },
      response,
    );
    expect(estado.status).toBe(503);
    expect(estado.corpo).toEqual({ error: "site_funnel_unavailable" });
    expect(alerta.sendOperationalAlert).toHaveBeenCalledWith(
      "site_funnel_failed",
      expect.objectContaining({ errorClass: "Error" }),
    );
  });

  it("so aceita GET", async () => {
    const handler = await importar();
    const { response, estado } = respostaFalsa();
    await handler(
      { method: "POST", headers: { authorization: `Bearer ${SEGREDO}` }, query: {} },
      response,
    );
    expect(estado.status).toBe(405);
  });
});