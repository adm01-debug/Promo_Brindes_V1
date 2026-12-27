import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cuidarDosEventos } from '../../api/_lib/eventosVigia.js';

const ALERTA = 'https://alerta.example.test/interno';
const problema = { motivo: 'entrega_morta', destino: 'singu', quantidade: 2, mais_antiga: '2026-12-27T10:00:00+00:00' };
const NA_HORA = new Date('2026-12-27T13:02:00Z');
const NO_MEIO = new Date('2026-12-27T13:35:00Z');

function rede(rodada: unknown, status = 200) {
  const chamadas: string[] = [];
  const corpos: unknown[] = [];
  vi.stubGlobal('fetch', vi.fn<typeof fetch>(async (input, init) => {
    const url = String(input);
    chamadas.push(url);
    if (url.endsWith('/rpc/eventos_cuidar')) return new Response(JSON.stringify(rodada), { status });
    if (url === ALERTA) { corpos.push(JSON.parse(String(init?.body))); return new Response(null, { status: 204 }); }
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
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('fila em ordem não avisa ninguém', async () => {
    const { chamadas } = rede({ retidos: 0, republicados: 3, problemas: [] });
    await cuidarDosEventos(NA_HORA);
    expect(chamadas).toHaveLength(1);
  });

  it('problema vira alerta interno com motivo, destino e contagem', async () => {
    const { corpos } = rede({ retidos: 0, republicados: 0, problemas: [problema] });
    await cuidarDosEventos(NA_HORA);
    expect(corpos).toEqual([expect.objectContaining({ event: 'site_events_need_attention', details: { problemas: [problema] } })]);
  });

  it('problema que dura avisa uma vez por hora, mas fica no registro a cada rodada', async () => {
    const { chamadas } = rede({ problemas: [problema] });
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await cuidarDosEventos(NO_MEIO);
    expect(chamadas).not.toContain(ALERTA);
    expect(aviso).toHaveBeenCalledWith('site_events_need_attention', expect.objectContaining({ problemas: [problema] }));

    await cuidarDosEventos(NA_HORA);
    const envio = vi.mocked(fetch).mock.calls.find(([url]) => String(url) === ALERTA);
    expect(envio?.[1]?.headers).toMatchObject({ 'Idempotency-Key': expect.stringMatching(/^ops-site_events_need_attention-\d{4}-\d{2}-\d{2}T\d{2}$/) });
  });

  it.each([['banco fora do ar', { message: 'x' }, 500], ['resposta estranha', null, 200]])('%s não derruba o cron', async (_caso, corpo, status) => {
    rede(corpo, status);
    await expect(cuidarDosEventos(NA_HORA)).resolves.toBeUndefined();
  });

  it('prévia não mexe na fila de verdade', async () => {
    vi.stubEnv('VERCEL_ENV', 'preview');
    const { chamadas } = rede({ problemas: [problema] });
    await cuidarDosEventos(NA_HORA);
    expect(chamadas).toHaveLength(0);
  });
});
