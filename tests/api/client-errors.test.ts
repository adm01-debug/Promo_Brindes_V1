import { describe, expect, it, vi } from "vitest";
import { createClientErrorsHandler } from "../../api/client-errors.js";
import type { ApiRequest, ApiResponse } from "../../api/_lib/leadHandler.js";

function responseDouble() {
  const result = { headers: new Map<string, string>(), statusCode: 0, body: undefined as unknown };
  const response: ApiResponse = {
    setHeader(name: string, value: string) {
      result.headers.set(name, value);
    },
    status(code) {
      result.statusCode = code;
      return response;
    },
    json(body) {
      result.body = body;
    },
  };
  return { result, response };
}

function request(body: unknown, method = "POST"): ApiRequest {
  return { method, headers: { origin: "https://promobrindes.com.br" }, body };
}

function evento(over: Record<string, unknown> = {}) {
  return {
    occurrence: "11111111-1111-4111-8111-111111111111",
    errorClass: "TypeError",
    route: "/catalogo",
    userAgentKind: "desktop",
    occurredAt: "2026-12-30T12:00:00.000Z",
    ...over,
  };
}

describe("POST /api/client-errors (E140)", () => {
  it("grava o lote valido e responde 204", async () => {
    const record = vi.fn().mockResolvedValue(1);
    const handler = createClientErrorsHandler({ record });
    const { result, response } = responseDouble();

    await handler(request({ events: [evento()] }), response);

    expect(result.statusCode).toBe(204);
    expect(record).toHaveBeenCalledTimes(1);
  });

  it("rejeita campo desconhecido no evento (nada de dado pessoal de fora)", async () => {
    const record = vi.fn();
    const handler = createClientErrorsHandler({ record });
    const { result, response } = responseDouble();

    await handler(request({ events: [evento({ cpf: "12345678900" })] }), response);

    expect(result.statusCode).toBe(400);
    expect(record).not.toHaveBeenCalled();
  });

  it("recusa lote acima do teto", async () => {
    const record = vi.fn();
    const handler = createClientErrorsHandler({ record });
    const { result, response } = responseDouble();

    await handler(
      request({ events: Array.from({ length: 11 }, (_, i) => evento({ occurrence: `oc-${i}` })) }),
      response,
    );

    expect(result.statusCode).toBe(400);
    expect(record).not.toHaveBeenCalled();
  });

  it("so aceita POST", async () => {
    const handler = createClientErrorsHandler({ record: vi.fn() });
    const { result, response } = responseDouble();

    await handler(request({ events: [] }, "GET"), response);

    expect(result.statusCode).toBe(405);
  });

  it("aceita o formato exato que a fila do navegador envia", async () => {
    const record = vi.fn().mockResolvedValue(1);
    const handler = createClientErrorsHandler({ record });
    const { result, response } = responseDouble();

    await handler(
      request({ events: [evento({ route: undefined, errorClass: undefined })] }),
      response,
    );

    expect(result.statusCode).toBe(204);
    const [linha] = (record.mock.calls[0]?.[0] ?? []) as Record<string, unknown>[];
    expect(linha?.error_class).toBe("UnknownError");
  });

  it("responde 204 mesmo quando o banco falha: coletor nunca piora a tela", async () => {
    const handler = createClientErrorsHandler({
      record: vi.fn().mockRejectedValue(new Error("db down")),
    });
    const { result, response } = responseDouble();

    await handler(request({ events: [evento()] }), response);

    expect(result.statusCode).toBe(204);
  });
});
