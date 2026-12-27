import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { lembrarPedidosParados } from '../../api/_lib/pedidosParados.js';

const SEGUNDA_10H = new Date('2026-12-28T13:00:00Z');
const pedidos = [
  { id: '11111111-1111-4111-8111-111111111111', protocol: 'PB-1', milestone: 3, idleHours: 1099 },
  { id: '22222222-2222-4222-8222-222222222222', protocol: 'PB-2', milestone: 1, idleHours: 26 },
];

function rede(lista: unknown, email = 200) {
  const chamadas: Array<{ url: string; init: RequestInit | undefined }> = [];
  vi.stubGlobal('fetch', vi.fn<typeof fetch>(async (input, init) => {
    const url = String(input);
    chamadas.push({ url, init });
    if (url.endsWith('/rpc/site_quotes_without_progress')) return new Response(JSON.stringify(lista));
    if (url.endsWith('/rpc/mark_site_quotes_reminded')) return new Response('2');
    if (url === 'https://api.resend.com/emails') return new Response('{"id":"1"}', { status: email });
    throw new Error(`fetch inesperado: ${url}`);
  }));
  const corpo = (trecho: string) => {
    const chamada = chamadas.find(({ url }) => url.includes(trecho));
    return chamada ? JSON.parse(String(chamada.init?.body)) as Record<string, unknown> : undefined;
  };
  return { chamadas, corpo };
}

describe('lembrete de pedido sem andamento (E262)', () => {
  beforeEach(() => {
    vi.stubEnv('VERCEL_ENV', 'production');
    vi.stubEnv('SITE_SUPABASE_URL', 'https://xlzmclcjdncjfdrjxclt.supabase.co');
    vi.stubEnv('SITE_SUPABASE_SECRET_KEY', `sb_secret_${'x'.repeat(40)}`);
    vi.stubEnv('SITE_REQUEST_HASH_SALT', 'salt-de-testes-com-mais-de-32-caracteres');
    vi.stubEnv('RESEND_API_KEY', 're_teste');
    vi.stubEnv('SITE_EMAIL_FROM', 'Promo Brindes <site@example.test>');
    vi.stubEnv('COMMERCIAL_TEAM_ALERT_EMAIL', 'comercial@example.test');
    vi.stubEnv('SITE_PUBLIC_ORIGIN', 'https://site.example.test');
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('manda um e-mail só, para o comercial, e registra os lembrados', async () => {
    const { chamadas, corpo } = rede(pedidos);
    await lembrarPedidosParados(SEGUNDA_10H);
    const email = corpo('resend.com') as { to: string[]; subject: string; text: string };
    expect(email.to).toEqual(['comercial@example.test']);
    expect(email.subject).toBe('2 pedidos do site sem andamento');
    expect(email.text).toContain('- PB-1: 45 dias parado. Passou dos 15 dias');
    expect(email.text).toContain('- PB-2: 26 horas sem ninguém assumir');
    expect(corpo('mark_site_quotes_reminded')).toEqual({ p_ids: pedidos.map((p) => p.id) });
    expect(chamadas.filter(({ url }) => url.includes('resend.com'))).toHaveLength(1);
  });

  it('sem pedido parado não manda nada', async () => {
    const { chamadas } = rede([]);
    await lembrarPedidosParados(SEGUNDA_10H);
    expect(chamadas).toHaveLength(1);
  });

  it('se o e-mail falha não registra, e a próxima rodada tenta de novo', async () => {
    const { corpo } = rede(pedidos, 500);
    await expect(lembrarPedidosParados(SEGUNDA_10H)).resolves.toBeUndefined();
    expect(corpo('mark_site_quotes_reminded')).toBeUndefined();
  });

  it('se o lembrete já saiu e faltou registrar, só registra', async () => {
    const { corpo } = rede(pedidos, 409);
    await lembrarPedidosParados(SEGUNDA_10H);
    expect(corpo('mark_site_quotes_reminded')).toBeDefined();
  });

  it.each([
    ['domingo', '2026-12-27T13:00:00Z'], ['antes das 9h', '2026-12-28T11:59:00Z'], ['depois das 18h', '2026-12-28T21:00:00Z'],
    ['1º de janeiro, uma sexta', '2027-01-01T13:00:00Z'], ['Sexta-feira Santa', '2027-03-26T13:00:00Z'],
  ])('%s fica quieto', async (_caso, hora) => {
    const { chamadas } = rede(pedidos);
    await lembrarPedidosParados(new Date(hora));
    expect(chamadas).toHaveLength(0);
  });

  it('prévia não lembra ninguém', async () => {
    vi.stubEnv('VERCEL_ENV', 'preview');
    const { chamadas } = rede(pedidos);
    await lembrarPedidosParados(SEGUNDA_10H);
    expect(chamadas).toHaveLength(0);
  });
});
