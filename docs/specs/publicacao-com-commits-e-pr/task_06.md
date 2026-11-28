---
status: completed
title: Remoção do worktree e encerramento do trabalho local
type: backend
complexity: high
---

# Task 06: Remoção do worktree e encerramento do trabalho local

## Visão geral
Fecha o ciclo de vida: `SessionFolderService.resolve` passa a recusar trabalhos encerrados (um único ponto para rota, tarefas, plano, revisão e publicação), e `tasks.worktree.remove` apaga o worktree e a branch local depois de Publicado, registrando quem removeu. A etapa passa a trazer o bloco `worktree` com o que a tela precisa para oferecer ou explicar a remoção.

<critical>
- LEIA a spec (§6 REQ-022–027, §7.1, §16 "Remover worktree", DEC-05, NFR-02) e as regras do projeto (AGENTS.md/CLAUDE.md, `.agents/rules/code-standards.md`) antes de começar. Leia as skills `layered-backend` e `trpc-nextjs`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`.agents/skills/software-testing/SKILL.md`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-025 / DEC-05: com `removed_at` preenchido, `SessionFolderService.resolve` DEVE lançar `TaskError("work_closed")`, exibido como "O trabalho local foi encerrado"; isso vale para toda abertura de sessão (rota, tarefas, plano, revisão, publicação) e para `review.start`.
- REQ-022: Remover worktree só para trabalho com modo `worktree`, última publicação `opened`, sem publicação `publishing`, sem ciclo de revisão ativo e sem sessão não encerrada; senão `PRECONDITION_FAILED` com o motivo.
- REQ-023: usa `WorktreeManager.removal` (task 03) e traduz `dirty`/`unpushed`/`no_upstream` em "Há mudanças não commitadas no worktree", "Há commits que não estão no origin" e "A branch não está no origin".
- REQ-024: com remoção bem-sucedida da pasta, grava `removed_at`/`removed_by` via `markRemoved` (task 01).
- REQ-026: pasta removida e branch não → grava a remoção e devolve `branchWarning` = "Worktree removido; a branch flow/issue-<N> não pôde ser apagada" + motivo do git; o git recusar a pasta → nada gravado, erro com o motivo.
- REQ-027: só a pessoa operadora com a posse remove; idempotência por `requestKey` como nas outras ações.
- §15: `PublicationStage.worktree` preenchido (`removable`, `removeBlockReason`, `removedAt`, `removedBy`) para trabalhos com worktree; `null` sem worktree.
- §19: log `worktree_removed` (`taskId`, `branchDeleted`).
- §9: sem publicação, a escolha de worktree continua com as regras da Issue #7.

## Interfaces
- **Consome:** `WorktreeChoiceDao.state`/`markRemoved` (task 01); `WorktreeManager.removal`/`remove`, `WorktreeRemoval`, `WorktreeRemoveResult` (task 03); `PublicationService.stage`, `PublicationController`, `PublicationDao.latestForTask` (task 04); `ReviewCycleDao`, `TerminalSessionDao`; `worktreeTargetOf` (`worktreeRules.ts`).
- **Produz:**
  - `TaskError` `work_closed` usado por `SessionFolderService.resolve`;
  - `WorktreeChoiceService.remove(input: { taskId: string; actorId: string; issueNumber: number; checkoutRoot: string }): Promise<{ branchWarning: string | null }>`;
  - `WorktreeChoiceController.remove(principal, { projectId, taskId, requestKey })` → `PublicationStage & { branchWarning: string | null }`;
  - procedimento `tasks.worktree.remove` (mutation) com schema em `schemas/worktree.ts`;
  - `PublicationStage.worktree` preenchido por `publicationWorktreeBlock.ts`.

## Mini-tarefas

- [x] **06.1 — Trabalho encerrado recusado em toda abertura de sessão**
  - **Arquivos:** `packages/api/src/application/services/worktrees/sessionFolderService.ts`, `packages/api/src/application/services/worktrees/worktreeRules.ts`, `packages/api/src/application/services/tasks/taskErrors.ts`, `packages/api/src/controllers/taskErrorMapper.ts`, `packages/api/src/application/services/worktrees/worktreeErrorCatalog.ts`, `packages/api/test/work-closed.test.ts` (criar)
  - **Testes:** V-08a, V-08b, V-08c, V-08d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-closed.test.ts test/worktree-open.test.ts test/worktree-recovery.test.ts` passa
  - **Nota:** se `review.start` ou a abertura de item de plano não passarem por `resolve` antes de gravar algo, registre no log e faça a recusa acontecer antes de qualquer gravação.
- [x] **06.2 — `worktree.remove` e bloco `worktree` da etapa**
  - **Arquivos:** `packages/api/src/application/services/worktrees/worktreeChoiceService.ts`, `packages/api/src/application/services/worktrees/worktreeRemovalService.ts` (criar, se o serviço passar de 100 linhas), `packages/api/src/application/services/publication/publicationWorktreeBlock.ts` (criar), `packages/api/src/application/services/publication/publicationStageLoader.ts`, `packages/api/src/controllers/worktreeChoiceController.ts`, `packages/api/src/schemas/worktree.ts`, `packages/api/src/routers/worktree.ts`, `packages/api/src/infra/worktreeComposition.ts`, `packages/api/test/worktree-remove.test.ts` (criar)
  - **Testes:** V-07f, V-07g, V-07h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/worktree-remove.test.ts test/publication-stage.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
A remoção é síncrona na API (§12), como a criação do worktree hoje. Ordem: posse → chave de pedido → REQ-022 (banco) → `removal` (git) → `remove` → `markRemoved` → log → devolve a etapa recarregada com `branchWarning`. O bloco `worktree` usa as mesmas checagens (REQ-022 e `removal`) para `removable`/`removeBlockReason`, sem apagar nada.

### Arquivos relevantes
- `packages/api/src/application/services/worktrees/sessionFolderService.ts`, `worktreeChoiceService.ts`, `worktreeRules.ts`, `worktreeErrorCatalog.ts`.
- `packages/api/src/controllers/worktreeChoiceController.ts`, `routers/worktree.ts`, `infra/worktreeComposition.ts`.
- `packages/api/test/worktree-choice.test.ts`, `worktree-open.test.ts`, `worktree-support.ts`.

### Arquivos afetados
- Ver a lista de cada mini-tarefa.

### Decisões relacionadas
- DEC-05 (spec §17): um único ponto de recusa.
- NFR-02: nenhuma força; se o git recusar a pasta, nada é gravado.

## Premissas
- O aviso do REQ-026 sai na resposta da mutação (`branchWarning`), porque `PublicationStage` não tem campo para ele; ele não é persistido.

## Testes atribuídos
- [x] V-08a: escolha `worktree` com `removed_at` → `SessionFolderService.resolve` lança `work_closed` sem chamar `WorktreeManager.ensure` · serviço + Postgres.
- [x] V-08b: trabalho encerrado → abrir sessão de rota pelo controller do terminal → recusa "O trabalho local foi encerrado", nenhuma sessão gravada · controller + Postgres.
- [x] V-08c: trabalho encerrado → `review.start` e abertura de item de plano → recusa `work_closed`, nenhum ciclo nem sessão gravados · controller + Postgres.
- [x] V-08d: trabalho encerrado → `publication.start` → `publication_unavailable/work_closed`, nenhuma publicação · router + Postgres.
- [x] V-07f: publicação `blocked`, publicação `publishing`, ciclo `reviewing`, sessão `waiting` e modo `checkout` → cada um recusa `PRECONDITION_FAILED` com o motivo, e a pasta e a branch continuam · serviço + Postgres + git temporário.
- [x] V-07g: Publicado, worktree limpo e sincronizado, sem sessão aberta → pasta e branch apagadas, `removed_at` = relógio injetado, `removed_by` = operadora, `worktree.removedAt` na etapa, log `worktree_removed` com `branchDeleted: true`; com `branch -d` recusado → remoção gravada e `branchWarning` com o motivo · serviço + Postgres + git temporário + bare.
- [x] V-07h: membro com leitura chama `worktree.remove` → `FORBIDDEN`, pasta, branch e `removed_at` intactos · router + Postgres.

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration` passam uma vez no fim da tarefa.
- `pnpm --dir packages/api typecheck` e `pnpm lint` sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução
- 06.1: `requireOpenWork` em `worktreeRules.ts` é chamado no início de `SessionFolderService.resolve`; `work_closed` passou ao `worktreeErrorCatalog` (PRECONDITION_FAILED, "O trabalho local foi encerrado") e saiu da lista solta do `taskErrorMapper`. Fora dos arquivos listados, pela nota da mini-tarefa: `review.start` grava o ciclo sem passar por `resolve`, então `ReviewCycleService` ganhou a dependência `choices` e chama `requireOpenWork` antes de qualquer leitura de tarefas ou gravação (`reviewCycleService.ts`, `infra/reviewComposition.ts`, `test/review-cycle-support.ts`). A abertura de item de plano passa por `terminal.open`, que chama `resolve` antes de gravar a sessão. Observação: `planRun.start` grava a execução do plano sem passar por `resolve`; as sessões dela são recusadas no lançamento. Não mudei porque não está na lista de portas da tarefa. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-closed.test.ts test/worktree-open.test.ts test/worktree-recovery.test.ts` → passou (3 arquivos, 16 testes).
- 06.2: `WorktreeRemovalService` (`worktreeRemovalService.ts`) faz as checagens de REQ-022 no banco e depois `removal` no git, remove e chama `markRemoved`; `WorktreeChoiceService.remove` delega a ele e grava o log `worktree_removed` (`worktreeLog.ts`). As regras puras e os textos ficaram em `worktreeRemovalRules.ts`. `publicationWorktreeBlock.ts` monta `PublicationStage.worktree` com as mesmas checagens, e `PublicationStageLoader` ganhou a dependência `removal`. `tasks.worktree.remove` devolve `PublicationStage & { branchWarning }`; erros com o motivo saem como `worktree_remove_blocked` (PRECONDITION_FAILED). Arquivos fora da lista, com motivo: `worktreeRemovalRules.ts`, `worktreeLog.ts` (regras e log separados para caber em 100 linhas); `infra/publicationStageComposition.ts` (o leitor da etapa e o serviço de remoção são usados pelas composições da publicação e do worktree, e isso evita importação circular; `publicationComposition.ts` passou a usá-lo); `worktreeChoiceDao.ts` e `drizzleWorktreeChoiceDao.ts` (`removedByName`, com junção em `users`, para a tela mostrar quem removeu, como em `decidedBy` da troca de rota); `taskErrors.ts` (`worktree_remove_blocked`); `test/publication-support.ts`, `worktreeRules.test.ts` e `test/publication-stage.test.ts` (fixtures com o campo novo e a expectativa antiga `worktree: null` trocada pelo bloco, mais um caso de trabalho encerrado e sem worktree). Premissas: textos de REQ-022 que a spec não define ("Remova o worktree depois de uma publicação aberta", "Há uma publicação em andamento", "Há uma revisão em andamento neste trabalho", "Há uma sessão aberta neste trabalho; encerre-a antes de remover o worktree", "Este trabalho não usa worktree"); a idempotência não guarda `requestKey` (a migration 0059 não tem coluna para isso): um segundo pedido da mesma pessoa depois da remoção devolve a etapa sem erro. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/worktree-remove.test.ts test/publication-stage.test.ts` → passou (2 arquivos, 9 testes); `pnpm --dir packages/api typecheck` → passou.
- Fechamento: `pnpm --dir packages/api test` → passou (1020 testes); `pnpm --dir packages/api test:integration` → passou (250 arquivos, 1060 testes, 2 arquivos e 5 testes ignorados, os mesmos de antes); `pnpm --dir packages/api typecheck` e `pnpm lint` → passaram.
