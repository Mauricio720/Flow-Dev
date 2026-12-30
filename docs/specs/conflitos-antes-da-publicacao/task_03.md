---
status: completed
title: Worktree nasce da base atualizada
type: backend
complexity: high
---

# Task 03: Worktree nasce da base atualizada

## Visão geral

Ao criar a worktree pela primeira vez, o Flow Dev busca a base no GitHub e parte do commit mais recente. Se a base local tiver commits próprios ou não puder ser conferida, parte do commit local. Quando isso importa, o trabalho mostra um aviso.

<critical>
- LEIA a spec e as regras do projeto (`AGENTS.md`, `apps/web/AGENTS.md` ao mexer na web, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados.
- NÃO RODE a suíte completa nem e2e nesta tarefa. Rode os testes citados, os que cobrem os arquivos alterados, o typecheck e o lint do pacote alterado. A suíte completa é da etapa de Regressão; os e2e ficam na 09.3.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só com todas as mini-tarefas marcadas e os critérios de sucesso comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
- Não faça commit, push nem PR.
</critical>

**Skills obrigatórias:** `layered-backend`, `nextjs-folder-structure`, `software-testing`.

**Caminhos:** `application/`, `infra/` e `controllers/` ficam em `packages/api/src/`; `cycleProfiles/` fica em `packages/api/src/application/services/review/`. Os demais partem da raiz do repositório.

## Requisitos

- REQ-001, REQ-002, REQ-003 (US-01) — spec §6
- REQ-022, momento `start`
- Não muda: a `main` local e a pasta do clone; um trabalho retomado em outra máquina parte da branch dele no GitHub (§9).

## Interfaces

**Consome:**

- Task 01: `BaseBranchSource.fetch`
- Task 02: `BaseIntegrationDao.insert/latest`
- `SessionFolderService.resolve`, `RemoteBranchStart.prepare`, `addWorktree`

**Produz:**

```ts
// application/worktrees/worktreeStartPoint.ts
export type WorktreeStartPoint =
  | { kind: "remote"; baseBranch: string; sha: string }
  | { kind: "local"; baseBranch: string | null; reason: "ahead" | "diverged" | "missing" | "unavailable" };
export interface WorktreeStartPointReader { read(input: { checkoutRoot: string; repository: string }): Promise<WorktreeStartPoint> }

// WorktreeChoiceView ganha
baseStart: { kind: "diverged" | "unverified"; baseBranch: string } | null
```

## Mini-tarefas

- [x] **03.1 — A worktree parte do commit certo**
  - **Arquivos:** `application/worktrees/worktreeStartPoint.ts` (criar), `infra/worktrees/gitWorktreeStartPoint.ts` (criar), `infra/worktrees/worktreeGit.ts`, `infra/worktrees/gitWorktreeManager.ts`, `application/worktrees/worktreeManager.ts`, `application/services/worktrees/sessionFolderService.ts` e `infra/worktreeComposition.ts` (alterar), `packages/api/test/worktree-base-start.test.ts` (criar)
  - **Testes:** V-01a, V-01b, V-01c, V-01d, V-01e, V-01f, V-01g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/worktree-base-start.test.ts test/worktree-open.test.ts test/session-open-remote-branch.test.ts test/worktree-recovery.test.ts` passa
  - **Nota:** crie a branch a partir do SHA, não de `origin/main`: partir da referência remota configura upstream, e a remoção da worktree usa `@{u}`.
- [x] **03.2 — O início fica registrado e aparece na leitura do trabalho**
  - **Arquivos:** `application/services/worktrees/sessionFolderService.ts` e `worktreeChoiceView.ts` (alterar), `controllers/mappers/taskWorkspaceDtoMapper.ts` e quem o alimenta (alterar), `packages/api/test/worktree-base-start-view.test.ts` (criar)
  - **Testes:** V-10f, V-01h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/worktree-base-start-view.test.ts test/worktree-choice.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
- [x] **03.3 — O trabalho mostra o aviso**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/worktreeCopy.ts`, `worktreeContract.ts` e `components/WorktreeChoiceSection.tsx` (alterar), `components/WorktreeChoiceSection.test.tsx` (alterar)
  - **Testes:** V-01i, V-01j
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/WorktreeChoiceSection.test.tsx` passa; `pnpm --dir apps/web typecheck && pnpm --dir apps/web lint` sem erros

## Detalhes de implementação

- **Ordem em `resolve`:** primeiro `RemoteBranchStart.prepare` (branch da issue já no GitHub). O ponto de partida só é lido se a branch ainda não existir localmente nem no GitHub.
- **Base local:** é a branch atual do clone, a mesma que `addWorktree` grava em `flowbase`. Com `HEAD` solto, siga como hoje, sem registro.
- **Regra:** igual ou atrasada → SHA do GitHub; à frente ou divergente → commit local; ausente no GitHub ou não conferida → commit local.
- **Aviso:** só `diverged` e `unavailable` geram `baseStart`. Estar só à frente ou não existir no GitHub não gera aviso (REQ-003).
- **Falha ao registrar** não pode impedir a sessão de abrir.

### Arquivos relevantes

- `packages/api/src/application/services/worktrees/remoteBranchStart.ts`: prioridade da branch já publicada
- `packages/api/test/worktree-support.ts`: o `github.git` nasce vazio, então os testes atuais caem no caso "ausente no GitHub" e devem continuar passando

### Arquivos afetados

- `packages/api/src/infra/worktrees/worktreeGit.ts`: `addWorktree` recebe o ponto de partida
- `packages/api/src/application/services/worktrees/worktreeChoiceView.ts`: ganha `baseStart`
- Dublês da web que montam `detail.worktree` (`apps/web/src/test/`): acrescente `baseStart: null`

### Decisões relacionadas

- §15 (spec): "a leitura da pasta do trabalho ganha `baseStart`" foi lida como `detail.worktree`, mostrado na seção de worktree

## Premissas

- PR-02 (spec §11): com a base divergente, a worktree nasce do commit local.

## Testes atribuídos

- [x] V-01a: `main` local 3 commits atrás do GitHub → a worktree nasce do commit do GitHub, e a `main` local continua no mesmo commit · git e Postgres
- [x] V-01b: `main` local igual → nasce desse commit, sem aviso · git e Postgres
- [x] V-01c: `main` local com um commit não enviado → nasce do commit local, sem aviso · git e Postgres
- [x] V-01d: `main` local com commit próprio e também atrasada → nasce do commit local · git e Postgres
- [x] V-01e: base inexistente no GitHub → nasce do commit local e a sessão abre · git e Postgres
- [x] V-01f: GitHub fora do ar → nasce do commit local e a sessão abre · git e Postgres
- [x] V-01g: branch da issue já no GitHub e base avançada → a worktree parte da branch da issue (§9) · git e Postgres
- [x] V-01h: leitura do trabalho nos casos V-01d e V-01f → `baseStart` `diverged` e `unverified`; nos demais, `null` · Postgres
- [x] V-10f: criação da worktree → um registro `start` com base e resultado; reabrir a sessão não cria outro · Postgres
- [x] V-01i: `baseStart` `unverified` → a seção diz que a base não foi conferida; `diverged` → diz que as duas divergiram · componente
- [x] V-01j: `baseStart` nulo → nenhum aviso · componente

## Critérios de sucesso

- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck && pnpm --dir apps/web lint` sem erros.

## Registro de execução

<!-- Uma linha por mini-tarefa: data · mini-tarefa · o que foi feito · comando → resultado · desvios -->
- 2026-12-29 · 03.1 · Leitura do ponto de partida local/remoto e criação por SHA após priorizar branch da Issue no GitHub · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/worktree-base-start.test.ts test/worktree-open.test.ts test/session-open-remote-branch.test.ts test/worktree-recovery.test.ts` → 24 testes passaram.
- 2026-12-29 · 03.2 · Registro único do ponto de partida e leitura `baseStart` · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/worktree-base-start-view.test.ts test/worktree-choice.test.ts && pnpm --dir packages/api typecheck` → 8 testes e typecheck passaram.
- 2026-12-29 · 03.3 · Avisos acessíveis para base divergente/não conferida e fixtures atualizados · `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/WorktreeChoiceSection.test.tsx && pnpm --dir apps/web typecheck && pnpm --dir apps/web lint` → 6 testes e typecheck passaram; lint passou com 1 warning preexistente em `useConversationScroll.ts`. Desvio: dublês em `OperatorStagesPlanningBar`, `TerminalLaunchAction` e `planningBarModel` também precisaram de `baseStart: null` para manter o contrato compilável.
