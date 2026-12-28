# Decisão registrada — 26/12/2026: desligamento da v1 dos webhooks de entrada (E-042)

## Fonte da delegação

Nenhuma: **esta é decisão do próprio dono**, dada nesta sessão quando a PR da v2 foi aberta com a
data em aberto. A pergunta foi se confirmava 01/07/2027 como `Sunset` ou se preferia só o aviso de
descontinuação sem data. A resposta foi *"Confirmar 01/07/2027"*.

O registro existe porque a data entra no código como cabeçalho HTTP público, lido por provedor
externo, e regra 8 do `AGENTS.md` manda que mudança de contrato público e de arquitetura fique com
o dono.

## O problema

A v2 dos webhooks de entrada existe para parar reentrega infinita: Svix (Resend) e Meta (WhatsApp)
reentregam em backoff **qualquer** resposta fora de 2xx, para sempre. Na v1, todo defeito permanente
do payload — formato fora do contrato do provedor, `created_at` que não é data — responde 400, então
um corpo que nunca vai passar fica preso na fila competindo com evento bom. Na v2 o site confirma o
recebimento (`200 { ok: true, applied: false, reason }`), registra o motivo no log e a fila anda.

Tendo sucessora, a v1 precisa avisar que será desligada — senão nunca sai do ar, porque quem a usa
não tem como saber que há outra. Mas a data não podia ser escolhida pelo agente: desligar a v1
quebra integração de provedor externo em produção.

## O que ficou decidido

| Item | Decisão | Motivo | Volta atrás |
| --- | --- | --- | --- |
| `Sunset` da v1 | **01/07/2027** (`Thu, 01 Jul 2027 00:00:00 GMT`, RFC 8594) | Confirmado pelo dono. Prazo de ~6 meses, maior que os 90 dias do contrato de entrada (D26), porque trocar a versão depende de reconfigurar o provedor externo, não do site | `V1_SUNSET` em `api/_lib/webhookVersion.ts` |
| `Deprecation` | `@1798761600` (RFC 9745) = 2027-01-01T00:00:00Z | Data a partir da qual o aviso vale | `V1_DEPRECATION`, mesmo arquivo |
| Onde o aviso aparece | toda resposta v1 — sucesso e erro — **exceto** o 400 de versão desconhecida | Versão desconhecida não é v1: anunciar descontinuação ali confundiria | `webhookVersionHeaders` |
| v2 | não leva `Deprecation` nem `Sunset` | É a versão corrente | idem |
| Enquanto a v1 vive | continua **inteira**: mesmo status, mesmo corpo, mesma RPC, nos três apelidos (sem cabeçalho, `v1`, `1`) | Compatibilidade retroativa é o ponto do versionamento; o aviso não pode vir junto com mudança de comportamento | — |

## O que NÃO entra aqui

- **O desligamento em si.** Esta decisão fixa a data do aviso, não remove a v1. Tirar a v1 do ar é
  PR própria, depois de confirmar que nenhum provedor configurado ainda a usa — a medida é o log
  `site_webhook_version_used`, que registra `{ provider, version }` a cada requisição.
- **Os webhooks de saída** (`api/_lib/commercialTeamAlerts.ts`, `api/_lib/operationalAlerts.ts`),
  que mandam `"version": "v1"` no corpo. Continuam em v1 e sem data: lá o consumidor é interno, e
  uma v2 de saída é outra decisão.
- **Mudança no formato do evento.** A v2 recebe exatamente o mesmo payload da v1; o que muda é só a
  resposta a defeito permanente. Um formato novo de provedor entraria como apelido novo em
  `VERSION_ALIASES` e `case` novo no `switch` de cada handler.

## Evidência

- `api/_lib/webhookVersion.ts` — `WebhookEventVersion = 'v1' | 'v2'`, `VERSION_ALIASES`,
  `V1_DEPRECATION`, `V1_SUNSET` e `webhookVersionHeaders`.
- `api/notification-events-resend.ts` e `api/notification-events-whatsapp.ts` —
  `acknowledgePermanentDefect` e o `switch` exaustivo por versão.
- `tests/api/contracts/webhook-version.contract.test.ts` — os três apelidos da v1 respondendo o
  corpo de sempre **com** os dois cabeçalhos; a v2 sem nenhum dos dois; o mesmo corpo defeituoso
  saindo 400 na v1 e `200 applied:false` na v2; versão desconhecida sem cabeçalho de descontinuação.
- `docs/CONTRATOS_API.md` — seção "Webhooks de entrada (`X-Webhook-Version`)".
