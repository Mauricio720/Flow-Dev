---
status: completed
title: Leituras, permissões e router applicationMap
type: backend
complexity: medium
---

# Task 06: Leituras, permissões e router applicationMap

## Visão geral
Expõe o mapa, o histórico, a conversa e as ações pelo tRPC, com o acesso conferido em cada procedimento. É o contrato que a web consome.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.agents/rules/`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Dividir um arquivo para respeitar o limite de 100 linhas é permitido. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados.
- NÃO rode a suíte completa nem e2e nesta tarefa: só os arquivos de teste citados, o typecheck e o lint dos pacotes alterados. Os e2e rodam na 09.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas; não marque nada sem prova.
</critical>

## Requisitos
- REQ-035, REQ-036, REQ-037 e a tabela de permissões da spec §7.
- REQ-013: a conversa é só da própria pessoa e igual em todos os níveis.
- REQ-018 e B-08: a leitura da conversa informa a máquina do pedido e quando ela não está respondendo.
- REQ-034 (dados): histórico do item, do mais novo ao mais antigo.
- Spec §15 (procedimentos e erros) e §19 (segurança).

## Interfaces
- **Consome:** `MapChatService` (03); `MapChangeService` e `MapDao` (04); `ReadAccessGate`; `machineName(hostId, currentHostId)`.
- **Produz:**
  - `ReadAccessGate.require(actor, projectId): Promise<{ archived: boolean }>`;
  - `application/services/application-map/mapQueryService.ts`: `MapQueryService`, com `view`, `history` e `chat`;
  - router `applicationMap` com os nove procedimentos da spec §15: `view`, `history`, `chat`, `send`, `retry`, `cancel`, `confirmRemoval`, `discardRemoval`, `movePositions`;
  - `chat` devolve `{ messages, nextCursor, active, removal }`, com `active = { id, state, createdAt, machine: string | null, stalledMachine: string | null }`;
  - tipos para a web por `RouterOutputs["applicationMap"]`.

## Mini-tarefas

- [x] **06.1 — Leitura do mapa e guarda de acesso com o estado de arquivado**
  - **Arquivos:** `packages/api/src/application/services/projects/readAccessGate.ts` e `readAccessGate.test.ts`, `packages/api/src/application/services/application-map/mapQueryService.ts` e `mapView.ts` (criar), `packages/api/src/infra/applicationMapComposition.ts`, `packages/api/test/application-map-view.test.ts` (criar)
  - **Testes:** V-08h, V-08j, V-08k
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/projects/readAccessGate.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-view.test.ts` passam
- [x] **06.2 — Histórico do item e conversa da pessoa**
  - **Arquivos:** `mapQueryService.ts`, `packages/api/src/application/database/dao/mapReadDao.ts`, `packages/api/src/infra/database/dao/application-map/drizzleMapReadDao.ts` (criar), `packages/api/test/application-map-chat-read.test.ts` e `application-map-history.test.ts` (criar)
  - **Testes:** V-08e, V-08f, V-08i, V-06j, V-06k
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-chat-read.test.ts test/application-map-history.test.ts` passa
- [x] **06.3 — Router, entradas e tradução de erros**
  - **Arquivos:** `packages/api/src/schemas/applicationMap.ts`, `packages/api/src/controllers/applicationMapController.ts` e `applicationMapErrorMapper.ts`, `packages/api/src/routers/applicationMap.ts` (criar), `packages/api/src/routers/index.ts`, `packages/api/test/application-map-router.test.ts` e `application-map-permissions.test.ts` (criar)
  - **Testes:** V-08a, V-08b, V-08c, V-08d, V-08g, V-08l
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-router.test.ts test/application-map-permissions.test.ts` passa; `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` sem erros

## Detalhes de implementação
Siga `routers/skillHuman.ts` (`lazyController` e mapper) e `comprehensionErrorMapper.ts`.

- `view` compara `known` com a revisão e o layout atuais e só carrega o mapa se algo mudou. Repositório arquivado precisa aparecer mesmo com `changed: false`; devolva `readOnlyReason` nos dois casos.
- O `ReadAccessGate` precisa ser um só por controller, porque guarda o resultado por 10 s. Os controllers atuais ignoram o novo retorno.
- `stalledMachine` só vem preenchido quando o pedido está na fila há mais de 2 min e aquela máquina não tem outro pedido em execução com lease válido.
- `machine` só vem preenchido quando o pedido roda em outra máquina.
- `request_active` e `removal_resolved` → `CONFLICT`; repositório arquivado → `PRECONDITION_FAILED`; pedido de outra pessoa → `NOT_FOUND`.

### Arquivos relevantes
- `packages/api/src/controllers/qaCycleController.ts`: uso atual do `ReadAccessGate`.
- `packages/api/src/application/services/machines/machineName.ts`: nome de máquina para a tela.

### Decisões relacionadas
- DEC-06 da arquitetura: todo membro que lê o projeto altera o mapa.

## Premissas
- Um projeto sem mapa responde `view` com listas vazias, revisão 0 e layout 0, sem criar a linha.
- Cancelar e descartar continuam permitidos com o repositório arquivado (premissa da 03).

## Testes atribuídos
Fronteira: router e PostgreSQL reais; GitHub dublado pelo `fixture`; relógio controlado nos prazos.
- [ ] V-08h: `view` com a revisão e o layout atuais → `changed: false`, sem o mapa; depois de uma mudança ou de um movimento → o mapa novo
- [ ] V-08j: projeto sem mapa → listas vazias, e nenhuma linha em `project_maps`
- [ ] V-08k: duas leituras em 10 s → uma consulta ao GitHub, e o estado de arquivado vem nas duas
- [ ] V-08e: Bruno abre a conversa do projeto → não vê as mensagens de Ana; cancelar, repetir, confirmar ou descartar um pedido dela → `NOT_FOUND`
- [ ] V-08f: histórico de um item de outro projeto → `NOT_FOUND`, sem dados
- [ ] V-08i: item com 12 revisões → 10 na primeira página, da mais nova para a mais antiga, e 2 na seguinte, com autoria e antes e depois; o histórico de item removido continua legível
- [ ] V-06j: pedido na fila há mais de 2 min sem a máquina trabalhar → `stalledMachine` com o nome; com 1 min 59 s, ou com a máquina atendendo outro pedido → nulo
- [ ] V-06k: conversa aberta em outra máquina com pedido em execução → o pedido ativo, com o nome da máquina em que ele roda
- [ ] V-08a: membro que lê o projeto → cada procedimento responde
- [ ] V-08b: administrador → cada procedimento responde
- [ ] V-08c: pessoa sem acesso → cada procedimento é negado, sem nome nem conteúdo do mapa no erro
- [ ] V-08d: repositório arquivado → `view`, `history` e `chat` respondem, com o motivo; `send`, `retry`, `confirmRemoval` e `movePositions` → `PRECONDITION_FAILED`, sem gravar
- [ ] V-08g: mensagem com 4.000 caracteres e 50 posições → aceitas; 4.001 caracteres, mensagem vazia, 0 ou 51 posições → `BAD_REQUEST`
- [ ] V-08l: chamada sem sessão → `UNAUTHORIZED`

## Critérios de sucesso
- Mini-tarefas marcadas, com o "Pronto quando" executado, e testes atribuídos passando.
- Nenhum procedimento aceita um ID de pessoa vindo do cliente.
- Typecheck dos dois pacotes sem erros.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos e resultado · desvios. -->
- 2026-12-30 · 06.1 · Gate de leitura retorna e armazena estado arquivado; view compara versões e responde mapa vazio sem persistir linha. · `vitest run src/application/services/projects/readAccessGate.test.ts` e `vitest run --config vitest.integration.config.ts test/application-map-view.test.ts` passaram.
- 2026-12-30 · 06.2 · Leituras paginadas do histórico e da conversa limitadas à pessoa autenticada, com indicação de máquina remota. · `vitest run --config vitest.integration.config.ts test/application-map-chat-read.test.ts test/application-map-history.test.ts` passou.
- 2026-12-30 · 06.3 · Router `applicationMap` registrado com nove procedimentos, entradas Zod e erros mapeados; nenhum endpoint recebe pessoa do cliente. · Testes de router/permissões, typecheck de API e web passaram. · `pnpm --dir packages/api` não define `lint`; `pnpm -w run lint` passou com um warning em `useConversationScroll.ts`.
