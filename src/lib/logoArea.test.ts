import { describe, expect, it } from 'vitest';
import { areaStatus, photoHash } from './logoArea';

describe('photoHash (Z-162)', () => {
  it('mesma foto gera o mesmo hash e foto diferente gera outro', () => {
    const a = photoHash('https://cdn.exemplo/x.jpg');
    expect(a).toBe(photoHash('https://cdn.exemplo/x.jpg'));
    expect(a).not.toBe(photoHash('https://cdn.exemplo/y.jpg'));
  });

  it('hash cabe no padrao do schema', () => {
    expect(photoHash('https://cdn.exemplo/x.jpg')).toMatch(/^[a-zA-Z0-9_-]{4,64}$/);
  });
});

describe('areaStatus (Z-162/E10)', () => {
  const foto = 'https://cdn.exemplo/a.jpg';
  const area = { x: 30, y: 33, w: 40, h: 20 };

  it('sem area diz que falta marcar', () => {
    expect(areaStatus(null, foto)).toBe('sem-area');
  });

  it('area sem fotoHash conta como marcada (marcacao antiga)', () => {
    expect(areaStatus(area, foto)).toBe('marcada');
  });

  it('foto trocada sem remarcar aparece como foto-trocada', () => {
    expect(areaStatus({ ...area, fotoHash: photoHash(foto) }, foto)).toBe('marcada');
    expect(areaStatus({ ...area, fotoHash: photoHash('https://cdn.exemplo/velha.jpg') }, foto)).toBe('foto-trocada');
  });
});
