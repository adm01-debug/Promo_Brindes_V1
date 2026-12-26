import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createHmac } from 'node:crypto';
import resendHandler from '../../../api/notification-events-resend.js';
import whatsappHandler from '../../../api/notification-events-whatsapp.js';

/**
 * E-042: contrato de VERSÃO dos dois webhooks de entrada
 * (`api/notification-events-resend.ts` e `api/notification-events-whatsapp.ts`).
 *
 * O que este arquivo garante, e por quê:
 *
 * 1. Compatibilidade retroativa da v1 — enquanto houver sucessora, o provedor que
 *    não manda `X-Webhook-Version`, o que manda `v1` e o que manda `1` recebem
 *    resposta idêntica (mesmo status, mesmo corpo). É a promessa que permite
 *    publicar uma v2 sem combinar nada com Resend e Meta antes.
 * 2. Versão desconhecida responde `400 unsupported_webhook_version` e não toca o
 *    banco — um formato que não sabemos ler não pode virar linha de evento.
 * 3. ORDEM: versão desconhecida JUNTO COM payload fora do formato responde
 *    `unsupported_webhook_version`, não `invalid_payload`. A versão é resolvida
 *    antes do parse (resend:72-76, whatsapp:160-165); antes da correção o schema
 *    da v1 rodava primeiro e o provedor recebia o código errado, contrariando
 *    docs/CONTRATOS_API.md:91-92. Sem este teste a regressão é invisível: os dois
 *    caminhos devolvem 400.
 * 4. Assinatura inválida tem precedência sobre tudo — corpo não autenticado não
 *    merece nem diagnóstico de versão.
 * 5. Consistência válido/inválido: 2xx para o formato que entendemos, 400 com
 *    `message` para o que não entendemos, nunca 500 e nunca corpo sem `message`.
 * 6. No WhatsApp, versão não suportada nunca pode sair como `200 { ok: true }`:
 *    a Meta leria o lote como entregue e nunca o reentregaria. A decisão vive no
 *    nível do lote (`applyWhatsAppEvent`), não no status individual.
 *
 * Assinatura, limite de corpo, mapeamento de tipo e caminhos de erro da RPC são
 * cobertos pelas suítes por handler (`tests/api/notification-events-*.test.ts`);
 * aqui só entra o eixo da versão.
 */

const RESEND_SECRET = `whsec_${Buffer.from('resend-contrato-de-versao-0001').toString('base64')}`;
const WHATSAPP_APP_SECRET = 'whatsapp-contrato-de-versao-app-secret';
const DELIVERY_ID = 'a2d52926-96ef-4d72-a5e6-da3d8daed7b4';

// E-026: o Resend compara o `svix-timestamp` com o relógio do processo e não
// expõe `now`. Com instante fixo, o timestamp montado na requisição não
// envelhece durante uma execução lenta e vira 401 num teste que deveria passar.
const NOW_MS = Date.UTC(2026, 10, 22, 12, 0, 0);
const NOW_SECONDS = Math.floor(NOW_MS / 1000);

/** Texto exato do contrato, conferido em api/_lib/webhookVersion.ts e nos dois handlers. */
const VERSAO_NAO_SUPORTADA = { error: 'unsupported_webhook_version', message: 'Versão de webhook não suportada. Use v1 ou v2.' };
const ASSINATURA_INVALIDA = { error: 'invalid_signature' };
/** O texto da recusa de formato não é o ponto aqui; o código e a presença de `message` são. */
const PAYLOAD_FORA_DO_FORMATO = { error: 'invalid_payload', message: expect.any(String) as unknown as string };

interface OpcoesRequisicao {
  readonly corpo: unknown;
  /** Texto cru enviado e assinado tal e qual, para testar JSON que não parseia. */
  readonly corpoBruto?: string;
  /** `undefined` = sem o cabeçalho `x-webhook-version`. */
  readonly version?: string;
  readonly assinaturaInvalida?: boolean;
}

interface WebhookAlvo {
  readonly handler: { fetch(request: Request): Promise<Response> };
  readonly configurarAmbiente: () => void;
  readonly requisicao: (opcoes: OpcoesRequisicao) => Request;
  /** Mesmo payload nos três casos de v1 — é o que prova a compatibilidade retroativa. */
  readonly payloadValido: unknown;
  readonly payloadForaDoFormato: unknown;
  readonly corpoDeSucesso: unknown;
}

function configurarBanco(): void {
  vi.stubEnv('SITE_SUPABASE_URL', 'https://xlzmclcjdncjfdrjxclt.supabase.co');
  vi.stubEnv('SITE_SUPABASE_SECRET_KEY', `sb_secret_${'x'.repeat(40)}`);
  vi.stubEnv('SITE_REQUEST_HASH_SALT', 'salt-de-testes-com-mais-de-32-caracteres');
}

function cabecalhoDeVersao(version: string | undefined): Record<string, string> {
  return version === undefined ? {} : { 'x-webhook-version': version };
}

/** Esquema Svix (Standard Webhooks): HMAC-SHA256 sobre `${id}.${timestamp}.${rawBody}`. */
function requisicaoResend({ corpo, corpoBruto, version, assinaturaInvalida }: OpcoesRequisicao): Request {
  const rawBody = corpoBruto ?? JSON.stringify(corpo);
  const id = 'msg_contrato_de_versao';
  const timestamp = String(NOW_SECONDS);
  const key = Buffer.from(RESEND_SECRET.slice('whsec_'.length), 'base64');
  const assinatura = assinaturaInvalida
    ? `v1,${createHmac('sha256', Buffer.from('outro-segredo-qualquer')).update(`${id}.${timestamp}.${rawBody}`).digest('base64')}`
    : `v1,${createHmac('sha256', key).update(`${id}.${timestamp}.${rawBody}`).digest('base64')}`;
  return new Request('https://example.test/api/notification-events-resend', {
    method: 'POST',
    headers: {
      'svix-id': id,
      'svix-timestamp': timestamp,
      'svix-signature': assinatura,
      'content-type': 'application/json',
      ...cabecalhoDeVersao(version),
    },
    body: rawBody,
  });
}

/** Meta (WhatsApp Cloud API): HMAC-SHA256 hexadecimal sobre o corpo bruto. */
function requisicaoWhatsapp({ corpo, corpoBruto, version, assinaturaInvalida }: OpcoesRequisicao): Request {
  const rawBody = corpoBruto ?? JSON.stringify(corpo);
  const segredo = assinaturaInvalida ? 'outro-app-secret-qualquer' : WHATSAPP_APP_SECRET;
  return new Request('https://example.test/api/notification-events-whatsapp', {
    method: 'POST',
    headers: {
      'x-hub-signature-256': `sha256=${createHmac('sha256', segredo).update(rawBody).digest('hex')}`,
      'content-type': 'application/json',
      ...cabecalhoDeVersao(version),
    },
    body: rawBody,
  });
}

function loteDeStatus(statuses: Array<Record<string, unknown>>): unknown {
  return { entry: [{ changes: [{ value: { statuses } }] }] };
}

const WEBHOOKS: Record<string, WebhookAlvo> = {
  resend: {
    handler: resendHandler,
    configurarAmbiente: () => {
      configurarBanco();
      vi.stubEnv('RESEND_WEBHOOK_SECRET', RESEND_SECRET);
    },
    requisicao: requisicaoResend,
    payloadValido: { type: 'email.delivered', data: { email_id: 'em_contrato_de_versao' } },
    // E-011: `type` numérico é o caminho mais curto para o schema da v1 recusar.
    payloadForaDoFormato: { type: 42, data: { email_id: 'em_contrato_de_versao' } },
    corpoDeSucesso: { ok: true, applied: true },
  },
  whatsapp: {
    handler: whatsappHandler,
    configurarAmbiente: () => {
      configurarBanco();
      vi.stubEnv('WHATSAPP_APP_SECRET', WHATSAPP_APP_SECRET);
      vi.stubEnv('WHATSAPP_WEBHOOK_VERIFY_TOKEN', 'verify-token-do-contrato-0001');
    },
    requisicao: requisicaoWhatsapp,
    payloadValido: loteDeStatus([{ id: 'wamid.contrato.1', status: 'delivered', timestamp: '1700000000' }]),
    // E-012: o envelope precisa ter a forma declarada; `entry` fora de lista a quebra.
    payloadForaDoFormato: { entry: 'nao-e-uma-lista' },
    corpoDeSucesso: { ok: true },
  },
};

/** Banco de mentira que só atende o caminho feliz; recusa de versão não pode chegar aqui. */
function bancoFeliz() {
  return vi.fn(async () => new Response(JSON.stringify({ applied: true, deliveryId: DELIVERY_ID, reason: null }), { status: 200 }));
}

type CasoV1 = [webhook: string, rotulo: string, version: string | undefined];

/**
 * Os três apelidos da v1 (api/_lib/webhookVersion.ts, VERSION_ALIASES). O mesmo
 * payload e o mesmo corpo esperado nas três linhas: é a igualdade entre elas que
 * prova a compatibilidade retroativa.
 */
const CASOS_V1: CasoV1[] = [
  ['resend', 'sem o cabeçalho x-webhook-version', undefined],
  ['resend', "cabeçalho 'v1'", 'v1'],
  ['resend', "cabeçalho '1'", '1'],
  ['whatsapp', 'sem o cabeçalho x-webhook-version', undefined],
  ['whatsapp', "cabeçalho 'v1'", 'v1'],
  ['whatsapp', "cabeçalho '1'", '1'],
];

type CasoDesconhecida = [webhook: string, version: string, formatoDoCorpo: 'válido' | 'fora do formato'];

/**
 * Versões que o contrato não conhece. As linhas 'fora do formato' são a prova da
 * ORDEM corrigida: antes, o parse rodava primeiro e a resposta era
 * `invalid_payload`. `v2` saiu desta tabela quando passou a ser suportada —
 * está agora em CASOS_V2 e no bloco de descontinuação.
 */
const CASOS_VERSAO_DESCONHECIDA: CasoDesconhecida[] = [
  ['resend', 'v9', 'válido'],
  ['resend', 'banana', 'válido'],
  ['resend', 'v9', 'fora do formato'],
  ['resend', 'banana', 'fora do formato'],
  ['whatsapp', 'v9', 'válido'],
  ['whatsapp', 'banana', 'válido'],
  ['whatsapp', 'v9', 'fora do formato'],
  ['whatsapp', 'banana', 'fora do formato'],
];

type CasoV2 = [webhook: string, rotulo: string, version: string];

/** Os dois apelidos da v2, que devem responder igual entre si. */
const CASOS_V2: CasoV2[] = [
  ['resend', "cabeçalho 'v2'", 'v2'],
  ['resend', "cabeçalho '2'", '2'],
  ['whatsapp', "cabeçalho 'v2'", 'v2'],
  ['whatsapp', "cabeçalho '2'", '2'],
];

/** Cabeçalhos de descontinuação da v1, conferidos em api/_lib/webhookVersion.ts. */
const V1_DEPRECATION = '@1798761600';
const V1_SUNSET = 'Thu, 01 Jul 2027 00:00:00 GMT';

const NOMES_DOS_WEBHOOKS: Array<[webhook: string]> = [['resend'], ['whatsapp']];

describe('contrato de versão dos webhooks de entrada (E-042)', () => {
  // shouldAdvanceTime mantém os await dos handlers funcionando com o relógio preso.
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(NOW_MS);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('cobre os dois webhooks de entrada em todas as tabelas', () => {
    const esperados = ['resend', 'whatsapp'];
    expect(Object.keys(WEBHOOKS).sort()).toEqual(esperados);
    expect([...new Set(CASOS_V1.map(([nome]) => nome))].sort()).toEqual(esperados);
    expect([...new Set(CASOS_VERSAO_DESCONHECIDA.map(([nome]) => nome))].sort()).toEqual(esperados);
  });

  it.each(CASOS_V1)('%s · v1 retroativa: %s responde o mesmo sucesso', async (nome, _rotulo, version) => {
    const alvo = WEBHOOKS[nome]!;
    alvo.configurarAmbiente();
    const fetchMock = bancoFeliz();
    vi.stubGlobal('fetch', fetchMock);

    const response = await alvo.handler.fetch(alvo.requisicao({ corpo: alvo.payloadValido, version }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(alvo.corpoDeSucesso);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each(CASOS_VERSAO_DESCONHECIDA)(
    "%s · versão '%s' com corpo %s responde unsupported_webhook_version sem chamar a RPC",
    async (nome, version, formatoDoCorpo) => {
      const alvo = WEBHOOKS[nome]!;
      alvo.configurarAmbiente();
      const fetchMock = bancoFeliz();
      vi.stubGlobal('fetch', fetchMock);
      const corpo = formatoDoCorpo === 'válido' ? alvo.payloadValido : alvo.payloadForaDoFormato;

      const response = await alvo.handler.fetch(alvo.requisicao({ corpo, version }));

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual(VERSAO_NAO_SUPORTADA);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it.each(NOMES_DOS_WEBHOOKS)('%s · assinatura inválida tem precedência sobre a versão desconhecida', async (nome) => {
    const alvo = WEBHOOKS[nome]!;
    alvo.configurarAmbiente();
    const fetchMock = bancoFeliz();
    vi.stubGlobal('fetch', fetchMock);

    const response = await alvo.handler.fetch(
      alvo.requisicao({ corpo: alvo.payloadForaDoFormato, version: 'banana', assinaturaInvalida: true }),
    );

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual(ASSINATURA_INVALIDA);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(NOMES_DOS_WEBHOOKS)('%s · corpo válido responde 2xx e corpo fora do formato responde 400 com message', async (nome) => {
    const alvo = WEBHOOKS[nome]!;
    alvo.configurarAmbiente();
    vi.stubGlobal('fetch', bancoFeliz());

    const aceito = await alvo.handler.fetch(alvo.requisicao({ corpo: alvo.payloadValido }));
    expect(aceito.status).toBeGreaterThanOrEqual(200);
    expect(aceito.status).toBeLessThan(300);
    expect(await aceito.json()).toEqual(alvo.corpoDeSucesso);

    const recusado = await alvo.handler.fetch(alvo.requisicao({ corpo: alvo.payloadForaDoFormato }));
    expect(recusado.status).toBe(400);
    expect(await recusado.json()).toEqual(PAYLOAD_FORA_DO_FORMATO);
  });

  // A guarda que existia em `applyStatus` devolvia 'ignored' para versão não
  // suportada, e 'ignored' sai como 200 { ok: true }: a Meta marcaria o lote como
  // entregue e nunca o reentregaria. Com a decisão no nível do lote, um lote
  // inteiro de status válidos sob versão desconhecida sai 400.
  it('whatsapp · lote de status válidos com versão desconhecida sai 400, nunca 200 { ok: true }', async () => {
    const alvo = WEBHOOKS.whatsapp!;
    alvo.configurarAmbiente();
    const fetchMock = bancoFeliz();
    vi.stubGlobal('fetch', fetchMock);
    const lote = loteDeStatus([
      { id: 'wamid.contrato.1', status: 'delivered', timestamp: '1700000000' },
      { id: 'wamid.contrato.2', status: 'failed', timestamp: '1700000001', errors: [{ title: 'Recipient not opted in' }] },
      { id: 'wamid.contrato.3', status: 'delivered', timestamp: '1700000002' },
    ]);

    const response = await alvo.handler.fetch(alvo.requisicao({ corpo: lote, version: 'v9' }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual(VERSAO_NAO_SUPORTADA);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  /**
   * E-042/v2: a v2 existe para parar a reentrega infinita de defeito permanente.
   * Svix e Meta reentregam qualquer resposta fora de 2xx em backoff; um corpo
   * que nunca vai passar fica preso nessa fila para sempre. Na v2 o site
   * confirma (200 `applied:false` + motivo) e registra no log.
   *
   * Enquanto isso a v1 continua **inteira**: mesmo status, mesmo corpo, mesma
   * RPC. A única diferença visível na v1 são os cabeçalhos de descontinuação —
   * é essa combinação (v1 funciona + v1 avisa + v2 disponível) que o bloco
   * abaixo prova, caso a caso.
   */
  it.each(CASOS_V2)('%s · %s é aceito e responde o mesmo corpo de sucesso da v1', async (webhook, _rotulo, version) => {
    const alvo = WEBHOOKS[webhook]!;
    alvo.configurarAmbiente();
    vi.stubGlobal('fetch', bancoFeliz());

    const response = await alvo.handler.fetch(alvo.requisicao({ corpo: alvo.payloadValido, version }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(alvo.corpoDeSucesso);
  });

  it.each(NOMES_DOS_WEBHOOKS)('%s · sucesso da v1 leva Deprecation e Sunset; o da v2 não leva nenhum', async (webhook) => {
    const alvo = WEBHOOKS[webhook]!;
    alvo.configurarAmbiente();
    vi.stubGlobal('fetch', bancoFeliz());

    const v1 = await alvo.handler.fetch(alvo.requisicao({ corpo: alvo.payloadValido }));
    expect(v1.status).toBe(200);
    expect(v1.headers.get('Deprecation')).toBe(V1_DEPRECATION);
    expect(v1.headers.get('Sunset')).toBe(V1_SUNSET);

    const v2 = await alvo.handler.fetch(alvo.requisicao({ corpo: alvo.payloadValido, version: 'v2' }));
    expect(v2.status).toBe(200);
    expect(v2.headers.has('Deprecation')).toBe(false);
    expect(v2.headers.has('Sunset')).toBe(false);
  });

  it.each(CASOS_V1)('%s · %s continua recebendo o aviso de descontinuação, sem mudar o corpo', async (webhook, _rotulo, version) => {
    const alvo = WEBHOOKS[webhook]!;
    alvo.configurarAmbiente();
    vi.stubGlobal('fetch', bancoFeliz());

    const response = await alvo.handler.fetch(alvo.requisicao({ corpo: alvo.payloadValido, version }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(alvo.corpoDeSucesso);
    expect(response.headers.get('Deprecation')).toBe(V1_DEPRECATION);
    expect(response.headers.get('Sunset')).toBe(V1_SUNSET);
  });

  it.each(NOMES_DOS_WEBHOOKS)('%s · o MESMO corpo fora do formato: v1 recusa com 400, v2 confirma com 200 applied:false', async (webhook) => {
    const alvo = WEBHOOKS[webhook]!;
    alvo.configurarAmbiente();
    const fetchMock = bancoFeliz();
    vi.stubGlobal('fetch', fetchMock);

    const v1 = await alvo.handler.fetch(alvo.requisicao({ corpo: alvo.payloadForaDoFormato }));
    expect(v1.status).toBe(400);
    expect(await v1.json()).toEqual(PAYLOAD_FORA_DO_FORMATO);

    const v2 = await alvo.handler.fetch(alvo.requisicao({ corpo: alvo.payloadForaDoFormato, version: 'v2' }));
    expect(v2.status).toBe(200);
    expect(await v2.json()).toEqual({ ok: true, applied: false, reason: 'invalid_payload' });

    // Nem a recusa nem a confirmação tocam o banco: o corpo não virou evento.
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('resend · carimbo de hora inválido: v1 recusa com 400, v2 confirma com 200 applied:false', async () => {
    const alvo = WEBHOOKS.resend!;
    alvo.configurarAmbiente();
    const fetchMock = bancoFeliz();
    vi.stubGlobal('fetch', fetchMock);
    // Evento bem formado, com `created_at` que não é data: defeito permanente —
    // toda reentrega do mesmo corpo falharia igual.
    const corpo = { type: 'email.delivered', created_at: 'não-é-data', data: { email_id: 'em_contrato_de_versao' } };

    const v1 = await alvo.handler.fetch(alvo.requisicao({ corpo }));
    expect(v1.status).toBe(400);
    expect(await v1.json()).toEqual({ error: 'invalid_event_timestamp', message: expect.any(String) });

    const v2 = await alvo.handler.fetch(alvo.requisicao({ corpo, version: 'v2' }));
    expect(v2.status).toBe(200);
    expect(await v2.json()).toEqual({ ok: true, applied: false, reason: 'invalid_event_timestamp' });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(NOMES_DOS_WEBHOOKS)('%s · JSON quebrado segue 400 nas duas versões: é defeito de transporte', async (webhook) => {
    const alvo = WEBHOOKS[webhook]!;
    alvo.configurarAmbiente();
    const fetchMock = bancoFeliz();
    vi.stubGlobal('fetch', fetchMock);
    // `corpoBruto` é assinado tal e qual, então o 400 vem do parse e não da
    // assinatura. JSON quebrado pode ser erro de envio, e o reenvio do mesmo
    // evento pode chegar inteiro: por isso não entra na regra de defeito
    // permanente da v2 e segue 400 nas duas versões.
    const corpoBruto = '{"type":';

    for (const version of [undefined, 'v2'] as const) {
      const response = await alvo.handler.fetch(alvo.requisicao({ corpo: null, corpoBruto, version }));
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: 'invalid_json', message: 'Envie um corpo JSON válido.' });
    }

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(NOMES_DOS_WEBHOOKS)('%s · versão desconhecida não ganha cabeçalho de descontinuação', async (webhook) => {
    const alvo = WEBHOOKS[webhook]!;
    alvo.configurarAmbiente();
    vi.stubGlobal('fetch', bancoFeliz());

    const response = await alvo.handler.fetch(alvo.requisicao({ corpo: alvo.payloadValido, version: 'v9' }));

    expect(response.status).toBe(400);
    expect(response.headers.has('Deprecation')).toBe(false);
    expect(response.headers.has('Sunset')).toBe(false);
  });
});
