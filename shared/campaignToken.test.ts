import { describe, expect, it } from 'vitest';
import {
  CAMPAIGN_TOKEN_MAX_MOTIVE,
  CAMPAIGN_TOKEN_TTL_SECONDS,
  campaignTokenText,
  signCampaignToken,
  verifyCampaignToken,
  type CampaignTokenPayload,
} from './campaignToken.js';

const SECRET = 'segredo-de-teste-da-campanha';

function payload(overrides: Partial<CampaignTokenPayload> = {}): CampaignTokenPayload {
  return {
    n: 'Boas-vindas de janeiro',
    r: ['Momento: onboarding', 'Publico: time interno'],
    s: 'Voce escolheu pecas que duram e falam da cultura.',
    k: ['SKU-1', 'SKU-2'],
    t: Math.floor(Date.now() / 1000),
    ...overrides,
  };
}

describe('token da campanha compartilhada (Z-093)', () => {
  it('assina e verifica o mesmo conteudo', async () => {
    const token = await signCampaignToken(payload(), SECRET);
    expect(token).toBeTruthy();
    const verified = await verifyCampaignToken(token, { secret: SECRET });
    expect(verified?.n).toBe('Boas-vindas de janeiro');
    expect(verified?.k).toEqual(['SKU-1', 'SKU-2']);
    expect(verified?.r).toHaveLength(2);
  });

  it('recusa token adulterado, com outro segredo e com formato invalido', async () => {
    const token = (await signCampaignToken(payload(), SECRET))!;
    const [body, signature] = token.split('.');
    const forgedBody = btoa(JSON.stringify(payload({ n: 'Outra campanha' })))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const forged = `${forgedBody}.${signature}`;
    expect(await verifyCampaignToken(forged, { secret: SECRET })).toBeNull();
    expect(await verifyCampaignToken(token, { secret: 'outro-segredo' })).toBeNull();
    // Troca o PRIMEIRO caractere da assinatura: muda os bits altos do HMAC e a
    // assinatura deixa de bater sempre. Trocar o ultimo nao serve: base64url de
    // 32 bytes so usa 4 dos 6 bits do ultimo caractere, entao `...+x` pode
    // devolver exatamente a mesma assinatura e o teste ficava flaky (~1 em 4
    // execucoes, dependendo do segundo em que o token foi assinado).
    const mutatedSignature = `${signature![0] === 'A' ? 'B' : 'A'}${signature!.slice(1)}`;
    expect(await verifyCampaignToken(`${body}.${mutatedSignature}`, { secret: SECRET })).toBeNull();
    expect(await verifyCampaignToken('sem-assinatura', { secret: SECRET })).toBeNull();
    expect(await verifyCampaignToken('', { secret: SECRET })).toBeNull();
  });

  it('vence depois de 30 dias e ignora emissao no futuro', async () => {
    const now = Date.now();
    const token = (await signCampaignToken(payload(), SECRET))!;
    const later = now + (CAMPAIGN_TOKEN_TTL_SECONDS + 60) * 1000;
    expect(await verifyCampaignToken(token, { secret: SECRET, now: later })).toBeNull();
    const future = (await signCampaignToken(payload({ t: Math.floor(now / 1000) + 3600 }), SECRET))!;
    expect(await verifyCampaignToken(future, { secret: SECRET, now })).toBeNull();
  });

  it('corta o que o cartao nao aceita: URL no nome, SKU invalido e excesso de pecas', async () => {
    const token = await signCampaignToken({
      n: 'Campanha https://spam.test',
      r: ['a', 'b', 'c', 'd', 'e'],
      k: ['SKU-1', 'sku-2', 'C3', 'SKU-4'],
      t: 1,
    }, SECRET);
    const verified = await verifyCampaignToken(token, { secret: SECRET, now: 2_000 });
    expect(verified?.n).toBe('Campanha');
    expect(verified?.r).toHaveLength(4);
    // Tres vagas na ordem de envio: 'C3' e SKU legado valido e ocupa a terceira;
    // 'SKU-4' sobra porque o limite e tres. O valor com espaco nao gasta vaga.
    expect(verified?.k).toEqual(['SKU-1', 'SKU-2', 'C3']);
  });

  it('Z-098: leva prazo e motivo por SKU aceito na capa', async () => {
    const token = await signCampaignToken({
      n: 'Boas-vindas 2026',
      r: ['Onboarding', 'Colaboradores'],
      k: ['SKU-1', 'SKU-2'],
      e: ['util no dia a dia', 'presente de boas-vindas'],
      d: '2026-03-10',
      t: 1,
    }, SECRET);
    const verified = await verifyCampaignToken(token, { secret: SECRET, now: 2_000 });
    expect(verified?.k).toEqual(['SKU-1', 'SKU-2']);
    expect(verified?.e).toEqual(['util no dia a dia', 'presente de boas-vindas']);
    expect(verified?.d).toBe('2026-03-10');
  });

  it('Z-098: descarta prazo invalido e motivo acima do limite da capa', async () => {
    const token = await signCampaignToken({
      n: 'Campanha',
      k: ['SKU-1'],
      e: ['m'.repeat(200)],
      d: '10/03/2026',
      t: 1,
    }, SECRET);
    const verified = await verifyCampaignToken(token, { secret: SECRET, now: 2_000 });
    expect(verified?.d).toBeUndefined();
    expect(verified?.e?.[0]).toHaveLength(CAMPAIGN_TOKEN_MAX_MOTIVE);
  });

  it('sem nome nao existe token', async () => {
    expect(await signCampaignToken({ n: '   ' }, SECRET)).toBeNull();
    expect(await signCampaignToken({ n: 'Campanha' }, '')).toBeNull();
  });

  it('campaignTokenText limpa espaco, URL e tamanho', () => {
    expect(campaignTokenText('  a   b  ')).toBe('a b');
    expect(campaignTokenText('x https://y.test z')).toBe('x z');
    expect(campaignTokenText('x'.repeat(200))).toHaveLength(120);
    expect(campaignTokenText(42)).toBe('');
  });

  // Z-092: o mesmo texto vira a capa em PNG, que nao tem fonte colorida.
  it('Z-092: emoji vira espaco e promessa proibida nao vira capa', () => {
    expect(campaignTokenText('Festa 🎉 do time')).toBe('Festa do time');
    expect(campaignTokenText('Kit 🎁 grátis')).toBe('');
    expect(campaignTokenText('O melhor do Brasil em brindes')).toBe('');
    expect(campaignTokenText('Kit de boas-vindas')).toBe('Kit de boas-vindas');
  });
  it('Z-207: a capa da campanha aceita ideia de ate 140 caracteres', async () => {
    const idea = 'i'.repeat(140);
    const token = await signCampaignToken({ n: 'Campanha', s: idea }, SECRET);
    expect(token).not.toBeNull();
    const body = token!.split('.')[0]!.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = JSON.parse(atob(body)) as { s?: string };
    expect(decoded.s).toBe(idea);
  });


  // Z-218: briefing da solicitacao e a propria selecao viajam na capa assinada.
  it('Z-218: capa leva o briefing e o codigo da selecao', async () => {
    const selecao = '11111111-1111-4111-8111-111111111111';
    const token = await signCampaignToken({
      n: 'Kit onboarding',
      p: selecao,
      b: { a: 'Onboarding', br: '26-50', bs: 'por-pessoa', d: '2026-03-10', df: 'data-fixa', rc: 'whatsapp', ba: 'logo-pronto' },
    }, SECRET);
    const payload = await verifyCampaignToken(token!, { secret: SECRET });
    expect(payload?.p).toBe(selecao);
    expect(payload?.b).toEqual({ a: 'Onboarding', br: '26-50', bs: 'por-pessoa', d: '2026-03-10', df: 'data-fixa', rc: 'whatsapp', ba: 'logo-pronto' });
  });

  it('Z-218: descarta codigo fora de UUID e opcao de briefing desconhecida', async () => {
    const token = await signCampaignToken({
      n: 'Kit onboarding',
      p: 'nao-e-uuid' as never,
      b: { a: 'Onboarding', br: 'milhoes', rc: 'telegram' } as never,
    }, SECRET);
    const payload = await verifyCampaignToken(token!, { secret: SECRET });
    expect(payload?.p).toBeUndefined();
    expect(payload?.b).toEqual({ a: 'Onboarding' });
  });
});
