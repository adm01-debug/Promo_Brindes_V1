import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CatalogFilterPanel } from './CatalogFilterPanel';
import { observarMutacoes, textoEntrouDepoisDaRegiao } from '../test/mutationLog';

const noop = () => {};

// E-102: props mínimas do painel; só categoriesLoading muda entre os casos.
function panelProps(categoriesLoading: boolean) {
  return {
    instanceId: 'desktop' as const,
    categories: [],
    categoriesLoading,
    profile: 'todos' as const,
    selectedCategoryIds: [],
    selectedColors: [],
    selectedMaterials: [],
    personalizable: false,
    giftPackaging: false,
    onProfileChange: noop,
    onToggleCategory: noop,
    onClearCategories: noop,
    onToggleColor: noop,
    onToggleMaterial: noop,
    onPersonalizableChange: noop,
    onGiftPackagingChange: noop,
  };
}

afterEach(cleanup);

describe('anúncio do carregamento de categorias no painel de filtros (E-102)', () => {
  it('mantém a região de status montada e vazia antes de haver mensagem', () => {
    render(<CatalogFilterPanel {...panelProps(false)} />);
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  it('anuncia o carregamento na mesma região já existente, sem recriá-la', async () => {
    const { rerender } = render(<CatalogFilterPanel {...panelProps(false)} />);
    const regiao = screen.getByRole('status');
    rerender(<CatalogFilterPanel {...panelProps(true)} />);
    expect(screen.getByRole('status')).toBe(regiao);
    await waitFor(() => expect(regiao).toHaveTextContent('Carregando categorias…'));
  });

  // E-102: caso real de abrir /catalogo — useCategories já nasce com loading: true,
  // então é no primeiro mount que a região precisa entrar vazia e receber o texto depois.
  it('abrindo o catálogo com as categorias já carregando, a região entra vazia e só depois recebe o texto', async () => {
    const encerrar = observarMutacoes();
    render(<CatalogFilterPanel {...panelProps(true)} />);
    const regiao = screen.getByRole('status');
    await waitFor(() => expect(regiao).toHaveTextContent('Carregando categorias…'));
    const registros = encerrar();
    expect(textoEntrouDepoisDaRegiao(registros, regiao)).toBe(true);
  });

  it('marca a seção de categorias como ocupada enquanto carrega', () => {
    const { container, rerender } = render(<CatalogFilterPanel {...panelProps(true)} />);
    const secao = container.querySelector('[aria-labelledby="desktop-categories-title"]');
    expect(secao).toHaveAttribute('aria-busy', 'true');
    // região dentro de um contêiner ocupado pode ter o anúncio retido pelo leitor de tela
    expect(screen.getByRole('status').closest('[aria-busy="true"]')).toBeNull();
    rerender(<CatalogFilterPanel {...panelProps(false)} />);
    expect(container.querySelector('[aria-labelledby="desktop-categories-title"]')).not.toHaveAttribute('aria-busy');
  });
});
