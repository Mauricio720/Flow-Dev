# Manter o mapa atualizado, rastreável e rápido

## Contexto

Um mapa desatualizado engana. Com pessoas, leitura do código e IA alterando o mesmo mapa, é preciso atualizar só o que mudou, saber quem mudou o quê e poder voltar atrás. Um projeto real também tem centenas de entidades, que precisam continuar legíveis.

Tarefa AM-12 de 12 do Application Map. O Application Map é o mapa visual da aplicação dentro do Flow Dev: o System Design é a entrada, e cada figura abre a sua própria visão.

Depende de: AM-11 (Criar as visões de Backend e banco e ligá-las às telas).

A leitura do projeto é feita por um agente na branch padrão do GitHub. A leitura inicial não guarda o commit lido; a atualização com revisão (AM-05) passa a guardá-lo.

## Objetivo

Propor atualizações quando o código muda, mostrar o impacto de uma mudança, dar acesso ao histórico e manter o mapa utilizável com grande volume.

Pronto quando:

**Sincronização com o código**

- A leitura analisa só os arquivos alterados entre os dois commits.
- Renomear um arquivo ou símbolo mantém o ID e os vínculos da entidade.
- Há propostas separadas para novo, renomeado, removido e divergente.
- As propostas usam a tela de revisão que já existe.
- O mapa mostra o commit da última leitura e quando ele ficou para trás.

**Análise de impacto**

- O resultado agrupa entidades, issues abertas, specs e testes.
- Cada item mostra o caminho que o liga à origem.
- Evidência no código e inferência aparecem separadas.
- Dá para limitar por distância e por tipo.
- A análise está no menu de ações e pode ser levada para uma nova issue.

**Histórico e governança**

- O histórico filtra por pessoa, IA, leitura de código e issue.
- Dá para comparar duas revisões e restaurar uma entidade ou o mapa. As posições das figuras não fazem parte das revisões e ficam como estão.
- Um conflito entre edição manual e proposta no mesmo item mostra os dois lados.
- Remover uma entidade com filhos, conexões ou issues abertas pede confirmação com a lista do que é afetado.
- Toda alteração feita por IA registra a sessão ou issue de origem.

**Escala**

- Há um mapa de teste com volume definido a partir do uso real, e uma meta de tempo registrada antes da mudança.
- Abrir, mover e dar zoom cumprem a meta nesse mapa.
- Dá para buscar, filtrar por tipo e estado e agrupar por domínio.
- O nível de detalhe acompanha o zoom.
- Só a parte visível ou aberta é carregada.

## Restrições

- Nenhuma mudança é aplicada sem revisão.
- Sem afirmar que a lista é completa: os limites da leitura ficam visíveis.
- Restaurar cria uma revisão nova; não apaga o histórico.
- Novos adaptadores de linguagem viram issues próprias, conforme a demanda.
- Seguir `docs/specs/application-map/arquitetura.md`, produzido na AM-01.

## Contexto relevante

- O commit da branch padrão e a lista de arquivos vêm do GitHub. (packages/api/src/infra/github/projectTreeReader.ts)
- O Flow Dev não faz merge nem acompanha o estado do PR. (apps/web/PRODUCT.md:32)
- O rascunho da issue tem um schema próprio, e o corpo publicado é montado a partir dele. (packages/api/src/application/services/tasks/draftRules.ts:15)
- A leitura de um projeto é autorizada por `requireRead`. (packages/api/src/application/services/projects/repositoryAccessService.ts:17)
- O schema do banco do Flow Dev é escrito em Drizzle, em arquivos TypeScript por assunto. (packages/api/src/infra/database/schema/tasks/records.ts:5)
- Os menus do projeto ficam em uma lista única. (apps/web/src/features/projects/project-shell/components/ShellNav.tsx:11)
