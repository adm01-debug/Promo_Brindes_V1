import type { CampaignBrief, Category, QuoteItem } from '../types';
import { TRAIL_STEPS, trailSentence, trailStage } from '../lib/progressTrail';

interface ProgressTrailProps {
  items: QuoteItem[];
  campaign?: CampaignBrief;
  /** Categorias reais do catálogo; sem elas a frase não inventa nomes de frente. */
  categories?: Category[];
}

/**
 * Z-108: a barra só reconhece o que a pessoa já fez — nunca elogia a escolha.
 * Recebe os dados por prop para o Layout aproveitar a consulta de categorias que
 * ele já faz, sem uma segunda chamada de rede por página.
 */
export function ProgressTrail({ items, campaign, categories = [] }: ProgressTrailProps) {
  const stage = trailStage(items, campaign);
  const currentIndex = TRAIL_STEPS.findIndex((step) => step.id === stage);

  return (
    <nav className="progress-trail" aria-label="Progresso da seleção">
      <ol className="progress-trail__steps">
        {TRAIL_STEPS.map((step, index) => (
          <li
            key={step.id}
            className={`progress-trail__step${index < currentIndex ? ' is-done' : ''}${index === currentIndex ? ' is-current' : ''}`}
            aria-current={index === currentIndex ? 'step' : undefined}
          >
            {step.label}
          </li>
        ))}
      </ol>
      <p className="progress-trail__sentence" aria-live="polite">{trailSentence({ stage, items, categories })}</p>
    </nav>
  );
}
