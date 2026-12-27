# Conteúdo por SKU

Aqui mora o texto, a mídia e a informação de uso que o site mostra **por produto**.
Não é o catálogo: nome, cor, preço e estoque continuam vindo do banco do Promo
Gifts V4, somente leitura. Este diretório guarda o que é editorial e não cabe no
banco: título e descrição de SEO próprios do site, vídeo de uso, foto na mão,
texturas, técnicas com amostra, "vida do brinde", índice de uso, combinações,
fotos de cliente autorizadas e a área de gravação do logo.

## Quem edita

Marketing edita **por pull request**, nunca pelo painel do banco. Cada SKU é um
arquivo `produtos/<SKU>.json`; cada tendência é `tendencias/<data>-<slug>.json`.
A planilha `planilha-modelo.csv` é o caminho curto: preencha as colunas, rode
`node scripts/content/import-sheet.mjs content/planilha-modelo.csv` e a PR sai
com os JSON gerados.

## Data da camada (`camadaNoArEm`, Z-169)

Ao publicar a primeira camada de um SKU, preencha `camadaNoArEm` com o dia
(UTC) em que ela vai ao ar. É o que separa o antes do depois na métrica "o
produto convence?". Editar a ficha depois muda `atualizadoEm`, nunca esta data.
A planilha não tem essa coluna: reimportar um SKU apaga o campo, então reponha.

## O que o verificador barra

`scripts/validate-product-content.mjs` (Z-137) e os schemas de `schema/`
reprovam:

- `indiceDeUso.valor` sem `fonte` — número de uso só existe com origem;
- `naVidaReal[]` sem `autorizacao` preenchida (arquivo e data) — foto de pessoa
  só aparece com termo assinado;
- caminho de mídia absoluto ou com `..` — mídia sempre relativa ao proxy;
- campo obrigatório ausente (`sku`, `atualizadoEm`);
- termo interno de glossário (`briefing`, "orçamento oficial") — o guia de voz
  (`docs/voz/GUIA_DE_VOZ.md`) manda dizer "pedido" e "Pedir preço";
- rótulo de resultado negativo nos textos de quiz/swipe (limite 8 de
  `shared/persuasionLimits.ts`);
- imagem sem `origem: "promo" | "cliente-autorizado"` — toda foto/amostra
  declara de onde veio; sem o campo o validador recusa (G10);
- mídia que não é `jpg`, `png`, `webp` ou `mp4` — `svg` e `gif` saem com
  mensagem específica (T13);
- "sustentável", "eco", "verde" ou "consciente" em qualquer texto do produto
  sem `fimDeVida.fonte` preenchido (G13);
- SKU do arquivo com alias mais novo em `content/aliases.json` — o validador
  aplica o alias e avisa para renomear o arquivo (V06);
- SKU ausente em `v_site_products_public` só gera **aviso** (nunca erro): o
  catálogo pode estar em ajuste e um SKU retirado não derruba o deploy; em
  runtime a camada some sozinha (Z-141).

## Regras de domínio

O site não vende online: nenhum arquivo aqui tem preço, carrinho ou frete.
`areaLogo` é porcentagem da foto principal (`x`, `y`, `w`, `h`, `rotacao`) —
nunca pixel, para o mesmo número valer em qualquer tamanho de imagem. Foto de
banco de imagens é proibida: `naVidaReal` só aceita foto de cliente autorizada.
