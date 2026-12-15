# Reverificação cética — plan-review-20260912: gate permanente, ressalvas e chave fictícia (29/11/2026)

> Papel: CÉTICO. Tenta refutar as conclusões de outro agente para os três itens abaixo,
> lidas contra o código de hoje (`main`, HEAD local `3a436b1`/`origin/main`, 28/11/2026, mais
> commits locais de reverificação). Base da auditoria anterior: `a9dab6d` (20/11). Fonte dos
> itens: `docs/audits/plan-review-20260912/README.md` (auditoria de 12/09/2026). Todas as três
> conclusões do outro agente foram dadas como IMPLEMENTADO. Nenhuma foi refutada.

## doc:docs/audits/plan-review-20260912/README.md#16 — "ainda não integram o gate permanente" (README.md:42)

**Conclusão do outro agente:** IMPLEMENTADO — os cenários B01-B06 viraram testes permanentes;
o README continua dizendo que não (texto defasado).

**Tentativa de refutação:** tentei achar algum dos seis testes desativado, fora do `check` ou
excluído do vitest, o que manteria a frase do README correta.

- Os seis testes existem e não estão em `.skip`/`.fixme`:
  - B01 `e2e/smoke.spec.ts:670` ("envio confirmado remove contato e consentimento do rascunho
    da aba").
  - B02 `tests/api/lead-requests.test.ts:304` ("mantém no briefing produto publicado com
    mínimo ainda não confirmado").
  - B03 `tests/api/catalog-validation.test.ts:36` e `:41` ("não aceita uma cor legada que não
    está mais publicada" / variante inexistente → `422 catalog_variant_unavailable`).
  - B04 `e2e/smoke.spec.ts:1417` ("falha ao trocar de orçamento nunca mantém dados e ações da
    rota anterior").
  - B05 `e2e/smoke.spec.ts:999` ("evento passado recebe erro no campo e não chama a API").
  - B06 `e2e/smoke.spec.ts:1381` (mostra "Validade encerrada em 01/01/2020").
- `package.json:29` — `"check"` roda `npm run test` (= `"vitest run"`, `package.json:24`) e
  depois `npm run test:e2e` (= `playwright test --project=desktop-chromium
  --project=mobile-chromium`, `package.json:27`), entre ~30 outros scripts.
- `vite.config.ts:40` — `test.exclude` do vitest é só `['e2e/**', 'node_modules/**',
  'dist/**']`; não exclui `tests/api/**`, então `npm run test` pega os dois testes de API.
- `.github/workflows/quality.yml:90` — `run: npm run check` no job `validate` (o mesmo job que
  bloqueia o merge).
- Os seis testes já existiam antes da base de 20/11: `git show a9dab6d:e2e/smoke.spec.ts` já
  continha "envio confirmado remove contato…" (linha 595), "evento passado recebe erro no
  campo…" (linha 924), "Validade encerrada em 01/01/2020" (linha 1298) e "falha ao trocar de
  orçamento…" (linha 1334). Não é uma correção recente; o gate já existia em 20/11 e o README
  de 12/09 nunca foi atualizado para refletir isso.

**Veredito:** MANTIDO. Estado correto: IMPLEMENTADO — os cenários B01-B06 são testes
permanentes que rodam dentro de `npm run check`, por sua vez executado pelo job obrigatório
`validate` do `quality.yml`. A única pendência real é textual: o README da pasta de evidências
de 12/09 (`docs/audits/plan-review-20260912/README.md:42`) ainda afirma o contrário.

## doc:docs/audits/plan-review-20260912/README.md#17 — ressalva sobre evento passado/troca de orçamento (README.md:38-40)

**Conclusão do outro agente:** IMPLEMENTADO — ressalva metodológica coerente com o código;
"o isolamento por `auth.uid` não foi relido no SQL nesta tarefa" (lacuna deixada aberta).

**Tentativa de refutação:** fiz exatamente a verificação que o outro agente deixou em aberto —
reler a RPC `get_my_quote_request` no SQL para ver se o isolamento por conta é real ou só
assumido pela ressalva.

- `api/_lib/contracts.ts:171-173` — `deadline()` lança `'O prazo não pode estar no passado.'`
  quando `normalized < businessCalendarDate()`; é o contrato real citado pela ressalva do
  README ("o contrato real rejeita a data").
- `src/lib/customerAccount.ts:129` chama `requireClient().rpc('get_my_quote_request', {
  p_request_id: id })`; cobertura em `src/lib/customerAccount.rpc.test.ts`.
- Definição vigente da RPC —
  `site-supabase/supabase/migrations/20261122110000_add_pii_read_audit.sql:117-160` (última
  `create or replace function public.get_my_quote_request`, redefinida 6 vezes desde
  `20260909180000_create_customer_quote_portal.sql`, sempre mantendo a mesma cláusula de
  isolamento):
  ```
  v_user_id uuid := auth.uid();
  ...
  select * into v_request from site_private.quote_requests request
  where request.id = p_request_id and request.customer_user_id = v_user_id and request.status <> 'spam';
  if not found then return null; end if;
  ```
  Isso é isolamento real por conta no SQL, não só na UI: uma conta autenticada com `auth.uid()`
  diferente do `customer_user_id` do orçamento recebe `null` (tratado pela UI como "não
  encontrado"), e sem `auth.uid()` a função recusa com `authentication_required` antes de
  qualquer consulta. A função é `security definer`, então o isolamento depende inteiramente
  dessa cláusula — e ela está presente na versão vigente.
- A ressalva do README é textualmente exata: a simulação em `reproduce.mjs` navega no mesmo
  componente/conta (não cria duas contas autenticadas), então não é ela que prova o
  isolamento — é a cláusula SQL acima. O README não afirma o oposto; só avisa que a simulação,
  por si, não prova.

**Veredito:** MANTIDO. Estado correto: IMPLEMENTADO — a ressalva é metodologicamente correta
e, além disso, a lacuna que o outro agente deixou aberta ("isolamento por `auth.uid` não
relido no SQL") foi fechada nesta tarefa: o isolamento por conta é real na RPC vigente, com
evidência de arquivo:linha em vez de suposição.

## doc:docs/audits/plan-review-20260912/README.md#18 — não reutilizar o ambiente com chave fictícia como atendimento (README.md:36)

**Conclusão do outro agente:** IMPLEMENTADO — é uma orientação; a chave fictícia não dá acesso
real.

**Tentativa de refutação:** procurei algum tratamento especial dessa chave no código da
aplicação (o que a tornaria funcional de verdade, e não apenas uma orientação de procedimento)
e verifiquei se o texto do README ainda corresponde ao que o repositório usa hoje.

- `docs/audits/plan-review-20260912/README.md:23` usa
  `VITE_SITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_playwright_test`.
- A mesma string literal aparece em exatamente dois outros lugares do repositório, ambos de
  teste: `playwright.config.ts:21` (comando do `webServer` do E2E) e
  `.github/workflows/quality.yml:98` (variável de ambiente do job `cross-browser`, etapa de
  budget de performance). Não aparece em nenhum arquivo de produção (`.env.example`, `vercel.json`,
  `api/`, `src/lib/siteSupabaseConfig.ts`).
- `grep -rn "playwright_test" src/ api/ shared/` = 0 ocorrências: nenhum código da aplicação
  trata essa string como caso especial (nem um "modo mock" condicionado a ela); se fosse uma
  chave real do projeto Supabase, uma chamada autenticada com ela se comportaria como qualquer
  outra chave — ela não abre nenhuma porta adicional nem é tratada como chave verdadeira em
  lugar nenhum do código.
- `docs/audits/plan-review-20260912/reproduce.mjs:9-11` reforça a mesma cautela por outro
  caminho: lança `Error('Este diagnóstico só pode usar um servidor local.')` se o host não for
  `localhost`/`127.0.0.1`/`[::1]` — mesmo com a chave fictícia, o script se recusa a apontar
  para qualquer ambiente que não seja o servidor de desenvolvimento local.
- Limite desta verificação: não há acesso de gestão ao projeto Supabase isolado
  (`xlzmclcjdncjfdrjxclt`) nesta sessão (ferramentas MCP de leitura/gestão deste projeto não
  estão disponíveis aqui) para confirmar por fora do repositório que essa string nunca foi
  cadastrada como chave publicável real desse projeto. A inferência fica apoiada no padrão de
  uso consistente em todo o repositório (sempre como chave de teste, nunca em caminho de
  produção) e no formato do valor (sufixo `_playwright_test`, não uma chave gerada pelo
  Supabase).

**Veredito:** MANTIDO. Estado correto: IMPLEMENTADO — a orientação do README é consistente com
o único uso real dessa chave no repositório (E2E/CI local), que não concede acesso de
atendimento; ressalva de alcance registrada no limite acima (sem MCP de gestão do projeto
isolado nesta sessão).

## Resumo

| ID | Veredito do cético | Estado correto |
|---|---|---|
| README.md#16 (gate permanente / texto defasado) | MANTIDO | IMPLEMENTADO |
| README.md#17 (ressalva evento passado / troca de orçamento) | MANTIDO | IMPLEMENTADO |
| README.md#18 (chave fictícia, procedimento) | MANTIDO | IMPLEMENTADO |

Nenhuma conclusão foi refutada no mérito. No item #17, a lacuna que o outro agente deixou
aberta (isolamento por `auth.uid` não relido no SQL) foi fechada nesta tarefa, com a cláusula
`where ... and request.customer_user_id = v_user_id` da RPC vigente
(`20261122110000_add_pii_read_audit.sql:132`) como evidência de que o isolamento é real, não
apenas assumido pela ressalva.
