import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const claude = readFileSync(join(root, '.claude/skills/promo-brindes-v1/SKILL.md'), 'utf8');
const agents = readFileSync(join(root, '.agents/skills/promo-brindes-v1/SKILL.md'), 'utf8');

/** N-118: quem implementa precisa achar os papéis de botão, o glossário e a política de retorno no repo. */
describe('N-118 · sistema de navegação documentado', () => {
  it('as duas cópias do skill são idênticas e trazem as três tabelas', () => {
    expect(agents).toBe(claude);
    expect(claude).toContain('## Sistema de navegação');
    expect(claude.match(/^\| --- \| --- \|/gm)?.length).toBe(2);
  });

  it('aponta as fontes que existem no código', () => {
    ['src/lib/navigation.ts', 'src/components/OverlayCloseButton.tsx', 'InternalBreadcrumbs', 'button--scroll']
      .forEach((fonte) => expect(claude).toContain(fonte));
    expect(readFileSync(join(root, 'src/lib/navigation.ts'), 'utf8')).toContain('export const navSections');
  });
});
