import { describe, expect, it } from 'vitest';
import {
  decryptPresentToken,
  encryptPresentPayload,
  normalizePresentTokenSecret,
  sanitizePresentPayload,
} from './presentToken';

const SECRET = 'x'.repeat(40);
const NOW = Date.UTC(2026, 11, 18, 12, 0, 0);
const KIT = { c: 'Campanha Talento 2027', m: 'Obrigado por tudo neste ano', i: [{ n: 'Caneca', q: 1 }, { n: 'Caderno', q: 2 }] };

describe('Z-290: envelope do presente', () => {
  it('ida e volta devolve campanha, mensagem e pecas', async () => {
    const token = await encryptPresentPayload(KIT, SECRET, NOW);
    expect(token).toBeTruthy();
    const payload = await decryptPresentToken(token, { secret: SECRET, now: NOW });
    expect(payload?.c).toBe('Campanha Talento 2027');
    expect(payload?.m).toBe('Obrigado por tudo neste ano');
    expect(payload?.i).toHaveLength(2);
    expect(payload?.i[1]?.q).toBe(2);
  });

  it('nao carrega nada alem do que a pagina mostra', async () => {
    const token = (await encryptPresentPayload({ ...KIT, budget: 'R$ 50 mil', reason: 'interno' }, SECRET, NOW)) as string;
    const sealed = token.split('.')[2] ?? '';
    const plain = atob(sealed.replace(/-/g, '+').replace(/_/g, '/'));
    expect(plain).not.toContain('50 mil');
    expect(plain).not.toContain('interno');
  });

  it('token adulterado nao abre', async () => {
    const token = (await encryptPresentPayload(KIT, SECRET, NOW)) as string;
    const parts = token.split('.');
    const broken = `${parts[0]}.${parts[1]}.${(parts[2] ?? '').slice(0, -3)}AAA`;
    expect(await decryptPresentToken(broken, { secret: SECRET, now: NOW })).toBeNull();
  });

  it('segredo diferente nao abre', async () => {
    const token = (await encryptPresentPayload(KIT, SECRET, NOW)) as string;
    expect(await decryptPresentToken(token, { secret: 'y'.repeat(40), now: NOW })).toBeNull();
  });

  it('sem segredo o recurso fica desligado', async () => {
    expect(normalizePresentTokenSecret(undefined)).toBeNull();
    expect(normalizePresentTokenSecret('   ')).toBeNull();
    expect(normalizePresentTokenSecret('curto')).toBeNull();
    expect(normalizePresentTokenSecret(SECRET)).toBe(SECRET);
    expect(await encryptPresentPayload(KIT, null, NOW)).toBeNull();
    expect(await decryptPresentToken('a.b.c', { secret: null, now: NOW })).toBeNull();
  });

  it('vale um ano e expira depois disso', async () => {
    const token = (await encryptPresentPayload(KIT, SECRET, NOW)) as string;
    expect(await decryptPresentToken(token, { secret: SECRET, now: NOW + 300 * 24 * 60 * 60 * 1000 })).toBeTruthy();
    expect(await decryptPresentToken(token, { secret: SECRET, now: NOW + 366 * 24 * 60 * 60 * 1000 })).toBeNull();
  });

  it('remove link e espaco invisivel do texto', () => {
    const payload = sanitizePresentPayload({ c: 'Campanha https://exemplo.test/x', m: 'oi\u200b  tudo   bem', i: [{ n: 'Caneca' }] });
    expect(payload?.c).not.toContain('exemplo.test');
    expect(payload?.m).toBe('oi tudo bem');
  });

  it('imagem de fora do site nao entra no envelope', () => {
    const payload = sanitizePresentPayload({ c: 'Campanha', i: [{ n: 'Caneca', i: 'https://malicioso.test/x.png' }, { n: 'Caderno', i: '/images/caderno.webp' }] });
    expect(payload?.i[0]?.i).toBeUndefined();
    expect(payload?.i[1]?.i).toBe('/images/caderno.webp');
  });

  it('kit sem pecas nao gera token', async () => {
    expect(sanitizePresentPayload({ c: 'Campanha', i: [] })).toBeNull();
    expect(await encryptPresentPayload({ c: '', i: [{ n: 'Caneca' }] }, SECRET, NOW)).toBeNull();
  });
});
