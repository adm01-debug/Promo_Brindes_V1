import { describe, expect, it } from 'vitest';
import { presentQrPath } from './PresentQr.js';

describe('Z-290: QR do presente', () => {
  it('desenha um path unico com todos os modulos escuros', () => {
    const { size, path } = presentQrPath('https://promobrindes.com.br/presente/v1.aaaa.bbbb');
    expect(path.startsWith('M')).toBe(true);
    expect(size).toBeGreaterThanOrEqual(21);
    // Cada modulo escuro e um subpath fechado (`h1v1h-1z`); qualquer um a menos
    // e o leitor de QR nao acha o alvo.
    expect(path.split('z').length - 1).toBeGreaterThan(50);
    expect(path).not.toContain('NaN');
    expect(path).not.toContain('undefined');
  });

  it('gera desenhos diferentes para links diferentes', () => {
    expect(presentQrPath('https://promobrindes.com.br/presente/v1.aaaa.bbbb').path)
      .not.toBe(presentQrPath('https://promobrindes.com.br/presente/v1.cccc.dddd').path);
  });
});
