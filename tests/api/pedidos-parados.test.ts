import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { lembrarPedidosParados } from '../../api/_lib/pedidosParados.js';

const SEGUNDA_10H = new Date('2026-12-28T13:00:00Z');
const pedidos = [
  { id: '11111111-1111-4111-8111-111111111111', protocol: 'PB-1', milestone: 3, idleHours: 1099 },
  { id: '22222222-2222-4222-8222-222222222222', protocol: 'PB-2', milestone: 1, idleHours: 26 },
];

function rede(lista: unknown, email = 200, esperando: unknown = []) {
  const chamadas: Array<{ url: string; init: RequestInit | undefined }> = [];
  vi.stubGlobal('fetch', vi.fn<typeof fetch>(async (input, init) => {
    const url = String(input);
    chamadas.push({ url, init });
    if (url.endsWith('/rpc/site_quotes_without_progress')) return new Response(JSON.stringify(lista));
    if (url.endsWith('/rpc/site_quotes_awaiting_first_reply')) return new Response(JSON.stringify(esperando));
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
    expect(chamadas.filter(({ url }) => url === 'https://api.resend.com/emails')).toHaveLength(1);
  });

  describe('primeira resposta em 4 horas úteis', () => {
    const espera = (since: string, id = '33333333-3333-4333-8333-333333333333') => ({ id, protocol: 'PB-3', since });

    it.each([
      // [caso, chegada, agora, lembra?]; horários em UTC (São Paulo = UTC-3)
      ['chegou às 8h, são 11h59', '2026-12-28T11:00:00Z', '2026-12-28T14:59:00Z', false],
      ['chegou às 8h, são 12h', '2026-12-28T11:00:00Z', '2026-12-28T15:00:00Z', true],
      ['chegou sexta às 17h, segunda às 10h59', '2027-01-08T20:00:00Z', '2027-01-11T13:59:00Z', false],
      ['chegou sexta às 17h, segunda às 11h', '2027-01-08T20:00:00Z', '2027-01-11T14:00:00Z', true],
      ['chegou 31/12 às 17h; 1º/1 é feriado e sexta', '2026-12-31T20:00:00Z', '2027-01-04T13:59:00Z', false],
      ['data ilegível', 'x', '2026-12-28T15:00:00Z', false],
    ])('%s', async (_caso, chegada, agora, lembra) => {
      const { corpo } = rede([], 200, [espera(chegada)]);
      await lembrarPedidosParados(new Date(agora));
      expect(corpo('resend.com') !== undefined).toBe(lembra);
      if (lembra) {
        expect((corpo('resend.com') as { text: string }).text).toContain('- PB-3: 4 horas úteis sem primeira resposta. O prazo de 4 horas úteis venceu em ');
        expect(corpo('mark_site_quotes_reminded')).toEqual({ p_ids: ['33333333-3333-4333-8333-333333333333'] });
      }
    });

    it('o e-mail diz quando o prazo venceu, no horario de Sao Paulo', async () => {
      // chegou sexta 17h; o prazo de 4 h uteis vence segunda 11h (08h + 3h de sexta)
      const { corpo } = rede([], 200, [espera('2027-01-08T20:00:00Z')]);
      await lembrarPedidosParados(new Date('2027-01-11T17:00:00Z'));
      expect((corpo('resend.com') as { text: string }).text).toContain('venceu em 11/01 às 11:00');
    });

    it('se só esta consulta falha, os outros marcos continuam lembrando', async () => {
      const { corpo } = rede(pedidos);
      const original = globalThis.fetch;
      vi.stubGlobal('fetch', vi.fn<typeof fetch>(async (input, init) => (
        String(input).endsWith('/rpc/site_quotes_awaiting_first_reply') ? new Response('{}', { status: 500 }) : original(input, init)
      )));
      await lembrarPedidosParados(SEGUNDA_10H);
      expect((corpo('resend.com') as { subject: string }).subject).toBe('2 pedidos do site sem andamento');
    });

    it('pedido que já está em outro marco aparece uma vez só', async () => {
      const { corpo } = rede(pedidos, 200, [espera('2026-12-01T11:00:00Z', pedidos[1]!.id)]);
      await lembrarPedidosParados(SEGUNDA_10H);
      expect((corpo('resend.com') as { subject: string }).subject).toBe('2 pedidos do site sem andamento');
    });
  });

  it('sem pedido parado não manda nada', async () => {
    const { chamadas } = rede([]);
    await lembrarPedidosParados(SEGUNDA_10H);
    expect(chamadas.map(({ url }) => url.split('/').pop())).toEqual(['site_quotes_without_progress', 'site_quotes_awaiting_first_reply']);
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
    ['domingo', '2026-12-27T13:00:00Z'], ['antes das 8h', '2026-12-28T10:59:00Z'], ['depois das 18h', '2026-12-28T21:00:00Z'],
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
