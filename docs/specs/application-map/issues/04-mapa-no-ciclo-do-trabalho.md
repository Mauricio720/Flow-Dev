# Levar o contexto do mapa aos agentes e atualizar o mapa ao concluir o trabalho

## Contexto

Os agentes recebem hoje o texto da issue. Com o vínculo, também podem saber quais entidades mudam, com quem se conectam e quais regras valem ali. No fim, o mapa só continua verdadeiro se o trabalho o atualizar, e o momento disponível é a publicação, porque o Flow Dev não acompanha o merge do PR.

Tarefa AM-04 de 12 do Application Map. O Application Map é o mapa visual da aplicação dentro do Flow Dev: o System Design é a entrada, e cada figura abre a sua própria visão.

Depende de: AM-03 (Vincular as issues ao mapa e exigir um alvo nas novas).

## Objetivo

Entregar às sessões o contexto das entidades vinculadas e, antes de publicar o trabalho, confirmar as mudanças no mapa ou justificar que não houve nenhuma.

Pronto quando:

**Contexto para os agentes**

- O contexto traz os alvos, a operação, as conexões diretas, as referências a código e as skills, rules e specs ligadas a eles.
- Dá para ligar skills, rules e specs do projeto a uma entidade, pelo inspetor.
- Planejamento, spec, execução e revisão recebem o mesmo contexto, na revisão do mapa registrada no vínculo.
- O contexto não faz o texto da issue ser cortado.
- O trabalho mostra qual contexto foi enviado.
- Uma issue sem vínculo roda como hoje.

**Reconciliação na conclusão**

- O trabalho propõe a atualização de cada alvo: entidade criada, alterada, removida ou sem mudança.
- A pessoa operadora aceita, ajusta ou recusa cada proposta.
- Sem reconciliação nem justificativa, a publicação não inicia, e a tela diz por quê.
- A reconciliação gera uma revisão do mapa ligada à issue.
- Na automação até a PR, a falta de reconciliação pausa o fluxo com o motivo.

## Restrições

- Reaproveitar o executor de sessões atual.
- Trabalhos de issues sem vínculo publicam como hoje.
- Seguir `docs/specs/application-map/arquitetura.md`, produzido na AM-01.

## Contexto relevante

- O prompt de uma sessão tem limite de 20.000 caracteres, e o corpo da issue é cortado quando passa disso. (packages/api/src/application/services/terminal/terminalPromptBuilder.ts:6)
- O planejamento monta um prompt próprio com o retrato da issue. (packages/api/src/infra/planning/planningPrompt.ts:23)
- A execução de uma sessão do plano tem um prompt próprio. (packages/api/src/application/services/terminal/taskPlanPrompts.ts:25)
- O pedido inicial da Revisão é montado em um arquivo de prompts. (packages/api/src/application/services/review/reviewPrompts.ts:46)
- As condições para iniciar a publicação do trabalho ficam em um arquivo próprio. (packages/api/src/application/services/publication/publicationStartChecks.ts)
- A publicação do trabalho abre uma sessão que faz commits, push e PR a partir de um prompt próprio. (packages/api/src/application/services/publication/publicationPrompt.ts:11)
- O Flow Dev não faz merge nem acompanha o estado do PR. (apps/web/PRODUCT.md:32)

## Considerações de produto

- Entregar o contexto em arquivo, com apenas o caminho no prompt, evita disputar espaço com o texto da issue.
- Definir se uma mudança reconciliada antes do merge aparece como confirmada ou como aguardando merge.
