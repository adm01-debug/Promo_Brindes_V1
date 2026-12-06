# Reverificação cética — lote div-027 (29/11/2026)

> Papel: CÉTICO. Tenta refutar a conclusão de outro agente para os itens abaixo, lida contra o
> código de hoje (`main`, HEAD `3a436b1` conforme o brief; a pasta de trabalho desta sessão já
> estava em `2d1aa44`, adiante do HEAD do brief com reverificações céticas de lotes anteriores —
> nenhum toca os arquivos discutidos aqui, confirmado por `git log --oneline 3a436b1..HEAD --
> src/lib/quoteDraft.ts src/pages/QuotePage.tsx src/lib/campaignPresets.ts
> src/components/ProductCard.tsx`, vazio). Base da auditoria anterior: `a9dab6d` (20/11). Todas
> as três conclusões se confirmam.

## DV-262 — QuotePage afirmava sempre "Seus dados ficam salvos" enquanto saveQuoteDraft engolia a falha do sessionStorage

**Conclusão do outro agente:** IMPLEMENTADO.

**Tentativa de refutação:** se a conclusão é de presença, o alvo é checar se o "falta" (vazio)
realmente está vazio — ou seja, procurei um caminho em que a mensagem otimista ainda apareça
mesmo com o `catch` acionado.

- `src/lib/quoteDraft.ts:62` — assinatura `saveQuoteDraft(draft: QuoteDraft, now = new Date()):
  boolean`; `:80` devolve `true` no caminho de sucesso (`setItem`) e no de remoção por conteúdo
  vazio (`:73`); `:81-86` devolve `false` no `catch`, com comentário explícito sobre o motivo
  (bloqueio de storage pelo navegador).
- `src/pages/QuotePage.tsx:202-208` — `const saved = saveQuoteDraft(...)`; `if (saved)` limpa só
  o aviso de falha anterior (`:205`), `else` seta `setDraftNotice('Não foi possível salvar o
  rascunho nesta aba. Os campos continuam visíveis até você sair da página.')` (`:207`).
- `src/pages/QuotePage.tsx:559` — `{draftNotice || \`Seus dados deste formulário ficam salvos
  por ${QUOTE_DRAFT_RETENTION_LABEL}...\`}`: a frase otimista só aparece quando `draftNotice` é
  string vazia, e `draftNotice` vira não-vazia exatamente no `else` acima. Não achei nenhum outro
  ponto do componente que resete `draftNotice` para `''` fora do caminho de sucesso (`:205`) ou de
  `success` (`:198-201`, que limpa o rascunho inteiro via `clearQuoteDraft()` — cenário de envio
  concluído, não de falha de storage).
- Teste `src/lib/quoteDraft.test.ts:18` ("confirma que o rascunho foi persistido e que o navegador
  aceitou o storage") existe e bate com o nome citado.
- Não encontrei nenhum outro ponto de chamada de `saveQuoteDraft` que ignore o retorno (`grep -n
  "saveQuoteDraft(" src/**/*.ts*` só retorna a definição e esta única chamada em `QuotePage.tsx`).

**Veredito:** MANTIDO. IMPLEMENTADO — a evidência citada bate linha a linha; não há caminho em
que a UI prometa "ficam salvos" depois de uma falha real de `sessionStorage`.

## DV-263 — Chip do briefing mostrava a faixa de público como quantidade ("Escala: … un.")

**Conclusão do outro agente:** IMPLEMENTADO.

**Tentativa de refutação:** a conclusão também é de presença (o texto já diz "pessoas"); tentei
achar outro ponto do mesmo arquivo que ainda misture escala de público com quantidade mínima de
pedido, para ver se a correção foi só parcial.

- `src/lib/campaignPresets.ts:98` — `selection.scale && { key: 'scale' as const, label: \`Escala:
  ${optionLabel(CAMPAIGN_SCALES, selection.scale)} pessoas\` }`.
- Teste `src/lib/campaignPresets.test.ts:30` — `{ key: 'scale', label: 'Escala: Até 50 pessoas' }`,
  confirma a string exata citada.
- `src/lib/campaignPresets.ts:255` — `if (filters.maxMinQuantity) result.push({ source: \`Escala:
  ${scaleLabel}\`, target: \`Mínimo até ${filters.maxMinQuantity} un.\` })`: este é um alvo
  diferente (`ResolvedCampaignFilters.maxMinQuantity`, a quantidade mínima de pedido que o filtro
  de escala resolve no catálogo), não o rótulo do chip de briefing (`campaignLabels`, função
  separada, linha 94-101) — "un." aqui está correto porque o alvo é de fato quantidade, não
  público. Não há reintrodução do bug original (escala de público rotulada como "un.").
- `grep -n '" un\.\|`un\.' src/lib/campaignPresets.ts` só retorna a linha 255 (quantidade mínima,
  correta) — nenhuma outra ocorrência mistura as duas noções.

**Veredito:** MANTIDO. IMPLEMENTADO — o chip de público usa "pessoas"; o único "un." remanescente
é sobre quantidade mínima de pedido, um conceito diferente e corretamente rotulado.

## DV-266 — ProductCard mostrava "Personalize este produto" sem checar allowsPersonalization

**Conclusão do outro agente:** IMPLEMENTADO.

**Tentativa de refutação:** procurei outro ponto do componente (ou de `ProductCard` usado em
outra tela) que ainda exiba a frase de personalização sem checar a flag.

- `src/components/ProductCard.tsx:57` — `{product.shortDescription || (product.allowsPersonalization
  ? 'Personalize este produto para sua próxima ação de marca.' : 'Consulte nosso time de
  especialistas para escolher este produto.')}`: o fallback (quando não há `shortDescription`) só
  usa a frase de personalização quando `allowsPersonalization` é verdadeiro; caso contrário usa a
  frase neutra de "consulte nosso time".
- `grep -n "Personalize este produto" src/**/*.ts*` só retorna esta linha — não há outro componente
  ou tela duplicando a frase sem a checagem.
- `badge === 'personalizable'` (`:48`, selo visual) depende de `resolveProductBadge`, caminho
  distinto do texto de descrição e fora do escopo do item (que é sobre a frase de
  `shortDescription`/fallback, não sobre o selo).

**Veredito:** MANTIDO. IMPLEMENTADO — o fallback de descrição respeita `allowsPersonalization`
exatamente como a evidência original descreve.

## Resumo

| ID | Veredito do cético | Estado correto |
|---|---|---|
| DV-262 | MANTIDO | IMPLEMENTADO |
| DV-263 | MANTIDO | IMPLEMENTADO |
| DV-266 | MANTIDO | IMPLEMENTADO |

As três conclusões do outro agente se confirmam sem ressalva: código, testes e ausência de outros
pontos de chamada/duplicação batem com a evidência original item a item.
