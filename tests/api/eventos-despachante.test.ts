import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cabecalhosDoAviso, chaveDoSegredo, despacharEventos } from '../../api/_lib/eventosDespachante.js';

const DESTINO = 'https://singu.example.test/functions/v1/eventos-inbox';
const evento = {
  evento_id: '11111111-1111-4111-8111-111111111111', destino: 'singu', tentativas: 1, url: DESTINO,
  segredo_env: 'PROMO_EVENTOS_HMAC_SINGU', nome_chave: 'ativa',
  envelope: {
    evento_id: '11111111-1111-4111-8111-111111111111', tipo: 'lead.captado', versao: 1, origem: 'site',
    ids: { lead_captado_id: '22222222-2222-4222-8222-222222222222' }, dados: { canal: 'formulario' },
  },
};

type Resposta = { fila?: unknown; cofre?: unknown; destino?: () => Promise<Response> };

function rede({ fila = [evento], cofre = null, destino = async () => new Response('{"ok":true}') }: Resposta = {}) {
  const chamadas: Array<{ url: string; init: RequestInit | undefined }> = [];
  vi.stubGlobal('fetch', vi.fn<typeof fetch>(async (input, init) => {
    const url = String(input);
    chamadas.push({ url, init });
    if (url.endsWith('/rpc/eventos_reservar_lote')) return new Response(JSON.stringify(fila));
    if (url.endsWith('/rpc/eventos_segredo_destino')) return new Response(JSON.stringify(cofre));
    if (url.endsWith('/rpc/eventos_finalizar')) return new Response('"entregue"');
    if (url === DESTINO) return destino();
    throw new Error(`fetch inesperado: ${url}`);
  }));
  const corpo = (trecho: string) => {
    const chamada = chamadas.find(({ url }) => url.includes(trecho));
    return chamada ? JSON.parse(String(chamada.init?.body)) as Record<string, unknown> : undefined;
  };
  return { chamadas, corpo };
}

describe('despachante de avisos do site (kit promo-tarefas 0.23.0)', () => {
  beforeEach(() => {
    vi.stubEnv('SITE_SUPABASE_URL', 'https://xlzmclcjdncjfdrjxclt.supabase.co');
    vi.stubEnv('SITE_SUPABASE_SECRET_KEY', `sb_secret_${'x'.repeat(40)}`);
    vi.stubEnv('SITE_REQUEST_HASH_SALT', 'salt-de-testes-com-mais-de-32-caracteres');
    vi.stubEnv('PROMO_EVENTOS_HMAC_SINGU', 'segredo-de-ensaio');
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('assina exatamente como o kit', () => {
    // Vetor gerado por edge/_shared/promo-tarefas/assinatura.ts (commit ca589910).
    const corpo = '{"evento_id":"11111111-1111-4111-8111-111111111111","tipo":"lead.captado"}';
    expect(cabecalhosDoAviso('segredo-de-ensaio', corpo, 'lead.captado@1', 1798300800000)).toEqual({
      'content-type': 'application/json',
      'x-timestamp': '1798300800',
      'x-webhook-signature': 'sha256=780c01945b4f0a068f7c12f2a50f764d6d0688beeb472d6d91930ae2066b1d73',
      'x-evento-contrato': 'lead.captado@1',
    });
  });

  it('entrega o envelope inteiro e registra a entrega', async () => {
    const { chamadas, corpo } = rede();
    await expect(despacharEventos()).resolves.toEqual({ entregues: 1, falhas: 0 });
    expect(corpo(DESTINO)).toEqual(evento.envelope);
    expect(chamadas.find(({ url }) => url === DESTINO)?.init).toMatchObject({ method: 'POST', redirect: 'error' });
    expect(corpo('eventos_finalizar')).toEqual({ p_evento_id: evento.evento_id, p_destino: 'singu', p_ok: true });
  });

  it('recusa do destino vira motivo legível e volta para a fila', async () => {
    const { corpo } = rede({ destino: async () => new Response('{"erro":"assinatura_invalida"}', { status: 401 }) });
    await expect(despacharEventos()).resolves.toEqual({ entregues: 0, falhas: 1 });
    expect(corpo('eventos_finalizar')).toMatchObject({ p_ok: false, p_erro: 'http_401:{"erro":"assinatura_invalida"}' });
  });

  it('sem variável de ambiente usa a senha guardada no cofre do banco', async () => {
    vi.stubEnv('PROMO_EVENTOS_HMAC_SINGU', '');
    const { corpo } = rede({ cofre: '{"ativa":"do-cofre"}' });
    await expect(despacharEventos()).resolves.toEqual({ entregues: 1, falhas: 0 });
    expect(corpo('eventos_segredo_destino')).toEqual({ p_nome: 'PROMO_EVENTOS_HMAC_SINGU' });
  });

  it('sem senha em lugar nenhum não envia nada e diz o motivo', async () => {
    vi.stubEnv('PROMO_EVENTOS_HMAC_SINGU', '');
    const { chamadas, corpo } = rede();
    await expect(despacharEventos()).resolves.toEqual({ entregues: 0, falhas: 1 });
    expect(chamadas.some(({ url }) => url === DESTINO)).toBe(false);
    expect(corpo('eventos_finalizar')).toMatchObject({ p_erro: 'sem_segredo:PROMO_EVENTOS_HMAC_SINGU' });
  });

  it('não envia para endereço sem https nem lê variável fora do prefixo', async () => {
    vi.stubEnv('CRON_SECRET', 'nao-pode-sair');
    const { chamadas } = rede({ fila: [{ ...evento, url: 'http://singu.example.test' }, { ...evento, segredo_env: 'CRON_SECRET' }] });
    await expect(despacharEventos()).resolves.toEqual({ entregues: 0, falhas: 2 });
    expect(chamadas.filter(({ url }) => url.includes('singu.example.test'))).toHaveLength(0);
  });

  it('preview não avisa sistema de verdade', async () => {
    vi.stubEnv('VERCEL_ENV', 'preview');
    const { chamadas } = rede();
    await expect(despacharEventos()).resolves.toEqual({ entregues: 0, falhas: 0 });
    expect(chamadas).toHaveLength(0);
  });

  it('banco fora do ar não lança: o alerta por e-mail continua', async () => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>(async () => { throw new TypeError('offline'); }));
    await expect(despacharEventos()).resolves.toEqual({ entregues: 0, falhas: 0 });
  });

  it('lê a chave pelo nome, para trocar a senha sem parar', () => {
    expect(chaveDoSegredo('uma,outra', 'ativa')).toBe('uma');
    expect(chaveDoSegredo('{"ativa":"a","proxima":"b"}', 'proxima')).toBe('b');
    expect(chaveDoSegredo('{quebrado', 'ativa')).toBeUndefined();
  });
});
