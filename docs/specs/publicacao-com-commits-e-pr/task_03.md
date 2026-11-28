---
status: completed
title: "Git da publicação: origem, branch sem worktree e remoção"
type: backend
complexity: high
---

# Task 03: Git da publicação: origem, branch sem worktree e remoção

## Visão geral
Implementa tudo o que a publicação faz no git, provado em repositórios temporários reais: o registro e a leitura da origem (`flowbase`), a validação do nome da base, a criação de `flow/issue-<N>` na pasta configurada levando as mudanças, e as checagens e a remoção do worktree sem força.

<critical>
- LEIA a spec (§6 REQ-006/007/011–013/023/024/026, §8, §14 "Fora do banco", §16 e DEC-04) e as regras do projeto (AGENTS.md/CLAUDE.md, `.agents/rules/code-standards.md`) antes de começar. Leia a skill `layered-backend`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`.agents/skills/software-testing/SKILL.md`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-013 / DEC-04: ao criar `flow/issue-<N>` para um worktree, DEVE gravar `branch.flow/issue-<N>.flowbase` = branch em que a pasta configurada estava.
- REQ-006 / DEC-04: a base padrão DEVE ser o `flowbase` da branch; sem ele, a branch padrão do origin (`refs/remotes/origin/HEAD`).
- REQ-007 / §7.4: a base DEVE passar em `git check-ref-format --branch`.
- REQ-011 / B-02 / B-03: sem worktree, se a pasta não estiver em `flow/issue-<N>`, DEVE rodar `git switch -c flow/issue-<N>` a partir do HEAD (mudanças não commitadas vão junto) e gravar a branch anterior como `flowbase` (sem `flowbase` quando o HEAD estava destacado); se já estiver em `flow/issue-<N>`, não faz nada.
- REQ-012 (parte git): se `flow/issue-<N>` já existir sem estar em uso na pasta, DEVE recusar sem trocar de branch. (A checagem de sessão ativa na pasta é da task 04.)
- REQ-023: a remoção DEVE ser recusada com mudanças não commitadas (`git status --porcelain`), com commits fora do origin (`git rev-list @{u}..HEAD`) ou sem branch remota correspondente (`@{u}`).
- REQ-024 / NFR-02: DEVE rodar `git worktree remove <pasta>` e depois `git branch -d flow/issue-<N>`, nunca com `--force` nem `-D`; se o git recusar a pasta, nada mais é apagado.
- REQ-026: se a pasta sair e a branch não, DEVE devolver o motivo do git.

## Interfaces
- **Consome:** `runGit`, `addWorktree`, `branchExists` (`infra/worktrees/worktreeGit.ts`); `WorktreeManager`, `WorktreeTarget` (`application/worktrees/worktreeManager.ts`); `GitCheckoutInspector`.
- **Produz:**
  - `application/worktrees/branchOrigin.ts`: `interface BranchOriginReader { defaultBase(input: { checkoutRoot: string; branch: string }): Promise<string | null>; isValidBranchName(input: { checkoutRoot: string; name: string }): Promise<boolean> }`;
  - `application/worktrees/checkoutBranchPreparer.ts`: `interface CheckoutBranchPreparer { inspect(input: { path: string; branch: string }): Promise<CheckoutBranchPlan>; prepare(input: { path: string; branch: string }): Promise<CheckoutBranchResult> }`, com `CheckoutBranchPlan = { kind: "already_on_branch" } | { kind: "create"; from: string | null } | { kind: "branch_exists" }` (`from` = branch atual ou `null` se HEAD destacado; a tela usa para "Será criada a branch … a partir de …") e `CheckoutBranchResult = { kind: "ready"; created: boolean } | { kind: "branch_exists" } | { kind: "failed" }`;
  - `WorktreeManager` ganha `removal(target: WorktreeTarget): Promise<WorktreeRemoval>` e `remove(target: WorktreeTarget): Promise<WorktreeRemoveResult>`, com `WorktreeRemoval = { kind: "removable" } | { kind: "blocked"; reason: "dirty" | "unpushed" | "no_upstream" | "missing" }` e `WorktreeRemoveResult = { kind: "removed"; branchDeleted: true } | { kind: "removed"; branchDeleted: false; gitReason: string } | { kind: "refused"; gitReason: string }`.

## Mini-tarefas

- [x] **03.1 — `flowbase` no worktree novo, base padrão e nome de branch válido**
  - **Arquivos:** `packages/api/src/infra/worktrees/worktreeGit.ts`, `packages/api/src/infra/worktrees/gitWorktreeManager.ts`, `packages/api/src/application/worktrees/branchOrigin.ts` (criar), `packages/api/src/infra/worktrees/gitBranchOrigin.ts` (criar), `packages/api/test/branch-origin.test.ts` (criar)
  - **Testes:** V-02b, V-02e, V-04e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/branch-origin.test.ts test/worktree-open.test.ts` passa
  - **Nota:** reaproveite os repositórios temporários de `test/worktree-support.ts`; acrescente um bare como `origin` com `origin/HEAD` apontando para `development`.
- [x] **03.2 — `CheckoutBranchPreparer`: criar `flow/issue-<N>` na pasta configurada**
  - **Arquivos:** `packages/api/src/application/worktrees/checkoutBranchPreparer.ts` (criar), `packages/api/src/infra/worktrees/gitCheckoutBranchPreparer.ts` (criar), `packages/api/test/checkout-branch-preparer.test.ts` (criar)
  - **Testes:** V-04a, V-04b, V-04c, V-04f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/checkout-branch-preparer.test.ts` passa
- [x] **03.3 — `removal` e `remove` no `GitWorktreeManager`**
  - **Arquivos:** `packages/api/src/application/worktrees/worktreeManager.ts`, `packages/api/src/infra/worktrees/gitWorktreeManager.ts`, `packages/api/src/infra/worktrees/worktreeRemoval.ts` (criar; mantenha `gitWorktreeManager.ts` abaixo de 100 linhas), `packages/api/test/worktree-removal.test.ts` (criar)
  - **Testes:** V-07a, V-07b, V-07c, V-07d, V-07e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/worktree-removal.test.ts test/worktree-recovery.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** dublês de `WorktreeManager` em testes existentes precisam dos dois métodos novos; ajuste-os no mesmo passo.

## Detalhes de implementação
Siga `infra/worktrees/worktreeGit.ts` (chamadas ao git via `runGit` com timeout, resultado `ok`) e `gitWorktreeManager.ts`. O `localTaskWorktree` antigo (commit `28fac4e`, removido em `a7f359e`) já usava `flowbase`; consulte com `git show 28fac4e` se ajudar. Saída do git não vai para log (NFR-01).

### Arquivos relevantes
- `packages/api/src/infra/worktrees/worktreeGit.ts`: `addWorktree` (aqui entra a gravação do `flowbase`, lendo a branch atual da pasta configurada antes).
- `packages/api/src/infra/worktrees/gitWorktreeManager.ts`: `inspect`/`ensure`.
- `packages/api/test/worktree-support.ts`, `worktree-open.test.ts`, `worktree-recovery.test.ts`: repositórios temporários e padrão de teste.

### Arquivos afetados
- Ver a lista de cada mini-tarefa.

### Decisões relacionadas
- DEC-04 (spec §17): origem no git config, não no banco.
- NFR-02: sem força em nenhuma remoção.

## Premissas
- Nenhuma.

## Testes atribuídos
- [ ] V-02b: `flow/issue-42` com `flowbase = development` → `defaultBase` = `development`; sem `flowbase` e `origin/HEAD → main` → `main`; branch inexistente → branch padrão · git temporário + bare.
- [ ] V-02e: `feature..x`, `-x`, `a b` → `isValidBranchName = false`; `development` e `feature/x` → `true` · git real.
- [ ] V-04e: pasta configurada em `feature/x`, `ensure` cria o worktree `flow/issue-42` → `git config branch.flow/issue-42.flowbase` = `feature/x`; branch já existente reaproveitada → `flowbase` anterior intacto · git temporário.
- [ ] V-04a: pasta em `feature/x` com `a.txt` modificado e `b.txt` novo → `prepare` devolve `ready/created`, a pasta fica em `flow/issue-42` com as duas mudanças e `flowbase = feature/x` · git temporário.
- [ ] V-04b: pasta já em `flow/issue-42` com `flowbase = feature/x` → `inspect` = `already_on_branch`; `prepare` = `ready/created: false`; HEAD e `flowbase` iguais · git temporário.
- [ ] V-04c: `flow/issue-42` existe e a pasta está em `main` → `branch_exists`; a pasta continua em `main` com as mudanças · git temporário.
- [ ] V-04f: pasta em HEAD destacado → `inspect` = `create` com `from: null`; `prepare` cria `flow/issue-42` no commit e não grava `flowbase` · git temporário.
- [ ] V-07a: worktree limpo, branch com upstream e sem commits à frente → `removal = removable`; `remove` → pasta e branch local `flow/issue-42` deixam de existir, `branchDeleted: true` · git temporário + bare.
- [ ] V-07b: arquivo não commitado no worktree → `blocked/dirty`; nada apagado · git temporário.
- [ ] V-07c: commit local à frente do origin → `blocked/unpushed`; nada apagado · git temporário + bare.
- [ ] V-07d: branch sem upstream, e branch remota apagada depois do push (B-08) → `blocked/no_upstream`; nada apagado · git temporário + bare.
- [ ] V-07e: `git branch -d` recusa depois de a pasta sair (provoque com um lock em `refs/heads/flow/issue-42.lock`) → `removed/branchDeleted: false` com o motivo do git; pasta não existe e a branch continua · git temporário.

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- Nenhum `--force` nem `-D` no código (`rg -- "--force|branch\", \"-D" packages/api/src/infra/worktrees` sem resultado).
- `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration` passam uma vez no fim da tarefa.
- `pnpm --dir packages/api typecheck` e `pnpm lint` sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução
- 03.1: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/branch-origin.test.ts test/worktree-open.test.ts` → passou (2 arquivos, 8 testes).
- 03.2: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/checkout-branch-preparer.test.ts` → passou (1 arquivo, 3 testes).
- 03.3: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/worktree-removal.test.ts test/worktree-recovery.test.ts` → passou (2 arquivos, 9 testes); `pnpm --dir packages/api typecheck` → passou.
- 03.3 criou `packages/api/test/worktree-removal-support.ts` para compartilhar repositórios temporários com bare origin nos cenários de remoção. `packages/api/src/infra/terminal/gitCommands.ts` também foi atualizado para preservar stderr como `gitReason`, conforme o contrato de remoção.
- Fechamento: `pnpm --dir packages/api test` → passou (162 arquivos, 1.020 testes); `pnpm --dir packages/api typecheck` → passou; `pnpm lint` → passou; `rg -- "--force|branch\", \"-D" packages/api/src/infra/worktrees` → sem resultados.
- `pnpm --dir packages/api test:integration` teve uma primeira falha no teste de latência sob carga concorrente (p95 2.120 ms, limite 2.000 ms). O teste isolado passou; a execução completa seguinte passou (242 arquivos, 1.023 testes; 2 arquivos e 5 testes pulados pela suíte).
