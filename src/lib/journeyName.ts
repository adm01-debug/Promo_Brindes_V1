import type { CampaignBrief } from '../types';

/**
 * G07: "campanha" é a palavra do marketing; quem cuida de gente fala "ação",
 * "evento" ou "kit de boas-vindas". A jornada passa a ser chamada pelo nome que
 * a pessoa escolheu no feed e só cai em "sua campanha" quando não houve escolha.
 */
export function journeyName(campaign?: CampaignBrief): string {
  if (campaign?.moment === 'sazonal') return 'sua ação de fim de ano';
  switch (campaign?.audience) {
    case 'colaboradores': return 'seu kit de boas-vindas';
    case 'clientes': return 'sua ação para clientes';
    case 'publico-evento': return 'seu evento';
    case 'lideranca': return 'sua ação de reconhecimento';
    case 'parceiros': return 'sua ação para parceiros';
    default: return 'sua campanha';
  }
}

/** O chip só aparece depois de uma escolha: jornada sem resposta não é chip. */
export function hasChosenJourney(campaign?: CampaignBrief): boolean {
  return Boolean(campaign && (campaign.audience || campaign.moment || campaign.occasion));
}
