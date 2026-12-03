# Runbook — login da Área do Cliente com e-mail real

Roteiro pronto (decisão D20, 01/12/2026, `docs/decisoes/2026-12-01-decisoes-delegadas.md`, PR #330). Cobre PF-26. **Ainda não executado:** precisa de uma pessoa com caixa de e-mail real; não dá para automatizar sem guardar credencial de caixa postal. A cobertura automatizada (`e2e/smoke.spec.ts`) intercepta `/auth/v1/user` e não prova a entrega do e-mail.

> **Aviso de privacidade — o repositório é público.** O executor é registrado **só pelo login do GitHub** de quem rodou. **Nunca** registrar aqui o e-mail usado, o código recebido, o link recebido nem captura com esses dados.

## Pré-condições

- Ambiente: produção (https://promo-brindes-v1.vercel.app). O teste só cria acesso de cliente; **não enviar orçamento** durante o roteiro (D20: piloto em produção recusado).
- Uma caixa de e-mail real que o executor controla, aberta em outra aba ou no celular.
- Navegador sem sessão anterior do site (janela anônima).

## Os 10 passos

| # | Passo | Como | Esperado |
| --- | --- | --- | --- |
| 1 | Pedir acesso por e-mail | `/entrar`, aba "Link ou código", informar o e-mail, "Enviar acesso por e-mail" | Mensagem de envio; e-mail chega em poucos minutos (anotar o tempo, não o endereço) |
| 2 | Entrar com o código (OTP) | Digitar o código recebido em "Código recebido", "Validar código" | Abre `/minha-conta` com "ACESSO VERIFICADO" |
| 3 | Sair | Botão "Sair" em `/minha-conta` | Volta para área pública; `/minha-conta` pede login de novo |
| 4 | Entrar pelo link mágico | Repetir o passo 1 e clicar no link do e-mail | Passa por `/auth/confirm` e abre `/minha-conta` |
| 5 | Reusar o mesmo link | Clicar de novo no link usado no passo 4 (outra janela anônima) | Tela "LINK JÁ USADO" ou "LINK EXPIRADO" (depende do erro que o Supabase devolve), sem abrir a conta |
| 6 | Pedir definição de senha | Sair; `/entrar` → "Esqueci minha senha", informar o e-mail, "Enviar recuperação" | Mensagem neutra ("Se houver uma conta com este e-mail…"); e-mail chega |
| 7 | Definir a senha | Abrir o link do passo 6, em `/definir-senha` gravar uma senha de 8+ caracteres | Senha salva e acesso aberto |
| 8 | Sair e reentrar com senha | "Sair"; `/entrar` → aba "Senha", e-mail e senha, "Entrar com senha" | Abre `/minha-conta` |
| 9 | Link expirado | Pedir um link novo (passo 1), esperar passar a validade configurada no Supabase Auth e clicar | Tela "LINK EXPIRADO" com opção de pedir outro |
| 10 | Encerrar | "Sair" e fechar a janela anônima | Sessão encerrada; nada salvo no navegador compartilhado |

## Registro de execução

| Campo | Valor |
| --- | --- |
| Executor (login GitHub, nunca o e-mail) | `@login` |
| Data e hora (UTC) | AAAA-MM-DD HH:MM |
| Deploy testado (SHA ou URL do deployment) | |
| Navegador / aparelho | |

| Passo | Resultado (ok/falhou) | Tempo até o e-mail chegar | Observação (sem e-mail, código ou link) |
| --- | --- | --- | --- |
| 1 | | | |
| 2 | | — | |
| 3 | | — | |
| 4 | | | |
| 5 | | — | |
| 6 | | | |
| 7 | | — | |
| 8 | | — | |
| 9 | | | |
| 10 | | — | |

Falha em qualquer passo: registrar o passo e a mensagem exibida na tela e abrir item no backlog. Não colar URL de link recebido.
