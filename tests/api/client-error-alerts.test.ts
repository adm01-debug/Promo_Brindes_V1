import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("../../api/_lib/operationalAlerts.js", () => ({
  sendOperationalAlert: vi.fn().mockResolvedValue(true),
}));

const { sendOperationalAlert } = await import("../../api/_lib/operationalAlerts.js");
const { alertarErrosDoCliente, errosQueAvisam, LIMITE_DE_ERROS_POR_JANELA } =
  await import("../../api/_lib/clientErrorAlerts.js");

function linha(total: number, over: Record<string, unknown> = {}) {
  return {
    error_class: "TypeError",
    route: "/catalogo",
    total,
    last_at: "2026-12-30T12:00:00.000Z",
    ...over,
  };
}

describe("alerta de erros do cliente (E140)", () => {
  beforeEach(() => {
    vi.mocked(sendOperationalAlert).mockClear();
  });

  it("so considera aviso quem passou do limite", () => {
    expect(
      errosQueAvisam([
        linha(LIMITE_DE_ERROS_POR_JANELA - 1),
        linha(LIMITE_DE_ERROS_POR_JANELA, { route: "/orcamento" }),
      ]),
    ).toEqual([linha(LIMITE_DE_ERROS_POR_JANELA, { route: "/orcamento" })]);
  });

  it("avisa o operador com a rota e a classe", async () => {
    await alertarErrosDoCliente([linha(40)]);
    expect(sendOperationalAlert).toHaveBeenCalledTimes(1);
    const [evento, detalhe] = vi.mocked(sendOperationalAlert).mock.calls[0] ?? [];
    expect(evento).toBe("client_errors_high");
    expect(JSON.stringify(detalhe)).toContain("/catalogo");
    expect(JSON.stringify(detalhe)).toContain("TypeError");
  });

  it("sem erro acima do limite nao incomoda o operador", async () => {
    await alertarErrosDoCliente([linha(1)]);
    expect(sendOperationalAlert).not.toHaveBeenCalled();
  });
});
