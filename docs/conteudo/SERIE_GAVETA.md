# Série "esse brinde vai pra gaveta?" (Z-286)

Vídeo vertical de 15 s por produto, respondendo à pergunta que o comprador
realmente faz — com a prova que existe, não com promessa.

## Regra da série

1. **A pergunta abre o vídeo**, literal: "Esse brinde vai pra gaveta?".
2. **A resposta é o índice de uso que o próprio SKU declara** (Z-121), em
   `N de 5`. Nada é digitado no roteiro: sai de `src/lib/usageIndex.ts` sobre a
   ficha `content/produtos/<SKU>.json`. Sem `vidaDoBrinde` nem `indiceDeUso`,
   a peça não existe — o gerador para em vez de inventar número.
3. **O vocabulário é o da seleção (D09)**: "vive na rotina" ou "volta a
   aparecer na semana". Nunca "vai pra gaveta" na frente de quem recebe.
4. **Toda peça cita a fonte** na tela: `ASI 2026: 78% guardam o brinde útil`
   (registrada em `docs/plano-z/00-index.md`). Fonte que vence sai do rodapé
   antes de republicar.
5. **Só mídia própria** (K08): o quadro é CSS + as fontes empacotadas no
   repositório. Sem trilha sonora de terceiro; a postagem é manual.

## Estrutura dos 15 segundos

| Tempo | O que aparece |
| --- | --- |
| 0–0,8 s | Marca e a pergunta entrando |
| 0,5–1,5 s | Nome do produto |
| 1,5–3 s | Índice `N de 5` no selo, com o rótulo de uso |
| 3–9 s | A frase da vida do brinde (o porquê) |
| 6–15 s | Rodapé com a fonte, a barra de progresso e o site |

A barra de progresso é o que segura o dedo até o fim: ela só completa no
último quadro.

## Como gerar

```bash
npm run assets:social-video -- serie            # as 10 peças do lote 1
npm run assets:social-video -- serie 05045      # uma peça só
```

Saída em `public/videos/social/serie/<SKU>.webm` (1080×1920, 15 s). O nome do
produto vem da view pública; sem `CATALOG_SUPABASE_PUBLISHABLE_KEY` a peça sai
com o SKU no lugar do nome e o comando avisa.

## Lote 1 — dez peças

A lista mora em `docs/conteudo/SERIE_GAVETA_LOTE_1.json` (o gerador lê dela).
Critério do lote: peças que uma pessoa usa sozinha, sem depender de quem
presenteou, e que já tinham vida do brinde escrita pela curadoria.

| SKU | Peça | Índice | Rótulo |
| --- | --- | --- | --- |
| 00708P | Caneta ecológica base p/ celular | 5 de 5 | vive na rotina |
| 02505 | Mochila jacquard 23L | 4 de 5 | volta a aparecer na semana |
| 03006 | Copo fibra de bambu 350ml | 5 de 5 | vive na rotina |
| 05045 | Guarda-chuva manual com proteção UV | 4 de 5 | volta a aparecer na semana |
| 05048 | Fone de ouvido bluetooth | 4 de 5 | volta a aparecer na semana |
| 05068 | Bolsa esportiva 30L | 4 de 5 | volta a aparecer na semana |
| 06070M | Mala de viagem 47 litros | 4 de 5 | volta a aparecer na semana |
| 08004 | Caixa de som bluetooth tws | 5 de 5 | vive na rotina |
| 14809 | Carregador por indução | 5 de 5 | vive na rotina |
| 13404 | Carteira porta-documento couro ecológico | 5 de 5 | vive na rotina |

## Legenda de publicação (colar junto do vídeo)

> Esse brinde vai pra gaveta? A gente mede: quanto tempo ele continua em uso
> depois que a pessoa leva pra casa. Quem recebe usa todo dia, usa de vez em
> quando ou deixa de lado? 78% guardam o brinde útil (ASI 2026).
> Escolha o brinde pela vida que ele vai ter: promo-brindes-v1.vercel.app

## Lote 2 (pendente)

Mesmo critério, com as peças cujas fichas ainda faltam em `content/produtos`
(a lista dos 40 curados está em `content/curados.json`).
