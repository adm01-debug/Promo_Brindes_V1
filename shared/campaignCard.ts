/**
 * Z-243: cartao social da campanha desenhado com as cores do kit de marca.
 *
 * A capa estatica (`/images/og/campanha-capa.png`, Z-092) continua sendo o
 * padrao do site. Quando o link da campanha chega com marca (`m`) e cor (`c`),
 * `api/og-card.ts` devolve este SVG no lugar — mesma medida 1200x630, sem
 * imagem externa e sem texto que o token nao tenha passado pelas mesmas regras.
 */
import { FALLBACK_SITE_ORIGIN } from './siteOrigin.js';

export const CAMPAIGN_CARD_WIDTH = 1200;
export const CAMPAIGN_CARD_HEIGHT = 630;

/** Cor de destaque validada: so `#rrggbb`. Qualquer outra volta ao padrao. */
function highlight(value: unknown): string | null {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : null;
}

/** O SVG usa `fill`/`stop-color` com valor do token: so hex passa. */
export function campaignCardColor(value: unknown): string | null {
  return highlight(value);
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** Corta por caracteres com espaco de sobra: o SVG nao reflui sozinho. */
function clip(value: string, limit: number): string {
  const text = value.trim();
  return text.length <= limit ? text : `${text.slice(0, Math.max(0, limit - 1)).trimEnd()}…`;
}

export interface CampaignCardInput {
  n: string;
  r?: string[];
  s?: string;
  m?: string;
  /** Cor de destaque da marca em `#rrggbb`; qualquer outro valor cai no padrao. */
  c?: string;
}

// E-167: o rodape mostra o endereco do site; o literal vive so em siteOrigin.ts.
const SITE = FALLBACK_SITE_ORIGIN.replace(/^https?:\/\//, '');

export function campaignCardSvg(payload: CampaignCardInput): string {
  const accent = highlight(payload.c);
  const brand = typeof payload.m === 'string' ? clip(payload.m, 40) : '';
  const title = clip(payload.n, 60);
  const style = payload.s ? clip(payload.s, 90) : '';
  const labels = (payload.r ?? []).slice(0, 3).map((label) => clip(label, 34)).filter(Boolean);
  // Com marca, o fundo escuro da vez a cor do kit; sem ela, o padrao do site.
  const background = accent ?? '#121511';
  const ink = '#f7f4ea';
  const kicker = brand ? `Campanha de ${brand}` : 'Campanha compartilhada';
  const chipWidth = (text: string) => 24 + text.length * 12;
  let cursor = 80;
  const chips = labels.map((label) => {
    const width = chipWidth(label);
    const x = cursor;
    cursor += width + 12;
    return { label, width, x };
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CAMPAIGN_CARD_WIDTH}" height="${CAMPAIGN_CARD_HEIGHT}" viewBox="0 0 ${CAMPAIGN_CARD_WIDTH} ${CAMPAIGN_CARD_HEIGHT}" role="img" aria-label="${escapeXml(title)}">
  <rect width="${CAMPAIGN_CARD_WIDTH}" height="${CAMPAIGN_CARD_HEIGHT}" fill="${background}" />
  <rect x="0" y="0" width="16" height="${CAMPAIGN_CARD_HEIGHT}" fill="${ink}" opacity="0.9" />
  <text x="80" y="120" font-family="Inter, Arial, sans-serif" font-size="24" letter-spacing="4" fill="${ink}" opacity="0.8">${escapeXml(kicker.toUpperCase())}</text>
  <text x="80" y="230" font-family="Inter, Arial, sans-serif" font-size="72" font-weight="700" fill="${ink}">${escapeXml(title)}</text>
${style ? `  <text x="80" y="300" font-family="Inter, Arial, sans-serif" font-size="32" fill="${ink}" opacity="0.85">${escapeXml(style)}</text>\n` : ''}${chips.map((chip) => `  <g><rect x="${chip.x}" y="360" width="${chip.width}" height="48" rx="24" fill="${ink}" opacity="0.16" /><text x="${chip.x + 12}" y="391" font-family="Inter, Arial, sans-serif" font-size="20" fill="${ink}">${escapeXml(chip.label)}</text></g>`).join('\n')}
  <text x="80" y="560" font-family="Inter, Arial, sans-serif" font-size="24" fill="${ink}" opacity="0.75">${SITE}/campanha</text>
</svg>`;
}
