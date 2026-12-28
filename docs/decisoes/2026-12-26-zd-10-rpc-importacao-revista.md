# ZD-10: especificação da RPC que importa a revista do site (26/12/2026)

> **Substituído** por [`2026-12-26-z204-rpc-importacao-revista.md`](2026-12-26-z204-rpc-importacao-revista.md)
> (Z-204, #824), que pede `magazine_import_from_site` reaproveitando a função descrita aqui. Fica como
> histórico: não seguir o contrato de chamada nem a chave de idempotência deste arquivo.

A ZD-10 (respostas de 02/12) autoriza o agente a **preparar** a RPC de importação;
a aplicação em produção é do dono do Promo Gifts. Esta é a especificação da etapa
Z-204, escrita a partir do contrato que já existe no BD Gold — não de suposição.

## O que já existe (e por que não precisa de função nova)

O BD Gold já tem `magazine_import_local_v2(p_idempotency_key text, p_payload jsonb)`
como `SECURITY DEFINER`, `search_path = public, extensions`, com `GRANT` só para
`authenticated` e revogado de `PUBLIC` (`docs/db/BACKUP_SCHEMA_ONLY_2026-12-15.sql:75335`).
Ela já garante tudo o que a importação do site precisa:

| Garantia | Como | Linha no backup |
| --- | --- | --- |
| Exige sessão | `auth.uid()` nulo → `magazine_auth_required` (42501) | `:75366` |
| Idempotência por chave | `p_idempotency_key` de 1 a 200 caracteres + hash por dono | `:75341`, `:75369` |
| Recusa reaproveitamento silencioso | mesma chave com conteúdo diferente → `magazine_import_idempotency_key_reused` (22023) | `:75398` |
| Serializa concorrência | `pg_advisory_xact_lock` por dono + chave | `:75377` |
| Limite de tamanho | payload `> 2 MB` → `magazine_import_payload_invalid` | `:75372` |
| Recusa campo desconhecido | `magazine_import_payload_unknown_fields` | `:75409` |
| Devolve id, versão, status e token público | `{magazine_id, edit_version, status, public_token, items_imported, idempotent}` | `:75401` |

Conclusão: **não é preciso criar `magazine_import_from_site`**. A etapa Z-204 vira
(a) o contrato de como o site chama a função existente e (b) a lista curta do que
o dono do V4 precisa garantir para o site poder usá-la.

## Contrato de chamada (lado do site)

O back-office do site chama, com o JWT do operador (nunca com `service_role`):

```json
{
  "p_idempotency_key": "site:selection:<uuid da selecao>",
  "p_payload": {
    "title": "Kit de boas-vindas — onboarding 2026",
    "subtitle": "Montado pela Promo a partir do seu briefing",
    "templateId": "editorial-vogue",
    "status": "draft",
    "content": { "briefing": { "verba": "26-50 por-pessoa", "evento": "2026-03-10" } },
    "items": [
      {
        "localItemId": "<sku ou uuid do item na selecao>",
        "productId": "<uuid do produto no BD Gold>",
        "position": 0,
        "pageNumber": 1,
        "variantColorName": "Azul marinho"
      }
    ]
  }
}
```

Regras do formato (as mesmas que a função já valida, `:75453`–`:75489`):

- `localItemId`: 1 a 200 caracteres, único dentro do payload.
- `productId`: UUID do produto **no BD Gold** — o site precisa do mapeamento
  `sku do site → productId do Gold` antes de chamar (ver pendência 2).
- `position`: inteiro de 0 a 1.000.000.000, único dentro do payload.
- `pageNumber`: inteiro de 1 a 200.
- `variantColorName`: opcional, até 200 caracteres.
- Pelo menos 1 item e no máximo o que cabe em 2 MB.
- Só os campos `title, subtitle, templateId, branding, content, pageOrder, status, items`
  são aceitos; qualquer outro derruba a chamada.

### Chave de idempotência

`site:selection:<uuid da seleção>` — estável para a mesma seleção. Reenviar a mesma
seleção devolve o mesmo `magazine_id` com `idempotent: true`; mandar conteúdo
diferente com a mesma chave é **erro de propósito** (quem quiser nova revista usa
chave nova, com o número da tentativa: `site:selection:<uuid>:v2`).

### Erros que o site precisa tratar

| Código | SQLSTATE | O que o back-office mostra |
| --- | --- | --- |
| `magazine_auth_required` | 42501 | "Sua sessão expirou; entre de novo." |
| `magazine_import_idempotency_key_invalid` | 22023 | erro interno de programação — não deve chegar ao usuário |
| `magazine_import_idempotency_key_reused` | 22023 | "Esta seleção já virou uma revista com outro conteúdo." |
| `magazine_import_payload_invalid` | 22023 | "Não conseguimos montar a revista: a seleção está acima do limite." |
| `magazine_import_payload_unknown_fields` | 22023 | erro interno de programação |
| `magazine_import_idempotency_ambiguous` | 55000 | "A revista existe duplicada; chame o suporte." |

## O que o dono do Promo Gifts precisa garantir (pendências)

1. **Nada de DDL.** A função existe e está com as permissões certas. Se o dono
   quiser uma função com nome próprio do site, ela deve ser só um invólucro:
   `magazine_import_from_site(p_payload jsonb)` chamando a existente com chave
   derivada do conteúdo — e aí precisa de nova migration.
2. **Mapeamento `sku do site → productId do Gold`.** É o único dado que falta para
   o site montar `items`. Enquanto ele não existir, a importação fica em `draft`
   sem itens ou não roda. Proposta: view de leitura no BD Gold
   `v_site_product_by_sku (sku text, product_id uuid)` com `GRANT SELECT TO anon`,
   do mesmo jeito que as views da ZD-09 — o dono aplica.
3. **JWT do operador do site aceito pelo projeto do Gold.** O site precisa de um
   projeto Supabase espelhado (ou a mesma `anon key` com `authenticated`) para que
   `auth.uid()` exista na chamada. Confirmar com o dono qual projeto autentica o
   operador do back-office.

## Efeito na Z-205

A Z-205 ("importação da revista no envio do briefing, fase 2") só liga depois das
pendências 2 e 3 acima. Com o contrato pronto, o resto é código do site: montar
`items` a partir da seleção, chamar a RPC com o JWT do operador e guardar o
`magazine_id` no pedido.
