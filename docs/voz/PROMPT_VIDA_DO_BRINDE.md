# Prompt "vida do brinde" (Z-151)

Este é o guia de voz usado para gerar o rascunho de `vidaDoBrinde` de cada SKU.
A estrutura do prompt veio do pipeline do Promo Gifts V4
(`supabase/functions/word-magic/index.ts`): a mesma ideia de config por categoria
e de campos travados, reescrita para o guia de voz deste site
([GUIA_DE_VOZ.md](../GUIA_DE_VOZ.md)).

Nada é gerado em produção. O rascunho é produzido offline, conferido contra a
ficha técnica por uma pessoa e só então entra no JSON do produto.

## Entrada

- `sku`, `nome`, materiais e medidas publicados no catálogo (somente leitura);
- a categoria do produto, para escolher o cenário de uso (escritório, evento,
  casa, viagem, academia);
- o texto já existente em `vidaDoBrinde`, quando houver, para não regravar o que
  a curadoria escreveu.

## Saída

Três frases, uma por degrau, cada uma sobre **um momento concreto** de uso:

| Campo | O que responde | Exemplo aprovado |
| --- | --- | --- |
| `umDia` | onde a pessoa usa no dia em que recebe | "Sai da caixa e vai direto para a mesa, com o celular apoiado." |
| `umaSemana` | onde ele fica quando a rotina volta | "Fica no canto da mesa e é pego toda vez que o telefone toca." |
| `umMes` | por que ele continua por perto | "Chega ao fim do mês ainda na mesa, agora com as marcas do uso." |

`resumo` é opcional: uma frase que cabe no bloco "Vida do brinde" da ficha.

## Proibições (verificadas por `scripts/content/draft-life-guard.mjs`)

- **preço**: valor, "a partir de", desconto;
- **prazo**: dias úteis, "chega em", "entrega em" — prazo é da Z-159, não daqui;
- **adjetivo vazio**: incrível, perfeito, único, exclusivo, premium, incrível;
- **promessa de resultado**: garante, vai vender mais, aumenta as vendas;
- **sustentabilidade sem fonte**: sustentável, eco, verde, consciente;
- **invenção de material**: só pode citar material que está na ficha.

## Fluxo

1. o rascunho é gerado offline (`scripts/content/draft-product-life.mjs`) em
   `content/rascunhos/<SKU>.json`;
2. o verificador roda o guarda de voz e a comparação com a ficha técnica;
3. uma pessoa lê contra a ficha antes do commit (E18): o texto descreve uso, não
   especificação;
4. aprovado, entra em `content/produtos/<SKU>.json` e `npm run content:check`
   confirma.
