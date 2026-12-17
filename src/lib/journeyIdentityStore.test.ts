import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadKnownIdentity, rememberAccountIdentity, resetAccountIdentityCache } from './journeyIdentityStore';
import { removeLocal, setLocal } from './localStore';

beforeEach(() => {
  resetAccountIdentityCache();
  sessionStorage.clear();
  removeLocal('feed:jornada-nome');
  removeLocal('feed:jornada-empresa');
});

describe('journeyIdentityStore (Z-250)', () => {
  it('sem sessão, devolve só o que o aparelho guardou', async () => {
    setLocal('feed:jornada-nome', 'Ana');
    const buscar = vi.fn();
    expect(await loadKnownIdentity({ signedIn: false, fetchProfile: buscar })).toEqual({ name: 'Ana', company: undefined });
    expect(buscar).not.toHaveBeenCalled();
  });

  it('com sessão, o perfil da conta tem precedência sobre o aparelho', async () => {
    setLocal('feed:jornada-nome', 'Ana do aparelho');
    const resultado = await loadKnownIdentity({
      signedIn: true,
      fetchProfile: async () => ({ displayName: 'Ana Silva', company: 'Acme' }),
    });
    expect(resultado).toEqual({ name: 'Ana Silva', company: 'Acme' });
  });

  it('o perfil é buscado uma vez só por aba', async () => {
    const buscar = vi.fn(async () => ({ displayName: 'Ana', company: 'Acme' }));
    await loadKnownIdentity({ signedIn: true, fetchProfile: buscar });
    await loadKnownIdentity({ signedIn: true, fetchProfile: buscar });
    expect(buscar).toHaveBeenCalledTimes(1);
  });

  it('falha de rede não trava: o aparelho responde', async () => {
    setLocal('feed:jornada-empresa', 'Acme');
    const resultado = await loadKnownIdentity({
      signedIn: true,
      fetchProfile: async () => { throw new Error('offline'); },
    });
    expect(resultado).toEqual({ name: undefined, company: 'Acme' });
  });

  it('guarda a identidade da conta para a próxima leitura', async () => {
    rememberAccountIdentity({ displayName: 'Bia', company: 'Beta' });
    expect(await loadKnownIdentity({ signedIn: true })).toEqual({ name: 'Bia', company: 'Beta' });
  });
});
