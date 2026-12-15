import { describe, expect, it } from 'vitest';
import { hasChosenJourney, journeyName } from './journeyName';

describe('journeyName (Z-058/G07)', () => {
  it('cai em "sua campanha" quando nao houve escolha', () => {
    expect(journeyName()).toBe('sua campanha');
    expect(journeyName({ source: 'feed' })).toBe('sua campanha');
  });

  it('usa o nome da jornada para cada publico escolhido', () => {
    expect(journeyName({ source: 'feed', audience: 'colaboradores' })).toBe('seu kit de boas-vindas');
    expect(journeyName({ source: 'feed', audience: 'clientes' })).toBe('sua ação para clientes');
    expect(journeyName({ source: 'feed', audience: 'publico-evento' })).toBe('seu evento');
    expect(journeyName({ source: 'feed', audience: 'lideranca' })).toBe('sua ação de reconhecimento');
    expect(journeyName({ source: 'feed', audience: 'parceiros' })).toBe('sua ação para parceiros');
  });

  it('momento sazonal vence o publico', () => {
    expect(journeyName({ source: 'feed', audience: 'clientes', moment: 'sazonal' })).toBe('sua ação de fim de ano');
  });

  it('hasChosenJourney exige alguma escolha real', () => {
    expect(hasChosenJourney()).toBe(false);
    expect(hasChosenJourney({ source: 'feed' })).toBe(false);
    expect(hasChosenJourney({ source: 'feed', audience: 'clientes' })).toBe(true);
    expect(hasChosenJourney({ source: 'feed', moment: 'evento' })).toBe(true);
    expect(hasChosenJourney({ source: 'commemorative_date', occasion: { id: 'natal', name: 'Natal', date: '2026-12-25' } })).toBe(true);
  });
});
