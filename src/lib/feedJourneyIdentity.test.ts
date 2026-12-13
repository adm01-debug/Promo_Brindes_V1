import { afterEach, describe, expect, it } from 'vitest';
import { loadJourneyIdentity, saveJourneyIdentity } from './feedJourneyIdentity';
import { removeLocal } from './localStore';

afterEach(() => {
  removeLocal('feed:jornada-nome');
  removeLocal('feed:jornada-empresa');
});

describe('feedJourneyIdentity (Z-058)', () => {
  it('comeca vazio', () => {
    expect(loadJourneyIdentity()).toEqual({ name: undefined, company: undefined });
  });

  it('guarda nome e empresa normalizados', () => {
    saveJourneyIdentity({ name: '  Ana   Maria ', company: '  Acme  ' });
    expect(loadJourneyIdentity()).toEqual({ name: 'Ana Maria', company: 'Acme' });
  });

  it('apagar o campo remove o dado do aparelho', () => {
    saveJourneyIdentity({ name: 'Ana', company: 'Acme' });
    saveJourneyIdentity({ name: '', company: 'Acme' });
    expect(loadJourneyIdentity()).toEqual({ name: undefined, company: 'Acme' });
  });

  it('corta em 80 caracteres', () => {
    const saved = saveJourneyIdentity({ name: 'a'.repeat(120) });
    expect(saved.name).toHaveLength(80);
  });
});
