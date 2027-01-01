# Lote 1 das fichas de conte?do: os 10 primeiros produtos (Z-144)

## Estado

- **Feito:** o processo de produ??o est? descrito e pronto para executar ?
  `docs/conteudo/ROTEIRO_GRAVACAO.md` (o que filmar por categoria, take 1, take 2,
  foto "tamanho na m?o", dois closes de textura, nomes dos arquivos e termo de uso
  de imagem) e os 10 SKUs do lote 1 est?o listados abaixo, lidos de `content/curados.json`
  (posi??es 1 a 10).
- **O que falta:** os v?deos, fotos e as fichas em si. A etapa exige `videoUso`,
  `tamanhoNaMao` e `texturas` **medidos no produto f?sico** ? m?dia que n?o existe
  n?o se inventa: as regras T13 (s? mp4, jpg, webp, png) e G10 (origem `promo` ou
  `cliente-autorizado`) reprovam arquivo inventado, e o site mostraria uma foto de
  outro produto.
- **Quem grava:** a opera??o (a mesma pessoa do `ROTEIRO_GRAVACAO.md`). Tempo
  estimado por produto: 30 min (5 de preparo, 7 do take 1, 8 do take 2, 4 da foto
  na m?o, 3 dos closes e 3 de confer?ncia).
- **Por que ainda n?o ? "feita" no ?ndice:** o ?ndice de execu??o conta etapa
  entregue quando o id aparece no c?digo, e esta nota n?o vai no arquivo do produto
  justamente porque ele ainda n?o tem m?dia. O registro fica aqui, nominal.

## Os 10 SKUs do lote 1

| Ordem | SKU | Nome no cat?logo | Ficha em `content/produtos/` | Categoria do roteiro |
|---|---|---|---|---|
| 1 | AS-00701 | Garrafa em alum?nio reciclado personalizado | texto pronto, sem m?dia | Garrafa e copo |
| 2 | PB-00063 | Conj. de garfo e faca inox/madeira/bambu com estojo (3 p?s) | texto pronto, sem m?dia | Kit / talheres |
| 3 | 18910 | Garrafa t?rmica 1L com 2 canecas personalizada | texto pronto, sem m?dia | Garrafa e copo |
| 4 | 00708P | Suporte de celular com alcance | texto pronto, sem m?dia | Tecnologia |
| 5 | 19008 | Bolsa t?rmica 6 litros personalizada | texto pronto, sem m?dia | Mochila e bolsa |
| 6 | CC-87708 | Caneta chaveiro em metal retangular personalizada | texto pronto, sem m?dia | Tecnologia / caneta |
| 7 | TE-01053 | Porta-condimentos em bambu com acess?rios personalizado | texto pronto, sem m?dia | Kit |
| 8 | PD-80043 | Conj. para queijo em bambu/madeira/inox personalizado | texto pronto, sem m?dia | Kit |
| 9 | 03006 | Copo personalizado de 350 ml | texto pronto, sem m?dia | Garrafa e copo |
| 10 | CH-00060 | Chaveiro em metal cromado fosco personalizado | texto pronto, sem m?dia | Chaveiro |

As fichas que j? existem trazem texto e ?rea de logo; nenhuma tem `videoUso`,
`tamanhoNaMao` ou `texturas` (conferido em 01/01/2027: 40 arquivos em
`content/produtos/`, nenhum com `videoUso`; s? 00708P e 03006 t?m `vidaDoBrinde`
escrita, e 03006 j? tem as t?cnicas laser e silk).

## Como fechar a etapa

Para cada SKU, depois da grava??o:

1. Passe o v?deo escolhido no script de envio, com legenda de at? 40 caracteres
   (padr?o do `ROTEIRO_GRAVACAO.md`).
2. Acrescente ? ficha do produto `videoUso`, `tamanhoNaMao` e `texturas` com as
   m?dias e a origem (`promo` para material da Promo).
3. Rode `npm run content:check` ? tem de ficar verde.
4. Anote abaixo o tempo real por produto, para ajustar a estimativa.

| SKU | Tempo real | Ficha com m?dia | `content:check` | Data |
|---|---|---|---|---|
| AS-00701 | | | | |
| PB-00063 | | | | |
| 18910 | | | | |
| 00708P | | | | |
| 19008 | | | | |
| CC-87708 | | | | |
| TE-01053 | | | | |
| PD-80043 | | | | |
| 03006 | | | | |
| CH-00060 | | | | |
# Lote 1 das fichas: os 10 produtos e os campos de m?dia pendentes (Z-144)

Registro nominal. Ainda **n?o** ? entrega: as m?dias (v?deo, foto na m?o, closes) precisam ser
gravadas. Nada aqui inventa arquivo de m?dia.

## AS-00701 ? Garrafa em aluminio reciclado personalizado
- `videoUso`: ausente ? `tamanhoNaMao`: ausente ? `texturas`: ausente (0 m?dia)
- texturas atuais: 0 ? v?deo: n?o

## PB-00063 ? Conj. De garfo e faca inox / madeira / bambu com estojo- 3 pçs persona
- `videoUso`: ausente ? `tamanhoNaMao`: ausente ? `texturas`: ausente (0 m?dia)
- texturas atuais: 0 ? v?deo: n?o

## 18910 ? Garrafa térmica 1L c/ 2 canecas personalizado
- `videoUso`: ausente ? `tamanhoNaMao`: ausente ? `texturas`: ausente (0 m?dia)
- texturas atuais: 0 ? v?deo: n?o

## 00708P ? Suporte de celular com alcance
- `videoUso`: ausente ? `tamanhoNaMao`: ausente ? `texturas`: ausente (0 m?dia)
- texturas atuais: 0 ? v?deo: n?o

## 19008 ? Bolsa térmica 6 litros personalizado
- `videoUso`: ausente ? `tamanhoNaMao`: ausente ? `texturas`: ausente (0 m?dia)
- texturas atuais: 0 ? v?deo: n?o

## CC-87708 ? Caneta chaveiro em metal retangular personalizado
- `videoUso`: ausente ? `tamanhoNaMao`: ausente ? `texturas`: ausente (0 m?dia)
- texturas atuais: 0 ? v?deo: n?o

## TE-01053 ? Porta condimentos em bambu com acessórios personalizado
- `videoUso`: ausente ? `tamanhoNaMao`: ausente ? `texturas`: ausente (0 m?dia)
- texturas atuais: 0 ? v?deo: n?o

## PD-80043 ? Conj. Para queijo em bambu / madeira / inox personalizado
- `videoUso`: ausente ? `tamanhoNaMao`: ausente ? `texturas`: ausente (0 m?dia)
- texturas atuais: 0 ? v?deo: n?o

## 03006 ? Copo personalizado de 350 ml
- `videoUso`: ausente ? `tamanhoNaMao`: ausente ? `texturas`: ausente (0 m?dia)
- texturas atuais: 0 ? v?deo: n?o

## CH-00060 ? Chaveiro em metal cromado fosco personalizado
- `videoUso`: ausente ? `tamanhoNaMao`: ausente ? `texturas`: ausente (0 m?dia)
- texturas atuais: 0 ? v?deo: n?o

