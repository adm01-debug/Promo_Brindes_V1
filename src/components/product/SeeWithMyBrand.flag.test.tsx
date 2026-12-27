import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SeeWithMyBrand } from './SeeWithMyBrand';

const marca = vi.hoisted(() => ({ active: null as null | { id: string | null; nome: string; logoAssetId: string | null; logoDataUrl: string | null } }));

vi.mock('../../context/brandKit', () => ({ useBrandKit: () => ({ kits: [], active: marca.active, loading: false }) }));
vi.mock('../../context/customerAuth', () => ({ useCustomerAuth: () => ({ user: null }) }));

function renderBotao() {
  return render(
    <MemoryRouter>
      <SeeWithMyBrand photoUrl="data:image/png;base64,BB==" area={{ x: 10, y: 10, w: 30, h: 30 }} sku="CAN-001" productName="Caneca" />
    </MemoryRouter>,
  );
}

const botao = () => screen.queryByRole('button', { name: /Ver com minha marca/ });

describe('"Ver com minha marca" com o estúdio desligado', () => {
  beforeEach(() => {
    marca.active = null;
    vi.stubEnv('VITE_BRAND_STUDIO', '');
  });
  afterEach(() => vi.unstubAllEnvs());

  it('não oferece a prévia a quem não tem logo nem onde enviá-lo', () => {
    renderBotao();
    expect(botao()).toBeNull();
  });

  it('não oferece a prévia para marca só com nome e cor', () => {
    marca.active = { id: 'k1', nome: 'Marca', logoAssetId: null, logoDataUrl: null };
    renderBotao();
    expect(botao()).toBeNull();
  });

  it.each([
    ['na conta', { id: 'k1', nome: 'Marca', logoAssetId: '44444444-4444-4444-8444-444444444444', logoDataUrl: null }],
    ['neste aparelho', { id: null, nome: '', logoAssetId: null, logoDataUrl: 'data:image/png;base64,AA==' }],
  ])('continua disponível para quem já tem logo %s', (_onde, active) => {
    marca.active = active;
    renderBotao();
    expect(botao()).not.toBeNull();
  });

  it('com o estúdio ligado, aparece mesmo sem logo', () => {
    vi.stubEnv('VITE_BRAND_STUDIO', 'on');
    renderBotao();
    fireEvent.click(botao()!);
    expect(screen.getByRole('dialog')).toBeTruthy();
  });
});
