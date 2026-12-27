# Auditoria de persuasão e LGPD (Z-298)

Data: 26/12/2026. Código conferido: `main` `123ffe150edcf5c9d6a5e24b1d27c2ccf51f13d6`.

## Veredito

A Z-298 **não está concluída**. Os dois verificadores passam, mas o aviso de privacidade não cobre
tudo, o apagamento não foi testado com conta de teste e a Z-293 (30 dias com tudo ligado), de que
ela depende, não aconteceu.

| Critério | Situação |
| --- | --- |
| `persuasion:check` e `claims:check` verdes na `main` | Atendido |
| Checklist dos 8 limites com exemplos reais | Feito abaixo; o limite 7 hoje não confere nada |
| Aviso de privacidade reflete tudo que o estúdio guarda | Não atendido |
| Apagamento testado de ponta a ponta com conta de teste | Não executado; há prova pgTAP no banco isolado de CI |

## Comandos rodados

| Comando | Resultado |
| --- | --- |
| `npm run persuasion:check` | "Limites de persuasao aprovados: 8 regras (6 de texto + 2 estruturais) em 448 arquivos de interface" |
| `npm run claims:check` | "12 afirmacoes, 11 confirmadas contra o codigo (1 provadas por ausência de código)", com aviso de 3 referências que mudaram de linha |
| `npm run test:persuasion` | 32 de 32 |
| `npm run test:claims` | 23 de 23 |
| `npx vitest run` (conta, marca, mockup, importação, login) | 16 arquivos, 113 testes |
| `npx vitest run` (aprovação, contato, calendário, SLA, gaveta) | 18 arquivos, 117 testes |
| Chromium em produção, `/privacidade` | Bloco "Pendente de preenchimento no ambiente de publicação" visível |

## Prova pgTAP

Os pgTAP **não foram rodados nesta máquina**: o download da imagem do Postgres do Supabase foi
recusado pelo proxy. A prova é a execução do CI sobre o mesmo commit:

- workflow "Isolated site database", execução `51855857870`, job `160319210216`
  ("Migrations and pgTAP"), passo "Run database contracts" (`supabase test db`): `success`.
- https://github.com/adm01-debug/Promo_Brindes_V1/actions/runs/51855857870
- O relatório `pgtap.log` fica no artefato da execução e não foi baixado (host bloqueado).

O que os testes afirmam, em `site-supabase/supabase/tests/database/brand_studio.test.sql`:

| Linhas | Prova |
| --- | --- |
| 185-194 | `export_my_data` devolve kits, identidades visuais, revistas e datas. Mockups não são conferidos |
| 214-223 | A retirada de consentimento apaga a identidade visual e põe o logo na fila de exclusão. A contagem de mockups só é conferida na segunda chamada |
| 243-252 | `erase_customer_data` remove revistas, datas e chaves de limite do titular. Kits, identidades e mockups não têm conferência própria |
| 254-259 | O logo vai para a fila de exclusão do armazenamento |

O código apaga as cinco tabelas
(`site-supabase/supabase/migrations/20261212000000_add_brand_studio_tables.sql:456-477`); a lacuna
é de teste. `customer_data_erasure.test.sql` cobre pedidos, contatos e conta, fora do estúdio.

## Os 8 limites, com exemplos do site

| Limite | Exemplo conferido | Observação |
| --- | --- | --- |
| 1. Urgência fictícia | Sem prazo publicado, a aprovação não mostra data (`src/lib/approvalLeadTime.ts:23-32`) | Atende |
| 2. Culpa ao recusar | "Agora não" (`src/components/QuoteReasonPicker.tsx:65`); "Pular esta pergunta" (`src/pages/QuizPage.tsx:384`) | Atende |
| 3. Elogio automático | Sem dado na ficha, a linha de uso não aparece (`src/lib/approvalUsage.ts:32-37`) | Atende |
| 4. Prova social inventada | A nota do Google só sai com leitura da Places API de até 30 dias (`src/lib/atendimento.ts:80-97`); `content/atendimento.json` está vazio, então nada aparece | Atende |
| 5. Dado presumido | A frase de amostra só entra no WhatsApp se a caixa for marcada (`src/lib/whatsappContact.ts:94`, `src/components/QuoteDrawer.tsx:494`) | Atende |
| 6. Consentimento disfarçado | A autorização do logo nasce desmarcada (`src/components/brand/LogoUpload.tsx:50` e `:155`) | Atende |
| 7. Saída de experiência | Há saída em `src/pages/QuizPage.tsx:386`, `SwipePage.tsx:532` e `StudioPage.tsx:89` | **O verificador não confere nada**: nenhum componente declara `data-experiencia` (só a constante em `shared/persuasionLimits.ts:88`) |
| 8. Rótulo de resultado negativo | Busca dos seis termos em `QuizPage.tsx`, `SwipePage.tsx`, `ShareResult.tsx` e `SwipeCard.tsx`: nenhum resultado | O verificador só alcança `ShareResult.tsx` (o filtro é pelo nome do arquivo) |

Os exemplos são uma amostra conferida à mão, não uma revisão de todas as telas.

## O que o estúdio guarda e o que o aviso diz

| Dado | Aviso (`src/pages/PrivacyPage.tsx:83`, §4) | Apagamento |
| --- | --- | --- |
| Identidade visual, logo, data do consentimento | Declarado | Apaga e enfileira o arquivo |
| Kits (itens, caixa, mensagem livre) | Declarado como "kits de brindes" | Apaga |
| Revistas, contagem de aberturas | Diz que guarda "apenas a contagem" | Apaga |
| Revistas: data da última abertura e contagem por dia (`last_open_at`, `open_days`) | **Não declarado** | Apaga com a revista |
| Mockups | Declarado | Apaga e enfileira o arquivo |
| Datas da empresa | Declarado | Apaga |
| Chaves de limite com o identificador da conta (`site_rate_limits`) | **Não declarado** | Só no apagamento da conta; não há expurgo por prazo na `main` |
| Rascunho da marca no navegador (`brand-kit-draft`, `src/lib/brandKit.ts:5`) | **Não declarado** no aviso; a tela de envio informa | Pela própria tela ou limpando os dados do site. Só acontece com o estúdio ligado |

## Achados, por impacto

1. Produção mostra razão social, inscrição fiscal e nome do encarregado como pendentes
   (`src/lib/controllerIdentity.ts:17-24`). Depende de dados do dono (D8-1 e D8-2).
2. `export_my_data` na `main` não devolve os recibos de consentimento. A correção está na PR #797
   (`20261218073000_include_consent_receipts_in_export.sql`), aguardando o dono.
3. `site_rate_limits` não tem expurgo por prazo. A correção está na mesma PR #797
   (`20261218100000_purge_site_rate_limits_on_retention.sql`).
4. O aviso não cita `last_open_at`, `open_days`, o rascunho local da marca nem o envio do CNPJ à
   BrasilAPI (`api/cnpj.ts:131`). Mudar o aviso sobe a versão e pede migration (regra 8).
5. Logo e imagem de mockup expiram em 30 dias (detalhe em `docs/plano-z/relatorio-bloco-i.md`). O
   aviso informa o prazo dos arquivos; o defeito é de produto.

## Para concluir a Z-298

- Do dono: dados do controlador e do encarregado; decisão sobre a PR #797; uma conta de teste em
  ambiente de Preview e autorização para executar o apagamento administrativo nela.
- Do tempo: a janela de 30 dias da Z-293.
- De código: declarar `data-experiencia` nas experiências, completar as conferências do pgTAP do
  estúdio e atualizar o aviso.
