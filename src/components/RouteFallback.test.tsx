// N-088: a região de espera da troca de rota declarava role="status" com três
// quadros vazios e um aria-label. Em elemento não interativo o aria-label não é
// anunciado de forma confiável como conteúdo da região viva: o leitor de tela
// percebia a mudança e não recebia texto nenhum.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RouteFallback } from '../App';

describe('RouteFallback (N-088)', () => {
  it('a região viva tem texto de verdade, não só um rótulo', () => {
    render(<RouteFallback />);
    const regiao = screen.getByRole('status');
    expect(regiao).toHaveTextContent('Carregando página');
    // O texto não pode aparecer na tela: a animação já comunica isso a quem vê.
    expect(regiao.querySelector('.sr-only')).not.toBeNull();
  });

  it('os três quadros da animação saem da árvore de acessibilidade', () => {
    const { container } = render(<RouteFallback />);
    const decorativos = container.querySelectorAll('.route-fallback > span[aria-hidden="true"]');
    expect(decorativos).toHaveLength(3);
    // Nenhum deles pode ter texto: se tivesse, seria lido duas vezes.
    for (const quadro of decorativos) expect(quadro.textContent).toBe('');
  });
});
