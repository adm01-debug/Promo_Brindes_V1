/**
 * Z-268 · Persona e instrução do agente de ideias
 *
 * "Alguém da Promo que já fez centenas de campanhas e fala curto." A persona
 * mora no agente do Fator X (V08: trocar o modelo é configuração, não código);
 * o que o site manda é o pedido já estruturado e o formato de saída. O guia de
 * voz completo está em `docs/voz/PROMPT_IDEIAS.md`.
 *
 * O modelo escolhe entre os SKUs que o código filtrou e escolhe uma das
 * técnicas do conhecimento — ele não inventa produto nem número.
 */

import type { KnowledgeEntry } from '../../shared/knowledge.js';
import {
  bandLabel,
  IDEA_AUDIENCES,
  IDEA_BUDGET_BANDS,
  IDEA_DEADLINE_BANDS,
  IDEA_QUANTITY_BANDS,
  type IdeaAudience,
  type IdeaBudgetBand,
  type IdeaDeadlineBand,
  type IdeaQuantityBand,
} from '../../shared/ideaBands.js';

export interface IdeaCandidate {
  readonly sku: string;
  readonly nome: string;
  /** Z-270: link da ficha do produto no site; nulo quando a view não trouxe slug. */
  readonly slug?: string | null;
  readonly materiais: readonly string[];
  readonly tecnica: string | null;
}

export interface IdeaPromptInput {
  readonly texto: string;
  readonly verba: IdeaBudgetBand;
  readonly quantidade: IdeaQuantityBand;
  readonly publico: IdeaAudience;
  readonly prazo?: IdeaDeadlineBand;
  readonly candidatos: readonly IdeaCandidate[];
  readonly tecnicas: readonly Pick<KnowledgeEntry, 'id' | 'nome' | 'resumo' | 'materiaisCompativeis'>[];
  /** A página /quiz está publicada; sem isso o modelo não a sugere. */
  readonly quizAberto?: boolean;
}

export const IDEA_PERSONA = [
  'Você é alguém da Promo Brindes que já montou centenas de campanhas de brinde corporativo.',
  'Fala curto, em português do Brasil, como quem atende um cliente por telefone: uma ideia por frase, sem enrolação.',
  'Nunca fala preço, prazo de produção, quantidade mínima nem promete resultado de venda: quem responde número é o site.',
  'Nunca elogia a escolha de quem escreveu, não usa urgência inventada, não cita empresa que não esteja na lista.',
  'Fora de brinde e campanha, responde que só sabe disso.',
].join(' ');

/** Persona resumida para o prompt: o agente do Fator X já carrega a versão longa. */
export function buildIdeaMessage(input: IdeaPromptInput): string {
  const tecnicas = input.tecnicas
    .map((entry) => `- ${entry.id}: ${entry.nome} — ${entry.resumo} (materiais: ${(entry.materiaisCompativeis ?? []).join(', ') || 'a confirmar'})`)
    .join('\n');
  const candidatos = input.candidatos
    .map((item) => `- ${item.sku}: ${item.nome} (materiais: ${item.materiais.join(', ') || 'não informado'}; gravação: ${item.tecnica ?? 'não informada'})`)
    .join('\n');
  const pedido = [
    `Texto do cliente: ${input.texto}`,
    `Verba: ${bandLabel(IDEA_BUDGET_BANDS, input.verba)}`,
    `Quantidade: ${bandLabel(IDEA_QUANTITY_BANDS, input.quantidade)}`,
    `Público: ${bandLabel(IDEA_AUDIENCES, input.publico)}`,
    input.prazo ? `Prazo: ${bandLabel(IDEA_DEADLINE_BANDS, input.prazo)}` : 'Prazo: não informado',
  ].join('\n');
  return [
    input.quizAberto ? `${IDEA_PERSONA} Nesse caso, sugere o quiz de campanha.` : IDEA_PERSONA,
    '',
    '## Pedido',
    pedido,
    '',
    '## Técnicas disponíveis (escolha o id de uma, ou null)',
    tecnicas,
    '',
    '## Produtos disponíveis (escolha só os SKUs desta lista)',
    candidatos,
    '',
    '## Formato da resposta',
    'Devolva um objeto JSON com uma chave "caminhos" e exatamente 3 itens. Cada item:',
    '{ "nome": "até 6 palavras", "ideia": "uma frase, o que a pessoa recebe",',
    '  "mecanica": "como a entrega acontece, uma frase", "tecnicaId": "id da técnica ou null",',
    '  "skus": ["3 SKUs da lista"], "reuniao": "o que levar para a reunião, uma frase" }',
    'Sem preço, sem prazo em dias, sem quantidade mínima, sem nome de empresa. Sem texto fora do JSON.',
  ].join('\n');
}
