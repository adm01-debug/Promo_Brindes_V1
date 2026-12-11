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
ausente, `v1` ou `1` = v1, o formato que já está em produção; qualquer outro valor =
`400 unsupported_webhook_version`, sem chamar o banco. Vale para
`POST /api/notification-events-resend` e `POST /api/notification-events-whatsapp`.

O despacho por versão fica em `applyResendEvent(payload, version)` e
`applyWhatsAppEvent(payload, version)`; assinatura, limite de corpo e resposta HTTP não se
repetem no caso novo. Cada requisição registra `site_webhook_version_used` com
`{ provider, version }` — só isso, nunca payload. Código: `api/_lib/webhookVersion.ts`.
