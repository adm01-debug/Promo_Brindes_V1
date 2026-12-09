import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SiteNotificationSuppression } from '../lib/commercialBackofficeContract';

const mocks = vi.hoisted(() => ({ lookup: vi.fn() }));

vi.mock('../lib/commercialBackoffice', () => ({ lookupSiteNotificationSuppression: mocks.lookup }));

import { BackofficeSuppressionLookup } from './BackofficeSuppressionLookup';

const HASH = 'a'.repeat(64);

function suppression(overrides: Partial<SiteNotificationSuppression> = {}): SiteNotificationSuppression {
  return {
    emailHash: HASH, suppressed: false, bouncedAt: null, complainedAt: null,
    lastBounceReason: null, channels: [], matchedDeliveries: 0, ...overrides,
  };
}

async function consult(email: string) {
  fireEvent.change(screen.getByLabelText('E-mail do cliente'), { target: { value: email } });
  fireEvent.click(screen.getByRole('button', { name: 'Consultar' }));
}

describe('consulta de supressão de e-mail no back-office', () => {
  beforeEach(() => { mocks.lookup.mockReset(); });
  afterEach(() => cleanup());

  it('mostra o estado vazio antes da primeira consulta', () => {
    render(<BackofficeSuppressionLookup onOperatorError={vi.fn()} />);
    expect(screen.getByText(/Nenhum endereço consultado ainda/)).toBeTruthy();
    expect(mocks.lookup).not.toHaveBeenCalled();
  });

  it('recusa e-mail inválido sem chamar o banco', async () => {
    render(<BackofficeSuppressionLookup onOperatorError={vi.fn()} />);
    await consult('isso-nao-e-email');
    expect((await screen.findByRole('alert')).textContent).toContain('e-mail válido');
    expect(screen.getByLabelText('E-mail do cliente').getAttribute('aria-invalid')).toBe('true');
    expect(mocks.lookup).not.toHaveBeenCalled();
  });

  it('consulta o e-mail aparado e em minúsculas e mostra o endereço suprimido com motivo, canal e data', async () => {
    mocks.lookup.mockResolvedValue(suppression({
      suppressed: true,
      bouncedAt: '2026-12-02T14:08:00.000Z',
      complainedAt: '2026-11-28T09:41:00.000Z',
      lastBounceReason: 'Permanent',
      channels: ['email'],
      matchedDeliveries: 2,
    }));
    render(<BackofficeSuppressionLookup onOperatorError={vi.fn()} />);

    await consult('  Compras@MarcaExemplo.com.br ');

    expect(await screen.findByText('Suprimido')).toBeTruthy();
    expect(mocks.lookup).toHaveBeenCalledWith('compras@marcaexemplo.com.br');
    expect(screen.getByText('compras@marcaexemplo.com.br')).toBeTruthy();
    expect(screen.getByText('Devolvido (bounce)')).toBeTruthy();
    expect(screen.getByText('Marcou como spam')).toBeTruthy();
    // Canais saem da tabela: aparecem uma única vez, fora dela.
    expect(screen.getAllByText('Canais afetados:').length).toBe(1);
    expect(screen.getByText(/Canais afetados:/).closest('table')).toBeNull();
    expect(screen.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['Motivo', 'Quando']);
    expect(screen.getByText(/Último motivo: devolução permanente/)).toBeTruthy();
    expect(screen.getByRole('table')).toBeTruthy();
  });

  it('mostra motivo desconhecido do provedor como veio', async () => {
    mocks.lookup.mockResolvedValue(suppression({
      suppressed: true, bouncedAt: '2026-12-02T14:08:00.000Z', lastBounceReason: 'Recipient opted out', channels: ['whatsapp'],
    }));
    render(<BackofficeSuppressionLookup onOperatorError={vi.fn()} />);
    await consult('a@b.com');
    expect(await screen.findByText(/Último motivo: Recipient opted out\./)).toBeTruthy();
  });

  it('mantém a região aria-live montada desde o início, para anunciar o resultado', async () => {
    mocks.lookup.mockResolvedValue(suppression());
    const { container } = render(<BackofficeSuppressionLookup onOperatorError={vi.fn()} />);
    const live = container.querySelector('[aria-live="polite"]');
    expect(live).not.toBeNull();
    await consult('a@b.com');
    await screen.findByText('Sem restrição');
    expect(container.querySelector('[aria-live="polite"]')).toBe(live);
    expect(live?.textContent).toContain('Sem restrição');
  });

  it('avisa que a consulta é exata só para ASCII em vez de afirmar "Sem restrição"', async () => {
    mocks.lookup.mockResolvedValue(suppression());
    render(<BackofficeSuppressionLookup onOperatorError={vi.fn()} />);
    await consult('joão@exemplo.com.br');
    expect(await screen.findByText('Não confirmado')).toBeTruthy();
    expect(screen.getByText('Consulta exata só para endereços ASCII; o resultado pode não refletir endereços com acentos.')).toBeTruthy();
    expect(screen.queryByText('Sem restrição')).toBeNull();
  });

  it('mostra "Sem restrição" e mantém o resultado anterior como "Outro endereço"', async () => {
    mocks.lookup
      .mockResolvedValueOnce(suppression({ suppressed: true, bouncedAt: '2026-12-02T14:08:00.000Z', channels: ['email'] }))
      .mockResolvedValueOnce(suppression());
    render(<BackofficeSuppressionLookup onOperatorError={vi.fn()} />);

    await consult('compras@marcaexemplo.com.br');
    await screen.findByText('Suprimido');
    await consult('diretoria@exemplo.com.br');

    expect(await screen.findByText('Sem restrição')).toBeTruthy();
    expect(screen.getByText('Resultado')).toBeTruthy();
    expect(screen.getByText('Outro endereço')).toBeTruthy();
    expect(screen.getByText('Nenhum bounce ou reclamação registrado.')).toBeTruthy();
    expect(screen.getByText('Suprimido')).toBeTruthy();
  });

  it('não esconde a restrição quando o banco não traz data', async () => {
    mocks.lookup.mockResolvedValue(suppression({ suppressed: true, channels: ['whatsapp'] }));
    render(<BackofficeSuppressionLookup onOperatorError={vi.fn()} />);
    await consult('a@b.com');
    expect(await screen.findByText('Restrição registrada')).toBeTruthy();
    expect(screen.getByText(/Canais afetados:/).parentElement?.textContent).toContain('WhatsApp');
  });

  it('desabilita o botão durante a consulta e mostra o carregamento', async () => {
    let resolve: (value: SiteNotificationSuppression) => void = () => {};
    mocks.lookup.mockReturnValue(new Promise<SiteNotificationSuppression>((done) => { resolve = done; }));
    render(<BackofficeSuppressionLookup onOperatorError={vi.fn()} />);

    await consult('a@b.com');

    const button = await screen.findByRole('button', { name: 'Consultando…' });
    expect((button as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('Consultando a lista de supressão…')).toBeTruthy();
    resolve(suppression());
    await screen.findByText('Sem restrição');
    expect((screen.getByRole('button', { name: 'Consultar' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('traduz falha do banco e não mostra resultado como se estivesse livre', async () => {
    mocks.lookup.mockImplementation(async () => { throw new Error('invalid_notification_suppression_input'); });
    render(<BackofficeSuppressionLookup onOperatorError={vi.fn()} />);
    await consult('a@b.com');
    expect((await screen.findByRole('alert')).textContent).toContain('Informe um e-mail válido para consultar.');
    expect(screen.queryByText('Sem restrição')).toBeNull();
  });

  it('avisa a página quando a conta não é de operador', async () => {
    const onOperatorError = vi.fn();
    mocks.lookup.mockImplementation(async () => { throw Object.assign(new Error('not_a_site_operator'), { code: '42501' }); });
    render(<BackofficeSuppressionLookup onOperatorError={onOperatorError} />);
    await consult('a@b.com');
    await waitFor(() => expect(onOperatorError).toHaveBeenCalledTimes(1));
  });
});
