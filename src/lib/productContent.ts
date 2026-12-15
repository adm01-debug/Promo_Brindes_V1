// Z-138: leitura da camada de conteudo por SKU no cliente. Import dinamico
// por rota: o bundle da pagina de um produto nao carrega os ~40 JSON de
// conteudo de todos os outros produtos, só o do SKU aberto. Ausencia de
// arquivo e `null`, nunca erro — camada opcional, nunca derruba a pagina.
import type { ProductContent } from '../../shared/productContentTypes';

export type { ProductContent };

// import.meta.glob com `import: 'default'` devolve só a função de import
// preguiçoso de cada arquivo, sem incluir o JSON inteiro no bundle principal.
const modules = import.meta.glob<ProductContent>('../../content/produtos/*.json', { import: 'default' });

/**
 * Importa o JSON do SKU aberto. Ausência de arquivo ou erro de leitura =
 * `null`, nunca throw. `moduleMap` é injetável só para teste (o glob real do
 * Vite é resolvido em tempo de build, não dá para escrever fixture nele).
 */
export async function loadProductContent(
  sku: string,
  moduleMap: Record<string, () => Promise<ProductContent>> = modules,
): Promise<ProductContent | null> {
  if (!sku) return null;
  const key = `../../content/produtos/${sku}.json`;
  const loader = moduleMap[key];
  if (!loader) return null;
  try {
    return await loader();
  } catch {
    return null;
  }
}