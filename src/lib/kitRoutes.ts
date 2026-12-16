const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Z-248: abre o kit guardado no montador. O montador restaura composicoes a partir
 * de `?kit=<id>`; o id so chega aqui quando o snapshot e do proprio titular.
 */
export function kitBuilderUrl(id: string): string {
  return `/montar-kit?kit=${encodeURIComponent(id)}`;
}

/** `true` quando o valor e um id de kit aceitavel para a rota do montador. */
export function isKitRouteParam(value: string | null): value is string {
  return Boolean(value && UUID.test(value));
}
