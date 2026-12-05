# Reverificação cética — lote relatório-vitrine (29/11/2026)

> Papel: CÉTICO. Tenta refutar a conclusão de outro agente para os itens abaixo, lida contra o
> código de hoje (`main`, HEAD `3a436b1` conforme o brief; a pasta de trabalho desta sessão já
> estava adiante, em `98bbc49`, com reverificações céticas de lotes anteriores — nenhum toca os
> arquivos discutidos aqui). Base da auditoria anterior: `a9dab6d` (20/11). As cinco conclusões se
> confirmam.

## #32 — Localização da empresa: relatório diz Goiânia, o site diz São Paulo

**Conclusão do outro agente:** DIVERGÊNCIA.

**Tentativa de refutação:** conclusão de presença de divergência; busquei por qualquer trecho do
site que já tenha sido corrigido para Goiânia ou que trate São Paulo como provisório.

- `docs/relatorio-vitrine-promo-brindes.html:833` — "A Promo Brindes é de Goiânia e já tem uma
  página institucional que menciona isso."
- `src/pages/HomePage.tsx:126-127` — JSON-LD: `telephone: '+55 11 4637-5517'`,
  `address: { '@type': 'PostalAddress', addressLocality: 'São Paulo', addressRegion: 'SP',
  addressCountry: 'BR' }`.
- `src/components/Layout.tsx:242` — rodapé: `<span>São Paulo · SP</span>`.
- `src/pages/ContactPage.tsx:23` — `<strong>São Paulo · SP</strong><p>Atendimento comercial a
  partir de São Paulo.</p>`.
- `git log --oneline a9dab6d..HEAD -- src/pages/HomePage.tsx src/components/Layout.tsx
  src/pages/ContactPage.tsx` → só `957fa44` (#222, CTA de WhatsApp) toca esses arquivos; o diff
  (`git show 957fa44 -- src/components/Layout.tsx src/pages/ContactPage.tsx`) não altera nenhuma
  linha de endereço — "São Paulo" aparece só como linha de contexto. A divergência já existia em
  20/11 e continua idêntica hoje.
- Nenhuma ocorrência de "Goiânia" em `src/`, `api/`, `shared/` (`grep -rni goiania`).

**Veredito:** MANTIDO. DIVERGÊNCIA — relatório e código continuam contraditórios ponto a ponto; a
correção depende de decisão do dono sobre qual cidade é a verdadeira, como já apontado.

## #33 — Premissa "sem carrinho, sem sessão, sem pagamento"

**Conclusão do outro agente:** OBSOLETO.

**Tentativa de refutação:** busquei qualquer sinal de que a sessão/back-office citados sejam só UI
sem lógica real, e qualquer resquício de pagamento/checkout que a premissa original ainda cobriria
corretamente.

- `src/App.tsx:123` — `<Route path="/entrar" element={<CustomerLoginPage />} />`.
- `src/App.tsx:126-127` — `<Route path="/minha-conta" .../>` e `.../orcamentos/:id`.
- `src/App.tsx:128` — `<Route path="/admin/orcamentos" element={<BackofficePage />} />`.
- `src/App.tsx:103` — toda a árvore de rotas está dentro de `<CustomerAuthProvider>`, confirmando
  sessão real (não decorativa).
- `git show a9dab6d:src/App.tsx | grep -n "entrar\|minha-conta"` — login e minha-conta **já
  existiam** em 20/11 (linhas 122/125/126 na revisão antiga). Só o back-office é novo:
  `git log --oneline a9dab6d..HEAD -- src/App.tsx` → `fc29771` "feat: back-office minimo de
  orcamentos (F-03) ... (#225)" introduziu `/admin/orcamentos`.
- Pagamento/checkout continua ausente: `grep -rniE "checkout|pagamento|payment|stripe" src/ api/`
  só retorna textos de produto que **afirmam a ausência** de checkout (`QuoteDrawer.tsx:263`
  "Zero checkout. Zero compromisso."; `HomePage.tsx:174` "sem checkout"; `ProductPage.tsx:186`
  "Sem checkout"; `QuotePage.tsx:526` "Não há pagamento nem compromisso nesta etapa.";
  `PrivacyPage.tsx:16` confirma que a seleção salva não guarda preço nem estoque).
- Pequena correção de citação: a referência a "AGENTS.md:58" para o trecho "leads, área do
  cliente" está um pouco deslocada — o texto está em `AGENTS.md:54`, não `:58` (`:58` é sobre o
  ledger de fechamento). Não altera a conclusão.

**Veredito:** MANTIDO. OBSOLETO — a premissa de 20/11 não reflete mais o código: sessão (login +
conta + back-office) existe de verdade, só pagamento continua fora do escopo. Correção de citação:
`AGENTS.md:54`, não `:58`.

## #34 — Saída da agência (backup, Registro.br, e-mail, DNS, hospedagem)

**Conclusão do outro agente:** NÃO VERIFICADO (procedimento fora do repositório).

**Tentativa de refutação:** busca negativa com termos variados, exigida pela regra 2 do brief,
nos diretórios de código e nos arquivos tocados desde `a9dab6d`.

- Termos tentados: `registro.br`, `dns`, `hospedagem`, `hosting`, `migração de e-mail`,
  `email migration`, `domínio`/`dominio`, `wordpress`, `wp-content`, `backup`, `legado`.
- `grep -rniE "registro\.br|dns|hospedagem|hosting"` em `src/ api/ shared/ site-supabase/ scripts/
  tests/ e2e/ .github/ vercel.json package.json .env.example` → nenhuma ocorrência.
- `grep -rniE "dom[ií]nio|wordpress|wp-content"` nos mesmos diretórios → nenhuma ocorrência.
- `grep -rniE "legado"` retorna só termos de domínio do próprio site novo (contratos de dados,
  cache de favoritos, service_role legado em `api/_lib/siteDatabase.ts:23`) — nada sobre o WP
  antigo.
- `git log --oneline a9dab6d..HEAD --stat` (46 commits, PRs #211-#258) não traz nenhum arquivo cujo
  nome ou conteúdo sugira esse procedimento.
- Confirma-se: é ação do dono junto à agência/Registro.br, sem rastro possível no repositório.

**Veredito:** MANTIDO. NÃO VERIFICADO — nada no repositório trata disso; estado remoto do
Registro.br/DNS/hospedagem legada é inacessível a este agente.

## #35 — Licença ThemeForest e plugin de slider sem atualização

**Conclusão do outro agente:** NÃO VERIFICADO (ação no WP legado, com a agência).

**Tentativa de refutação:** busca negativa com termos variados.

- Termos tentados: `themeforest`, `theme forest`, `slider revolution`, `revslider`, `elementor`,
  `wordpress`, `wp-content`, `licença`/`licenca`, `plugin`.
- `grep -rniE "themeforest|theme.?forest|slider.?revolution|revslider|elementor"` em
  `src/ api/ shared/ site-supabase/ scripts/ tests/ e2e/ docs/ .github/ vercel.json package.json
  .env.example` → nenhuma ocorrência em todo o repositório, nem na documentação.
- O site atual (React 19 + Vite) não usa WordPress nem plugins de slider — é um domínio
  tecnológico inteiramente diferente do item, que trata do site legado fora deste repositório.

**Veredito:** MANTIDO. NÃO VERIFICADO — item é sobre o WordPress legado e a licença/código de
compra da agência; nada no repositório deste site React se aplica, e o site legado não está
acessível a este agente.

## #36 — Cadastro no Bríndice e renegociação com o grupo do Free Shop

**Conclusão do outro agente:** NÃO VERIFICADO (ações comerciais do dono, fora do código).

**Tentativa de refutação:** busca negativa com termos variados em `src/api`, mais verificação de
que o único achado em `docs/` é mesmo benchmark e não cadastro, e que não é documento novo desde
20/11.

- Termos tentados: `brindice`, `bríndice`, `free shop`, `freeshop`, `free.?shop`.
- `grep -rniE "brindice|bríndice|free.?shop"` em `src/ api/ shared/ site-supabase/ scripts/ tests/
  e2e/ .github/ vercel.json package.json .env.example` → nenhuma ocorrência.
- O único achado em todo o repositório é em `docs/`: `docs/FREESHOP_BENCHMARK_20260909.md` e
  referências a ele em outros documentos de auditoria/benchmark (`docs/REVISAO_INTEGRAL_PLANOS_
  20260911.md`, `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md`, etc.) — todos benchmark de
  concorrência, não cadastro ou renegociação comercial.
- `git show a9dab6d:docs/FREESHOP_BENCHMARK_20260909.md` existe (código de saída `0`) — o arquivo
  já existia em 20/11, sem mudança desde então (`git log --oneline a9dab6d..HEAD --
  docs/FREESHOP_BENCHMARK_20260909.md` vazio).
- Nada em `src/api` ou em qualquer outro diretório de código trata de cadastro no Bríndice ou de
  negociação com o Free Shop.

**Veredito:** MANTIDO. NÃO VERIFICADO — são ações comerciais do dono fora do código; o único
material no repositório é benchmark de concorrência, não evidência de cadastro/renegociação.

## Resumo

| ID | Veredito do cético | Estado correto | Mudou desde 20/11 |
|---|---|---|---|
| #32 (Goiânia × São Paulo) | MANTIDO | DIVERGÊNCIA | Não (arquivos tocados por #222 não alteram o texto do endereço) |
| #33 (premissa sem sessão) | MANTIDO | OBSOLETO | Sim — `fc29771` (#225) adicionou `/admin/orcamentos`; login/minha-conta já existiam em 20/11 |
| #34 (saída da agência) | MANTIDO | NÃO VERIFICADO | Não |
| #35 (ThemeForest/slider) | MANTIDO | NÃO VERIFICADO | Não |
| #36 (Bríndice/Free Shop) | MANTIDO | NÃO VERIFICADO | Não |

As cinco conclusões do outro agente se confirmam sem ressalva de estado; a única correção é de
citação (item #33: `AGENTS.md:54`, não `:58`).
