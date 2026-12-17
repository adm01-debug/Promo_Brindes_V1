import { render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const saveMySelection = vi.fn();
const clearImportedLocalState = vi.fn();
const peekLocalState = vi.fn();
const localCampaignBrief = vi.fn();
vi.mock('../../lib/customerSelections', () => ({ saveMySelection: (...args: unknown[]) => saveMySelection(...args) }));
vi.mock('../../lib/localStateImport', () => ({
  peekLocalState: () => peekLocalState(),
  localCampaignBrief: () => localCampaignBrief(),
  clearImportedLocalState: () => clearImportedLocalState(),
}));

let userId: string | null = null;
vi.mock('../../context/customerAuth', () => ({ useCustomerAuth: () => ({ user: userId ? { id: userId } : null }) }));
const cartItems = [{ productId: 'p1', quantity: 10 }];
vi.mock('../../context/quoteCart', () => ({ useQuoteCart: () => ({ items: cartItems }) }));

const { LocalStateImport } = await import('./LocalStateImport');

beforeEach(() => {
  saveMySelection.mockReset();
  clearImportedLocalState.mockReset();
  peekLocalState.mockReset().mockReturnValue({ items: 1, title: 'Dia do Cliente' });
  localCampaignBrief.mockReset().mockReturnValue(undefined);
  userId = null;
});

describe('importação do estado local (Z-238)', () => {
  it('sem conta não envia nada', () => {
    render(<LocalStateImport />);
    expect(saveMySelection).not.toHaveBeenCalled();
  });

  it('com conta envia a seleção e só então limpa o aparelho', async () => {
    userId = 'u1';
    saveMySelection.mockResolvedValue(undefined);
    render(<LocalStateImport />);
    await waitFor(() => expect(clearImportedLocalState).toHaveBeenCalledOnce());
    expect(saveMySelection).toHaveBeenCalledWith('Dia do Cliente', cartItems, undefined);
  });

  it('falha do servidor mantém o estado no aparelho', async () => {
    userId = 'u1';
    saveMySelection.mockRejectedValue(new Error('offline'));
    render(<LocalStateImport />);
    await waitFor(() => expect(saveMySelection).toHaveBeenCalledOnce());
    expect(clearImportedLocalState).not.toHaveBeenCalled();
  });

  it('sem seleção no aparelho não chama o servidor', () => {
    userId = 'u1';
    peekLocalState.mockReturnValue({ items: 0, title: null });
    render(<LocalStateImport />);
    expect(saveMySelection).not.toHaveBeenCalled();
  });
});
