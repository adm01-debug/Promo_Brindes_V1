import { decodeApprovalToken, signApprovalToken } from '../../shared/approvalToken';
import { describe, expect, it, vi } from 'vitest';
import {
  approvalIssuedLabel,
  approvalReason,
  approvalSummary,
  approvalUrl,
  coverFromToken,
  readApprovalVersion,
  rememberApprovalVersion,
  requestApprovalCover,
} from './approval';

const COVER = 'eyJuIjoiS2l0IEJvYXMtdmluZGFzIDIwMjciLCJzIjoiVXRpbCBubyBwcmltZWlybyBkaWEuIiwiYSI6Ik1hcmluYSIsInYiOjIsInQiOjE3NjY0MDAwMDB9.assinatura';

describe('Z-206 approval', () => {
  it('lê a capa assinada sem consultar o servidor', () => {
    const cover = coverFromToken(decodeApprovalToken(COVER));
    expect(cover.name).toBe('Kit Boas-vindas 2027');
    expect(cover.idea).toBe('Util no primeiro dia.');
    expect(cover.author).toBe('Marina');
    expect(cover.version).toBe(2);
  });

  it('resume peças, tipos e kits sem contar duas vezes o mesmo produto', () => {
    const summary = approvalSummary([
      { quantity: 100, productId: 'a', kitGroupId: 'k1' },
      { quantity: 50, productId: 'a', kitGroupId: 'k1' },
      { quantity: 20, productId: 'b' },
    ], { name: 'x', idea: '', author: '', version: 0, deadline: '2027-03-10', issuedAt: 0 });
    expect(summary.items).toBe(3);
    expect(summary.kinds).toBe(2);
    expect(summary.units).toBe(170);
    expect(summary.kits).toBe(1);
    expect(summary.deadlineLabel).toMatch(/2027/);
  });

  it('monta o link de aprovação com e sem capa', () => {
    expect(approvalUrl('abc')).toBe('/aprovar/abc');
    expect(approvalUrl('abc', 'to.ken')).toBe('/aprovar/abc?c=to.ken');
    expect(approvalUrl('abc', 'to.ke n')).toBe('/aprovar/abc?c=to.ke%20n');
  });

  it('guarda a versão só quando ela avança', () => {
    expect(readApprovalVersion('token-novo')).toBe(0);
    rememberApprovalVersion('token-novo', 2);
    expect(readApprovalVersion('token-novo')).toBe(2);
    rememberApprovalVersion('token-novo', 1);
    expect(readApprovalVersion('token-novo')).toBe(2);
  });

  it('devolve null quando o servidor recusa a capa', async () => {
    const fetcher = vi.fn(async () => new Response('{}', { status: 400 }));
    await expect(requestApprovalCover({ name: 'Campanha' }, fetcher as unknown as typeof fetch)).resolves.toBeNull();
  });

  it('não chama o servidor sem nome', async () => {
    const fetcher = vi.fn();
    await expect(requestApprovalCover({ name: '   ' }, fetcher as unknown as typeof fetch)).resolves.toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('aceita o token devolvido pelo servidor', async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ token: COVER }), { status: 201 }));
    await expect(requestApprovalCover({ name: 'Campanha', idea: 'Util.' }, fetcher as unknown as typeof fetch)).resolves.toBe(COVER);
  });

  it('formata data inválida como texto vazio', () => {
    expect(approvalIssuedLabel(0)).toBe('');
    expect(approvalIssuedLabel(Number.NaN)).toBe('');
  });

  it('limpa o "por que" de URL e de quebra de linha', () => {
    expect(approvalReason('Fica na mesa.\nVeja https://x.test e mais')).toBe('Fica na mesa. Veja e mais');
    expect(approvalReason(undefined)).toBe('');
  });
  it('Z-207: preserva a ideia de 140 caracteres assinada na capa', async () => {
    const idea = 'Ideia '.repeat(23).trim();
    expect(idea.length).toBeLessThanOrEqual(140);
    const token = await signApprovalToken({ n: 'Campanha', s: idea, v: 1 }, 'segredo-de-teste');
    expect(token).toContain('.');
    const decoded = decodeApprovalToken(token);
    expect(decoded?.s).toBe(idea);
    expect(decoded?.n).toBe('Campanha');
  });

});
