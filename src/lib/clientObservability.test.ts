import { afterEach, describe, expect, it, vi } from 'vitest';

const { track } = vi.hoisted(() => ({ track: vi.fn() }));
vi.mock('@vercel/analytics', () => ({ track }));

import { describeErrorReason, reportClientError } from './clientObservability';

describe('telemetria de erro da interface', () => {
  afterEach(() => track.mockReset());

  it('envia apenas classe do erro e pathname, nunca mensagem ou query pessoal', () => {
    window.history.replaceState({}, '', '/orcamento?email=cliente%40empresa.test');

    reportClientError(new TypeError('E-mail cliente@empresa.test não deve sair do navegador.'));

    expect(track).toHaveBeenCalledWith('frontend_error', {
      error_class: 'TypeError',
      route: '/orcamento',
    });
  });

  it('não envia o identificador privado nem rotas arbitrárias ao reportar erros', () => {
    window.history.replaceState({}, '', '/minha-conta/orcamentos/11111111-1111-4111-8111-111111111111');
    reportClientError(new Error('erro privado'));
    expect(track).toHaveBeenLastCalledWith('frontend_error', {
      error_class: 'Error',
      route: '/minha-conta/orcamentos/:id',
    });

    window.history.replaceState({}, '', '/acesso/cliente@empresa.test');
    reportClientError(new Error('erro em rota desconhecida'));
    expect(track).toHaveBeenLastCalledWith('frontend_error', {
      error_class: 'Error',
      route: '/pagina-nao-encontrada',
    });
  });

  it('passa pelo contrato tipado: chega ao gancho de teste e não derruba a tela se a telemetria falhar (PF-92)', () => {
    window.history.replaceState({}, '', '/catalogo?q=segredo');
    const seen: unknown[] = [];
    const listener = (event: Event) => seen.push((event as CustomEvent).detail);
    window.addEventListener('promo:analytics', listener);
    reportClientError(new RangeError('x'));
    window.removeEventListener('promo:analytics', listener);
    expect(seen).toEqual([{ name: 'frontend_error', properties: { error_class: 'RangeError', route: '/catalogo' } }]);

    track.mockImplementationOnce(() => { throw new Error('provedor fora'); });
    expect(() => reportClientError(new Error('falha'))).not.toThrow();
  });
});

describe('motivo tecnico do erro (NOVO-UX-04)', () => {
  afterEach(() => track.mockReset());

  it('correlaciona o codigo tecnico sem expor mensagem livre', () => {
    window.history.replaceState({}, '', '/minha-conta');
    const failure = Object.assign(new Error('cliente@empresa.test falhou'), { code: 'customer_area_unavailable' });
    reportClientError(failure);
    expect(track).toHaveBeenCalledWith('frontend_error', {
      error_class: 'Error',
      route: '/minha-conta',
      error_reason: 'customer_area_unavailable',
    });
  });

  it('recusa motivo que contenha dado pessoal', () => {
    expect(describeErrorReason(new Error('cliente@empresa.test nao respondeu'))).toBeUndefined();
    expect(describeErrorReason(new Error('Falha ao salvar o orcamento agora'))).toBeUndefined();
    expect(describeErrorReason(new Error('storage_quota'))).toBe('storage_quota');
    expect(describeErrorReason(null)).toBeUndefined();
  });
});
