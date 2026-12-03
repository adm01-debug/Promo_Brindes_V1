// E-024: corpo acima do teto é recusado com 413 ANTES de qualquer parse, e o
// `rawBody` não é lido quando o `content-length` já excede.
import { describe, expect, it } from 'vitest';
import { declaredContentLength, declaresOversizedBody, readRawBodyWithLimit } from '../../../api/_lib/httpRequest.js';

const MAX = 256 * 1024;

/** Request cujo .text() falha o teste se for chamado — prova que não lemos o corpo. */
function requestQueNaoDeveSerLido(contentLength: string | null): Request {
  const headers = new Headers(contentLength === null ? {} : { 'content-length': contentLength });
  return {
    headers,
    text: () => { throw new Error('request.text() não deveria ter sido chamado'); },
  } as unknown as Request;
}

function requestComCorpo(body: string, contentLength?: string): { request: Request; lido: () => number } {
  let chamadas = 0;
  const headers = new Headers(contentLength ? { 'content-length': contentLength } : {});
  const request = {
    headers,
    text: async () => { chamadas += 1; return body; },
  } as unknown as Request;
  return { request, lido: () => chamadas };
}

describe('declaredContentLength', () => {
  it('lê um inteiro decimal', () => {
    expect(declaredContentLength(new Headers({ 'content-length': '1024' }))).toBe(1024);
  });

  it('devolve null para ausente, vazio e formatos não confiáveis', () => {
    expect(declaredContentLength(new Headers({}))).toBeNull();
    // ' 12 ' não entra na lista: a especificação de HTTP permite espaço em volta do
    // valor e a classe Headers o remove, então chega como '12' — declaração válida.
    for (const valor of ['', '1e5', '+12', '12, 12', '-1', '1.5', 'abc', '0x10']) {
      expect(declaredContentLength(new Headers({ 'content-length': valor })), valor).toBeNull();
    }
  });

  it('devolve null acima do inteiro seguro em vez de um número impreciso', () => {
    expect(declaredContentLength(new Headers({ 'content-length': '9'.repeat(25) }))).toBeNull();
  });
});

describe('declaresOversizedBody', () => {
  it('true só quando o declarado passa do teto', () => {
    expect(declaresOversizedBody(new Headers({ 'content-length': String(MAX + 1) }), MAX)).toBe(true);
    expect(declaresOversizedBody(new Headers({ 'content-length': String(MAX) }), MAX)).toBe(false);
    expect(declaresOversizedBody(new Headers({ 'content-length': '0' }), MAX)).toBe(false);
  });

  it('false quando não há declaração confiável — a medição real decide', () => {
    expect(declaresOversizedBody(new Headers({}), MAX)).toBe(false);
    expect(declaresOversizedBody(new Headers({ 'content-length': 'abc' }), MAX)).toBe(false);
  });
});

describe('readRawBodyWithLimit', () => {
  it('recusa sem ler o corpo quando o content-length já excede (E-024)', async () => {
    const resultado = await readRawBodyWithLimit(requestQueNaoDeveSerLido(String(MAX + 1)), MAX);
    expect(resultado).toEqual({ oversized: true, rawBody: null });
  });

  it('lê o corpo e devolve os bytes brutos quando cabe', async () => {
    const { request, lido } = requestComCorpo('{"ok":true}', '11');
    const resultado = await readRawBodyWithLimit(request, MAX);
    expect(resultado).toEqual({ oversized: false, rawBody: '{"ok":true}' });
    expect(lido()).toBe(1);
  });

  it('recusa pela medição real quando o content-length mentiu para menos', async () => {
    const { request, lido } = requestComCorpo('x'.repeat(MAX + 10), '10');
    const resultado = await readRawBodyWithLimit(request, MAX);
    expect(resultado).toEqual({ oversized: true, rawBody: null });
    expect(lido()).toBe(1);
  });

  it('mede em bytes, não em caracteres: acento conta 2', async () => {
    const { request } = requestComCorpo('á'.repeat(3));
    expect(await readRawBodyWithLimit(request, 6)).toEqual({ oversized: false, rawBody: 'ááá' });
    const outro = requestComCorpo('á'.repeat(4));
    expect(await readRawBodyWithLimit(outro.request, 6)).toEqual({ oversized: true, rawBody: null });
  });

  it('corpo vazio passa', async () => {
    const { request } = requestComCorpo('', '0');
    expect(await readRawBodyWithLimit(request, MAX)).toEqual({ oversized: false, rawBody: '' });
  });
});
