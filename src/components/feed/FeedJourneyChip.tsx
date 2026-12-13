import { X } from 'lucide-react';
import type { CampaignBrief } from '../../types';
import { hasChosenJourney, journeyName } from '../../lib/journeyName';

/**
 * Z-058/B20: chip fixo no topo do feed com a jornada já escolhida e a saída para
 * trocar a resposta. G07: o texto usa o nome da jornada ("seu evento"), não a
 * palavra "campanha", que só aparece quando ainda não houve escolha.
 */
export function FeedJourneyChip({ campaign, onChange }: { campaign?: CampaignBrief; onChange: () => void }) {
  if (!hasChosenJourney(campaign)) return null;
  return (
    <p className="feed-journey-chip">
      <span>{journeyName(campaign)}</span>
      <button type="button" className="feed-journey-chip__change" onClick={onChange}>
        <X size={14} aria-hidden="true" />
        <span>Trocar</span>
      </button>
    </p>
  );
}
