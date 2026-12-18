import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LeadTime } from './LeadTime';

describe('LeadTime (Z-159)', () => {
  it('sem prazo no produto nao renderiza nada', () => {
    const { container } = render(<LeadTime leadTimeDays={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('mostra a data com a fonte', () => {
    render(<LeadTime leadTimeDays={5} today="2026-12-18" />);
    expect(screen.getByText(/Pedindo até/)).toBeInTheDocument();
    expect(screen.getByText(/publicado no catálogo/)).toBeInTheDocument();
  });

  it('prazo impossivel informa e nao bloqueia', () => {
    render(<LeadTime leadTimeDays={20} today="2026-12-18" desiredDate="2026-12-24" />);
    expect(screen.getByText(/envie mesmo assim/)).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('data compativel nao mostra aviso de impossivel', () => {
    render(<LeadTime leadTimeDays={5} today="2026-12-18" desiredDate="2027-06-01" />);
    expect(screen.queryByText(/envie mesmo assim/)).not.toBeInTheDocument();
  });
});
