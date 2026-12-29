# Volta em arquivo

Aqui ficam, **guardadas**, as rotinas de banco que o sistema teve e perderam a
vez (por ordem do dono, por mudanca de regra ou por substituicao). Nada nesta
pasta e aplicado: o CI, o `supabase db reset` e o `db push` so olham
`site-supabase/supabase/migrations/`.

Para reativar um arquivo daqui:

1. decidir a regra com o dono (o que ele fazia, quanto tempo guardava);
2. copiar o conteudo para uma **migration nova** com data posterior a ultima
   aplicada;
3. ajustar o pgTAP correspondente em `site-supabase/supabase/tests/database/`
   (os testes afirmam o estado atual, inclusive a **ausencia** do que saiu);
4. rodar o ensaio completo: aplicar, repetir, voltar e aplicar de novo.

## Indice

| Arquivo | O que devolve | Saiu quando | Por que saiu |
| --- | --- | --- | --- |
| `E140_purge_client_errors.sql` | funcao `site_private.purge_client_errors(90)`, seus grants e a chamada dentro de `public.record_site_client_errors` | commit `b197e67e7` | regra do dono: o erro registrado fica guardado para sempre |