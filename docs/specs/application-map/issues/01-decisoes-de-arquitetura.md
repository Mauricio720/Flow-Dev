# Definir a arquitetura do Application Map e registrar os pontos de integração

## Contexto

O mapa vai se ligar a issues, sessões de agentes, Skill Human e banco. Antes do código, as decisões que todas as outras tarefas usam precisam estar escritas e aprovadas.

Tarefa AM-01 de 12 do Application Map. O Application Map é o mapa visual da aplicação dentro do Flow Dev: o System Design é a entrada, e cada figura abre a sua própria visão.

Depende de: nenhuma tarefa.

## Objetivo

Produzir `docs/specs/application-map/arquitetura.md` com o inventário dos pontos de integração e as decisões do módulo.

Pronto quando:

- O inventário cobre criação e publicação de issues, prompts das sessões, Skill Human, permissões, pasta local e publicação do trabalho, com arquivo e linha.
- Cada decisão traz a alternativa descartada e o motivo: onde o mapa é guardado, tipos iniciais de entidade e conexão, IDs estáveis, revisões, permissões de edição e biblioteca do canvas.
- O documento diz como ficam as issues que chegam pelo quadro do GitHub sem passar pelo Flow Dev.
- As decisões foram aprovadas por uma pessoa, e as tarefas seguintes foram ajustadas onde elas mudaram algo.

## Restrições

- Não alterar código de produto.

## Contexto relevante

- Os routers tRPC são registrados em um único `appRouter`. (packages/api/src/routers/index.ts:14)
- A leitura de um projeto é autorizada por `requireRead`. (packages/api/src/application/services/projects/repositoryAccessService.ts:17)
- O trabalho atribuído lê as issues do quadro do GitHub, inclusive as que não nasceram no Flow Dev. (packages/api/src/infra/github/assignedIssueQueries.ts:6)
- A pasta local do projeto é registrada por pessoa, projeto e máquina. (packages/api/src/infra/database/schema/projectLocalCheckouts.ts:5)
- O prompt de uma sessão tem limite de 20.000 caracteres, e o corpo da issue é cortado quando passa disso. (packages/api/src/application/services/terminal/terminalPromptBuilder.ts:6)

## Considerações de produto

- Guardar o mapa no banco o deixa igual para todo o time; guardar em arquivos no repositório o versiona junto do código. A recomendação inicial é o banco, onde já ficam os demais dados dos projetos.
- Hoje o monorepo não tem biblioteca de canvas nem de análise de código; as duas escolhas precisam sair daqui.
