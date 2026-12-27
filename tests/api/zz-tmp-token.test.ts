import { expect, it, vi } from 'vitest';
import { signCampaignToken, verifyCampaignToken } from '/home/joaquim_ataides/projetos/_worktrees/Promo_Brindes_V1/link-pessoa/shared/campaignToken';
const secret = 'segredo-de-teste-da-campanha';
async function passaAdulterado(ms: number, troca: (t: string) => string) { vi.setSystemTime(ms); const t = (await signCampaignToken({ n: 'Campanha real' }, secret))!; const f = troca(t); return { t, f, ok: f !== t && (await verifyCampaignToken(f, { secret, now: ms })) !== null }; }
it('procura', async () => {
  vi.useFakeTimers();
  const fim = (t: string) => `${t.slice(0, -2)}aa`; const ini = Date.parse('2026-12-27T13:21:55Z');
  for (let s = 0; s <= 10; s++) { const r = await passaAdulterado(ini + s * 1000, fim); if (r.ok) console.log('SEGUNDO DA FALHA', new Date(ini + s * 1000).toISOString(), 'assinatura termina em', r.t.slice(-2), '-> trocada por', r.f.slice(-2)); }
  let n = 0; for (let s = 0; s < 86400; s++) if ((await passaAdulterado(ini + s * 1000, fim)).ok) n++;
  const meio = (t: string) => { const i = t.indexOf('.') + 1; return t.slice(0, i) + (t[i] === 'A' ? 'B' : 'A') + t.slice(i + 1); };
  let m = 0; for (let s = 0; s < 86400; s++) if ((await passaAdulterado(ini + s * 1000, meio)).ok) m++;
  console.log('em 86.400 segundos: troca do fim aceita', n, '| troca do primeiro caractere aceita', m);
  expect(m).toBe(0);
}, 170000);
