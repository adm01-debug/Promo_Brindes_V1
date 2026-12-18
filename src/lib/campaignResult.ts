import type { CampaignMoment } from '../types';
import {
  CAMPAIGN_AUDIENCES,
  CAMPAIGN_MOODS,
  CAMPAIGN_MOMENTS,
  CAMPAIGN_QUANTITIES,
  CAMPAIGN_SCALES,
  type CampaignSelection,
} from './campaignPresets';
import { CURADOS_SKUS } from './feedCurados';

/**
 * Z-090: nome da campanha ao fim do quiz. A lista segue a Z-032 (oito nomes
 * aprovados) e nenhum deles classifica a campanha negativamente — o teste
 * percorre todas as combinacoes e barra palavra negativa.
 */
export const RESULT_NAMES = [
  'Rotina que fica',
  'Evento que rende conversa',
  'Boas-vindas com a cara da cultura',
  'Reconhecimento com acabamento',
  'Data especial sem clichê',
  'Relação que continua',
  'Presença que representa',
  'Kit que abre assunto',
] as const;
export type ResultName = (typeof RESULT_NAMES)[number];

/** C12: quem responde "ainda não sei" em tudo recebe um resultado neutro, não um estilo inventado. */
export const EXPLORED_RESULT_NAME = 'Explorar com calma';

/** C04: o nome é da pessoa; 40 caracteres cabem no cartão e no cartão social (Z-092). */
export const CAMPAIGN_NAME_LIMIT = 40;

const MECHANICS: Record<CampaignMoment, readonly string[]> = {
  onboarding: [
    'Estação de gravação de boas-vindas no primeiro dia',
    'Brinde conquistado ao concluir a primeira semana',
    'Kit com abertura planejada na mesa de trabalho',
  ],
  evento: [
    'Estação de gravação ao vivo durante o evento',
    'Brinde conquistado em uma dinâmica de estande',
    'Kit de chegada com abertura planejada',
  ],
  relacionamento: [
    'Brinde que puxa a próxima conversa',
    'Envio com cartão escrito pelo time',
    'Encontro pequeno com entrega no meio do caminho',
  ],
  reconhecimento: [
    'Entrega em ritual de time, sem discurso longo',
    'Peça gravada com o nome de quem fez acontecer',
    'Kit que o time abre junto no fechamento do ciclo',
  ],
  sazonal: [
    'Calendário que avisa o time antes da data',
    'Cartão que explica o motivo da escolha',
    'Kit com abertura planejada para a data',
  ],
};

const EXPLORED_MECHANICS = [
  'Seleção guiada pelos curados do feed',
  'Conversa curta com o time sobre o momento',
  'Kit montado aos poucos, sem pressa',
] as const;

export interface CampaignResult {
  /** Nome editável pela pessoa (C04); o calculado entra como sugestão. */
  name: string;
  suggestedName: ResultName | typeof EXPLORED_RESULT_NAME;
  momentLabel?: string;
  audienceLabel?: string;
  scaleLabel?: string;
  quantityLabel?: string;
  moodLabel?: string;
  mechanics: readonly string[];
  /** Seis SKUs dos 40 curados, sem repetição. */
  skus: string[];
  /** Nenhuma resposta: a tela mostra o caminho neutro, sem estilo forçado (C12). */
  explored: boolean;
}

function indexOf<Value extends string>(
  options: ReadonlyArray<{ value: Value }>,
  value: Value | undefined,
): number {
  return value ? options.findIndex((option) => option.value === value) : -1;
}

function seedOf(selection: CampaignSelection): number {
  const key = `${selection.moment ?? ''}|${selection.audience ?? ''}|${selection.scale ?? ''}|${selection.mood ?? ''}`;
  let hash = 0;
  for (const character of key) hash = (hash * 31 + character.charCodeAt(0)) % 100003;
  return hash;
}

/**
 * Seis dos 40 curados, determinístico por seleção: passo coprimo com 40 garante
 * seis SKUs distintos, e a ordem escrita à mão continua valendo como prioridade.
 */
export function resultSkus(selection: CampaignSelection, count = 6): string[] {
  const total = CURADOS_SKUS.length;
  if (!total) return [];
  const offset = seedOf(selection) % total;
  const picked: string[] = [];
  for (let step = 0; step < total && picked.length < count; step += 1) {
    const candidate = CURADOS_SKUS[(offset + step * 7) % total];
    if (candidate && !picked.includes(candidate)) picked.push(candidate);
  }
  return picked;
}

export function cleanCampaignName(value: unknown): string {
  if (typeof value !== 'string') return '';
  // Nada de link no nome: o cartão social corta em 40 e não aceita URL (Z-092).
  const text = value.replace(/https?:\/\/\S+/gi, ' ').replace(/\s+/g, ' ').trim();
  return text.slice(0, CAMPAIGN_NAME_LIMIT);
}

export function campaignResult(selection: CampaignSelection, customName?: string): CampaignResult {
  const momentIndex = indexOf(CAMPAIGN_MOMENTS, selection.moment);
  const audienceIndex = indexOf(CAMPAIGN_AUDIENCES, selection.audience);
  const scaleIndex = indexOf(CAMPAIGN_SCALES, selection.scale);
  const quantityIndex = indexOf(CAMPAIGN_QUANTITIES, selection.quantity);
  const moodIndex = indexOf(CAMPAIGN_MOODS, selection.mood);
  const explored = momentIndex < 0 && audienceIndex < 0 && scaleIndex < 0 && moodIndex < 0;

  const nameIndex = (Math.max(momentIndex, 0) * 3 + Math.max(moodIndex, 0) * 2 + Math.max(audienceIndex, 0))
    % RESULT_NAMES.length;
  // O indice ja vem dentro da faixa; o fallback no indice 0 so existe porque
  // `noUncheckedIndexedAccess` trata a leitura como possivelmente vazia.
  const suggestedName: CampaignResult['suggestedName'] = explored
    ? EXPLORED_RESULT_NAME
    : RESULT_NAMES[nameIndex] ?? RESULT_NAMES[0];

  return {
    name: cleanCampaignName(customName) || suggestedName,
    suggestedName,
    momentLabel: CAMPAIGN_MOMENTS[momentIndex]?.label,
    audienceLabel: CAMPAIGN_AUDIENCES[audienceIndex]?.label,
    scaleLabel: CAMPAIGN_SCALES[scaleIndex]?.label,
    quantityLabel: CAMPAIGN_QUANTITIES[quantityIndex]?.label,
    moodLabel: CAMPAIGN_MOODS[moodIndex]?.label,
    mechanics: selection.moment ? MECHANICS[selection.moment] : EXPLORED_MECHANICS,
    skus: resultSkus(selection),
    explored,
  };
}
