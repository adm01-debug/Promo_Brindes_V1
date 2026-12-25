import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RealLife } from './RealLife';

const foto = {
  foto: 'https://cdn.exemplo/vida.jpg',
  origem: 'cliente-autorizado' as const,
  legenda: 'empresa de tecnologia, 300 pessoas',
  autorizacao: { arquivo: 'autorizacao-2026-11.pdf', data: '2026-11-30' },
};

describe('RealLife (Z-161/D15)', () => {
  it('sem foto autorizada a secao nao aparece', () => {
    const { container } = render(<RealLife fotos={undefined} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('foto com autorizacao aparece com a legenda anonima', () => {
    render(<RealLife fotos={[foto]} />);
    expect(screen.getByRole('heading', { name: /Onde ele fica depois da entrega/i })).toBeInTheDocument();
    expect(screen.getByAltText('empresa de tecnologia, 300 pessoas')).toBeInTheDocument();
  });

  it('foto sem autorizacao registrada fica de fora', () => {
    render(<RealLife fotos={[{ ...foto, autorizacao: { arquivo: '', data: '' } }]} />);
    expect(screen.queryByRole('heading', { name: /Na vida real|Onde ele fica/i })).not.toBeInTheDocument();
  });
});
