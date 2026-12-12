# Agenda de datas comemorativas (Z-227)

Um arquivo por ano: `content/datas/<AAAA>.json`. O site não lê este arquivo
diretamente — `src/lib/commemorativeDates.ts` é a fonte que a página usa e o
arquivo funciona como registro editorial do ano publicado (fonte, revisão e
responsável).

Quando faltam menos de 60 dias para o fim do ano e o arquivo do ano seguinte
não existe, a página `/datas-comemorativas` mostra um aviso (Q11). Publique o
arquivo novo antes de dezembro terminar.

O calendário de origem é o Calendário Promocional do Sebrae e a lista de
observâncias da ONU, ambos citados em cada ocasião.
