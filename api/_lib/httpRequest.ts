// E-049: leitura do corpo HTTP com teto declarado conferido ANTES de materializar
// os bytes.
//
// Problema que isto resolve: os dois webhooks chamavam `await request.text()` e só
// depois mediam o resultado (`notification-events-resend.ts`,
// `notification-events-whatsapp.ts`). Um corpo de 50 MB era inteiro carregado na
// memória da função serverless para então receber 413. A assinatura HMAC exige os
// bytes BRUTOS, então reserializar `request.body` não é alternativa — o que dá para
// fazer é recusar antes de ler, pelo `content-length` que o cliente declarou.
//
// `content-length` é dado do cliente e pode mentir, para mais ou para menos. Por
// isso a pré-checagem NÃO substitui a medição real: ela só evita o custo quando o
// próprio cliente já declara que passou do teto. A medição depois da leitura
// continua sendo a autoridade.

/** Lê o `content-length` declarado. Devolve null quando ausente ou malformado. */
export function declaredContentLength(headers: Headers): number | null {
  const raw = headers.get('content-length');
  if (!raw) return null;
  // Um inteiro decimal e nada mais: "1e5", " 12 ", "+12" e "12, 12" não contam
  // como declaração confiável e caem no caminho da medição real.
  if (!/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) ? value : null;
}

/** true quando o cliente JÁ declarou um corpo acima do teto. */
export function declaresOversizedBody(headers: Headers, maxBytes: number): boolean {
  const declared = declaredContentLength(headers);
  return declared !== null && declared > maxBytes;
}

/**
 * Corpo bruto com teto. Devolve `{ oversized: true }` sem ler nada quando o
 * `content-length` já excede, e `{ oversized: true }` também quando os bytes lidos
 * excedem — o chamador responde 413 do mesmo jeito nos dois casos.
 */
export async function readRawBodyWithLimit(
  request: Request,
  maxBytes: number,
): Promise<{ oversized: true; rawBody: null } | { oversized: false; rawBody: string }> {
  if (declaresOversizedBody(request.headers, maxBytes)) return { oversized: true, rawBody: null };
  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, 'utf8') > maxBytes) return { oversized: true, rawBody: null };
  return { oversized: false, rawBody };
}
