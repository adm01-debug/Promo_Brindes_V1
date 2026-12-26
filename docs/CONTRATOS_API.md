# Contratos da API do site — versões e envelope de erro

Política definida no bloco 1 do `docs/PLANO_CORRECOES_190_ETAPAS_20261122.md` (E-036 a E-044).
Código: `api/_lib/apiError.ts`, `api/_lib/contractVersion.ts`, `api/_lib/contracts.ts`.

## Versão de entrada (`X-Contract-Version`)

| Cabeçalho | Versão | Uso |
| --- | --- | --- |
| ausente, `v1` ou `1` | v1 | Comportamento histórico. Padrão para qualquer cliente antigo. |
| `v2` ou `2` | v2 | O site envia sempre `v2` (`src/lib/http.ts`). |
| qualquer outro valor | — | `400 unsupported_contract_version`. |

Hoje a versão vale para `POST /api/quote-requests` e `POST /api/contact-requests`.

## Envelope de erro

Ambas as versões respondem o **mesmo envelope** (E-004): erro de campo é **422 `validation_failed`** com
`fields[]`, e só forma do corpo fica em **400**. A diferença da v1 está nos cabeçalhos de descontinuação
(E-044) e no `Deprecation` — o corpo não é mais dividido entre versões.

```json
{
  "error": "validation_failed",
  "message": "O campo nome deve ter entre 2 e 100 caracteres.",
  "fields": [{ "field": "contact.name", "code": "out_of_range", "message": "O campo nome deve ter entre 2 e 100 caracteres." }]
}
```

A matriz de casos do fluxo de lead continua congelada em `tests/fixtures/api/v1/lead-errors.json`
(36 casos, gravados antes do bloco 1). O teste `tests/api/contracts/backward-compatibility.contract.test.ts`
exige que **só** os casos de erro de campo tenham mudado de 400 para 422 — forma do corpo, `content-type`,
origem, idempotência e consentimento mantêm status e mensagem.

**v2** — mesma regra, com **todos** os campos recusados na mesma ordem de validação:

```json
{
  "error": "validation_failed",
  "message": "O campo items[0].quantity é inválido.",
  "fields": [
    { "field": "items[0].quantity", "code": "out_of_range", "message": "O campo items[0].quantity é inválido." },
    { "field": "contact.name", "code": "required", "message": "O campo nome deve ter entre 2 e 100 caracteres." }
  ]
}
```

- `message` é sempre a mensagem do primeiro erro, idêntica à mensagem histórica.
- `field` é o caminho no payload (`contact.email`, `items[1]`, `consent`, `briefing.budgetScope`).
- `code` ∈ `required`, `invalid_type`, `invalid_format`, `invalid_value`, `out_of_range`, `below_minimum`, `duplicate`, `empty`, `consent_required`.
- Erro de **forma** do corpo (JSON inválido, raiz que não é objeto) continua **400** `invalid_request`, sem `fields`.
- Erros que não são de campo mantêm status e código nas duas versões: 403 `origin_not_allowed`,
  409 `idempotency_key_mismatch`, 413 `payload_too_large`, 415 `unsupported_media_type`, 429, 503.
- Toda resposta de erro leva `Cache-Control: no-store`.

Matriz de contrato da v2: `tests/api/contracts/validation-matrix.contract.test.ts`.

### O mesmo envelope em todos os endpoints com corpo

Desde 25/12/2026 a forma `{ error, message, fields[] }` vale para **todo** endpoint que lê corpo,
não só o fluxo de lead. O tradutor único de erro do Zod para `fields[]` é
`fieldsFromZodError` (`api/_lib/schemas/zodFields.ts`) — é ele que decide o `code` de cada campo, e
não o texto da mensagem do Zod (que vem em inglês do próprio Zod quando o endpoint não tem mensagem
própria). Regra do `code`, nesta ordem: chave ausente → `required`; valor vazio (`null`, string só de
espaço, lista vazia) → `empty`; depois o código do issue (`invalid_type`, `invalid_format`,
`too_small` de número → `below_minimum`, demais limites → `out_of_range`, resto → `invalid_value`).

Dois endpoints mantêm o `error` de domínio em vez de `validation_failed`, porque
`src/lib/visitorErrors.ts` mapeia esses códigos para frases específicas na tela:

| Endpoint | `error` no 422 | `fields[]` |
| --- | --- | --- |
| `POST /api/briefing-assets` | `invalid_briefing_asset` | sim |
| `POST /api/customer-proposals` | `invalid_proposal` | sim (mais o `field` legado no topo) |
| Demais endpoints com schema | `validation_failed` | sim |

`api/shared-selections.ts` mantém de propósito os códigos `invalid_shared_selection` /
`invalid_shared_selection_action` e os **status** de hoje (422 para `action` e `items`, 400 para `token`
e `managementToken`), e agora leva `fields[]` em toda recusa de campo. O schema do envelope está em
`api/_lib/schemas/sharedSelection.ts`; a validação profunda de cada referência segue em
`api/_lib/sharedSelections.ts`, e o campo dessas recusas sai de uma tabela por código de erro.
Com isso a lista `VALIDACAO_MANUAL` de `tests/api/contracts/schema-coverage.contract.test.ts` está
**vazia**: nenhum endpoint com corpo fica sem schema, e um endpoint novo sem schema quebra o teste.

Contratos por endpoint:
`tests/api/contracts/zod-fields.contract.test.ts` (o tradutor de `code`),
`tests/api/contracts/signed-tokens.contract.test.ts` (campaign-token, approval-token),
`tests/api/contracts/ai-endpoints.contract.test.ts` (cnpj, ideas, kit-ai, search-intent),
`tests/api/contracts/webhook-version.contract.test.ts` (compatibilidade retroativa dos webhooks),
`tests/api/contracts/schema-coverage.contract.test.ts` (nenhum endpoint sem validação).

Dois contratos de propósito, provados nos testes acima e que **não** devem virar 422:

- `GET|POST /api/search-intent` degrada para `200 { groups: [], inScope: true, source: 'fallback' }`
  quando o corpo não bate com o schema — a busca não pode parar por causa de um campo torto.
- `POST /api/cnpj` com `cnpj` vazio sai `invalid_format` (não `empty`), porque o schema não tem `.min`
  e quem recusa é `isValidCnpj`.

## Descontinuação da v1

A v1 segue funcionando, mas está depreciada desde 01/12/2026 (decisão D26,
`docs/decisoes/2026-12-01-decisoes-delegadas.md`). Toda resposta v1 — sucesso e erro, exceto o 400 de
versão desconhecida — leva `Deprecation: @1796083200` (RFC 9745; o epoch é 2026-12-01T00:00:00Z) e
`Sunset: Mon, 01 Mar 2027 00:00:00 GMT` (RFC 8594). A v2 não leva nenhum dos dois.

- Desligar a v1 depende de 4 amostragens semanais dos logs entre 01/02 e 01/03/2027: sem v1 de
  origem permitida nas quatro, uma PR própria desliga; havendo, o `Sunset` vai +90 dias (nova PR,
  decisão do dono).
- Cada requisição de **origem permitida** registra `site_contract_version_used` com
  `{ version, endpoint }` (Vercel → Logs) — é a medida de quanto tráfego ainda depende da v1. O
  registro fica depois da checagem de origem, para não contar robô ou origem não autorizada como
  uso real. Nunca inclui payload, origem ou dado de contato.

Código: `contractVersionHeaders` e `resolveContractVersion` em `api/_lib/contractVersion.ts`;
o cabeçalho é aplicado em `handleLeadRequest` (`api/_lib/leadHandler.ts`) e em
`sendApiError`/`sendApiErrorResponse` (`api/_lib/apiError.ts`).

Desligar a v1 é decisão do dono e exige aviso prévio e PR própria, depois das 4 amostragens acima.

## Webhooks de saída

Todo corpo enviado pelo site carrega `"version": "v1"` como primeiro campo (aditivo; os demais campos não mudam):

- Alerta comercial (`api/_lib/commercialTeamAlerts.ts`, eventos `quote_request_submitted`, `contact_request_submitted`, `adjustment_requested`).
- Alerta operacional (`api/_lib/operationalAlerts.ts`, `{ version, event, occurredAt, details }`).

Consumidor que ignora campo desconhecido continua funcionando. Uma mudança incompatível vira `v2` com PR e aviso.

## Webhooks de entrada (`X-Webhook-Version`)

Formato do evento recebido de provedor externo (E-042). Cabeçalho `X-Webhook-Version`:
ausente, `v1` ou `1` = **v1**; `v2` ou `2` = **v2**; qualquer outro valor =
`400 unsupported_webhook_version`, sem chamar o banco. Vale para
`POST /api/notification-events-resend` e `POST /api/notification-events-whatsapp`.

### v1 e v2

As duas aplicam o **mesmo evento**, com a mesma assinatura, o mesmo limite de corpo e a mesma RPC. A
diferença é o que se faz com **defeito permanente** do payload — aquele que toda reentrega do mesmo
corpo repetiria:

| Situação | v1 | v2 |
| --- | --- | --- |
| Evento aplicado | `200 { ok: true, applied }` | igual |
| Payload fora do formato do provedor | `400 invalid_payload` | `200 { ok: true, applied: false, reason: 'invalid_payload' }` |
| `created_at` que não é data (Resend) | `400 invalid_event_timestamp` | `200 { ok: true, applied: false, reason: 'invalid_event_timestamp' }` |
| JSON que não parseia | `400 invalid_json` | igual (defeito de transporte: o reenvio pode chegar inteiro) |
| Assinatura inválida | `401 invalid_signature` | igual, antes de qualquer parse |
| Falha transitória do banco | `500 apply_failed` | igual (5xx pede reentrega, e é isso que se quer) |

Por que a v2 existe: Svix e Meta reentregam em backoff **qualquer** resposta fora de 2xx. Um corpo que
nunca vai passar fica preso nessa fila para sempre, competindo com evento bom. Na v2 o site confirma o
recebimento, registra `site_notification_event_rejected` no log e a fila anda.

### Descontinuação da v1

Toda resposta v1 — sucesso e erro, exceto o 400 de versão desconhecida — leva `Deprecation:
@1798761600` (RFC 9745; epoch = 2027-01-01T00:00:00Z) e `Sunset: Thu, 01 Jul 2027 00:00:00 GMT`
(RFC 8594). A v2 não leva nenhum dos dois. O prazo é mais longo que o do contrato de entrada porque
trocar a versão depende de reconfigurar o provedor externo, não do site.

A data foi **confirmada pelo dono em 26/12/2026**
(`docs/decisoes/2026-12-26-sunset-v1-webhooks-de-entrada.md`). Ela fixa o aviso, não o desligamento:
tirar a v1 do ar é PR própria, depois de conferir no log `site_webhook_version_used` que nenhum
provedor configurado ainda a usa. Até lá a v1 segue inteira: `tests/api/contracts/webhook-version.contract.test.ts`
exige, em cada webhook, que os três apelidos da v1 respondam o mesmo status e o mesmo corpo de sempre,
com o aviso nos cabeçalhos, e que o mesmo corpo defeituoso receba 400 na v1 e 200 `applied:false` na v2.

A versão é resolvida **antes** de ler o corpo: versão desconhecida com payload fora do formato responde
`unsupported_webhook_version`, não `invalid_payload` — é o que o provedor precisa para saber que o
problema é a versão. Todo corpo de erro 400 destes dois webhooks leva `message` além de `error` (o 401
`invalid_signature` não leva). Os apelidos aceitos ficam em `VERSION_ALIASES`
(`api/_lib/webhookVersion.ts`): uma versão nova é uma linha ali e um `case` no `switch` de cada
handler, que é exaustivo e quebra o typecheck se faltar.

O despacho por versão fica em `applyResendEvent(payload, version)` e
`applyWhatsAppEvent(payload, version)`; assinatura, limite de corpo e resposta HTTP não se
repetem no caso novo. Cada requisição registra `site_webhook_version_used` com
`{ provider, version }` — só isso, nunca payload. Código: `api/_lib/webhookVersion.ts`.
