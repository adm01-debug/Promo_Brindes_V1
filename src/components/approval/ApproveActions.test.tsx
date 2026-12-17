import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ApproveActions from './ApproveActions';

const track = vi.fn();
vi.mock('../../lib/analytics', () => ({ trackFunnelEvent: (...args: unknown[]) => track(...args) }));

const items = [
  { name: 'Caneca cerâmica', quantity: 40 },
  { name: 'Garrafa inox', quantity: 30 },
];

describe('ApproveActions (Z-213)', () => {
  it('abre o WhatsApp com a mensagem de aprovação e registra o evento sem conteúdo', () => {
    render(<ApproveActions campaignName="Kit Boas-vindas 2027" items={items} />);
    const aprovo = screen.getByRole('link', { name: /Aprovo/ });
    expect(aprovo.getAttribute('href')).toContain('https://wa.me/?text=');
    expect(decodeURIComponent(aprovo.getAttribute('href') ?? '')).toContain('Aprovei a campanha Kit Boas-vindas 2027');
    fireEvent.click(aprovo);
    expect(track).toHaveBeenCalledWith('approval_marked', { item_count: 2, acao: 'aprovo' });
  });

  it('pede o ajuste antes de abrir o WhatsApp', () => {
    render(<ApproveActions campaignName="Kit Boas-vindas 2027" items={items} />);
    fireEvent.click(screen.getByRole('button', { name: /Pedir ajuste/ }));
    const mensagem = screen.getByRole('link', { name: /Mandar no WhatsApp/ });
    expect(mensagem.getAttribute('aria-disabled')).toBe('true');
    fireEvent.change(screen.getByLabelText('O que precisa mudar?'), { target: { value: 'trocar a cor' } });
    expect(decodeURIComponent(mensagem.getAttribute('href') ?? '')).toContain('trocar a cor');
    expect(mensagem.getAttribute('aria-disabled')).toBeNull();
  });

  it('oferece copiar a mensagem quando não há WhatsApp no aparelho', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<ApproveActions campaignName="Kit Boas-vindas 2027" items={items} />);
    fireEvent.click(screen.getByRole('button', { name: /Copiar mensagem de aprovação/ }));
    await screen.findByText('Mensagem copiada');
    expect(writeText).toHaveBeenCalledTimes(1);
  });
});
