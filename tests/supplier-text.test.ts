import { describe, expect, it } from 'vitest';
import { cleanSupplierText } from '../shared/supplierText';

describe('cleanSupplierText (CA 053)', () => {
  it('tag aninhada não sobrevive a uma passada só (alerta CodeQL de sanitização incompleta)', () => {
    expect(cleanSupplierText('<scr<script>ipt>alert(1)</scr</script>ipt>texto')).not.toMatch(/<\/?script/i);
    expect(cleanSupplierText('<<b>i</b>mg src=x onerror=alert(1)>Caneca')).not.toMatch(/<img/i);
  });

  it('mantém comparações que não parecem tag', () => {
    expect(cleanSupplierText('Altura < 5 cm e largura > 2 cm')).toBe('Altura < 5 cm e largura > 2 cm');
  });
});
