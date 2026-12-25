#!/usr/bin/env node
// Z-151: verificador do rascunho de `vidaDoBrinde`. O texto vem do pipeline
// offline, nunca de producao, e precisa passar por aqui antes de virar JSON do
// produto: sem preco, sem prazo, sem adjetivo vazio, sem promessa e sem
// sustentabilidade sem fonte (G13). Tambem confere que o material citado existe
// na ficha, para o texto nao inventar composicao.
const PRECO = /R\$\s?\d|\ba partir de\b|\bdesconto\b|\breais\b/i;
const PRAZO = /\b\d{1,3}\s*(?:dias?|d\.u\.)\b|\bchega em\b|\bentrega em\b|\bprazo\b/i;
const VAZIO = /\b(incr[íi]vel|perfeito|perfeita|[úu]nico|[úu]nica|exclusiv[oa]|premium|sensacional|maravilhos[oa]|top)\b/i;
const PROMESSA = /\b(garant(?:e|imos|ido)|vai vender mais|aumenta (?:as )?vendas?|resultado garantido)\b/i;
const SUSTENTAVEL = /\b(sustent[áa]vel|eco ?friendly|ecol[óo]gico|\bverde\b|consciente)\b/i;
const CAMPOS = ['resumo', 'umDia', 'umaSemana', 'umMes'];

/** Regras que valem para qualquer frase do rascunho. */
export function encontrarProblemas(texto) {
  if (typeof texto !== 'string' || !texto.trim()) return ['texto vazio'];
  const problemas = [];
  if (PRECO.test(texto)) problemas.push('cita preco ou desconto - a vida do brinde nao vende, a ficha mostra valor');
  if (PRAZO.test(texto)) problemas.push('cita prazo - prazo e da camada Z-159, contado do catalogo');
  if (VAZIO.test(texto)) problemas.push('adjetivo vazio - descreva o momento de uso no lugar');
  if (PROMESSA.test(texto)) problemas.push('promessa de resultado - o texto descreve uso, nao venda');
  if (SUSTENTAVEL.test(texto)) problemas.push('afirmacao de sustentabilidade sem fonte - G13');
  return problemas;
}

/** Material citado que nao esta na ficha do produto. */
export function materialInventado(texto, materiais = []) {
  const conhecidos = new Set(materiais.map((m) => String(m).toLowerCase()));
  if (!conhecidos.size) return [];
  const citados = ['algodao', 'algodão', 'poliester', 'poliéster', 'inox', 'aco', 'aço', 'vidro', 'bambu', 'couro', 'silicone', 'plastico', 'plástico', 'ceramica', 'cerâmica', 'pvc', 'pet']
    .filter((termo) => new RegExp(`\\b${termo}\\b`, 'i').test(texto));
  return citados.filter((termo) => ![...conhecidos].some((conhecido) => conhecido.includes(termo.toLowerCase()) || termo.toLowerCase().includes(conhecido)));
}

/**
 * Rascunho inteiro: cada campo declarado passa pelas regras, e o material citado
 * precisa existir na ficha (`{ materiais }`) quando o chamador informar.
 */
export function verificarRascunho(rascunho, { materiais = [] } = {}) {
  const errors = [];
  const warnings = [];
  if (!rascunho || typeof rascunho !== 'object') {
    errors.push('rascunho: esperado objeto com os degraus de vida');
    return { errors, warnings };
  }
  const preenchidos = CAMPOS.filter((campo) => rascunho[campo]);
  if (!preenchidos.length) errors.push('rascunho: nenhum degrau preenchido');
  for (const campo of preenchidos) {
    for (const problema of encontrarProblemas(rascunho[campo])) errors.push(`${campo}: ${problema}`);
    for (const material of materialInventado(rascunho[campo], materiais)) {
      warnings.push(`${campo}: cita "${material}", que nao esta na ficha - confira antes de publicar`);
    }
  }
  if (!rascunho.umDia) warnings.push('rascunho: sem "umDia" - o primeiro momento e o que mais convence');
  return { errors, warnings };
}
