import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SearchAutocomplete } from './SearchAutocomplete';

describe('SearchAutocomplete', () => {
  it.each([
    ['hero', 'Busca principal da página inicial'],
    ['catalog', 'Busca principal do catálogo'],
    ['header', 'Busca no cabeçalho'],
  ] as const)('nomeia o landmark de busca %s de forma única', (variant, landmarkLabel) => {
    render(
      <SearchAutocomplete
        variant={variant}
        inputId={`${variant}-search`}
        label="Buscar produtos"
        value=""
        placeholder="Buscar"
        categories={[]}
        onChange={() => undefined}
        onSubmit={() => undefined}
        onSelect={() => undefined}
      />,
    );

    expect(screen.getByRole('search', { name: landmarkLabel })).toBeInTheDocument();
  });

  it('remove a opção ativa do leitor de tela quando o campo perde foco', () => {
    render(
      <SearchAutocomplete
        variant="catalog"
        inputId="search"
        label="Buscar produtos"
        value="tech"
        placeholder="Buscar"
        categories={[{ id: 'tech', name: 'Tecnologia', parentId: null }]}
        onChange={vi.fn()}
        onSubmit={vi.fn()}
        onSelect={vi.fn()}
      />,
    );
    const input = screen.getByRole('combobox', { name: 'Buscar produtos' });
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input).toHaveAttribute('aria-activedescendant');

    fireEvent.blur(input, { relatedTarget: document.body });

    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(input).not.toHaveAttribute('aria-activedescendant');
  });

  it('abre o teclado de busca sem correção automática (E-155)', () => {
    render(
      <SearchAutocomplete variant="header" inputId="header-search" label="Buscar produtos" value="" placeholder="Buscar" categories={[]} onChange={vi.fn()} onSubmit={vi.fn()} onSelect={vi.fn()} />,
    );
    const input = screen.getByRole('combobox', { name: 'Buscar produtos' });
    expect(input).toHaveAttribute('type', 'search');
    expect(input).toHaveAttribute('enterkeyhint', 'search');
    expect(input).toHaveAttribute('autocorrect', 'off');
    expect(input).toHaveAttribute('autocapitalize', 'off');
    expect(input).toHaveAttribute('spellcheck', 'false');
  });

  const categoriasTech = [
    { id: 'tech', name: 'Tecnologia', parentId: null },
    { id: 'tech-2', name: 'Tecnologia Verde', parentId: null },
  ];

  it('mantém as sugestões fora da ordem de tabulação, como opções do combobox (N-121)', () => {
    render(
      <SearchAutocomplete variant="catalog" inputId="search" label="Buscar produtos" value="tecnologia" placeholder="Buscar" categories={categoriasTech} onChange={vi.fn()} onSubmit={vi.fn()} onSelect={vi.fn()} />,
    );
    fireEvent.focus(screen.getByRole('combobox', { name: 'Buscar produtos' }));

    const options = screen.getAllByRole('option');
    expect(options.length).toBeGreaterThan(0);
    for (const option of options) expect(option).toHaveAttribute('tabindex', '-1');
  });

  it('anuncia quantas sugestões apareceram e limpa o aviso ao fechar (N-122)', () => {
    render(
      <SearchAutocomplete variant="catalog" inputId="search" label="Buscar produtos" value="tecnologia" placeholder="Buscar" categories={categoriasTech} onChange={vi.fn()} onSubmit={vi.fn()} onSelect={vi.fn()} />,
    );
    const input = screen.getByRole('combobox', { name: 'Buscar produtos' });
    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-live', 'polite');
    fireEvent.focus(input);
    const total = screen.getAllByRole('option').length;
    expect(total).toBeGreaterThan(1);
    expect(status).toHaveTextContent(`${total} sugestões disponíveis. Use as setas para escolher.`);

    fireEvent.keyDown(input, { key: 'Escape' });
    expect(status).toBeEmptyDOMElement();
  });

  it('usa o singular quando há uma única sugestão (N-122)', () => {
    // Termo curto: só a busca literal (N-171) entra na lista.
    render(
      <SearchAutocomplete variant="header" inputId="header-search" label="Buscar produtos" value="zz" placeholder="Buscar" categories={categoriasTech} onChange={vi.fn()} onSubmit={vi.fn()} onSelect={vi.fn()} />,
    );
    fireEvent.focus(screen.getByRole('combobox', { name: 'Buscar produtos' }));
    expect(screen.getByRole('status')).toHaveTextContent('1 sugestão disponível. Use as setas para escolher.');
  });

  it('oferece a busca pelo termo digitado como primeira opção (N-171)', () => {
    render(
      <SearchAutocomplete variant="catalog" inputId="search" label="Buscar produtos" value="xyzabc" placeholder="Buscar" categories={categoriasTech} onChange={vi.fn()} onSubmit={vi.fn()} onSelect={vi.fn()} />,
    );
    fireEvent.focus(screen.getByRole('combobox', { name: 'Buscar produtos' }));
    const [primeira] = screen.getAllByRole('option');
    expect(primeira).toHaveTextContent('Buscar “xyzabc”');
    expect(primeira).toHaveTextContent('Busca');
  });
});
