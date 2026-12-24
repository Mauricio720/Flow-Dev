---
status: completed
title: Abertura comum de sessão parte da branch do GitHub
type: backend
complexity: medium
---

# Task 05: Abertura comum de sessão parte da branch do GitHub

## Visão geral
Quando a branch da issue não existe na máquina, a abertura de sessão passa a procurá-la no GitHub antes de criar uma do zero. Se não der para consultar, a pessoa decide na tela; numa abertura automática, a abertura falha com o motivo.

<critical>
- LEIA a spec (`spec.md`, nesta pasta), `AGENTS.md`, `.claude/rules/code-standards.md` e as skills indicadas em "Detalhes de implementação" antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados; concorrência sincronizada por transação, nunca por espera fixa.
- NÃO rode a suíte completa nem o e2e completo: isso é da etapa de Regressão. Rode só os testes citados aqui, os que cobrem diretamente os arquivos que você alterou, e o typecheck e o lint dos pacotes alterados (`packages/api` não tem script de lint). Não aumente `testTimeout` nem defina `TEST_DATABASE_URL`.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas; não marque nada sem prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-025: SE a branch não existir na máquina ao preparar a worktree, DEVE procurá-la no GitHub e, se existir, partir dela.
- REQ-026: SE não existir em nenhum dos dois, DEVE criá-la a partir do commit atual do clone, como hoje.
- REQ-027: SE a consulta falhar na abertura feita pela pessoa, DEVE avisar e só criar a partir do commit atual com o aceite dela; numa abertura automática, DEVE falhar com o motivo.
- Não muda (spec §9): com a branch na máquina, abrir sessão não consulta a rede.

## Interfaces
- **Consome:** `RemoteBranchReader`, `RemoteFailure`, `WorktreeTransferPreparer` (task 04); `WorkMachineClaims.during` já em volta da preparação (task 02).
- **Produz:**
  - `SessionFolderInput` ganha `repository: string` e `acceptHeadBase: boolean`; `SessionFolderPreviewInput` ganha `repository: string`;
  - `WorktreePreviewState` ganha `"from_remote" | "remote_unavailable"`;
  - `tasks.terminal.open` ganha `acceptHeadBase: boolean`, padrão `false`;
  - motivo `machine_remote_unavailable` (PRECONDITION_FAILED), com o motivo em português: sem rede, sem permissão, tempo esgotado ou falha do git.

## Mini-tarefas

- [x] **05.1 — Serviço da pasta consulta o GitHub quando a branch falta**
  - **Arquivos:** `packages/api/src/application/services/worktrees/{sessionFolderService,worktreeRules,worktreeRules.test}.ts`, `src/application/services/machines/machineErrorCatalog.ts`, `src/application/services/tasks/taskErrors.ts`, `src/infra/worktreeComposition.ts`, `src/controllers/terminalSessionController.ts`, `src/application/services/terminal/sessionLauncher.ts`, `src/schemas/` (entrada de `terminal.open`), `test/session-open-remote-branch.test.ts` (criar)
  - **Testes:** V-09a, V-09b, V-09c, V-09d, V-09e, V-09f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-open-remote-branch.test.ts test/worktree-open.test.ts test/terminal-preflight.test.ts test/terminal-open.test.ts test/worktree-recovery.test.ts` e `pnpm --dir packages/api exec vitest run src/application/services/worktrees` passam; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** `SessionLauncher.launch` (plano, ciclos, publicação, guia) sempre usa `acceptHeadBase: false`; só `terminal.open` repassa o aceite.
- [x] **05.2 — Aviso e aceite no diálogo da sessão**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/{worktreeCopy,worktreeModel}.ts`, `components/{TerminalWorktreeSummary,TerminalFolderSummary,TerminalLaunchBody,TerminalLaunchFooter,TerminalWorktreeDialog.test}.tsx`, `hooks/useTerminalLaunch.ts`, `apps/web/src/test/terminal.ts`
  - **Testes:** V-09g
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/TerminalWorktreeDialog.test.tsx src/features/issues/assigned-work/components/TerminalLaunchDialog.test.tsx` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros

## Detalhes de implementação
Skills: `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`. Leia também `apps/web/AGENTS.md` e `apps/web/DESIGN.md` na 05.2.

A consulta só ocorre no estado `missing` com `branchExists: false`. Com `found`, busque e crie pela `WorktreeTransferPreparer` com origem `remote`. Com `missing`, siga o caminho atual.

### Arquivos relevantes
- `packages/api/test/remote-repository-support.ts` (task 04): bare local.
- `packages/api/test/worktree-support.ts`: `worktreeWorld`, `openSession`, `preflightOf`. Os clones desses testes têm remoto do GitHub sem rede: ligue-os a um bare local para não depender da internet.

### Decisões relacionadas
- DEC-06 (spec §17): uma branch local atrasada não é detectada aqui.

## Premissas
Nenhuma.

## Testes atribuídos
Fronteira real: routers e serviço com Postgres de teste e git real; na V-09g, componente com cliente tRPC falso.
- [x] V-09a: `flow/issue-42` só no GitHub → a worktree da sessão contém os commits dela
- [x] V-09b: branch em nenhum dos dois → criada a partir do commit atual do clone
- [x] V-09c: GitHub fora do ar: sem aceite → recusa `machine_remote_unavailable` com o motivo, sem branch, worktree nem sessão; com `acceptHeadBase` → abre a partir do commit atual
- [x] V-09d: a mesma falha numa abertura automática (sessão do plano) → a abertura falha com o motivo e nenhuma branch é criada
- [x] V-09e: branch já na máquina e remoto inacessível → abre normalmente, sem consultar o remoto
- [x] V-09f: preflight → `from_remote` com a branch no GitHub e `remote_unavailable` com o GitHub fora do ar
- [x] V-09g: diálogo com `remote_unavailable` → explica que não foi possível consultar o GitHub e só habilita "Iniciar sessão" depois de marcar o aceite; com `from_remote` → diz que parte da branch do GitHub

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- Uma sessão aberta com a branch só no GitHub contém os commits dela.
- Typecheck dos pacotes alterados (e lint de `apps/web`, se alterado) sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com resultado, desvios. -->
- 05.1 (2026-12-24): a consulta ao GitHub quando a branch falta ficou em `remoteBranchStart.ts` (arquivo novo, para o serviço da pasta não passar de 100 linhas), chamada por `resolve` e `preview`. `committedClone` passou a ligar o remoto a um bare local, e `test/work-closed.test.ts` foi ajustado à nova assinatura. `vitest ... test/session-open-remote-branch.test.ts test/worktree-open.test.ts test/terminal-preflight.test.ts test/terminal-open.test.ts test/worktree-recovery.test.ts test/work-closed.test.ts` — passou (6 arquivos, 37 testes); `vitest run src/application/services/worktrees` — passou (4 testes); `pnpm --dir packages/api typecheck` — sem erros.
- 05.2 (2026-12-24): aviso para `from_remote` e `remote_unavailable` e caixa de aceite no diálogo. Desvio: o aceite também aparece quando a abertura é recusada com `machine_remote_unavailable` depois de um preflight bem-sucedido (a busca dos commits pode falhar sem a consulta ter falhado); `useTerminalSender.ts` entrou na mudança por isso. `vitest run TerminalWorktreeDialog + TerminalLaunch*` — passou (9 arquivos, 50 testes); typecheck web — sem erros; lint web — 0 erros, 1 warning preexistente em `useConversationScroll.ts`.
