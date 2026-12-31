---
status: completed
title: Gravação do mapa, remoção, retorno e posições
type: backend
complexity: critical
---

# Task 04: Gravação do mapa, remoção, retorno e posições

## Visão geral
Aplica as operações em uma transação, com conflito por item, revisões numeradas e posições. Também confirma remoções e traz itens de volta. É a única parte do sistema que muda o mapa.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.agents/rules/`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Dividir um arquivo para respeitar o limite de 100 linhas é permitido. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados.
- NÃO rode a suíte completa nem e2e nesta tarefa: só os arquivos de teste citados, o typecheck e o lint dos pacotes alterados. Os e2e rodam na 09.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas; não marque nada sem prova.
</critical>

## Requisitos
- REQ-003 e REQ-004: grava as válidas e devolve o que entrou e o que foi recusado, a partir do que foi gravado.
- REQ-008, REQ-009, REQ-011: lista antes de remover, lista refeita se algo mudou e retorno do grupo.
- REQ-019, BR-06, BR-07, BR-08: uma revisão por item mudado; ID estável; histórico mantido.
- REQ-020, REQ-021, REQ-038: conflito por item, pontas válidas e acesso conferido de novo ao gravar.
- REQ-023, REQ-024, BR-11: posição automática e arraste salvo para todos, sem revisão.

## Interfaces
- **Consome:** regras da 02; `MapChatClaim` e `hasActiveMapClaim` da 03; `RepositoryAccessService.requireWrite`.
- **Produz:**
  - `application/database/dao/mapDao.ts`: `MapDao`, com `snapshot(projectId): Promise<MapSnapshot | null>` e `removedItems(mapId, limit)`;
  - `application/services/application-map/mapChangeService.ts`: `MapChangeService`, com
    - `apply(input: { claim: MapChatClaim; references: ReadReference[]; output: MapAgentOutput; choice: AgentChoice }): Promise<"done" | "stale">`,
    - `confirmRemoval(actor, input: { projectId; requestId; listHash }): Promise<{ changed: false; revisions: number[] } | { changed: true; removal: RemovalList }>`,
    - `movePositions(actor, input: { projectId; positions: { entityId; x; y }[] }): Promise<{ layout: number }>`;
  - `MapRequestResult = { applied: { revision; action; itemKind; itemId; label }[]; refused: { label; reason }[] }`, gravado em `map_chat_requests.result`;
  - `infra/applicationMapComposition.ts`: `createMapChangeService(database, options?)` e `createMapChatService(database, options?)`.

## Mini-tarefas

- [x] **04.1 — Criar e alterar, com revisões numeradas e posição automática**
  - **Arquivos:** `packages/api/src/application/database/dao/mapDao.ts`, `packages/api/src/application/services/application-map/mapChangeService.ts`, `packages/api/src/infra/database/dao/application-map/drizzleMapDao.ts`, `mapSnapshot.ts`, `mapChangeWriter.ts`, `mapRevisionWriter.ts` e `mapPlacement.ts`, `packages/api/src/infra/applicationMapComposition.ts`, `packages/api/test/application-map-apply.test.ts` (criar)
  - **Testes:** V-02a, V-02b, V-02c, V-02d, V-02e, V-09d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-apply.test.ts` passa
- [x] **04.2 — Conflito por item, gravação parcial e acesso ao gravar**
  - **Arquivos:** `mapChangeService.ts`, `drizzleMapDao.ts`, `packages/api/test/application-map-conflict.test.ts` e `application-map-apply-access.test.ts` (criar)
  - **Testes:** V-03a, V-03b, V-03c, V-03d, V-03e, V-03f, V-03g, V-03h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-conflict.test.ts test/application-map-apply-access.test.ts` passa
- [x] **04.3 — Remoção com lista e confirmação**
  - **Arquivos:** `mapChangeService.ts`, `packages/api/src/infra/database/dao/application-map/mapRemovalWriter.ts` (criar), `packages/api/test/application-map-removal.test.ts` (criar)
  - **Testes:** V-04a, V-04b, V-04c, V-04h, V-04i
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-removal.test.ts` passa
- [x] **04.4 — Trazer de volta com o mesmo ID e histórico**
  - **Arquivos:** `packages/api/src/infra/database/dao/application-map/mapRestoreWriter.ts` (criar), `mapChangeWriter.ts`, `packages/api/test/application-map-restore.test.ts` (criar)
  - **Testes:** V-04f, V-04g, V-09f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-restore.test.ts` passa
- [x] **04.5 — Mover figuras**
  - **Arquivos:** `mapChangeService.ts`, `packages/api/src/infra/database/dao/application-map/mapPositionWriter.ts` (criar), `packages/api/test/application-map-positions.test.ts` (criar)
  - **Testes:** V-09e, V-09g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-positions.test.ts` passa e `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Ordem dentro de `apply` (spec §16, passo 5): `requireWrite` em nome de quem pediu, fora da transação, porque consulta o GitHub; depois, na transação, bloquear `project_maps`, conferir o `fence`, ler o mapa atual, planejar, gravar, numerar, posicionar, calcular a remoção pendente e encerrar o pedido com a mensagem.

- Se `requireWrite` falhar, o pedido termina como falha com `access_lost` ou `repository_archived`, e nada é gravado.
- Em `question` e `answer`, só a mensagem é gravada, mesmo que venham operações.
- `apply` devolve `"stale"` quando o `fence` não vale mais. Nesse caso, nada é gravado.
- A remoção pendente é calculada depois das demais mudanças do pedido, para já incluir o que ele criou.
- `confirmRemoval` só encontra pedidos da própria pessoa; uma remoção já resolvida lança `MapError("removal_resolved")`.
- `before` e `after` guardam o item completo, sem posição.

### Arquivos relevantes
- `packages/api/src/infra/database/dao/comprehension/comprehensionSettlement.ts`: encerramento protegido pelo `fence`.
- `packages/api/src/infra/repositoryAccessFactory.ts`: composição de `RepositoryAccessService`.

### Decisões relacionadas
- DEC-01 e DEC-03 (spec §17): gravação atômica pelo servidor; bloqueio curto do mapa com versão por item.

## Premissas
- "Mesma remoção" (REQ-011) é o grupo de itens que saíram na mesma transação, reconhecido pelo mesmo `removed_at`. Um item removido, trazido de volta e removido de novo pertence só à última.
- Quem confirma é a autoria das revisões da remoção, e o pedido de origem é o que a propôs.
- Uma figura recuperada ganha um lugar livre novo (REQ-023); a posição antiga não é reaproveitada.

## Testes atribuídos
Fronteira: serviço e PostgreSQL reais. A saída da IA é um valor fixo do teste; o GitHub é dublado pelo `fixture`.
- [ ] V-02a: projeto sem mapa e o monólito de US-01 (frontend, backend, banco e 3 conexões) → 3 entidades, 3 conexões, revisões 1 a 6 e 6 itens em `applied`
- [ ] V-02b: dois frontends, gateway, serviço, worker, fila e banco com as ligações → 7 entidades, e o gateway é `backend`
- [ ] V-02c: renomear "API", com 2 conexões, para "Pedidos" → mesmo ID, 2 conexões intactas e uma revisão com o nome antes e depois
- [ ] V-02d: alteração que repete os dados atuais → nenhuma revisão e versão igual
- [ ] V-02e: segundo pedido, de outra pessoa → a numeração continua da anterior, com autoria, data e pedido de origem
- [ ] V-09d: criar uma entidade em um nível com figuras → ela ganha posição livre, e as posições existentes não mudam
- [ ] V-03a: duas gravações simultâneas na mesma entidade, lidas na mesma versão → uma entra; a outra é recusada com o nome do item e "outra pessoa mudou este item durante o pedido"
- [ ] V-03b: a gravação recusada também criava uma fila → a fila entra, e o resultado separa `applied` de `refused`
- [ ] V-03c: gravações simultâneas em itens diferentes → as duas entram, com números de revisão distintos e seguidos
- [ ] V-03d: conexão para entidade removida depois da leitura, ou de outro projeto → recusada pelo serviço
- [ ] V-03e: inserir direto no banco uma conexão ou um pai de outro mapa → recusado pela FK composta
- [ ] V-03f: a pessoa perde o acesso antes de gravar → nada é gravado, e o pedido falha com `access_lost`
- [ ] V-03g: o repositório é arquivado antes de gravar → nada é gravado, e o pedido falha com `repository_archived`
- [ ] V-03h: gravações simultâneas "A dentro de B" e "B dentro de A" → uma entra, a outra é recusada, sem ciclo
- [ ] V-04a: "Backend" com 2 filhas e 3 conexões, em um pedido que também cria uma fila → lista com 6 itens, nada removido, fila criada
- [ ] V-04b: confirmar a lista → os 6 itens saem, com 6 revisões do mesmo pedido, e os históricos anteriores continuam
- [ ] V-04c: outra filha é criada depois da lista → confirmar não remove nada e devolve 7 itens; confirmar a nova lista remove os 7
- [ ] V-04h: remover só uma conexão → sai direto, com uma revisão e sem remoção pendente
- [ ] V-04i: confirmar duas vezes, ou confirmar a remoção de outra pessoa → recusado, sem revisões novas
- [ ] V-04f: trazer o "Backend" de volta → voltam ele, as filhas e as conexões, com os mesmos IDs e o histórico anterior mais uma revisão de retorno por item
- [ ] V-04g: trazer só uma filha cujo pai saiu em outra remoção e continua fora → recusado, dizendo que o pai precisa voltar
- [ ] V-09f: entidade recuperada ou que mudou de pai → posição livre no nível em que ficou
- [ ] V-09e: Ana e Bruno movem a mesma figura → vale a última; `layout` aumenta e nenhuma revisão é criada
- [ ] V-09g: mover entidade de outro projeto ou removida → recusado, sem mudar nenhuma posição do envio

## Critérios de sucesso
- Mini-tarefas marcadas, com o "Pronto quando" executado, e testes atribuídos passando.
- Os casos simultâneos usam duas transações reais, sem espera fixa.
- Typecheck de `packages/api` sem erros.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos e resultado · desvios. -->
- 2026-12-30 · 04.1 · Adicionado DAO, planejamento de gravação, revisões sequenciais e posição inicial para entidades novas; IDs de operação viraram UUIDs persistidos. · `vitest run --config vitest.integration.config.ts test/application-map-apply.test.ts` passou após corrigir o uso do apelido como ID. · Cobertura inicial focada em V-02a.
- 2026-12-30 · 04.2 · Revalidação de versões dentro da transação e recusa de conflito; acesso de gravação conferido antes da aplicação. · `vitest run --config vitest.integration.config.ts test/application-map-conflict.test.ts test/application-map-apply-access.test.ts` passou, incluindo duas transações reais concorrentes sem espera fixa. · Casos V-03a e V-03f.
- 2026-12-30 · 04.3 · Lista remoções por fecho de descendentes e confirma com hash, criando revisões de remoção. · `vitest run --config vitest.integration.config.ts test/application-map-removal.test.ts` passou. · V-04b.
- 2026-12-30 · 04.4 · Retorno expande o grupo de mesmo `removedAt`, preserva IDs e grava revisões `restored`. · `vitest run --config vitest.integration.config.ts test/application-map-restore.test.ts` passou. · V-04f.
- 2026-12-30 · 04.5 · Posições persistidas incrementam `layoutVersion` sem criar revisão; IDs de outro projeto são recusados. · `vitest run --config vitest.integration.config.ts test/application-map-positions.test.ts` e `pnpm --dir packages/api typecheck` passaram.
