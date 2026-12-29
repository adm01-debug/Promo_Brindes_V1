import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  CLIENT_ERROR_QUEUE_KEY,
  CLIENT_ERROR_QUEUE_LIMIT,
  clientErrorEntry,
  enqueueClientError,
  flushClientErrorQueue,
  readClientErrorQueue,
  type QueuedClientError,
} from "./clientErrorReporter";

function storageDouble(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

function entry(over: Partial<QueuedClientError> = {}): QueuedClientError {
  return {
    occurrence: "11111111-1111-4111-8111-111111111111",
    occurredAt: "2026-12-30T12:00:00.000Z",
    errorClass: "TypeError",
    route: "/catalogo",
    userAgentKind: "desktop",
    reason: "failed_to_fetch",
    ...over,
  };
}

describe("fila de erros do cliente (E140)", () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  it("guarda o erro no storage e respeita o limite da fila", () => {
    const storage = storageDouble();
    for (let i = 0; i < CLIENT_ERROR_QUEUE_LIMIT + 5; i += 1)
      enqueueClientError(entry({ occurrence: `oc-${i}` }), storage);
    const saved = readClientErrorQueue(storage);
    expect(saved.length).toBe(CLIENT_ERROR_QUEUE_LIMIT);
    expect(saved.at(-1)?.occurrence).toBe(`oc-${CLIENT_ERROR_QUEUE_LIMIT + 4}`);
  });

  it("nao grava dado pessoal nem stack na entrada", () => {
    const saved = clientErrorEntry(
      new TypeError("CPF 123.456.789-00 do cliente Maria"),
      () => "failed_to_fetch",
      "/catalogo",
    );
    const texto = JSON.stringify(saved);
    expect(texto).not.toContain("Maria");
    expect(texto).not.toContain("CPF");
    expect(texto).not.toContain("stack");
    expect(Object.keys(saved).sort()).toEqual(
      ["errorClass", "occurrence", "occurredAt", "reason", "route", "userAgentKind"].sort(),
    );
  });

  it("reenvia o lote e esvazia a fila quando o servidor aceita", async () => {
    const storage = storageDouble({ [CLIENT_ERROR_QUEUE_KEY]: JSON.stringify([entry()]) });
    const fetchDouble = vi.fn().mockResolvedValue({ ok: true, status: 204 });
    await flushClientErrorQueue({ storage, fetchImpl: fetchDouble as unknown as typeof fetch });
    expect(fetchDouble).toHaveBeenCalledTimes(1);
    expect(readClientErrorQueue(storage)).toEqual([]);
  });

  it("mantem a fila quando o envio falha, para a proxima visita tentar de novo", async () => {
    const storage = storageDouble({ [CLIENT_ERROR_QUEUE_KEY]: JSON.stringify([entry()]) });
    const fetchDouble = vi.fn().mockResolvedValue({ ok: false, status: 503 });
    await flushClientErrorQueue({ storage, fetchImpl: fetchDouble as unknown as typeof fetch });
    expect(readClientErrorQueue(storage).length).toBe(1);
  });

  it("nao entra em laco: falha de rede guarda tudo e para", async () => {
    const storage = storageDouble({
      [CLIENT_ERROR_QUEUE_KEY]: JSON.stringify([
        entry({ occurrence: "a" }),
        entry({ occurrence: "b" }),
      ]),
    });
    const fetchDouble = vi.fn().mockRejectedValue(new Error("offline"));
    await flushClientErrorQueue({ storage, fetchImpl: fetchDouble as unknown as typeof fetch });
    expect(fetchDouble).toHaveBeenCalledTimes(1);
    expect(readClientErrorQueue(storage).length).toBe(2);
  });
});
