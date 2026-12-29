import { describe, expect, it } from 'vitest';
import { approvalCardSvg } from './approvalCard';

describe('approvalCardSvg', () => {
  it('leva o nome da campanha e até 3 itens', () => {
    const svg = approvalCardSvg({ n: 'Campanha de fim de ano', r: ['Caneca', 'Garrafa', 'Ecobag', 'Quarto'] });
    expect(svg).toContain('Campanha de fim de ano');
    expect(svg).toContain('Caneca');
    expect(svg).toContain('Ecobag');
    expect(svg).toContain('3 itens na campanha');
    expect(svg).not.toContain('Quarto');
  });

  it('sem itens, não inventa contagem', () => {
    const svg = approvalCardSvg({ n: 'Só um nome' });
    expect(svg).not.toContain('itens na campanha');
    expect(svg).not.toContain('1 item na campanha');
  });

  it('escapa o que vem do link: nunca injeta marcação no SVG', () => {
    const svg = approvalCardSvg({ n: '<script>alert(1)</script>', r: ['"onload="x'] });
    expect(svg).not.toContain('<script>');
    expect(svg).toContain('&lt;script&gt;');
    expect(svg).not.toContain('"onload="');
  });

  it('nunca leva o autor: o card não mostra nome de pessoa', () => {
    const svg = approvalCardSvg({ n: 'Campanha', r: ['Caneca'] });
    expect(svg).not.toContain('Montado por');
  });
});