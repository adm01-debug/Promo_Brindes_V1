import { describe, expect, it } from 'vitest';
import {
  isSiteContactConflict,
  isSiteContactStatus,
  parseSiteContactListPage,
  parseSiteContactStatusChange,
  siteContactErrorMessage,
} from './contactBackofficeContract';

const contactId = '22222222-2222-4222-8222-222222222222';

function row(overrides: Record<string, unknown> = {}) {
  return {
    id: contactId,
    status: 'new',
    contactName: 'Contato Teste',
    email: 'contato@teste.invalid',
    phone: '(11) 90000-0000',
    preferredChannel: 'whatsapp',
    message: 'Mensagem de teste',
    pageUrl: 'https://www.promobrindes.com.br/contato',
    createdAt: '2026-12-01T12:00:00.000Z',
    ...overrides,
  };
}

describe('contrato do back-office de contatos', () => {
  it('le a pagina da fila no formato da RPC list_site_contact_requests', () => {
    const page = parseSiteContactListPage({ operator: 'Comercial', total: 3, limit: 25, offset: 0, rows: [row()] });

    expect(page).toEqual({
      operator: 'Comercial',
      total: 3,
      limit: 25,
      offset: 0,
      rows: [
        {
          id: contactId,
          status: 'new',
          contactName: 'Contato Teste',
          email: 'contato@teste.invalid',
          phone: '(11) 90000-0000',
          preferredChannel: 'whatsapp',
          message: 'Mensagem de teste',
          pageUrl: 'https://www.promobrindes.com.br/contato',
          createdAt: '2026-12-01T12:00:00.000Z',
        },
      ],
    });
  });

  it('normaliza campos opcionais ausentes para null', () => {
    const [item] = parseSiteContactListPage({
      total: 1,
      rows: [row({ phone: null, preferredChannel: null, message: '', pageUrl: undefined })],
    }).rows;

    expect(item).toMatchObject({ phone: null, preferredChannel: null, message: null, pageUrl: null });
  });

  it('nao inventa canal nem status fora do banco', () => {
    const [item] = parseSiteContactListPage({
      total: 1,
      rows: [row({ status: 'quoted', preferredChannel: 'sms' })],
    }).rows;

    // 'quoted' nao existe em contato: cai em estado terminal, que nao oferece transicao.
    expect(item?.status).toBe('closed');
    expect(item?.preferredChannel).toBeNull();
  });

  it('recusa resposta sem a lista de linhas', () => {
    expect(() => parseSiteContactListPage(null)).toThrow('contact_backoffice_unavailable');
    expect(() => parseSiteContactListPage({ total: 0, requests: [] })).toThrow('contact_backoffice_unavailable');
    expect(() => parseSiteContactListPage({ total: 1, rows: ['x'] })).toThrow('contact_backoffice_invalid_row');
  });

  it('total, limite e offset invalidos viram zero', () => {
    const page = parseSiteContactListPage({ total: -1, limit: '25', offset: 1.5, rows: [] });
    expect(page).toMatchObject({ total: 0, limit: 0, offset: 0, operator: '' });
  });

  it('le a mudanca de status devolvida por update_site_contact_status', () => {
    expect(parseSiteContactStatusChange({ id: contactId, previousStatus: 'new', status: 'triaged' })).toEqual({
      id: contactId,
      previousStatus: 'new',
      status: 'triaged',
    });
  });

  it('recusa mudanca de status com estado desconhecido', () => {
    expect(() => parseSiteContactStatusChange({ id: contactId, previousStatus: 'new', status: 'quoted' })).toThrow(
      'contact_backoffice_invalid_status_change',
    );
    expect(() => parseSiteContactStatusChange('ok')).toThrow('contact_backoffice_invalid_status_change');
  });

  it('reconhece apenas os cinco status do contato', () => {
    expect(['new', 'triaged', 'in_progress', 'closed', 'spam'].every(isSiteContactStatus)).toBe(true);
    expect(isSiteContactStatus('quoted')).toBe(false);
    expect(isSiteContactStatus(null)).toBe(false);
  });

  it('separa conflito de concorrencia dos demais erros', () => {
    expect(isSiteContactConflict({ code: '40001', message: 'contact_request_changed_concurrently' })).toBe(true);
    expect(isSiteContactConflict({ message: 'quote_request_changed_concurrently' })).toBe(false);
    expect(isSiteContactConflict(null)).toBe(false);
  });

  it('traduz os erros do contato e reaproveita os do operador', () => {
    expect(siteContactErrorMessage({ message: 'contact_request_changed_concurrently' })).toContain('Recarregue');
    expect(siteContactErrorMessage({ message: 'contact_request_not_found' })).toBe('Contato não encontrado.');
    expect(siteContactErrorMessage({ message: 'invalid_status_filter' })).toBe('Filtro de status inválido para contatos.');
    expect(siteContactErrorMessage({ code: '42501', message: 'not_a_site_operator' })).toBe(
      'Sua conta não tem acesso ao back-office comercial.',
    );
    expect(siteContactErrorMessage({ message: 'invalid_status_transition: closed -> new' })).toContain('máquina de estados');
    expect(siteContactErrorMessage('falha')).toBe('Não foi possível falar com o servidor.');
  });
});
