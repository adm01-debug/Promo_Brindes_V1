import { beforeEach, describe, expect, it, vi } from 'vitest';

const rpc = vi.fn();

vi.mock('./siteSupabase', () => ({ siteSupabase: { rpc: (...args: unknown[]) => rpc(...args) } }));
vi.mock('./siteRpc', () => ({ runSiteRpc: (query: unknown) => query }));

const { listContactRequests, updateContactStatus } = await import('./commercialBackoffice');

const contactId = '33333333-3333-4333-8333-333333333333';

describe('RPCs de contato do back-office', () => {
  beforeEach(() => {
    rpc.mockReset();
  });

  it('lista contatos com filtro, busca aparada e paginação', async () => {
    rpc.mockResolvedValue({ data: { total: 0, limit: 10, offset: 20, rows: [] }, error: null });

    const page = await listContactRequests({ status: 'triaged', search: '  ana  ', limit: 10, offset: 20 });

    expect(rpc).toHaveBeenCalledWith('list_site_contact_requests', {
      p_status: 'triaged',
      p_search: 'ana',
      p_limit: 10,
      p_offset: 20,
    });
    expect(page.rows).toEqual([]);
  });

  it('omite filtro e busca vazios e usa a página padrão', async () => {
    rpc.mockResolvedValue({ data: { total: 0, rows: [] }, error: null });

    await listContactRequests({ search: '   ' });

    expect(rpc).toHaveBeenCalledWith('list_site_contact_requests', {
      p_status: undefined,
      p_search: undefined,
      p_limit: 25,
      p_offset: 0,
    });
  });

  it('propaga o erro do banco sem traduzir', async () => {
    const error = { code: '42501', message: 'not_a_site_operator' };
    rpc.mockResolvedValue({ data: null, error });

    await expect(listContactRequests()).rejects.toBe(error);
  });

  it('muda o status do contato e devolve a transição', async () => {
    rpc.mockResolvedValue({ data: { id: contactId, previousStatus: 'new', status: 'spam' }, error: null });

    await expect(updateContactStatus(contactId, 'spam')).resolves.toEqual({
      id: contactId,
      previousStatus: 'new',
      status: 'spam',
    });
    expect(rpc).toHaveBeenCalledWith('update_site_contact_status', { p_request_id: contactId, p_status: 'spam' });
  });

  it('propaga o conflito de concorrência', async () => {
    const error = { code: '40001', message: 'contact_request_changed_concurrently' };
    rpc.mockResolvedValue({ data: null, error });

    await expect(updateContactStatus(contactId, 'closed')).rejects.toBe(error);
  });
});
