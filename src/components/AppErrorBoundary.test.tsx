import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppErrorBoundary, createIncidentId } from './AppErrorBoundary';

afterEach(cleanup);

function Explode(): never {
  throw new Error('falha sintetica');
}

describe('padrao de manutencao do erro de interface (CA 089)', () => {
  it('explica manutencao programada e mostra codigo do incidente', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<AppErrorBoundary><Explode /></AppErrorBoundary>);

    expect(screen.getByRole('alert')).toHaveTextContent('manutenção programada');
    const incident = screen.getByText(/Código do incidente/).textContent || '';
    const code = incident.split(':')[1]?.trim() || '';
    expect(code).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/);

    const link = screen.getByRole('link', { name: 'Falar com a equipe' });
    expect(link).toHaveAttribute('href', expect.stringContaining(`incidente=${code}`));
    errorSpy.mockRestore();
  });

  it('N-084: fica dentro do layout, sem assumir o papel de conteudo principal, e oferece a volta', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<AppErrorBoundary><Explode /></AppErrorBoundary>);

    const bloco = screen.getByRole('alert');
    expect(bloco.tagName).toBe('SECTION');
    expect(screen.getByRole('heading', { level: 1, name: 'Essa página não carregou como deveria.' })).toHaveAttribute('id', 'app-error-title');
    expect(screen.getByRole('link', { name: 'Voltar ao início' })).toHaveAttribute('href', '/');
    errorSpy.mockRestore();
  });

  it('gera codigos sem caracteres ambiguos e sempre com 8 simbolos', () => {
    const id = createIncidentId(() => 0.5);
    expect(id).toHaveLength(8);
    expect(id).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/);
    expect(createIncidentId(() => 0.999)).toHaveLength(8);
  });
});
