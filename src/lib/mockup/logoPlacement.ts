/**
 * Z-258 · ajuste da posição do logo sem mouse.
 *
 * O retângulo do logo é percentual da foto (`LogoArea`). Aqui ficam só as
 * regras: seta move 1% do lado maior da foto, Shift+seta move 5%, o logo nunca
 * sai da foto e o retângulo mantém o tamanho. É a mesma conta para o botão da
 * tela e para o teclado, então não existe caminho que o mouse abre e o teclado
 * não abre.
 */
import type { LogoArea } from './compose';

export const LOGO_STEP = 1;
export const LOGO_STEP_LARGE = 5;

/** Arredonda para 0,1% e garante que o retângulo caiba na foto. */
function clamp(area: LogoArea): LogoArea {
  const round = (value: number) => Math.round(value * 10) / 10;
  const w = Math.min(100, Math.max(1, round(area.w)));
  const h = Math.min(100, Math.max(1, round(area.h)));
  return {
    ...area,
    x: Math.min(100 - w, Math.max(0, round(area.x))),
    y: Math.min(100 - h, Math.max(0, round(area.y))),
    w,
    h,
  };
}

export type LogoDirection = 'left' | 'right' | 'up' | 'down';

/** Move o logo um passo na direção pedida. */
export function nudgeLogoArea(area: LogoArea, direction: LogoDirection, large = false): LogoArea {
  const step = large ? LOGO_STEP_LARGE : LOGO_STEP;
  const next = { ...area };
  if (direction === 'left') next.x -= step;
  if (direction === 'right') next.x += step;
  if (direction === 'up') next.y -= step;
  if (direction === 'down') next.y += step;
  return clamp(next);
}

/** Cresce ou diminui o retângulo pelo canto, mantendo o logo no centro da área. */
export function resizeLogoArea(area: LogoArea, delta: number): LogoArea {
  const next = {
    ...area,
    w: area.w + delta,
    h: area.h + delta,
    x: area.x - delta / 2,
    y: area.y - delta / 2,
  };
  return clamp(next);
}

/** Mapa tecla → direção; `null` quando a tecla não mexe no logo. */
export function directionFromKey(key: string): LogoDirection | null {
  if (key === 'ArrowLeft') return 'left';
  if (key === 'ArrowRight') return 'right';
  if (key === 'ArrowUp') return 'up';
  if (key === 'ArrowDown') return 'down';
  return null;
}

/** Resumo para o leitor de tela depois de cada ajuste. */
export function placementLabel(area: LogoArea): string {
  return `Logo em ${area.x.toFixed(1)}% da largura e ${area.y.toFixed(1)}% da altura, ocupando ${area.w.toFixed(1)}% por ${area.h.toFixed(1)}%.`;
}
