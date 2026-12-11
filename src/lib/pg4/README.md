# `src/lib/pg4/` — código portado do Promo Gifts V4

Código de `Promo_Gifts_V4` que o site precisa (regras de catálogo, normalização de
mídia, cálculo de área de logo) é **copiado** para cá. Nunca importado: os dois
repositórios publicam em ritmos diferentes e um import cruzado derruba o build do
site quando o V4 muda.

## Cabeçalho obrigatório

Todo arquivo `.ts`/`.tsx` desta pasta começa com **uma** linha de cabeçalho:

```ts
// Portado de Promo_Gifts_V4/src/lib/media.ts @ 9f2c1ab em 2026-12-09; alterações: remove dependência de Deno, tipa retorno como Media
```

Regras que `tests/vendor-pg4-headers.node.mjs` cobra (o gate `npm run test:node`
roda essa suíte):

1. primeira linha útil do arquivo é o cabeçalho, nada acima dela;
2. caminho de origem **relativo à raiz do V4**, com extensão (`src/lib/media.ts`);
3. `@ <sha>` é o commit do V4 de onde o arquivo saiu (7 a 40 caracteres hexadecimais);
4. `em <AAAA-MM-DD>` é a data do porte;
5. `alterações:` nunca fica vazio — `nenhuma` é resposta aceita, silêncio não.

## Ao atualizar um arquivo portado

- **Correção de bug** que também vale no V4: corrija aqui primeiro e leve para lá
  em PR própria no `Promo_Gifts_V4`; atualize o `@ <sha>` para o commit que contém
  a correção.
- **Adaptação só do site** (tipos, `localStorage`, `fetch` do site): mantenha o
  `@ <sha>` do porte original e acrescente o item em `alterações:`.
- **Nunca** edite o arquivo portado sem revisar o `alterações:` — é o único lugar
  onde se lê por que ele difere do original.

## Verificação

```bash
node --test tests/vendor-pg4-headers.node.mjs
```
