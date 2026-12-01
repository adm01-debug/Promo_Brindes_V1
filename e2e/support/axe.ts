import { createRequire } from 'node:module';
import BaseAxeBuilder from '@axe-core/playwright';

// O Firefox 159 do Playwright 1.65 derruba o processo de conteúdo ("Page
// crashed") quando `element.ariaLabelledByElements` é lido no mundo
// utilitário do Playwright (getByRole/getByLabel com name) e no mundo
// principal (axe-core `getIdrefsValue`). Bugzilla 2090055, axe-core#5549,
// playwright#43967/#44135. O patch abaixo aplica a mesma ordem do
// dequelabs/axe-core#5561: um atributo idref não vazio é usado antes da
// propriedade. Apague este arquivo quando sair um axe-core com o #5561.
const requireFromHere = createRequire(import.meta.url);
// Mesmo axe-core que o @axe-core/playwright carrega, sem depender de hoisting.
const axeCore = createRequire(requireFromHere.resolve('@axe-core/playwright'))('axe-core') as { source: string };

const anchor = 'function getIdrefsValue(vNode, attr) {';
const patchedAxeSource = axeCore.source.replace(
  anchor,
  `${anchor}\n      var __attr = vNode.attr(attr);\n      if (__attr) {\n        return __attr;\n      }`,
);
if (patchedAxeSource === axeCore.source || axeCore.source.split(anchor).length !== 2) {
  throw new Error('e2e/support/axe.ts: getIdrefsValue do axe-core mudou; revise o patch do Firefox 159 (axe-core#5561).');
}

type AxeBuilderOptions = ConstructorParameters<typeof BaseAxeBuilder>[0];

export default class AxeBuilder extends BaseAxeBuilder {
  constructor({ page, axeSource = patchedAxeSource }: AxeBuilderOptions) {
    super({ page, axeSource });
  }
}
