import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LogoUpload } from './LogoUpload';
import { hasSavedBrandKit, readBrandKitDraft, writeBrandKitDraft, type BrandKitDraft } from '../../lib/brandKit';
import { removeLocal } from '../../lib/localStore';

const mocks = vi.hoisted(() => ({ track: vi.fn() }));
vi.mock('../../lib/analytics', () => ({ trackFunnelEvent: mocks.track }));

const kit: BrandKitDraft = {
  name: 'Aurora',
  logoDataUrl: 'data:image/png;base64,AAAA',
  logoWidth: 320,
  logoHeight: 120,
  backgroundRemoved: true,
  palette: [
    { hex: '#123456', r: 18, g: 52, b: 86, contrast: 'aa-branco' },
    { hex: '#ffcc00', r: 255, g: 204, b: 0, contrast: 'aa-preto' },
  ],
  primary: { hex: '#123456', contrast: 'aa-branco' },
  secondary: { hex: '#ffcc00', contrast: 'aa-preto' },
  rightsDeclared: false,
  savedAt: '2026-12-14T00:00:00.000Z',
};

beforeEach(() => {
  writeBrandKitDraft(null);
  removeLocal('brand-kit-draft');
  mocks.track.mockClear();
});

describe('LogoUpload', () => {
  it('não guarda sem a declaração de direitos', () => {
    render(<LogoUpload initial={kit} />);
    fireEvent.click(screen.getByRole('button', { name: /guardar a marca/i }));

    expect(screen.getByRole('alert').textContent).toMatch(/direito de usar esta marca/i);
    expect(hasSavedBrandKit()).toBe(false);
    expect(mocks.track).not.toHaveBeenCalled();
  });

  it('guarda com direitos e registra o evento do funil', () => {
    const onSaved = vi.fn();
    render(<LogoUpload initial={kit} onSaved={onSaved} />);
    fireEvent.click(screen.getByLabelText(/tenho o direito de usar esta marca/i));
    fireEvent.click(screen.getByRole('button', { name: /guardar a marca/i }));

    expect(mocks.track).toHaveBeenCalledWith('brandkit_create', { colors: 2 });
    expect(onSaved).toHaveBeenCalledTimes(1);
    const saved = readBrandKitDraft();
    expect(saved?.name).toBe('Aurora');
    expect(saved?.rightsDeclared).toBe(true);
  });

  it('apaga o logo e as cores guardadas', () => {
    writeBrandKitDraft({ ...kit, rightsDeclared: true });
    const onRemoved = vi.fn();
    render(<LogoUpload initial={kit} onRemoved={onRemoved} />);
    fireEvent.click(screen.getByRole('button', { name: /apagar logo e cores/i }));

    expect(onRemoved).toHaveBeenCalledTimes(1);
    expect(hasSavedBrandKit()).toBe(false);
  });

  it('mostra os estados de contraste de cada cor', () => {
    render(<LogoUpload initial={kit} />);
    expect(screen.getByText('passa em AA sobre branco')).toBeInTheDocument();
    expect(screen.getByText('passa em AA sobre preto')).toBeInTheDocument();
  });
});
