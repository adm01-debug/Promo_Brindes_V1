# Regras de negócio — confirmação do pedido de orçamento (e-mail e WhatsApp)

> Regra humana registrada em 01/12/2026 por delegação escrita do dono (decisão D5,
> `docs/decisoes/2026-12-01-decisoes-delegadas.md`, PR #330). Só registra o que o código já faz.

## 1. O que o sistema faz e para quem (1 parágrafo)

Depois que o cliente envia um pedido de orçamento, o site manda uma confirmação de recebimento
por e-mail (sempre que houver provedor configurado) e, se o cliente autorizou, por WhatsApp.
A confirmação é um **resumo com protocolo**, não a cópia integral do briefing. A íntegra fica na
Área do Cliente (`/minha-conta`).

## 2. Atores / perfis e o que cada um pode fazer
| Perfil | Pode | Não pode |
|---|---|---|
| Cliente que enviou o pedido | Receber o resumo no e-mail informado; receber o template no WhatsApp se marcou a autorização específica; ver a íntegra na Área do Cliente | Receber observações livres, telefone, e-mail de contato ou anexos no corpo da mensagem |
| Worker da fila (`api/notifications.ts`) | Montar e enviar o resumo pelos provedores configurados | Incluir campo fora da lista do item 5 |

## 3. Entidades principais e o que significam (glossário do negócio)
| Termo | Significa | Tabela/arquivo |
|---|---|---|
| Confirmação | Mensagem de recebimento com protocolo | `api/notifications.ts` (`sendEmail`, `sendWhatsApp`) |
| Protocolo | Identificador curto do pedido mostrado ao cliente | `NotificationJob.protocol` |
| Contexto estruturado | Campos de escolha fechada do briefing, mais **dois textos livres do cliente**: o nome da ação e o nome da data especial | `confirmationContext()` em `api/notifications.ts` |
| Nome da ação | Texto curto informado pelo cliente (até 100 caracteres), sempre escapado no HTML | `briefing.actionName` (`safeText(..., 100)`) |
| Nome da data especial | Texto livre (até 120 caracteres) que chega em `campaign.occasion.name`; o front o preenche a partir do parâmetro de URL `ocasiao_nome` (`src/lib/campaignBrief.ts`, `occasionCatalogUrl`), e a API só valida o tamanho, sem lista fechada (`api/_lib/contracts.ts`, `campaign.occasion.name`, 1–120). Sai no e-mail como "Data especial: …", escapado no HTML | `campaign.occasion.name` (`safeText(..., 120)` em `api/notifications.ts`) |

## 4. Ciclo de vida / estados e transições permitidas

Sem mudança: segue a fila de notificação descrita em `docs/agentes/regras-dominio.md`.

## 5. Regras de cálculo (fórmulas, arredondamento, moeda, impostos, comissões, descontos máximos)

**Corpo do e-mail = só isto:**

- protocolo e empresa;
- itens: nome, quantidade, código, cor e a marcação "alternativa para comparar" (e o kit, quando houver);
- contexto estruturado: recebimento desejado, **data especial** (nome em texto livre do cliente,
  até 120 caracteres, escapado, mais a data), momento, público, escala, estilo,
  **nome da ação** (texto curto do cliente, até 100 caracteres, escapado), faixa de verba,
  data do evento, flexibilidade, canal de retorno e status da marca;
- o link "Acompanhar meus orçamentos" para a Área do Cliente.

**Nunca no corpo:** observações livres (`contact.notes`), telefone, e-mail de contato, anexos.

**WhatsApp:** só com o opt-in específico marcado no pedido; template com exatamente três
parâmetros: nome, protocolo e empresa.

## 6. Prazos, limites e quotas (ex.: expira em 7 dias, máximo 3 tentativas, limite por plano)

- Nome da ação: até 100 caracteres (`safeText(raw.actionName, 100)`).
- Nome da data especial: até 120 caracteres (`api/_lib/contracts.ts` na entrada; `safeText(..., 120)` no worker).

## 7. Integrações: o que entra, o que sai, o que acontece se falhar

- Resend (e-mail) e WhatsApp Cloud API (template). Falha e retentativa seguem a fila; não muda aqui.

## 8. Exceções comerciais e decisões já tomadas (o que NÃO mudar e por quê)

- **Resumo, não cópia integral (D5).** Motivo: minimização de dado (LGPD). E-mail e WhatsApp saem do
  controle do site e podem ser encaminhados; texto livre pode ter dado pessoal de terceiros.
- Evidência: `api/notifications.ts` (`confirmationContext`, `sendEmail` com a frase "As observações
  livres e os dados de contato ficam apenas na área privada"; `sendWhatsApp` com contactName, protocol
  e company); `src/pages/QuotePage.tsx` (tela de sucesso e checkbox do WhatsApp); `src/pages/PrivacyPage.tsx`.
- Os dois textos livres que vão ao corpo (nome da ação e nome da data especial) podem trazer dado
  pessoal digitado pelo cliente. A D5 mantém os dois como estão no código ("fica como está"); a
  minimização vale para observações, telefone, e-mail e anexos. Quem mexer nesses campos trata os
  dois do mesmo jeito: limite de tamanho e escape no HTML.
- Teste de regressão: `tests/api/notifications.test.ts`, caso "D5: confirmação por e-mail nunca leva o
  telefone do contato e escapa os textos livres" (telefone `(11) 98888-7777` fora de `text` e `html`;
  `actionName` `<b>x</b>` sai como `&lt;b&gt;x&lt;/b&gt;`; `campaign.occasion.name` `<i>y</i>` sai
  como `&lt;i&gt;y&lt;/i&gt;`).

## 9. Dúvidas em aberto

- Nenhuma nesta regra.
