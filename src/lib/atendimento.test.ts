import { describe, expect, it } from 'vitest';
import { FIRST_REPLY_SLA_BUSINESS_HOURS } from './commercialSla';
import {
  GOOGLE_RATING_MAX_AGE_DAYS,
  businessHoursLabel,
  firstName,
  firstReplyLabel,
  googleRating,
  whoAnswersPerson,
} from './atendimento';

const AGORA = Date.parse('2026-12-17T12:00:00Z');
const recente = new Date(AGORA - 5 * 86_400_000).toISOString();
const vencido = new Date(AGORA - (GOOGLE_RATING_MAX_AGE_DAYS + 1) * 86_400_000).toISOString();

describe('Z-220: quem atende você', () => {
  it('sem autorização por escrito no content, não mostra nome nem foto', () => {
    expect(whoAnswersPerson({})).toBeNull();
    expect(whoAnswersPerson({ whoAnswers: { name: 'Ana Souza', photo: '/atendimento/ana.jpg' } })).toBeNull();
    expect(whoAnswersPerson({ whoAnswers: { name: 'Ana Souza', photo: '/atendimento/ana.jpg', consent: 'ana.jpg' } })).toBeNull();
  });

  it('com nome, foto e autorização, devolve primeiro nome utilizável', () => {
    const pessoa = whoAnswersPerson({ whoAnswers: { name: 'Ana Souza', role: 'Consultora', photo: '/atendimento/ana.jpg', consent: 'autorizacao-ana.pdf' } });
    expect(pessoa).not.toBeNull();
    expect(firstName(pessoa!.name)).toBe('Ana');
    expect(pessoa!.photo).toBe('/atendimento/ana.jpg');
  });

  it('nota do Google só aparece vinda do script semanal e com menos de 30 dias', () => {
    const valido = { rating: 4.9, count: 128, profileUrl: 'https://www.google.com/maps/place/promo', readAt: recente, source: 'places_api' };
    expect(googleRating({ google: valido }, AGORA)).not.toBeNull();
    expect(googleRating({ google: { ...valido, readAt: vencido } }, AGORA)).toBeNull();
    expect(googleRating({ google: { ...valido, source: 'manual' } }, AGORA)).toBeNull();
    expect(googleRating({ google: { ...valido, rating: 6 } }, AGORA)).toBeNull();
    expect(googleRating({ google: { ...valido, profileUrl: 'https://exemplo.com' } }, AGORA)).toBeNull();
  });

  it('horário e prazo vêm das mesmas fontes do back-office', () => {
    expect(businessHoursLabel()).toBe('segunda a sexta, das 9h às 18h');
    expect(firstReplyLabel()).toBe(`respondemos em até ${FIRST_REPLY_SLA_BUSINESS_HOURS} horas úteis`);
  });
});
