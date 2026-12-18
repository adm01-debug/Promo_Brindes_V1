/**
 * Z-177/Z-178 · Mensagens do agente `kit`
 *
 * O prompt carrega o essencial: as estruturas reais, as categorias do catálogo
 * e as caixas. Proíbe explicitamente preço, prazo, desconto e mínimo — a razão
 * de a Z-177 existir é a sugestão ser neutra (ZD-03). A saída é JSON curto,
 * porque o proxy do Fator X devolve texto e `requestJson` só aceita objeto.
 */

import type { KitAiCatalogEntry } from '../../shared/kitAi.js';

const RULES = [
  'Responda SOMENTE com um objeto JSON, sem texto antes ou depois, sem bloco de código.',
  'Nunca cite preço, valor, desconto, prazo, frete, estoque ou quantidade mínima.',
  'Nunca invente produto, SKU ou categoria fora das listas recebidas.',
  'Se a frase não indicar nada, devolva os campos como null e `justificativa` vazia.',
].join(' ');

function catalogLines(templates: readonly KitAiCatalogEntry[]): string {
  return templates
    .map((template) => `- id "${template.id}" · nome "${template.name}" · ocasião "${template.occasion}" · espaços: ${template.slots.join(', ')} · categorias sugeridas: ${Object.values(template.suggests).flat().join(', ')}`)
    .join('\n');
}

function boxLines(boxes: readonly { id: string; name: string }[]): string {
  return boxes.map((box) => `- id "${box.id}" · "${box.name}"`).join('\n');
}

export function buildKitMessage(input: {
  text: string;
  templates: readonly KitAiCatalogEntry[];
  boxes: readonly { id: string; name: string }[];
  categories: readonly string[];
}): string {
  return [
    'Você ajuda a montar um kit de brindes corporativos a partir de uma frase.',
    RULES,
    '',
    'ESTRUTURAS DISPONÍVEIS:',
    catalogLines(input.templates),
    '',
    'CAIXAS DISPONÍVEIS:',
    boxLines(input.boxes),
    '',
    `CATEGORIAS DO CATÁLOGO (use só estas, com esta grafia): ${input.categories.join(', ')}`,
    '',
    'FRASE DA PESSOA:',
    input.text,
    '',
    'Responda no formato:',
    '{"kitType":"<id da estrutura>","justificativa":"<1 frase, sem número de preço ou prazo>","categorias":["<até 4 categorias da lista>"],"caixa":"<id da caixa ou null>"}',
  ].join('\n');
}

export function buildKitIdentityMessage(input: { name: string }): string {
  return [
    'Você sugere identidade visual para um kit de brindes corporativos.',
    RULES,
    'Não escreva rótulo negativo, irônico ou que diminua o resultado.',
    'A pessoa pode trocar tudo: sua sugestão é ponto de partida.',
    '',
    `NOME DADO PELA PESSOA: ${input.name}`,
    '',
    'Cores aceitas: amarelo, azul, verde, laranja, rosa, roxo, turquesa, grafite.',
    'Ícones aceitos (nome do lucide): Gift, Package, Heart, Star, Sparkles, Coffee, Briefcase, Award, Leaf, Sun, Home, Users, Rocket, BookOpen, Smile, Zap.',
    '',
    'Responda no formato:',
    '{"nome":"<até 40 caracteres>","cor":"<uma cor da lista>","icone":"<um ícone da lista>"}',
  ].join('\n');
}
