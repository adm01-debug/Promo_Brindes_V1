import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Techniques } from './Techniques';

describe('Techniques (Z-149)', () => {
  it('sem cartao nao renderiza secao vazia', () => {
    const { container } = render(<Techniques cards={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('mostra nome, prazo, jargao e serve para de cada tecnica', () => {
    render(
      <Techniques
        cards={[
          { id: 'laser', nome: 'Gravação a laser', servePara: 'Marca permanente', prazo: '5 dias úteis', jargao: 'Queima a superfície.', logoPequeno: true },
          { id: 'silk', nome: 'Serigrafia', logoPequeno: false },
        ]}
      />,
    );
    expect(screen.getByRole('heading', { name: /As técnicas lado a lado/i })).toBeInTheDocument();
    expect(screen.getByText('Gravação a laser')).toBeInTheDocument();
    expect(screen.getByText(/5 dias úteis/)).toBeInTheDocument();
    expect(screen.getByText(/Queima a superfície/)).toBeInTheDocument();
    expect(screen.getByText('Funciona com logo pequeno')).toBeInTheDocument();
    expect(screen.getByText('Serigrafia')).toBeInTheDocument();
  });

  it('sem amostra avisa em vez de quebrar a imagem', () => {
    render(<Techniques cards={[{ id: 'uv', nome: 'Impressão UV', logoPequeno: false }]} />);
    expect(screen.getByText(/Amostra a caminho/)).toBeInTheDocument();
  });
});
