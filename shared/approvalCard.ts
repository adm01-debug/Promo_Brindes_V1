/**
 * Z-212: cartao social da pagina de aprovacao (/aprovar/:token?c=capa).
 *
 * A capa estatica (`/images/og/aprovacao-capa.png`) continua sendo o padrao.
 * Quando o link chega com a capa assinada (`?c=`), `api/og-card.ts?tipo=aprovacao`
 * desenha o card com o nome da campanha e ate 3 itens — o mesmo contrato do
 * token que `api/site-page.ts` ja verifica. Nenhum nome de pessoa entra no card:
 * `a` (autor) fica de fora de proposito.
 */
import { FALLBACK_SITE_ORIGIN } from './siteOrigin.js';
import type { ApprovalTokenPayload } from './approvalToken.js';

export const APPROVAL_CARD_WIDTH = 1200;
export const APPROVAL_CARD_HEIGHT = 630;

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

// E-167: o rodape mostra o endereco do site; o literal vive so em siteOrigin.ts.
const SITE = FALLBACK_SITE_ORIGIN.replace(/^https?:\/\//, '');

/** Payload minimo lido do token da capa: nome e rotulos de item. */
export type ApprovalCardInput = Pick<ApprovalTokenPayload, 'n' | 'r'>;

export function approvalCardSvg(payload: ApprovalCardInput): string {
  const background = '#111411';
  const ink = '#f7f4ea';
  const accent = '#ff8d80';
  const title = clip(payload.n, 60);
  // O plano pede 3 itens; o token guarda ate 4 rotulos, entao o card corta em 3.
  const labels = (payload.r ?? []).slice(0, 3).map((label) => clip(label, 30)).filter(Boolean);
  const chipWidth = (text: string) => 24 + text.length * 12;
  let cursor = 80;
  const chips = labels.map((label) => {
    const width = chipWidth(label);
    const x = cursor;
    cursor += width + 12;
    return { label, width, x };
  });
  const itemCount = labels.length === 1 ? '1 item na campanha' : `${labels.length} itens na campanha`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${APPROVAL_CARD_WIDTH}" height="${APPROVAL_CARD_HEIGHT}" viewBox="0 0 ${APPROVAL_CARD_WIDTH} ${APPROVAL_CARD_HEIGHT}" role="img" aria-label="${escapeXml(title)}">
  <rect width="${APPROVAL_CARD_WIDTH}" height="${APPROVAL_CARD_HEIGHT}" fill="${background}" />
  <rect x="0" y="0" width="16" height="${APPROVAL_CARD_HEIGHT}" fill="${accent}" />
  <text x="80" y="120" font-family="Inter, Arial, sans-serif" font-size="24" letter-spacing="4" fill="${accent}">PARA APROVAR</text>
  <text x="80" y="230" font-family="Inter, Arial, sans-serif" font-size="72" font-weight="700" fill="${ink}">${escapeXml(title)}</text>
${labels.length ? `  <text x="80" y="300" font-family="Inter, Arial, sans-serif" font-size="30" fill="${ink}" opacity="0.8">${escapeXml(itemCount)}</text>\n` : ''}${chips.map((chip) => `  <g><rect x="${chip.x}" y="370" width="${chip.width}" height="48" rx="24" fill="${ink}" opacity="0.16" /><text x="${chip.x + 12}" y="401" font-family="Inter, Arial, sans-serif" font-size="20" fill="${ink}">${escapeXml(chip.label)}</text></g>`).join('\n')}
  <text x="80" y="560" font-family="Inter, Arial, sans-serif" font-size="24" fill="${ink}" opacity="0.75">${SITE}/aprovar</text>
</svg>`;
}