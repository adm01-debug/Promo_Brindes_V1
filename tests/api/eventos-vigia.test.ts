import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cuidarDosEventos } from '../../api/_lib/eventosVigia.js';

const ALERTA = 'https://alerta.example.test/interno';
const problema = { motivo: 'entrega_morta', destino: 'singu', quantidade: 2, mais_antiga: '2026-12-27T10:00:00+00:00' };

function rede(rodada: unknown, status = 200, alerta = 204) {
  const chamadas: string[] = [];
  const corpos: unknown[] = [];
  vi.stubGlobal('fetch', vi.fn<typeof fetch>(async (input, init) => {
    const url = String(input);
    chamadas.push(url);
    if (url.endsWith('/rpc/eventos_cuidar')) return new Response(JSON.stringify(rodada), { status });
    if (url === ALERTA) { corpos.push(JSON.parse(String(init?.body))); return new Response(null, { status: alerta }); }
    throw new Error(`fetch inesperado: ${url}`);
  }));
  return { chamadas, corpos };
}

describe('vigia da fila de avisos entre sistemas', () => {
  beforeEach(() => {
    vi.stubEnv('SITE_SUPABASE_URL', 'https://xlzmclcjdncjfdrjxclt.supabase.co');
    vi.stubEnv('SITE_SUPABASE_SECRET_KEY', `sb_secret_${'x'.repeat(40)}`);
    vi.stubEnv('SITE_REQUEST_HASH_SALT', 'salt-de-testes-com-mais-de-32-caracteres');
    vi.stubEnv('OPERATIONS_ALERT_WEBHOOK_URL', ALERTA);
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); });

  it('fila em ordem não avisa ninguém', async () => {
    const { chamadas } = rede({ retidos: 0, republicados: 3, problemas: [] });
    await cuidarDosEventos();
    expect(chamadas).toHaveLength(1);
  });

  it('problema vira alerta interno com motivo, destino e contagem', async () => {
    const { corpos } = rede({ retidos: 0, republicados: 0, problemas: [problema] });
    await cuidarDosEventos();
    expect(corpos).toEqual([expect.objectContaining({ event: 'site_events_need_attention', details: { problemas: [problema] } })]);
  });

  it('a cada rodada o problema fica no registro e o envio leva a mesma chave da hora', async () => {
    rede({ problemas: [problema] });
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await cuidarDosEventos();
    expect(aviso).toHaveBeenCalledWith('site_events_need_attention', expect.objectContaining({ problemas: [problema] }));
    const envio = vi.mocked(fetch).mock.calls.find(([url]) => String(url) === ALERTA);
    expect(envio?.[1]?.headers).toMatchObject({ 'Idempotency-Key': expect.stringMatching(/^ops-site_events_need_attention-\d{4}-\d{2}-\d{2}T\d{2}$/) });
  });

  it('avisa em qualquer minuto: rodada atrasada do cron não pode calar o alerta', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-27T13:35:00Z'), toFake: ['Date'] });
    const { corpos } = rede({ problemas: [problema] });
    await cuidarDosEventos();
    expect(corpos).toHaveLength(1);
  });

  it('por e-mail, doze rodadas na mesma hora dão um aviso só, e a hora seguinte avisa de novo', async () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    vi.stubEnv('OPERATIONS_ALERT_WEBHOOK_URL', '');
    vi.stubEnv('RESEND_API_KEY', 're_teste');
    vi.stubEnv('SITE_EMAIL_FROM', 'Promo Brindes <site@example.test>');
    vi.stubEnv('OPERATIONS_ALERT_EMAIL', 'operacao@example.test');
    vi.stubEnv('COMMERCIAL_TEAM_ALERT_EMAIL', 'comercial@example.test');
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const entregues = new Map<string, string>();
    // Como o provedor: chave nova envia; repetida com outro conteúdo responde 409.
    vi.stubGlobal('fetch', vi.fn<typeof fetch>(async (input, init) => {
      if (String(input).endsWith('/rpc/eventos_cuidar')) return new Response(JSON.stringify({ problemas: [problema] }));
      const chave = new Headers(init?.headers).get('Idempotency-Key') ?? '';
      const corpo = String(init?.body);
      if (entregues.has(chave)) return new Response('{}', { status: entregues.get(chave) === corpo ? 200 : 409 });
      entregues.set(chave, corpo);
      return new Response('{"id":"1"}');
    }));
    vi.useFakeTimers({ now: new Date('2026-12-27T13:04:30Z'), toFake: ['Date'] });
    for (let rodada = 0; rodada < 12; rodada += 1) {
      vi.setSystemTime(new Date(Date.parse('2026-12-27T13:04:30Z') + rodada * 5 * 60_000));
      await cuidarDosEventos();
    }
    expect([...entregues.keys()]).toEqual(['ops-site_events_need_attention-2026-12-27T13']);
    vi.setSystemTime(new Date('2026-12-27T14:12:00Z'));
    await cuidarDosEventos();
    expect(entregues.size).toBe(2);
    expect(aviso).not.toHaveBeenCalledWith('operational_alert_not_sent', expect.anything());
  });

  it('alerta que não chegou fica no registro', async () => {
    rede({ problemas: [problema] }, 200, 500);
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await cuidarDosEventos();
    expect(aviso).toHaveBeenCalledWith('site_events_alert_delivery_failed', expect.anything());
  });

  it.each([['banco fora do ar', { message: 'x' }, 500], ['resposta estranha', null, 200]])('%s não derruba o cron', async (_caso, corpo, status) => {
    rede(corpo, status);
    await expect(cuidarDosEventos()).resolves.toBeUndefined();
  });

  it('prévia não mexe na fila de verdade', async () => {
    vi.stubEnv('VERCEL_ENV', 'preview');
    const { chamadas } = rede({ problemas: [problema] });
    await cuidarDosEventos();
    expect(chamadas).toHaveLength(0);
  });
});
