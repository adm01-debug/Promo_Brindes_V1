import { afterEach, describe, expect, it, vi } from 'vitest';

async function loadWith(env: Record<string, string>) {
  vi.resetModules();
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  return import('./controllerIdentity');
}

describe('controllerIdentity', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('monta a descrição do controlador com razão social e inscrição fiscal quando configuradas', async () => {
    const mod = await loadWith({
      VITE_SITE_CONTROLLER_NAME: 'Promo Brindes',
      VITE_SITE_CONTROLLER_LEGAL_NAME: 'Promo Brindes Comércio de Brindes Ltda.',
      VITE_SITE_CONTROLLER_TAX_ID: '00.000.000/0001-00',
      VITE_SITE_CONTROLLER_ADDRESS: 'São Paulo/SP',
    });
    const text = mod.describeDataController();
    expect(text).toContain('Promo Brindes Comércio de Brindes Ltda.');
    expect(text).toContain('inscrição fiscal 00.000.000/0001-00');
    expect(text).toContain('São Paulo/SP');
    expect(mod.isControllerIdentityComplete()).toEqual({ legalName: true, taxId: true, dpoName: false });
  });

  it('não inventa dado cadastral quando o ambiente não configura a empresa', async () => {
    const mod = await loadWith({
      VITE_SITE_CONTROLLER_NAME: '',
      VITE_SITE_CONTROLLER_LEGAL_NAME: '',
      VITE_SITE_CONTROLLER_TAX_ID: '',
      VITE_SITE_CONTROLLER_ADDRESS: '',
    });
    expect(mod.describeDataController()).toBe('Promo Brindes');
    expect(mod.describeDataController()).not.toMatch(/inscrição fiscal/i);
    expect(mod.isControllerIdentityComplete()).toEqual({ legalName: false, taxId: false, dpoName: false });
  });

  it('usa o e-mail geral como canal do encarregado enquanto não houver canal próprio', async () => {
    const mod = await loadWith({ VITE_SITE_DPO_NAME: 'Maria Souza', VITE_SITE_DPO_EMAIL: '', VITE_CONTACT_EMAIL: 'privacidade@promobrindes.com.br' });
    expect(mod.describeDataProtectionOfficer()).toBe('Maria Souza');
    expect(mod.DPO_EMAIL).toBe('privacidade@promobrindes.com.br');
    expect(mod.describeDataProtectionOfficer()).not.toBe('Encarregado de dados');
  });
});
