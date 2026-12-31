import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import handler from '../../api/og-card.js';
import { signApprovalToken } from '../../shared/approvalToken.js';
import { signCampaignToken } from '../../shared/campaignToken.js';
import { socialImageSize } from '../../shared/socialMeta.js';

const SECRET = 'segredo-de-teste-do-cartao';
const ENV_KEY = 'CAMPAIGN_SHARE_SECRET';

type ResponseDouble = {
  headers: Map<string, string>;
  statusCode: number;
  body: unknown;
  response: {
    setHeader(name: string, value: string): void;
    status(code: number): ResponseDouble['response'];
    json(body: unknown): void;
    send(body: string): void;
  };
};

function responseDouble(): ResponseDouble {
  const result: ResponseDouble = {
    headers: new Map(),
    statusCode: 0,
    body: undefined,
    response: {
      setHeader(name, value) { result.headers.set(name, value); },
      status(code) { result.statusCode = code; return result.response; },
      json(body) { result.body = body; },
      send(body) { result.body = body; },
    },
  };
  return result;
}

function request(query: Record<string, string | string[] | undefined>, method = 'GET') {
  return { method, headers: {}, query };
}

async function token(extra: Record<string, unknown> = {}) {
  return (await signCampaignToken({ n: 'Boas-vindas de janeiro', r: ['Momento: onboarding'], t: Math.floor(Date.now() / 1000), ...extra }, SECRET))!;
}

describe('Z-243: /api/og-card desenha o cartão com a marca do link', () => {
  let previous: string | undefined;
  beforeEach(() => { previous = process.env[ENV_KEY]; process.env[ENV_KEY] = SECRET; });
  afterEach(() => {
    if (previous === undefined) delete process.env[ENV_KEY];
    else process.env[ENV_KEY] = previous;
  });

  it('o cartão de aprovação só sai para capa com assinatura válida', async () => {
    const cover = (await signApprovalToken({ n: 'Kit Café da Manhã', t: Math.floor(Date.now() / 1000) }, SECRET))!;
    const valid = responseDouble();
    await handler(request({ tipo: 'aprovacao', token: cover }), valid.response);
    expect(valid.statusCode).toBe(200);
    expect(valid.body).toContain('Kit Café da Manhã');

    const invalid = responseDouble();
    await handler(request({ tipo: 'aprovacao', token: `${cover.split('.')[0]}.assinatura` }), invalid.response);
    expect(invalid.statusCode).toBe(404);
  });

  it('usa o nome e a cor da marca enviados no token', async () => {
    const result = responseDouble();
    await handler(request({ token: await token({ m: 'Ateliê Nove', c: '#ff6b5f' }) }), result.response);
    const svg = result.body as string;
    expect(result.statusCode).toBe(200);
    expect(result.headers.get('Content-Type')).toBe('image/svg+xml; charset=utf-8');
    expect(svg).toContain('fill="#ff6b5f"');
    expect(svg).toContain('CAMPANHA DE ATELIÊ NOVE');
    expect(svg).toContain('Boas-vindas de janeiro');
    expect(svg).toContain('width="1200"');
    expect(svg).toContain('height="630"');
  });

  it('sem marca no token cai no fundo padrão do site', async () => {
    const result = responseDouble();
    await handler(request({ token: await token() }), result.response);
    const svg = result.body as string;
    expect(svg).toContain('fill="#121511"');
    expect(svg).toContain('CAMPANHA COMPARTILHADA');
  });

  it('escapa o texto do token: nada de HTML nem script no SVG', async () => {
    const result = responseDouble();
    await handler(request({ token: await token({ m: '<script>x</script>' }) }), result.response);
    const svg = result.body as string;
    expect(svg).not.toContain('<script>');
    expect(svg).not.toContain('</script>');
    // O kicker sobe em caixa alta depois do escape: o texto sai escapado, uma vez so.
    expect(svg.toUpperCase()).toContain('&LT;SCRIPT&GT;');
  });

  it('cor fora de #rrggbb não entra no SVG', async () => {
    const result = responseDouble();
    await handler(request({ token: await token({ c: 'url(javascript:alert(1))' }) }), result.response);
    expect(result.body as string).not.toContain('javascript:');
  });

  it('recusa token inválido, ausente e método que não é GET', async () => {
    const invalido = responseDouble();
    await handler(request({ token: 'nao.e.valido' }), invalido.response);
    expect(invalido.statusCode).toBe(404);
    expect(invalido.headers.get('Cache-Control')).toBe('no-store');

    const ausente = responseDouble();
    await handler(request({}), ausente.response);
    expect(ausente.statusCode).toBe(404);

    const metodo = responseDouble();
    await handler(request({ token: await token() }, 'POST'), metodo.response);
    expect(metodo.statusCode).toBe(405);
  });

  it('declara 1200x630 nas tags do shell e o maxDuration no vercel.json', () => {
    expect(socialImageSize('/api/og-card?token=a.b')).toEqual({ width: 1200, height: 630 });
    const vercel = JSON.parse(readFileSync(join(process.cwd(), 'vercel.json'), 'utf8')) as {
      functions?: Record<string, { maxDuration: number }>;
      rewrites?: Array<{ source: string; destination: string }>;
    };
    expect(vercel.functions?.['api/og-card.ts']?.maxDuration).toBeGreaterThan(0);
    expect(vercel.rewrites?.some((route) => route.destination.startsWith('/api/og-card'))).toBe(true);
  });
});
