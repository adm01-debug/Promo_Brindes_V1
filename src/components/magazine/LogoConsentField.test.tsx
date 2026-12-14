import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import LogoConsentField from './LogoConsentField';

describe('LogoConsentField (Z-194)', () => {
  it('nasce desmarcado e declara onde o logo fica e como tirá-lo depois', () => {
    render(<LogoConsentField checked={false} onChange={() => {}} marca="Atelie Aurora" />);
    expect(screen.getByRole('checkbox', { name: /Coloco o logo de Atelie Aurora/ })).not.toBeChecked();
    expect(screen.getByText(/tenho direito de usar esta marca/i)).toBeInTheDocument();
    expect(screen.getByText(/apague o logo no estúdio de marca ou revogue o link/i)).toBeInTheDocument();
    expect(screen.getByText(/não na sua conta/i)).toBeInTheDocument();
  });

  it('devolve o consentimento marcado e o retirado', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<LogoConsentField checked={false} onChange={onChange} marca={null} />);
    await user.click(screen.getByRole('checkbox', { name: /Coloco o logo da minha conta/ }));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('usa o nome da marca quando a conta informa um', () => {
    render(<LogoConsentField checked onChange={() => {}} marca="  Atelie Aurora  " />);
    expect(screen.getByText(/logo de\s+Atelie Aurora na capa/i)).toBeInTheDocument();
  });
});