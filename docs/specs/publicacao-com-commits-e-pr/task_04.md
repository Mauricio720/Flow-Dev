---
status: completed
title: Início da publicação pela API
type: backend
complexity: high
---

# Task 04: Início da publicação pela API

## Visão geral
Entrega `tasks.publication.get` e `tasks.publication.start`: o `PublicationService` monta a etapa (elegibilidade, defaults, última publicação) e inicia a publicação, preparando a branch sem worktree, gravando o registro e abrindo a sessão `publish`; o `PublicationController` confere a posse e traduz os erros. É a fatia P1 que deixa a publicação começar de verdade.

<critical>
- LEIA a spec (§6 REQ-003–012/019/027, §15, §16 "Publicar", §18) e as regras do projeto (AGENTS.md/CLAUDE.md, `.agents/rules/code-standards.md`) antes de começar. Leia as skills `layered-backend` e `trpc-nextjs`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`.agents/skills/software-testing/SKILL.md`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-003/REQ-004: `get` e `start` DEVEM recalcular a elegibilidade com `publicationBlockReason` (task 02) a partir do banco: último ciclo de revisão, sessões do trabalho, publicação `publishing`, `removed_at`.
- REQ-005/REQ-006/REQ-008: `get` DEVE devolver `defaults` (branch, base por `BranchOriginReader.defaultBase`, `createsBranchFrom` pelo `CheckoutBranchPreparer.inspect` quando sem worktree, referência, escolha) e `latest`/`lastOpenedUrl`.
- REQ-007: `start` DEVE recusar base inválida (forma pela task 02, `isValidBranchName` pela task 03) com `BAD_REQUEST` e a mensagem do campo.
- REQ-009: `start` DEVE registrar a publicação, abrir a sessão `publish` com a pasta de `SessionFolderService.resolve` (B-01) e o `publicationPrompt`, gravar `session_id` e devolver a `PublicationView`.
- REQ-010: chamadas concorrentes → só uma publicação (`"conflict"` do DAO vira `PRECONDITION_FAILED/publishing`); a mesma `requestKey` do mesmo usuário devolve a publicação já criada.
- REQ-011/REQ-012: sem worktree, DEVE recusar com `CONFLICT` "Há uma sessão ativa nesta pasta; encerre-a antes de publicar" quando houver sessão ativa de qualquer trabalho na pasta configurada, e com `CONFLICT` quando `flow/issue-<N>` já existir; senão, chama `CheckoutBranchPreparer.prepare` antes de lançar.
- REQ-019/REQ-020: Tentar de novo e Publicar de novo são o mesmo `start`.
- REQ-027 / B-06: só a pessoa operadora com a posse inicia; leitores recebem `get` sem ações; a posse é conferida contra o banco.
- §7.3: se o lançamento falhar, a publicação vai a `blocked` com "Não foi possível abrir a sessão de publicação: <motivo do lançamento>."
- NFR-03: `start` não espera o agente; devolve assim que a sessão é registrada.
- §19: log `publication_started` (`publicationId`, `taskId`, `sessionId`, `agent`, `branchCreated`).

## Interfaces
- **Consome:** `PublicationDao`, `publish` em `OpenPurpose`, `WorktreeChoiceDao.state` com `removedAt` (task 01); `publicationBlockReason`, `defaultChoice`, `issueReference`, `baseBranchProblem`, `publicationPrompt`, `publicationReportPath`, `launchFailedReason` (task 02); `BranchOriginReader`, `CheckoutBranchPreparer` (task 03); `SessionLauncher` (`application/services/terminal/sessionLauncher.ts`), `SessionFolderService`, `ReviewCycleDao`, `TerminalSessionDao`, `TaskError`, `mapTaskError`.
- **Produz:**
  - tipos `PublicationView` e `PublicationStage` exatamente como em §15 (com `worktree: null` nesta tarefa; a task 06 preenche);
  - `PublicationService.stage(input: { taskId: string; projectId: string }): Promise<PublicationStage>` e `PublicationService.start(input: PublicationStartInput): Promise<PublicationView>`, com `PublicationStartInput = { taskId: string; projectId: string; actorId: string; requestKey: string; baseBranch: string; choice: AgentChoice }`;
  - `PublicationController.get(principal, { projectId, taskId })` e `.start(principal, { projectId, taskId, requestKey, baseBranch, choice })`;
  - router `tasks.publication` com `get` (query) e `start` (mutation), schemas em `schemas/publication.ts`;
  - códigos de `TaskError` novos: `publication_unavailable` (com `blockReason`), `publication_base_invalid`, `publication_folder_busy`, `publication_branch_exists`, `work_closed`.

## Mini-tarefas

- [x] **04.1 — `PublicationService.stage`: etapa com elegibilidade e defaults**
  - **Arquivos:** `packages/api/src/application/services/publication/publicationTypes.ts` (criar), `packages/api/src/application/services/publication/publicationStageLoader.ts` (criar), `packages/api/src/application/services/publication/publicationView.ts` (criar), `packages/api/test/publication-stage.test.ts` (criar), `packages/api/test/publication-support.ts` (criar: semeia trabalho, ciclo, sessões e repositório temporário)
  - **Testes:** (sem ID da matriz; a regra já é provada em 02.1) um trabalho com ciclo `approved` e worktree → `available: true`, `defaults.branch = flow/issue-42`, `defaults.baseBranch` do `flowbase`, `reference: "closes"`; com sessão `running` → `blockReason: "session_busy"`; com publicação `opened` seguida de `blocked` → `latest.state = "blocked"` e `lastOpenedUrl` do PR aberto
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-stage.test.ts` passa
  - **Nota:** espelhe `application/services/review/reviewStageLoader.ts`.
- [x] **04.2 — `PublicationService.start`: validação, branch, registro e lançamento**
  - **Arquivos:** `packages/api/src/application/services/publication/publicationService.ts` (criar), `packages/api/src/application/services/publication/publicationStartChecks.ts` (criar), `packages/api/src/application/services/publication/publicationLaunch.ts` (criar), `packages/api/src/application/services/tasks/taskErrors.ts`, `packages/api/test/publication-start.test.ts` (criar), `packages/api/test/publication-start-checkout.test.ts` (criar)
  - **Testes:** V-03a, V-03c, V-04d, V-06e, V-06h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-start.test.ts test/publication-start-checkout.test.ts` passa
  - **Nota:** espelhe `reviewCycleService.ts`/`reviewStartChecks.ts`. Use o launcher real com runtime roteirizado, como em `test/review-session-launcher.test.ts`.
- [x] **04.3 — `PublicationController`, router `tasks.publication` e composição**
  - **Arquivos:** `packages/api/src/controllers/publicationController.ts` (criar), `packages/api/src/controllers/taskErrorMapper.ts`, `packages/api/src/schemas/publication.ts` (criar), `packages/api/src/routers/publication.ts` (criar), `packages/api/src/routers/tasks.ts`, `packages/api/src/infra/publicationComposition.ts` (criar), `packages/api/src/application/services/publication/publicationLog.ts` (criar), `packages/api/test/publication-router.test.ts` (criar)
  - **Testes:** V-03e, V-03f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-router.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** espelhe `controllers/reviewCycleController.ts`, `routers/review.ts` e `infra/reviewComposition.ts` (controller preguiçoso em `TasksRouterExtras`). Não toque em `taskPublicationController.ts` (publicação de Issues).

## Detalhes de implementação
O fluxo é o de §16 "Publicar". A ordem de `start`: posse (controller) → chave de pedido já usada (devolve) → elegibilidade → base → preparação da branch (só sem worktree) → `insertPublishing` → `SessionLauncher` com `publish` → `attachSession`. Se o lançamento lançar erro, `finish` com `blocked` e o motivo de §7.3, e a view devolvida já é `blocked`. A checagem de sessão ativa na pasta usa as sessões não encerradas cujo caminho é a pasta configurada (`TerminalSessionDao` / `lockedSessionFolder.ts`).

### Arquivos relevantes
- `packages/api/src/application/services/review/reviewCycleService.ts`, `reviewStartChecks.ts`, `reviewStageLoader.ts`, `reviewRequestKeys.ts`: padrão de início, idempotência e etapa.
- `packages/api/src/controllers/reviewCycleController.ts`, `packages/api/src/routers/review.ts`, `packages/api/src/infra/reviewComposition.ts`: padrão de controller, router e composição.
- `packages/api/src/application/services/terminal/sessionLauncher.ts` e `reviewStepOpen.ts`: como abrir uma sessão com finalidade própria.
- `packages/api/src/infra/database/dao/terminal/lockedSessionFolder.ts`: sessões por pasta.
- `packages/api/test/review-cycle-start.test.ts`, `review-cycle-support.ts`, `review-session-launcher.test.ts`: padrão de teste com Postgres e runtime roteirizado.

### Arquivos afetados
- Ver a lista de cada mini-tarefa.

### Decisões relacionadas
- DEC-01 (spec §17): sessão `publish` aberta pelo `SessionLauncher`.
- DEC-05 (spec §17): a recusa por trabalho encerrado na abertura fica em `SessionFolderService` (task 06); aqui ela já aparece como `work_closed` pela regra da task 02.

## Premissas
- `worktree` em `PublicationStage` fica `null` até a task 06.

## Testes atribuídos
- [ ] V-03a: operadora, ciclo `approved`, worktree, base `development` → publicação `publishing` gravada com `branch = flow/issue-42`, `issue_reference = closes`, sessão com `purpose = publish` aberta na pasta do worktree (recriada se tinha sumido, B-01) com o prompt de 02.4, `session_id` gravado e view com `sessionId` · serviço + Postgres + launcher com runtime roteirizado + git temporário.
- [ ] V-03c: segundo `start` com a mesma `requestKey` → mesma `id`, uma única sessão; `start` concorrente com outra chave → `publication_unavailable/publishing` · serviço + Postgres.
- [ ] V-04d: trabalho sem worktree e sessão `running` de outro trabalho na pasta configurada → `publication_folder_busy` com "Há uma sessão ativa nesta pasta; encerre-a antes de publicar", a pasta continua na branch anterior e nenhuma publicação gravada · serviço + Postgres + git temporário.
- [ ] V-06e: runtime roteirizado recusa abrir → publicação `blocked` com "Não foi possível abrir a sessão de publicação: <motivo>" e view devolvida `blocked` · serviço + Postgres + launcher roteirizado.
- [ ] V-06h: última publicação `blocked` → novo `start` com base `main` e Codex cria outra publicação `publishing` com esses campos; a bloqueada continua gravada · serviço + Postgres.
- [ ] V-03e: membro com leitura chama `start` → `FORBIDDEN`, nenhuma linha nem sessão; o mesmo membro chama `get` → `PublicationStage` com os mesmos dados que a operadora vê · router + Postgres.
- [ ] V-03f: a operadora perde a posse durante `publishing` (B-06) → ela recebe `FORBIDDEN` em `start`, a publicação em andamento continua `publishing` com a mesma sessão, e a nova dona pode iniciar depois do resultado · router + Postgres.

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `publication_started` aparece no log sem o texto da Issue nem saída do git.
- `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration` passam uma vez no fim da tarefa.
- `pnpm --dir packages/api typecheck` e `pnpm lint` sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução
- 04.1: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-stage.test.ts` → passou (1 arquivo, 3 testes).
- 04.2: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-start.test.ts test/publication-start-checkout.test.ts` → passou (2 arquivos, 10 testes), incluindo o launcher real e worktree/Postgres em V-03a.
- 04.3: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-router.test.ts` → passou (1 arquivo, 2 testes); `pnpm --dir packages/api typecheck` → passou.
- Fechamento: `pnpm --dir packages/api test` → passou (162 arquivos, 1020 testes); `pnpm --dir packages/api test:integration` → passou (246 arquivos, 1038 testes, 2 arquivos e 5 testes ignorados); `pnpm --dir packages/api typecheck` e `pnpm lint` → passaram. Uma execução integral anterior da integração falhou em testes de review-cycle; os testes afetados passaram isolados e a repetição integral passou.
- Arquivos adicionais necessários: `application/services/terminal/launchSessionInput.ts` e `sessionLauncher.ts` aceitam `purpose: publish`; `application/database/dao/terminalSessionDao.ts` e `infra/database/dao/terminal/drizzleTerminalSessionDao.ts` consultam sessões ativas pela pasta para REQ-012; `test/publication-support.ts` fornece fixture com launcher real para V-03a. `schema/tasks/publications.ts` foi alinhado à migration 0059 quanto ao limite da branch; testes de migration passaram (2 arquivos, 3 testes).
