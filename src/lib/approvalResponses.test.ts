import { afterEach, describe, expect, it, vi } from 'vitest';
import { approvalResponseLabel, fetchApprovalResponses, normalizeApprovalResponses } from './approvalResponses';

afterEach(() => { vi.unstubAllGlobals(); });

describe('respostas do link de aprovacao (Z-218)', () => {
  it('traduz cada acao conhecida e ignora o resto', () => {
    expect(approvalResponseLabel('aprovo')).toBe('Aprovou');
    expect(approvalResponseLabel('quero-mudar')).toBe('Pediu ajuste');
    expect(approvalResponseLabel('aprovo-com-ressalva')).toBe('Aprovou com ressalva');
    expect(approvalResponseLabel('cancelou')).toBeNull();
    expect(approvalResponseLabel(undefined)).toBeNull();
  });

  it('mantem so entrada com acao conhecida, data valida e nome curto', () => {
    const entries = normalizeApprovalResponses([
      { acao: 'aprovo', nome: '  Ana  ', em: '2026-12-25T14:30:00Z' },
      { acao: 'cancelou', nome: 'Bruno', em: '2026-12-25T14:30:00Z' },
      { acao: 'quero-mudar', nome: 'x'.repeat(61), em: 'sem-data' },
      null,
      'texto',
    ]);
    expect(entries).toEqual([
      { acao: 'aprovo', nome: 'Ana', recado: null, em: '2026-12-25T14:30:00Z' },
      { acao: 'quero-mudar', nome: null, recado: null, em: '' },
    ]);
    expect(normalizeApprovalResponses({ eventos: [] })).toEqual([]);
  });

  it('devolve ok com os eventos quando o servidor responde', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ eventos: [{ acao: 'aprovo', nome: 'Ana', em: '2026-12-25T14:30:00Z' }] }) });
    vi.stubGlobal('fetch', fetchMock);
    const result = await fetchApprovalResponses('token-1');
    expect(result).toEqual({ status: 'ok', entries: [{ acao: 'aprovo', nome: 'Ana', recado: null, em: '2026-12-25T14:30:00Z' }] });
    const body = JSON.parse(String((fetchMock.mock.calls[0]?.[1] as { body?: string }).body));
    expect(body).toEqual({ action: 'approval-responses', token: 'token-1' });
  });

  it('nunca quebra a tela: erro de rede ou 503 viram indisponivel', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('rede')));
    await expect(fetchApprovalResponses('token-1')).resolves.toEqual({ status: 'unavailable' });
    vi.unstubAllGlobals();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: async () => ({}) }));
    await expect(fetchApprovalResponses('token-1')).resolves.toEqual({ status: 'unavailable' });
    await expect(fetchApprovalResponses('')).resolves.toEqual({ status: 'unavailable' });
  });
});
