# Decisão registrada — 12/12/2026: rascunho de pedido guardado por 7 dias (Z-107)

## Fonte da delegação

`/goal` do dono nesta sessão (03/12/2026): *"Execute absolutamente tudo! (…) Eu autorizo vc a
tomar todas as decisões necessárias, depois de fazer uma análise exaustiva e minuciosa sobre."*

A etapa muda só o prazo e o lugar onde o rascunho de briefing fica guardado: **não muda a tela,
não cria custo, não mexe em segredo, não toca banco de dados** e volta atrás com uma linha. Por
isso a decisão é do agente, com registro aqui.

## O problema

O rascunho do pedido (contato + briefing) ficava em `sessionStorage` com validade de 24 horas.
`sessionStorage` morre quando a aba fecha — na prática, fechar o site perdia o que a pessoa tinha
digitado, mesmo dentro do mesmo dia. Quem pede orçamento corporativo raramente fecha em uma
sentada: abre o catálogo, leva a proposta para aprovar com o time, e volta dias depois.

## O que ficou decidido

| Item | Decisão | Motivo | Volta atrás |
| --- | --- | --- | --- |
| Prazo | 24 horas → **7 dias** (`MAX_AGE_MS`) | Cobre o ciclo real de aprovação de um pedido de brinde (proposta sobe, volta aprovada na semana); prazo maior vira dado esquecido no navegador | uma constante em `src/lib/quoteDraft.ts` |
| Onde guarda | `sessionStorage` → **`localStorage`** | É o único jeito de sobreviver a fechar a aba; a escolha fica declarada em `STORAGE_KEYS.quoteDraft.storage` (`src/lib/storageKeys.ts`), não espalhada no código | trocar `storage: 'local'` para `'session'` |
| O que continua guardado | contato, briefing, `ageMs`, `updatedAt` e até 10 ids de produto — **nenhum dado novo** | O escopo não cresce por conveniência: dado a mais é risco a mais | — |
| Rascunho da versão anterior | o que estiver em `sessionStorage` é **adotado uma vez** e apagado de lá | Ninguém perde o que digitou durante a troca de versão do site | `legacyStorage()` em `quoteDraft.ts` |
| Descartar / limpar | `clearQuoteDraft()` apaga **os dois** storages; "Limpar seleção" e a limpeza de dados pessoais continuam limpando o rascunho | Descartar de um lado só deixaria cópia ressuscitando | `clearQuoteDraft` |
| Vencido | apagado na primeira leitura, sem aviso | Rascunho velho não pode reaparecer como se fosse de hoje | `readStoredDraft()` |
| Data no futuro (relógio errado) | tratado como inválido e apagado | Idade negativa faria a faixa de idade mentir | `readStoredDraft()` |
| Aviso na tela | *"Seus dados deste formulário ficam salvos por 7 dias neste navegador (…)"* | O prazo e o lugar precisam estar escritos; a frase anterior ("24 horas nesta aba") virou mentira | `QUOTE_DRAFT_RETENTION_LABEL` |

## O que NÃO entra aqui

- O rascunho continua **local ao navegador**: não há sincronização entre dispositivos nem envio
  ao servidor. Isso é decisão de produto separada, com custo de banco e de privacidade.
- `CONTACT_DRAFT_RETENTION_LABEL` (24 horas, formulário de contato rápido) fica como está: é
  outro formulário e outra etapa.

## Evidência

- `src/lib/quoteDraft.ts` — `MAX_AGE_MS` de 7 dias, `QUOTE_DRAFT_RETENTION_LABEL`,
  `readStoredDraft()`, `draftStorage()`/`legacyStorage()` e a adoção única do rascunho antigo.
- `src/lib/storageKeys.ts` — `quoteDraft.storage: 'local'`.
- `src/lib/quoteDraft.test.ts` — testes *"o rascunho sobrevive a fechar a aba e vale pelos sete
  dias combinados"* e *"o rascunho que a versão anterior deixou na aba é adotado uma vez"*.
- `src/pages/QuotePage.context.test.tsx` — o aviso na tela cita o prazo novo (N-159).