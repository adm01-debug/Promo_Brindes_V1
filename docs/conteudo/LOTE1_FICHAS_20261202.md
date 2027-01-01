# Lote 1 de conteúdo: os 10 produtos da etapa Z-144

Registro nominal do lote 1, lido na `main` `69cd3b354` (01/01/2027). A etapa Z-144 existe no
plano (`docs/plano-z/03-blocos-E-F.md`) e não está entregue: a parte de texto está pronta nas
fichas, mas **os três campos de mídia continuam vazios** em 0 das 40 fichas de `content/produtos/`.

| Campo | O que é | Quantas fichas tem hoje |
|---|---|---|
| `videoUso` | video curto do brinde em usó (`mp4`, `poster`, `posterOrigem`, `legenda`) | 0 de 40 |
| `tamanhoNaMao` | foto do brinde na mao, para dar escala (`foto`) | 0 de 40 |
| `texturas` | fotos de textura/acabamento (`foto`, `alt`) | 0 de 40 |

Sem mídia gravada, Z-144 fica **aberta**. O roteiro de gravação por categoria é a etapa Z-142
(`docs/conteúdo/ROTEIRO_GRAVACAO.md`).

## Os 10 produtos do lote 1

A ordem vem de `content/curados.json` (os 40 curados, na ordem do site).

| # | SKU | Produto | Ficha | Video | Tamanho na mao | Texturas |
|---|---|---|---|---|---|---|
| 1 | AS-00701 | Garrafa em alumínio reciclado | pronta | falta gravar | falta gravar | falta gravar |
| 2 | PB-00063 | Conjunto garfo e faca inox, madeira e bambu 3 peças | pronta | falta gravar | falta gravar | falta gravar |
| 3 | 18910 | Garrafa térmica 1 litro com 2 canecas | pronta | falta gravar | falta gravar | falta gravar |
| 4 | 00708P | Suporte de celular | pronta | falta gravar | falta gravar | falta gravar |
| 5 | 19008 | Bolsa térmica 6 litros | pronta | falta gravar | falta gravar | falta gravar |
| 6 | CC-87708 | Caneta chaveiro em metal | pronta | falta gravar | falta gravar | falta gravar |
| 7 | TE-01053 | Porta-condimentos em bambu | pronta | falta gravar | falta gravar | falta gravar |
| 8 | PD-80043 | Conjunto para queijo | pronta | falta gravar | falta gravar | falta gravar |
| 9 | 03006 | Copo 350 ml | pronta | falta gravar | falta gravar | falta gravar |
| 10 | CH-00060 | Chaveiro em metal cromado fosco | pronta | falta gravar | falta gravar | falta gravar |

## Como fechar

1. Gravar cada brinde seguindo o roteiro da categoria (Z-142).
2. Subir pelo pipeline de mídia (Z-143, `scripts/media/encode-and-upload.mjs`): local, depois R2.
3. Preencher `videoUso`, `tamanhoNaMao` e `texturas` na ficha e rodar `npm run content:check`.
4. Com os 10 completos, Z-144 fecha e a página de produto mostra as camadas (Z-145 a Z-147),
   que já existem no código.

## O que já existe em cada ficha (texto)

Todas as 40 fichas de `content/produtos/` têm texto. Contagem medida agora na `main`:
`vidaDoBrinde` em **10** fichas, `técnicas` em **33**, e `videoUso`, `tamanhoNaMao` e `texturas`
em **nenhuma**.
