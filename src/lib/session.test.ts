import { beforeEach, describe, expect, it, vi } from 'vitest';

const { trackMock } = vi.hoisted(() => ({ trackMock: vi.fn() }));
vi.mock('@vercel/analytics', () => ({ track: trackMock }));

import { clearReturning, markSessionActivity, needsNewSession, returnDayBand, returnState, RETURNING_KEY, SESSION_IDLE_MS, trackSessionStartOnce } from './session';
import { getLocal } from './localStore';

const DAY = 24 * 60 * 60 * 1000;

describe('memória de retorno sem identificador (Z-019)', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    trackMock.mockClear();
  });

  it('primeira visita grava só a data e não inventa faixa de dias', () => {
    const now = Date.parse('2026-12-09T12:00:00Z');
    expect(returnState(now)).toEqual({ retorno: 'nao' });
    expect(getLocal(RETURNING_KEY)).toBe('2026-12-09T12:00:00.000Z');
  });

  it('mesmo dia ainda é primeira visita; dias seguintes viram faixa', () => {
    const first = Date.parse('2026-12-09T12:00:00Z');
    returnState(first);
    expect(returnState(first + DAY - 1).retorno).toBe('nao');
    expect(returnState(first + DAY)).toEqual({ retorno: 'sim', faixa_dias: '1-7' });
    expect(returnState(first + 8 * DAY)).toEqual({ retorno: 'sim', faixa_dias: '8-30' });
    expect(returnState(first + 31 * DAY)).toEqual({ retorno: 'sim', faixa_dias: '31+' });
  });

  it('agrupa os dias em faixas fechadas nas bordas', () => {
    expect(returnDayBand(1)).toBe('1-7');
    expect(returnDayBand(7)).toBe('1-7');
    expect(returnDayBand(8)).toBe('8-30');
    expect(returnDayBand(30)).toBe('8-30');
    expect(returnDayBand(31)).toBe('31+');
  });

  it('emite session_start uma vez por sessão', () => {
    const now = Date.parse('2026-12-09T12:00:00Z');
    expect(trackSessionStartOnce(now)).toBe(true);
    expect(trackSessionStartOnce(now + 60_000)).toBe(false);
    expect(trackMock).toHaveBeenCalledTimes(1);
    expect(trackMock).toHaveBeenCalledWith('session_start', { retorno: 'nao' });
  });

  it('sessão expira depois de 30 min sem interação', () => {
    const now = Date.parse('2026-12-09T12:00:00Z');
    markSessionActivity(now);
    expect(needsNewSession(now + SESSION_IDLE_MS - 1)).toBe(false);
    expect(needsNewSession(now + SESSION_IDLE_MS)).toBe(true);
    expect(trackSessionStartOnce(now + SESSION_IDLE_MS)).toBe(true);
    expect(trackMock).toHaveBeenCalledTimes(1);
  });

  it('aba nova começa sessão nova mesmo com retorno já conhecido', () => {
    const first = Date.parse('2026-12-08T12:00:00Z');
    returnState(first);
    // sessionStorage vazio = aba nova (nenhuma sessão viva nesta aba).
    sessionStorage.clear();
    expect(needsNewSession(first + 2 * DAY)).toBe(true);
    expect(trackSessionStartOnce(first + 2 * DAY)).toBe(true);
    expect(trackMock).toHaveBeenCalledWith('session_start', { retorno: 'sim', faixa_dias: '1-7' });
  });

  it('a flag de retorno apaga sem tocar em dado pessoal (botão de apagar dados)', () => {
    returnState(Date.parse('2026-12-09T12:00:00Z'));
    clearReturning();
    expect(getLocal(RETURNING_KEY)).toBeNull();
  });
});
