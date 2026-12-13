import { getLocal, removeLocal, setLocal } from './localStore';

const NAME_KEY = 'feed:jornada-nome';
const COMPANY_KEY = 'feed:jornada-empresa';

export interface JourneyIdentity {
  name?: string;
  company?: string;
}

function clean(value: string): string {
  return value.trim().replace(/\s+/g, ' ').slice(0, 80);
}

/**
 * Z-058: nome e empresa são opcionais e ficam só neste navegador (localStore,
 * com prefixo e prazo de Z-013) — o feed não pede identificação antes de ajudar.
 */
export function loadJourneyIdentity(): JourneyIdentity {
  const name = getLocal(NAME_KEY);
  const company = getLocal(COMPANY_KEY);
  return {
    name: name ? clean(name) : undefined,
    company: company ? clean(company) : undefined,
  };
}

export function saveJourneyIdentity(identity: JourneyIdentity): JourneyIdentity {
  const name = identity.name ? clean(identity.name) : '';
  const company = identity.company ? clean(identity.company) : '';
  if (name) setLocal(NAME_KEY, name);
  else removeLocal(NAME_KEY);
  if (company) setLocal(COMPANY_KEY, company);
  else removeLocal(COMPANY_KEY);
  return { name: name || undefined, company: company || undefined };
}
