import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClientRequestError, clearSubmissionAttempt, getOrCreateSubmissionAttempt, postJson, REQUEST_TIMEOUT_MS, SUBMISSION_TIMEOUT_MESSAGE } from './http';

// E-185: endpoint mal configurado aparece ao visitante como indisponibilidade;
// o motivo técnico fica só na causa.
async function expectMisconfiguredEndpoint(request: Promise<unknown>) {
  const error = await request.then(() => null, (reason: unknown) => reason);
  expect(error).toBeInstanceOf(Error);
  expect((error as Error).message).toBe('Não conseguimos enviar agora. Tente novamente em alguns instantes.');
  expect(((error as Error).cause as Error | undefined)?.message).toContain('URL HTTPS válida');
}

describe('transporte dos formulários', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    sessionStorage.clear();
  });

  it('recusa endpoint malformado antes de chamar fetch', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expectMisconfiguredEndpoint(postJson('https://', {}, 'contato'));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('envia JSON com chave de idempotência apenas para a API do site', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{"requestId":"request-001"}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(postJson('/api/contact-requests', { name: 'Ana' }, 'contato', 'stable-1')).resolves.toEqual({ requestId: 'request-001' });
    expect(fetchMock).toHaveBeenCalledWith('/api/contact-requests', expect.objectContaining({
      method: 'POST',
      headers: expect.objectContaining({ 'Idempotency-Key': 'stable-1' }),
    }));
  });

  it('aceita rota server-side de mesma origem sem expor outro host', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{"requestId":"local-001"}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(postJson('/api/contact-requests', { name: 'Ana' }, 'contato', 'stable-local')).resolves.toEqual({ requestId: 'local-001' });
    expect(fetchMock).toHaveBeenCalledWith('/api/contact-requests', expect.objectContaining({ method: 'POST' }));
  });

  it('recusa URL relativa fora do namespace de API', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expectMisconfiguredEndpoint(postJson('/captura-dados', {}, 'contato'));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('recusa endpoint HTTPS de outro domínio antes de transmitir dados pessoais', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expectMisconfiguredEndpoint(postJson('https://api.example.test/lead', {}, 'contato'));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // E-184: a frase de validação do servidor nomeia o campo interno
  // (`contact.phone`); na tela, só o código aprovado pode virar texto.
  async function errorFromBody(status: number, body: unknown) {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })));
    return postJson('/api/contact-requests', { name: 'Ana' }, 'contato', 'stable-e184').then(() => null, (reason: unknown) => reason as ClientRequestError);
  }

  it('mostra o texto aprovado quando o código do servidor é conhecido', async () => {
    const error = await errorFromBody(422, { error: 'consent_required', message: 'O campo consent é obrigatório.' });
    expect(error?.message).toBe('Precisamos da sua autorização de privacidade para enviar a solicitação.');
    expect(error?.code).toBe('consent_required');
  });

  it('troca a frase técnica do servidor por texto genérico e mantém o campo marcado', async () => {
    const error = await errorFromBody(422, {
      error: 'validation_failed',
      message: 'O campo contact.phone deve ter entre 10 e 20 caracteres.',
      fields: [{ field: 'contact.phone', code: 'out_of_range', message: 'O campo contact.phone deve ter entre 10 e 20 caracteres.' }],
    });
    expect(error?.message).toBe('Confira os campos destacados e tente novamente.');
    expect(error?.fields).toEqual([{ field: 'contact.phone', code: 'out_of_range', message: 'O campo contact.phone deve ter entre 10 e 20 caracteres.' }]);
  });

  it('usa o texto de indisponibilidade quando o servidor não identifica campo algum', async () => {
    const error = await errorFromBody(500, { error: 'server_error', message: 'TypeError: fetch failed' });
    expect(error?.message).toBe('Não conseguimos enviar agora. Tente novamente em alguns instantes.');
  });

  it('interrompe uma requisição pendente e devolve erro amigável', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockImplementation((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
    }));
    vi.stubGlobal('fetch', fetchMock);
    const request = postJson('/api/contact-requests', {}, 'contato');
    const assertion = expect(request).rejects.toThrow('Não sabemos se a solicitação chegou');
    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
    await assertion;
  });

  // D29: a tela decide "incerto" pelo código, não mais pela frase — o timeout
  // precisa carregar `code: 'client_timeout'` num ClientRequestError de verdade.
  it('timeout chega como ClientRequestError com code client_timeout', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockImplementation((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
    }));
    vi.stubGlobal('fetch', fetchMock);
    const request = postJson('/api/contact-requests', {}, 'contato').then(() => null, (reason: unknown) => reason as ClientRequestError);
    const assertion = request.then((erro) => {
      expect(erro).toBeInstanceOf(ClientRequestError);
      expect(erro?.code).toBe('client_timeout');
      expect(erro?.status).toBeUndefined();
    });
    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
    await assertion;
  });

  it('falha de rede chega como ClientRequestError com code client_network_error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const erro = await postJson('/api/contact-requests', {}, 'contato').then(() => null, (reason: unknown) => reason as ClientRequestError);
    expect(erro).toBeInstanceOf(ClientRequestError);
    expect(erro?.code).toBe('client_network_error');
    expect(erro?.message).toBe('Não conseguimos conectar ao serviço de envio. Verifique sua conexão e tente novamente.');
    expect((erro?.cause as Error | undefined)?.message).toBe('Failed to fetch');
  });

  it('admite que o recebimento ficou incerto em vez de pedir reenvio as cegas', () => {
    // Um timeout nao prova que o servidor nao gravou. Se o texto mandasse
    // "tente novamente", o cliente poderia gerar um briefing duplicado.
    expect(SUBMISSION_TIMEOUT_MESSAGE).toContain('Não sabemos se a solicitação chegou');
    expect(SUBMISSION_TIMEOUT_MESSAGE).toContain('antes de reenviar');
    expect(SUBMISSION_TIMEOUT_MESSAGE.toLowerCase()).not.toContain('tente novamente');
  });


  it('mantém margem no navegador para a resposta do orçamento no servidor', () => {
    expect(REQUEST_TIMEOUT_MS).toBeGreaterThan(24_000);
  });

  // E-033: o arquivo só cobria o caminho felz. O envelope de erro v2 é o que
  // decide a mensagem na tela e qual campo do formulário fica marcado, e nada
  // aqui o verificava — `fields` podia parar de chegar sem nenhum teste cair.
  async function erroDe(resposta: Response): Promise<ClientRequestError> {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(resposta));
    const motivo = await postJson('/api/quote-requests', { name: 'Ana' }, 'orçamento').then(() => null, (reason: unknown) => reason);
    expect(motivo).toBeInstanceOf(ClientRequestError);
    return motivo as ClientRequestError;
  }

  it('carrega mensagem, código e campos recusados do envelope v2', async () => {
    const erro = await erroDe(new Response(JSON.stringify({
      error: 'validation_failed',
      message: 'Revise os campos destacados.',
      fields: [{ field: 'phone', code: 'invalid_phone', message: 'Informe um telefone com DDD válido.' }],
    }), { status: 422 }));
    // E-184: a frase do servidor não chega crua; o campo recusado chega em fields.
    expect(erro.message).toBe('Confira os campos destacados e tente novamente.');
    expect(erro.status).toBe(422);
    expect(erro.code).toBe('validation_failed');
    expect(erro.fields).toEqual([{ field: 'phone', code: 'invalid_phone', message: 'Informe um telefone com DDD válido.' }]);
  });

  it('descarta entradas malformadas de fields em vez de propagar objeto quebrado', async () => {
    const erro = await erroDe(new Response(JSON.stringify({
      error: 'validation_failed',
      fields: [
        { field: 'email', code: 'invalid_email', message: 'E-mail inválido.' },
        { field: 'company' },
        null,
        'phone',
        { field: 1, code: 2, message: 3 },
      ],
    }), { status: 422 }));
    expect(erro.fields).toEqual([{ field: 'email', code: 'invalid_email', message: 'E-mail inválido.' }]);
  });

  it('429 fala de espera, sem repetir a mensagem técnica do servidor', async () => {
    const erro = await erroDe(new Response(JSON.stringify({ error: 'rate_limited', message: 'quota exceeded for ip bucket' }), { status: 429 }));
    expect(erro.message).toBe('Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.');
    expect(erro.message).not.toContain('bucket');
    expect(erro.status).toBe(429);
    expect(erro.code).toBe('rate_limited');
  });

  it('409 manda atualizar a página em vez de reenviar as cegas', async () => {
    const erro = await erroDe(new Response(JSON.stringify({ error: 'conflict', message: 'idempotency key reuse' }), { status: 409 }));
    expect(erro.message).toBe('Encontramos uma tentativa anterior. Atualize a página antes de reenviar.');
    expect(erro.status).toBe(409);
  });

  it('erro sem mensagem cai no texto genérico, nunca em corpo vazio', async () => {
    const erro = await erroDe(new Response('{}', { status: 500 }));
    expect(erro.message).toBe('Não conseguimos enviar agora. Tente novamente em alguns instantes.');
    expect(erro.status).toBe(500);
    expect(erro.fields).toEqual([]);
  });

  it('200 sem protocolo válido é erro, não sucesso silencioso', async () => {
    const erro = await erroDe(new Response(JSON.stringify({ requestId: 'curto' }), { status: 200 }));
    expect(erro.code).toBe('invalid_response');
    expect(erro.message).toContain('Sua seleção foi preservada');
  });

  it('mantém somente identidade e instante da tentativa entre recargas', () => {
    const first = getOrCreateSubmissionAttempt('teste-attempt');
    const second = getOrCreateSubmissionAttempt('teste-attempt');
    expect(second).toEqual(first);
    expect(JSON.parse(sessionStorage.getItem('teste-attempt') || '{}')).toEqual(first);
    clearSubmissionAttempt('teste-attempt');
    expect(sessionStorage.getItem('teste-attempt')).toBeNull();
  });
});
