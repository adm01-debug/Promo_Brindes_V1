# Pedido ao Promo Gifts: `magazine_import_from_site` (Z-204, ZD-10)

Estado: **especificação**. Nada foi aplicado e nenhum SQL foi escrito ou testado. ZD-10: o agente
prepara, o dono do Promo Gifts aplica. A Z-205 (chamada no envio do briefing) só começa depois.

## Objetivo

Quando um briefing chega pelo site, a seleção vira uma revista em rascunho no V4, dentro da
organização da Promo, para o vendedor continuar de onde o cliente parou.

## O que existe no BD Gold (lido em 26/12/2026, `doufsxqlfjyuvxuezpln`)

- `magazines`: `owner_id` obrigatório (`auth.users`), `organization_id`, `title` (até 200),
  `subtitle` (até 300), `template_id` (FK `magazine_templates_catalog`, 12 modelos), `branding`,
  `content_settings`, `page_order`, `status` (`draft`, `published`, `archived`), `edit_version`.
- `magazine_items`: `magazine_id`, `product_id`, `variant_color_name`, `position`, `page_number`,
  `product_snapshot` e `overrides` (objetos). Únicos `(magazine_id, product_id)` e
  `(magazine_id, position)`; até 500 itens por revista. Não há coluna de quantidade.
- RLS: `authenticated` lê a própria revista, as da organização e tudo se for `admin`. Editar e
  duplicar (`magazine_lock_v2`, `magazine_duplicate_v2`) só o `owner_id` ou `admin`.
- Já existe `magazine_import_local_v2(p_idempotency_key, p_payload)`: valida o payload, é idempotente
  e cria o rascunho com `owner_id = auth.uid()` e `organization_id` nulo.
- Há 1 organização e nenhuma das 4.251 revistas tem `organization_id`. Se a tela do V4 lista revistas
  da organização: **NÃO VERIFICADO**.
- O `id` de `v_site_products_public` é o `products.id` (nenhum `id` da vitrine falta em `products`).

## Função pedida

`public.magazine_import_from_site(p_payload jsonb) returns jsonb`, `SECURITY DEFINER`,
`search_path = public`, `REVOKE ALL ... FROM public, anon` e `GRANT EXECUTE ... TO authenticated`.
Reaproveita `magazine_import_local_v2`, sem repetir as validações dela.

### Payload

```json
{
  "versao": 1,
  "protocolo": "identificador do pedido no site, 1 a 190 caracteres",
  "titulo": "1 a 200 caracteres",
  "subtitulo": "opcional, até 300",
  "empresa": "nome da empresa do briefing",
  "vendedorId": "uuid opcional",
  "itens": [{ "productId": "uuid", "variantColorName": "opcional, até 200" }]
}
```

`itens`: de 1 a 50, na ordem da seleção. Campo desconhecido é recusado. Sem e-mail, telefone, nome
de contato, preço ou arquivo de logo.

### Passos

1. Exigir `auth.uid()` e exatamente uma linha dele em `organization_members`; essa é a organização.
2. `vendedorId`: se vier e for diferente do chamador, exigir chamador `admin` e vendedor membro da
   mesma organização. Sem ele, o dono é o chamador.
3. Chave `site:<protocolo>`. Pegar o mesmo `pg_advisory_xact_lock` da `magazine_import_local_v2` e
   procurar o marcador `content_settings.__magazine_import_v2.key_hash` **em qualquer dono**. Se
   existir, devolver a revista com `idempotent: true`, sem alterar nada. Isso vem antes de montar os
   snapshots: o produto pode ter mudado e a função de origem recusaria a mesma chave com outro
   conteúdo (`magazine_import_idempotency_key_reused`).
4. Montar cada item a partir do próprio BD Gold, nunca do que o site mandar:
   - produto repetido (cores diferentes) vira um item só, com a primeira cor;
   - produto fora de `v_site_products_public` é pulado e listado em `ignorados`;
   - `productSnapshot` com as chaves usadas hoje: `id`, `sku`, `name`, `description`,
     `shortDescription`, `images`, `image_url`, `colors`, `materials`, `dimensions`, `category_id`,
     `category_name`, `hasPersonalization`, `price`, `sale_price`. O formato de cada valor deve
     seguir o que o V4 grava (**NÃO VERIFICADO** aqui; só as chaves foram lidas). `price` e
     `sale_price` ficam a critério do V4;
   - `localItemId` = `productId`; `position` = 0, 1, 2...
5. Chamar `magazine_import_local_v2` com `status: draft`, `branding.clientName = empresa` (demais
   chaves de `branding` vazias: `colors`, `clientLogoUrl`, `clientCrmId`, `category`) e
   `content.showPrice = false`, porque o cliente montou a seleção sem preço.
6. Gravar `organization_id` e `owner_id` no rascunho criado.

Nenhum item válido: erro, sem criar revista.

### Retorno e erros

```json
{ "magazine_id": "uuid", "items_imported": 3, "ignorados": [], "idempotent": false }
```

| Erro | SQLSTATE | Quando |
| --- | --- | --- |
| `magazine_auth_required` | 42501 | sem sessão |
| `magazine_site_import_forbidden` | 42501 | sem organização única, ou `vendedorId` não permitido |
| `magazine_site_import_payload_invalid` | 22023 | contrato quebrado ou nenhum item válido |

## Credencial e chamada

O site chama do servidor (função serverless), com o JWT de um usuário operador do Promo Gifts.
`service_role` não serve: não tem `auth.uid()`. A idempotência vale por operador, então usar sempre a
mesma conta. A falha da importação não pode derrubar o envio do briefing (Z-205).

## Aceite (quem aplicar testa)

- `anon` não executa a função.
- Mesmo `protocolo` duas vezes: uma revista só, inclusive depois de o produto mudar.
- Mesmo produto em duas cores: um item.
- Revista criada: `draft`, com organização, sem `public_token`, `showPrice` falso.
- Vendedor dono consegue abrir e editar.

## Falta o dono decidir

1. Aplicar a função no Promo Gifts (ZD-10).
2. Qual conta operadora o site usa e onde a senha ou o token ficam (segredo do servidor).
3. Se a revista vai para um vendedor específico (operador precisa ser `admin`) ou fica com o operador
   (o vendedor só lê; para editar, precisa ser `admin`).
