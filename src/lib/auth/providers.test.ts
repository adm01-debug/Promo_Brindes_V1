import { afterEach, describe, expect, it, vi } from 'vitest';
import { availableOtpChannels, otpSenderFor, registerOtpSender, supabaseEmailOtp } from './providers';

afterEach(() => {
  vi.resetModules();
});

describe('provedores de código de acesso (G21)', () => {
  it('o provedor de e-mail delega ao Supabase com o redirect certo', async () => {
    const signInWithOtp = vi.fn(async () => ({ error: null }));
    const sender = supabaseEmailOtp(signInWithOtp);
    const result = await sender.send({ email: 'ana@marca.test', redirectTo: 'https://promobrindes.com.br/minha-conta' });
    expect(result.error).toBeNull();
    expect(signInWithOtp).toHaveBeenCalledWith({
      email: 'ana@marca.test',
      options: { emailRedirectTo: 'https://promobrindes.com.br/minha-conta', shouldCreateUser: true },
    });
  });

  it('registra e encontra o provedor do canal', async () => {
    const module = await import('./providers');
    expect(module.otpSenderFor('whatsapp')).toBeNull();
    module.registerOtpSender({ id: 'teste-whatsapp', channel: 'whatsapp', send: async () => ({}) });
    expect(module.otpSenderFor('whatsapp')?.id).toBe('teste-whatsapp');
    expect(module.availableOtpChannels()).toContain('whatsapp');
  });

  it('sem registro, nenhum canal fica disponível', () => {
    expect(availableOtpChannels()).toEqual([]);
    expect(otpSenderFor('email')).toBeNull();
  });
});
