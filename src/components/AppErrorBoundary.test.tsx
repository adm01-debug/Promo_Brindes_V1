import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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

    expect(screen.getByRole('alert')).toHaveTextContent('manuten\u00e7\u00e3o programada');
    const incident = screen.getByText(/C\u00f3digo do incidente/).textContent || '';
    const code = incident.split(':')[1]?.trim() || '';
    expect(code).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/);

    const link = screen.getByRole('link', { name: 'Falar com a equipe' });
    expect(link).toHaveAttribute('href', expect.stringContaining(`incidente=${code}`));
    errorSpy.mockRestore();
  });

  it('gera codigos sem caracteres ambiguos e sempre com 8 simbolos', () => {
    const id = createIncidentId(() => 0.5);
    expect(id).toHaveLength(8);
    expect(id).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/);
    expect(createIncidentId(() => 0.999)).toHaveLength(8);
  });
});
