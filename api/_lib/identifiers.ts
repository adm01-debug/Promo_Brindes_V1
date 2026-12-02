/**
 * Identificador UUID aceito pelas funções de api/ (E-165): um único padrão, na
 * variante mais restrita que já existia (versões 1 a 5, variante RFC 4122).
 * Os identificadores reais vêm de gen_random_uuid() no banco ou de
 * crypto.randomUUID() no navegador — ambos versão 4.
 */
export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
