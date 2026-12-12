# Runbook — release banco isolado → aplicação → smoke

Escopo exclusivo: GitHub `adm01-debug/Promo_Brindes_V1`, Supabase
`xlzmclcjdncjfdrjxclt` e Vercel `promo-brindes-2027/promo-brindes-v1`. O catálogo/banco do Promo
Gifts não participa deste pipeline.

## Ordem protegida

1. O PR só pode entrar em `main` após `validate`, `cross-browser`, `Migrations and
   pgTAP` e `Build structural Graphify map` passarem. A proteção **não** exige branch
   atualizada (`strict=false`, WF85): faça rebase na `main` antes do merge para que o
   SHA publicado tenha sido testado contra o código que está no ar.
2. O próprio `release.yml` (job `verify-db`, passo "Apply versioned migrations to the
   isolated database") aplica `site-supabase/supabase/migrations` no banco isolado com a
   CLI fixada `supabase@2.115.0` e o secret `SITE_SUPABASE_DB_URL`: `db push --dry-run`
   e depois `db push --include-all`. Sem o secret, ou com uma URL que não seja do ref
   isolado (ou que aponte para o catálogo canônico), o job falha antes de qualquer DDL.
3. `release.yml` consulta o ledger administrativo pelo Management API e exige igualdade
   exata entre todas as versões remotas e todas as migrations versionadas no repositório.
   Versão ausente, versão remota órfã, timeout ou erro bloqueiam a publicação.
4. Deploy automático Git da Vercel está desabilitado em `vercel.json`. O workflow
   constrói exatamente o SHA validado e cria um candidato **não promovido**; só promove
   depois do ledger confirmado e do smoke no candidato.
5. O smoke (no candidato e, depois da promoção, no domínio público e no alias
   `git-main`) exige páginas públicas `200`, rota desconhecida `404`, crons sem segredo
   `401`, CSP, `nosniff`, proteção contra framing e `/api/health` respondendo
   `{"ok":true}` (configuração do banco do site conferida antes da promoção; o
   endpoint devolve só o código do problema, nunca URL, projeto ou credencial).
   Evidências ficam 90 dias.

## Segredos do GitHub Actions

- `SITE_SUPABASE_DB_URL`: string de conexão Postgres do projeto isolado
  `xlzmclcjdncjfdrjxclt`; usada para aplicar as migrations (passo 2). Também alimenta o
  job `banco` do `contexto.yml`.
- `SUPABASE_ACCESS_TOKEN`: PAT administrativo com acesso somente aos projetos
  autorizados da conta; usado para consultar o ledger do projeto isolado.
- `VERCEL_TOKEN`: token da conta/time que controla o projeto da Vercel.

Rotacione os três conforme `RUNBOOK_ROTACAO_SEGREDOS.md`. Nunca use chaves do banco
canônico nem exponha os valores em logs, artefatos ou variáveis `VITE_*`.

## Falha e rollback

- Gate falhou: corrija em novo commit; não force promoção.
- Migration não aplicou ou o ledger divergiu: leia o log do passo "Apply versioned
  migrations to the isolated database" (secret ausente, alvo errado ou erro de SQL) e
  reconcilie pelo `docs/RUNBOOK_RECONCILIACAO_LEDGER.md`. Não execute SQL às cegas.
- Deploy falhou ou o smoke do candidato falhou: nada foi promovido; a versão anterior
  continua servida.
- Validação falhou depois da promoção (alias ou smoke): o passo "Roll back when
  post-promotion validation fails" promove de volta, sozinho, o deployment anterior da
  produção e do alias `git-main` e confere os dois aliases. Confira no resumo do run que
  o rollback terminou verde; só se ele falhar faça o rollback na Vercel à mão para a
  última implantação saudável. Preserve os logs (artefatos do run) e trate migrations
  apenas com uma migration corretiva aditiva — o rollback volta o código, não o banco.
  Nunca reverta schema destrutivamente em produção.
