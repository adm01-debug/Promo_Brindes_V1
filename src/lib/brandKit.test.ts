import { beforeEach, describe, expect, it } from 'vitest';
import {
  draftIsComplete,
  hasSavedBrandKit,
  LOGO_MAX_BYTES,
  logoRejection,
  logoRejectionMessage,
  readBrandKitDraft,
  writeBrandKitDraft,
  type BrandKitDraft,
} from './brandKit';
import { removeLocal, setLocal } from './localStore';

const png = { type: 'image/png', size: 1024 };

const kit: BrandKitDraft = {
  name: 'Grupo Aurora',
  logoDataUrl: 'data:image/png;base64,AAAA',
  logoWidth: 320,
  logoHeight: 120,
  backgroundRemoved: true,
  palette: [{ hex: '#123456', r: 18, g: 52, b: 86, contrast: 'aa-branco' }],
  primary: { hex: '#123456', contrast: 'aa-branco' },
  secondary: null,
  rightsDeclared: true,
  savedAt: '2026-12-14T00:00:00.000Z',
};

beforeEach(() => {
  writeBrandKitDraft(null);
  removeLocal('brand-kit-draft');
});

describe('logoRejection', () => {
  it('recusa formato fora de PNG, JPG e SVG', () => {
    expect(logoRejection({ type: 'image/gif', size: 10 }, true, true)).toBe('tipo');
    expect(logoRejectionMessage.tipo).toBeTruthy();
  });

  it('recusa arquivo acima do limite de 2 MB', () => {
    expect(logoRejection({ type: 'image/png', size: LOGO_MAX_BYTES + 1 }, true, true)).toBe('tamanho');
  });

  it('exige o consentimento antes de qualquer leitura', () => {
    expect(logoRejection(png, false, true)).toBe('consentimento');
  });

  it('exige a declaração de direitos (G11)', () => {
    expect(logoRejection(png, true, false)).toBe('direitos');
  });

  it('aceita PNG dentro do limite com consentimento e direitos', () => {
    expect(logoRejection(png, true, true)).toBeNull();
    expect(logoRejection({ type: 'image/svg+xml', size: LOGO_MAX_BYTES }, true, true)).toBeNull();
  });
});

describe('rascunho da marca', () => {
  it('volta igual depois de guardado', () => {
    expect(writeBrandKitDraft(kit)).toBe(true);
    const back = readBrandKitDraft();
    expect(back?.name).toBe('Grupo Aurora');
    expect(back?.logoWidth).toBe(320);
    expect(back?.primary?.hex).toBe('#123456');
    expect(back?.backgroundRemoved).toBe(true);
    expect(hasSavedBrandKit()).toBe(true);
  });

  it('apaga quando recebe null', () => {
    writeBrandKitDraft(kit);
    expect(writeBrandKitDraft(null)).toBe(true);
    expect(readBrandKitDraft()).toBeNull();
  });

  it('ignora conteúdo corrompido em vez de quebrar a tela', () => {
    setLocal('brand-kit-draft', '{nem json');
    expect(readBrandKitDraft()).toBeNull();
  });

  it('ignora rascunho sem imagem guardada', () => {
    setLocal('brand-kit-draft', JSON.stringify({ ...kit, logoDataUrl: 'https://exemplo.test/logo.png' }));
    expect(readBrandKitDraft()).toBeNull();
  });

  it('só está completo com logo, primária e direitos', () => {
    expect(draftIsComplete(null)).toBe(false);
    expect(draftIsComplete({ ...kit, primary: null })).toBe(false);
    expect(draftIsComplete({ ...kit, rightsDeclared: false })).toBe(false);
    expect(draftIsComplete(kit)).toBe(true);
  });
});
