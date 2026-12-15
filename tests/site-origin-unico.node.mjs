import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import test from 'node:test';

// E-167: o endereço público de produção estava escrito à mão em cinco pontos
// independentes. Numa troca de domínio, qualquer um deles ficaria para trás sem
// nada reprovar. Esta guarda fixa o combinado: o literal vive em um só arquivo.
const FONTE_UNICA = 'shared/siteOrigin.ts';
// `scripts/` fica fora: script é .mjs e não importa o módulo TypeScript, e a
// única ocorrência lá (scripts/generate-social-cards.mjs:14-15) é o endereço
// desenhado como RÓTULO VISÍVEL nas imagens de compartilhamento — texto de
// imagem, não origem de requisição. Mudá-lo altera arte gerada.
const DIRETORIOS = ['api', 'src', 'shared'];

// A busca é literal (-F): o texto procurado é endereço, não padrão.
function ocorrencias(padrao) {
  try {
    return execFileSync('grep', [
      '-rlnF', '--include=*.ts', '--include=*.tsx', '--include=*.mjs', padrao, ...DIRETORIOS,
    ], { encoding: 'utf8' }).split('\n').filter(Boolean);
  } catch (error) {
    if (error.status === 1) return []; // nenhuma ocorrência
    throw error;
  }
}

test('o endereço público de produção aparece em um arquivo só no código que resolve origem', () => {
  const arquivos = ocorrencias('promo-brindes-v1.vercel.app')
    // Teste pode (e deve) afirmar o valor literal esperado.
    .filter((arquivo) => !/\.test\.|\.node\.mjs$/.test(arquivo));
  assert.deepEqual(
    arquivos,
    [FONTE_UNICA],
    `o literal do endereço público só pode existir em ${FONTE_UNICA}; reescrito em: ${arquivos.join(', ')}`,
  );
});

test('a regra de resolução da origem também não é reimplementada', () => {
  // Quem resolve é publicSiteOrigin (cliente) e configuredSiteOrigin
  // (servidor). Ler VITE_PUBLIC_URL em qualquer outro lugar recria a
  // divergência que a etapa fechou.
  const clientes = ocorrencias('import.meta.env.VITE_PUBLIC_URL')
    .filter((arquivo) => !/\.test\.|\.node\.mjs$/.test(arquivo));
  assert.deepEqual(
    clientes,
    ['src/lib/siteOrigin.ts'],
    `VITE_PUBLIC_URL no cliente só em src/lib/siteOrigin.ts; lido também em: ${clientes.join(', ')}`,
  );
});
