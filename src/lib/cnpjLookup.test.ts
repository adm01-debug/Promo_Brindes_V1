import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatCnpj, isValidCnpj, lookupCnpj } from './cnpjLookup';

const CNPJ = '11222333000181';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('cnpjLookup (Z-251)', () => {
  it('mascara e valida no cliente igual ao servidor', () => {
    expect(formatCnpj('11222333000181')).toBe('11.222.333/0001-81');
    expect(isValidCnpj(CNPJ)).toBe(true);
    expect(isValidCnpj('11222333000182')).toBe(false);
  });

  it('não chama a rede com CNPJ inválido', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const result = await lookupCnpj('11222333000182');
    expect(result.ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('devolve empresa e setor quando a função responde', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ company: { cnpj: CNPJ, company: 'ACME', sector: 'Serviços', tradeName: '', cnae: '', city: '', state: '' } }), { status: 200 })));
    const result = await lookupCnpj(CNPJ);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.company.sector).toBe('Serviços');
  });

  it('vira aviso amigável quando a função falha', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ message: 'indisponível' }), { status: 503 })));
    const result = await lookupCnpj(CNPJ);
    expect(result).toEqual({ ok: false, message: 'indisponível' });
  });
});
