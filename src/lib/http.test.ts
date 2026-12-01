import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearSubmissionAttempt, getOrCreateSubmissionAttempt, postJson, REQUEST_TIMEOUT_MS, SUBMISSION_TIMEOUT_MESSAGE } from './http';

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

  it('mantém somente identidade e instante da tentativa entre recargas', () => {
    const first = getOrCreateSubmissionAttempt('teste-attempt');
    const second = getOrCreateSubmissionAttempt('teste-attempt');
    expect(second).toEqual(first);
    expect(JSON.parse(sessionStorage.getItem('teste-attempt') || '{}')).toEqual(first);
    clearSubmissionAttempt('teste-attempt');
    expect(sessionStorage.getItem('teste-attempt')).toBeNull();
  });
});
