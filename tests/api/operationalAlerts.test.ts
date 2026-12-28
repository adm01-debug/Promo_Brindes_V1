import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendOperationalAlert } from '../../api/_lib/operationalAlerts.js';

describe('alertas operacionais', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('não abre conexão sem endpoint HTTPS explicitamente configurado', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('OPERATIONS_ALERT_WEBHOOK_URL', 'http://alertas.example.test/hook');

    await expect(sendOperationalAlert('notification_queue_alert', { exhaustedCount: 1 })).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('envia somente o envelope técnico ao endpoint HTTPS configurado', async () => {
    vi.stubEnv('OPERATIONS_ALERT_WEBHOOK_URL', 'https://alertas.example.test/hook');
    vi.stubEnv('OPERATIONS_ALERT_WEBHOOK_TOKEN', 'token-de-alerta');
    const fetchMock = vi.fn().mockResolvedValue(new Response('', { status: 202 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(sendOperationalAlert('notification_cron_failed', { claimed: 2, errorClass: 'TypeError' })).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(new URL('https://alertas.example.test/hook'), expect.objectContaining({
      headers: expect.objectContaining({ Authorization: 'Bearer token-de-alerta' }),
      body: expect.stringMatching(/^\{"version":"v1","event":"notification_cron_failed"/),
    }));
  });

  it('webhook que descarta a chave repetida conta como avisado', async () => {
    vi.stubEnv('OPERATIONS_ALERT_WEBHOOK_URL', 'https://alertas.example.test/hook');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 409 })));
    await expect(sendOperationalAlert('notification_cron_failed', {})).resolves.toBe(true);
  });

  describe('sem webhook, por e-mail interno', () => {
    const RESEND = 'https://api.resend.com/emails';
    const AGORA = new Date('2026-12-28T13:40:00Z');
    function configurar(status = 200) {
      vi.stubEnv('VERCEL_ENV', 'production');
      vi.stubEnv('OPERATIONS_ALERT_WEBHOOK_URL', '');
      vi.stubEnv('RESEND_API_KEY', 're_teste');
      vi.stubEnv('SITE_EMAIL_FROM', 'Promo Brindes <site@example.test>');
      vi.stubEnv('OPERATIONS_ALERT_EMAIL', 'operacao@example.test');
      vi.stubEnv('COMMERCIAL_TEAM_ALERT_EMAIL', 'comercial@example.test');
      vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const fetchMock = vi.fn<typeof fetch>(async () => new Response('{"id":"1"}', { status }));
      vi.stubGlobal('fetch', fetchMock);
      const corpo = () => JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as { to: string[]; subject: string; text: string };
      return { fetchMock, corpo };
    }

    it('manda para a caixa configurada, com o que houve em português e chave da hora', async () => {
      const { fetchMock, corpo } = configurar();
      await expect(sendOperationalAlert('cron_watchdog_unhealthy', { cron: 'notifications', consecutiveFailures: 3 }, AGORA)).resolves.toBe(true);
      expect(fetchMock.mock.calls[0]?.[0]).toBe(RESEND);
      expect(fetchMock.mock.calls[0]?.[1]?.headers).toMatchObject({ 'Idempotency-Key': 'ops-cron_watchdog_unhealthy-2026-12-28T13' });
      expect(corpo().to).toEqual(['operacao@example.test']);
      expect(corpo().subject).toContain('Uma rotina do site parou');
      expect(corpo().text).toContain('"consecutiveFailures": 3');
      expect(corpo().text).not.toContain('reserva');
    });

    it('repetição na mesma hora conta como avisado', async () => {
      configurar(409);
      await expect(sendOperationalAlert('retention_cron_failed', {}, AGORA)).resolves.toBe(true);
    });

    it('sem a variável usa a reserva e o próprio alerta diz qual falta', async () => {
      const { corpo } = configurar();
      vi.stubEnv('OPERATIONS_ALERT_EMAIL', '');
      vi.stubEnv('COMMERCIAL_TEAM_ALERT_EMAIL', 'nao-e-email');
      await sendOperationalAlert('retention_cron_failed', {}, AGORA);
      expect(corpo().to).toEqual(['adm01@promobrindes.com.br']);
      expect(corpo().text).toContain('Endereço de reserva em uso: configure COMMERCIAL_TEAM_ALERT_EMAIL e OPERATIONS_ALERT_EMAIL');
    });

    it('e-mail ou telefone que escape para os detalhes não sai', async () => {
      const { corpo } = configurar();
      await sendOperationalAlert('retention_cron_failed', { erro: 'ana@empresa.com.br 11999998888 ', em: '2026-12-28T13:40:00Z' }, AGORA);
      expect(corpo().text).not.toMatch(/ana@|11999998888/);
      expect(corpo().text).toContain('2026-12-28T13:40:00Z');
    });

    it.each([['prévia', 'preview'], ['computador local', '']])('%s não manda e-mail', async (_caso, ambiente) => {
      const { fetchMock } = configurar();
      vi.stubEnv('VERCEL_ENV', ambiente);
      await expect(sendOperationalAlert('retention_cron_failed', {}, AGORA)).resolves.toBe(false);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('provedor fora do ar não derruba quem chamou', async () => {
      configurar(500);
      await expect(sendOperationalAlert('retention_cron_failed', {}, AGORA)).resolves.toBe(false);
    });
  });
});
