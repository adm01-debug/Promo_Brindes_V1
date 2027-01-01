# Lote 1 de conteudo: os 10 produtos da etapa Z-144

Registro nominal do lote 1, lido da `main` `69cd3b354` (01/01/2027). A etapa Z-144 existe no
plano (`docs/plano-z/03-blocos-E-F.md`) e nao esta entregue: a parte de texto esta pronta nas
fichas, mas **os tres campos de midia continuam vazios** em 0 de 40 fichas de `content/produtos/`.

| Campo | O que e | Quantas fichas tem hoje |
|---|---|---|
| `videoUso` | video curto do brinde em uso (`mp4`, `poster`, `posterOrigem`, `legenda`) | 0 de 40 |
| `tamanhoNaMao` | foto do brinde na mao, para dar escala (`foto`) | 0 de 40 |
| `texturas` | fotos de textura/acabamento (`foto`, `alt`) | 0 de 40 |

Sem midia gravada, Z-144 fica **aberta**. O roteiro de gravacao por categoria e a etapa Z-142
(`docs/conteudo/ROTEIRO_GRAVACAO.md`).

## Os 10 produtos do lote 1

A ordem vem de `content/curados.json` (os 40 curados, na ordem do site).

| # | SKU | Produto | Ficha | Video | Tamanho na mao | Texturas |
|---|---|---|---|---|---|---|
| 1 | AS-00701 | Garrafa em aluminio reciclado | pronta | falta gravar | falta gravar | falta gravar |
| 2 | PB-00063 | Conjunto garfo e faca inox, madeira e bambu 3 pecas | pronta | falta gravar | falta gravar | falta gravar |
| 3 | 18910 | Garrafa termica 1 litro com 2 canecas | pronta | falta gravar | falta gravar | falta gravar |
| 4 | 00708P | Suporte de celular | pronta | falta gravar | falta gravar | falta gravar |
| 5 | 19008 | Bolsa termica 6 litros | pronta | falta gravar | falta gravar | falta gravar |
| 6 | CC-87708 | Caneta chaveiro em metal | pronta | falta gravar | falta gravar | falta gravar |
| 7 | TE-01053 | Porta-condimentos em bambu | pronta | falta gravar | falta gravar | falta gravar |
| 8 | PD-80043 | Conjunto para queijo | pronta | falta gravar | falta gravar | falta gravar |
| 9 | 03006 | Copo 350 ml | pronta | falta gravar | falta gravar | falta gravar |
| 10 | CH-00060 | Chaveiro em metal cromado fosco | pronta | falta gravar | falta gravar | falta gravar |

## Como fechar

1. Gravar cada brinde seguindo o roteiro da categoria (Z-142).
2. Subir pelo pipeline de midia (Z-143, `scripts/media/encode-and-upload.mjs`): local, depois R2.
3. Preencher `videoUso`, `tamanhoNaMao` e `texturas` na ficha e rodar `npm run content:check`.
4. Com os 10 completos, Z-144 fecha e a pagina de produto mostra as camadas (Z-145 a Z-147),
   que ja existem no codigo.

## O que ja existe em cada ficha (texto)

Todas as 40 fichas de `content/produtos/` tem texto. A vida do brinde (`vidaDoBrinde`) so esta
em 00708P e 03006; tecnicas de personalizacao so em 03006 (laser e silk).
