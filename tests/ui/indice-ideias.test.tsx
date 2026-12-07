import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import IdeaIndexPage from '../../src/pages/IdeaIndexPage';
import { ideaLandings } from '../../src/lib/ideaLandings';
import { navLabelFor, navSections } from '../../src/lib/navigation';
import { IDEA_INDEX_PATH } from '../../shared/ideaLandingPages';

/**
 * N-065: as landings de ideias existiam, mas não havia índice — a trilha da
 * landing já apontava para `/ideias`, que caía em 404. O índice agora é o nível
 * do meio e o destino do item de menu.
 */
describe('índice de ideias (N-065)', () => {
  it('o item do menu leva ao índice e a seção tem rótulo único', () => {
    const secao = navSections.find((item) => item.to === IDEA_INDEX_PATH);
    expect(secao?.inMenu).toBe(true);
    expect(secao?.inFooter).toBe(true);
    expect(navLabelFor(IDEA_INDEX_PATH)).toBe(secao?.label);
  });

  it('lista as quatro ideias com o título de cada landing', () => {
    render(<MemoryRouter initialEntries={['/ideias']}><Routes><Route path="/ideias" element={<IdeaIndexPage />} /></Routes></MemoryRouter>);
    expect(screen.getByRole('heading', { level: 1 })).toBeTruthy();
    for (const landing of ideaLandings) {
      const link = screen.getByRole('link', { name: new RegExp(landing.title.slice(0, 24).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') });
      expect(link.getAttribute('href')).toBe(`/ideias/${landing.id}`);
    }
  });
});
