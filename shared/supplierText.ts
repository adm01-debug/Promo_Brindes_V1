/** Remove marcação até o texto parar de mudar: `<scr<script>ipt>` não sobrevive a uma passada. */
function stripMarkup(value: string): string {
  let current = value;
  for (let pass = 0; pass < 10; pass += 1) {
    const next = current
      .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
      .replace(/<li\b[^>]*>/gi, '\n- ')
      .replace(/<br\s*\/?>|<\/?(?:p|div|ul|ol|li|h[1-6])\b[^>]*>/gi, '\n')
      .replace(/<\/?[a-z][a-z0-9-]*(?:\s[^<>]*)?\/?>/gi, '');
    if (next === current) return next;
    current = next;
  }
  // Entrada patológica: depois de 10 passadas, descarta qualquer "<" restante.
  return current.replace(/</g, '');
}

/**
 * CA 053: textos do fornecedor chegam com HTML (<br>, <p>, <img>) e links em markdown.
 * O site nunca renderiza HTML do catálogo; aqui as marcas viram texto limpo: blocos e
 * quebras de linha viram nova linha, itens de lista viram "- ", links ficam só com o
 * rótulo e imagens/scripts somem. Comparações como "< 5 cm" não parecem tag e ficam.
 */
export function cleanSupplierText(value: string | null | undefined): string {
  if (!value) return '';
  return stripMarkup(value)
    .replace(/!\[[^\]]*\]\([^()\s]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^()\s]*\)/g, '$1')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/[ \t]*\n[ \t]*/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
