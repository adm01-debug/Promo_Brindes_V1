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

**v1** — um erro por resposta, congelado byte a byte em `tests/fixtures/api/v1/lead-errors.json`
(36 casos, gravados antes de qualquer mudança do bloco 1; teste `tests/api/contracts/backward-compatibility.contract.test.ts`):

```json
{ "error": "invalid_request", "message": "O campo nome deve ter entre 2 e 100 caracteres." }
```

**v2** — erro de campo responde **422** com todos os campos recusados, na mesma ordem de validação:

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

- `message` é sempre a mensagem do primeiro erro, idêntica à da v1.
- `field` é o caminho no payload (`contact.email`, `items[1]`, `consent`, `briefing.budgetScope`).
- `code` ∈ `required`, `invalid_type`, `invalid_format`, `invalid_value`, `out_of_range`, `below_minimum`, `duplicate`, `empty`, `consent_required`.
- Erro de **forma** do corpo (JSON inválido, raiz que não é objeto) continua **400** `invalid_request`, sem `fields`.
- Erros que não são de campo mantêm status e código nas duas versões: 403 `origin_not_allowed`,
  409 `idempotency_key_mismatch`, 413 `payload_too_large`, 415 `unsupported_media_type`, 429, 503.
- Toda resposta de erro leva `Cache-Control: no-store`.

Matriz de contrato da v2: `tests/api/contracts/validation-matrix.contract.test.ts`.

## Descontinuação da v1

A v1 **não** está desligada nem tem data de fim. Ela responde `Deprecation: true` em toda resposta
(sucesso e erro) para avisar que a v2 é a versão corrente; a v2 não leva esse cabeçalho.

- `Sunset` só é enviado quando a data de desligamento está acordada em `CONTRACT_V1_SUNSET`
  (formato HTTP-date, ex. `Sun, 01 Mar 2026 00:00:00 GMT`). Sem a variável, nenhum desligamento
  é prometido e o cabeçalho não é inventado.
- Cada requisição registra `site_contract_version_used` com `{ version, endpoint }`
  (Vercel → Logs) — é a medida de quanto tráfego ainda depende da v1. Nunca inclui payload,
  origem ou dado de contato.

Código: `contractVersionHeaders` e `resolveContractVersion` em `api/_lib/contractVersion.ts`;
o cabeçalho é aplicado em `handleLeadRequest` (`api/_lib/leadHandler.ts`) e em
`sendApiError`/`sendApiErrorResponse` (`api/_lib/apiError.ts`).

Desligar a v1 é decisão do dono e exige aviso prévio, `CONTRACT_V1_SUNSET` configurado e PR própria.

## Webhooks de saída

Todo corpo enviado pelo site carrega `"version": "v1"` como primeiro campo (aditivo; os demais campos não mudam):

- Alerta comercial (`api/_lib/commercialTeamAlerts.ts`, eventos `quote_request_submitted`, `contact_request_submitted`, `adjustment_requested`).
- Alerta operacional (`api/_lib/operationalAlerts.ts`, `{ version, event, occurredAt, details }`).

Consumidor que ignora campo desconhecido continua funcionando. Uma mudança incompatível vira `v2` com PR e aviso.
