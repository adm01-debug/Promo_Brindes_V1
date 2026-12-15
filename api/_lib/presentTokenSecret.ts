import { normalizePresentTokenSecret } from '../../shared/presentToken.js';

/**
 * Z-290: `PRESENT_TOKEN_SECRET` da Vercel (32+ caracteres).
 *
 * Sem a variavel o QR do presente fica desligado, com 503 explicito e sem
 * fallback derivado do deploy: aqui o envelope e cifrado, entao um segredo
 * adivinhado faria qualquer um com o codigo ler o conteudo das caixas.
 */
export function presentTokenSecret(env: NodeJS.ProcessEnv = process.env): string | null {
  return normalizePresentTokenSecret(env.PRESENT_TOKEN_SECRET);
}
