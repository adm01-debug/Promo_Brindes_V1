import { describe, expect, it } from 'vitest';
import {
  parseSiteCustomerInvite,
  parseSiteCustomerInviteChange,
  parseSiteCustomerInvitePage,
  siteInviteErrorMessage,
  SITE_INVITE_STATE_LABELS,
} from './customerInvitesContract';

const ROW = {
  id: 'inv-1',
  email: 'compras@empresa.com.br',
  state: 'pending',
  reason: null,
  lastError: null,
  sentAt: null,
  acceptedAt: null,
  createdAt: '2026-12-31T15:00:00Z',
  updatedAt: '2026-12-31T15:00:00Z',
};

describe('customerInvitesContract', () => {
  it('traduz os estados em rotulos de tela', () => {
    expect(SITE_INVITE_STATE_LABELS.pending).toBe('Pedido registrado');
    expect(SITE_INVITE_STATE_LABELS.accepted).toBe('Acesso em uso');
    expect(SITE_INVITE_STATE_LABELS.cancelled).toBe('Cancelado');
  });

  it('le uma linha e uma pagina do retorno do banco', () => {
    const invite = parseSiteCustomerInvite(ROW);
    expect(invite.id).toBe('inv-1');
    expect(invite.state).toBe('pending');

    const page = parseSiteCustomerInvitePage({ items: [ROW], total: 1, limit: 25, offset: 0, operator: 'Joaquim' });
    expect(page.items).toHaveLength(1);
    expect(page.operator).toBe('Joaquim');
    expect(page.total).toBe(1);
  });

  it('nao inventa dados quando a linha vem incompleta', () => {
    const invite = parseSiteCustomerInvite({ id: 'x' });
    expect(invite.email).toBe('');
    expect(invite.state).toBe('pending');
    expect(invite.createdAt).toBeNull();
  });

  it('recusa pagina malformada e estado desconhecido', () => {
    expect(() => parseSiteCustomerInvitePage({ items: 'nao-e-lista' })).toThrow();
    expect(() => parseSiteCustomerInviteChange({ id: 'x', state: 'desconhecido' })).toThrow();
  });

  it('le a mudanca de estado devolvida pelo banco', () => {
    expect(parseSiteCustomerInviteChange({ id: 'inv-1', state: 'sent' })).toEqual({ id: 'inv-1', state: 'sent' });
  });

  it('traduz os erros conhecidos do banco para orientacao do administrador', () => {
    expect(siteInviteErrorMessage({ message: 'not_a_site_operator' })).toContain('n\u00e3o tem acesso');
    expect(siteInviteErrorMessage({ message: 'authentication_required' })).toContain('Entre com a conta');
    expect(siteInviteErrorMessage({ message: 'invalid_invite_email' })).toContain('e-mail v\u00e1lido');
    expect(siteInviteErrorMessage({ message: 'invite_email_already_has_account' })).toContain('Esqueci minha senha');
    expect(siteInviteErrorMessage({ message: 'falha desconhecida' })).toContain('N\u00e3o foi poss\u00edvel concluir');
    expect(siteInviteErrorMessage(null)).toContain('servidor');
  });
});