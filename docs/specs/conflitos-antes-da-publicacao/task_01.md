---
status: completed
title: Integrador da base no git
type: backend
complexity: critical
---

# Task 01: Integrador da base no git

## Visão geral

Cria o componente que calcula o merge com a base sem tocar na pasta, aplica o resultado, confere a resolução e restaura o estado anterior. É a parte que pode perder trabalho sem commit, por isso é provada só com repositórios git reais. Nada fora dela muda ainda: ninguém a chama.

<critical>
- LEIA a spec e as regras do projeto (`AGENTS.md`, `apps/web/AGENTS.md` ao mexer na web, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados.
- NÃO RODE a suíte completa nem e2e nesta tarefa. Rode os testes citados, os que cobrem os arquivos alterados, o typecheck e o lint do pacote alterado. A suíte completa é da etapa de Regressão; os e2e ficam na 09.3.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só com todas as mini-tarefas marcadas e os critérios de sucesso comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
- Não faça commit, push nem PR.
</critical>

**Skills obrigatórias:** `layered-backend`, `software-testing`.

**Caminhos:** `application/`, `infra/` e `controllers/` ficam em `packages/api/src/`; `cycleProfiles/` fica em `packages/api/src/application/services/review/`. Os demais partem da raiz do repositório.

## Requisitos

- REQ-005 (parte git), REQ-010 (parte git), REQ-009 (parte git) — spec §6
- BR-02, BR-03, BR-04 (marcas de conflito, branch e commits) — spec §7
- B-01, B-02, B-03, B-04, B-07, B-08 — spec §8
- NFR-01 (cálculo em até 2 s), NFR-02 (busca da base desiste em 30 s), NFR-03 (nenhuma falha apaga trabalho nem arquivo ignorado)
- §18: git sem shell, com argumentos fixos; cópias de segurança nunca saem do clone
- Não muda: o clone da operadora não é alterado (§9). Só referências `refs/remotes/*` e `refs/flow-dev/*` podem mudar nele.

## Interfaces

**Consome:**

- `runGit` (`packages/api/src/infra/terminal/gitCommands.ts`), `GitRemoteBranchReader.lookup/fetch`, `worktreeBranchPosition`
- `RemoteFailure` (`application/worktrees/remoteBranch.ts`)

**Produz:**

```ts
// application/worktrees/baseIntegrator.ts
export type BaseTarget = { checkoutRoot: string; path: string; branch: string; repository: string; baseBranch: string };
export type BaseCheck =
  | { kind: "current" | "mergeable"; baseSha: string }
  | { kind: "conflict"; baseSha: string; files: string[] }
  | { kind: "unavailable"; reason: RemoteFailure };
export type BaseBegin = BaseCheck | { kind: "integrated"; baseSha: string } | { kind: "refused"; reason: string };
export type IntegrationRef = { id: string; checkoutRoot: string; path: string; branch: string; baseSha: string; files: string[] };
export type BaseComplete = { kind: "resolved"; extraFiles: string[] } | { kind: "invalid"; reason: string };
export interface BaseIntegrator {
  check(input: BaseTarget): Promise<BaseCheck>;
  begin(input: BaseTarget & { id: string }): Promise<BaseBegin>;
  complete(input: IntegrationRef): Promise<BaseComplete>;
  restore(input: IntegrationRef): Promise<boolean>;
  discard(input: { checkoutRoot: string; ids: string[] }): Promise<void>;
}

// application/worktrees/baseBranchSource.ts
export type FetchedBase = { kind: "fetched"; ref: string; sha: string } | { kind: "missing" } | { kind: "unavailable"; reason: RemoteFailure };
export interface BaseBranchSource { fetch(input: { checkoutRoot: string; repository: string; baseBranch: string }): Promise<FetchedBase> }
```

`discard` apaga `refs/flow-dev/integracao/<id>/*` e não está na interface do §15; o §14 exige essa limpeza.

## Mini-tarefas

- [x] **01.1 — A base é buscada com limite de tempo e uma repetição**
  - **Arquivos:** `packages/api/src/application/worktrees/baseBranchSource.ts` (criar), `packages/api/src/infra/worktrees/gitBaseBranchSource.ts` (criar), `packages/api/test/base-branch-source.test.ts` (criar)
  - **Testes:** V-03h, V-03i
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-branch-source.test.ts` passa
  - **Nota:** o limite de 30 s vale para o conjunto (consulta, busca e repetição). O `GitRemoteBranchReader` já aceita os tempos no construtor.
- [x] **01.2 — `check` calcula o merge sem tocar na pasta**
  - **Arquivos:** `application/worktrees/baseIntegrator.ts` (criar), `infra/worktrees/gitWorkSnapshot.ts` (criar), `infra/worktrees/gitMergeCalculation.ts` (criar), `infra/worktrees/gitBaseIntegrator.ts` (criar), `infra/terminal/gitCommands.ts` (alterar), `packages/api/test/base-integrator-check.test.ts` e `packages/api/test/base-integrator-support.ts` (criar)
  - **Testes:** V-02d, V-02f, V-02g, V-03e, V-03f, V-03g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-integrator-check.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** `merge-tree` termina com código 1 quando há conflito, e `runGit` descarta o stdout em falha. Acrescente `stdout` ao resultado de falha sem mudar quem já o usa.
- [x] **01.3 — `begin` integra a base quando não há conflito**
  - **Arquivos:** `infra/worktrees/gitTreeApplication.ts` (criar), `infra/worktrees/gitBaseIntegrator.ts` (alterar), `packages/api/test/base-integrator-begin.test.ts` (criar)
  - **Testes:** V-02a, V-02b, V-02c, V-02e, V-02h, V-03b, V-03c, V-03d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-integrator-begin.test.ts` passa
  - **Nota:** a checagem de arquivo ignorado (B-01) vem antes de qualquer escrita: `read-tree -m -u` sobrescreve o arquivo ignorado sem avisar.
- [x] **01.4 — `begin` com conflito deixa as marcas, e `restore` devolve a pasta**
  - **Arquivos:** `infra/worktrees/gitIntegrationRefs.ts` (criar), `infra/worktrees/gitBaseIntegrator.ts` (alterar), `packages/api/test/base-integrator-restore.test.ts` (criar)
  - **Testes:** V-03a, V-03j
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-integrator-restore.test.ts` passa
- [x] **01.5 — `complete` confere a resolução e move a branch**
  - **Arquivos:** `infra/worktrees/gitResolutionCheck.ts` (criar), `infra/worktrees/gitBaseIntegrator.ts` (alterar), `packages/api/test/base-integrator-complete.test.ts` (criar)
  - **Testes:** V-04a, V-04d, V-04e, V-04f, V-04h, V-04i
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-integrator-complete.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação

- **Estado da pasta:** índice temporário via `GIT_INDEX_FILE`, `add -A`, `write-tree` e `commit-tree`, como em `gitCodeFingerprint.ts`, mas sem excluir `docs/` nem `*.md`: aqui eles também entram no merge.
- **Cálculo:** `git merge-tree --write-tree` entre o commit temporário e a base. Confira o formato da saída na documentação da versão instalada (mínimo 2.38). Com git mais antigo, `check` devolve `unavailable` com `git_failed`.
- **Aplicação (B-02):** depois de calcular, refaça a árvore da pasta e compare com a usada no cálculo. Se mudou, recalcule uma vez; se mudar de novo, `refused`, sem escrever nada. Aceite no construtor uma função `beforeApply` opcional para o teste alterar a pasta nesse ponto.
- **Ordem de segurança:** `refs/flow-dev/integracao/<id>/antes` é gravada antes da primeira escrita na pasta. Durante a resolução, a branch ainda aponta para o commit antigo.
- **DEC-03:** sem commits próprios, a branch avança para a base e o resto fica pendente. Com commits próprios e sem conflito neles, o commit de merge contém só os commits e a base, e as mudanças pendentes continuam pendentes. Com conflito nos próprios commits, as pendentes entram no commit de merge (BR-02).
- **Identidade:** os commits temporários usam autor fixo por variável de ambiente; o commit de merge usa a identidade do repositório. Sem identidade configurada, use a fixa em vez de falhar.
- **Marcas de conflito:** procure `<<<<<<< ` e `>>>>>>> ` no início da linha, só nos arquivos em conflito. `=======` sozinho é texto comum em Markdown.
- **`extraFiles`:** diferença entre a árvore calculada e a final, sem os arquivos em conflito. Recalcule a árvore pela referência `antes` e por `baseSha`.
- Arquivos `.ts` têm limite de 100 linhas; por isso o integrador está dividido em cinco.

### Arquivos relevantes

- `packages/api/src/infra/worktrees/gitBaseBranchUpdater.ts`: comportamento atual, só fast-forward; removido na task 04
- `packages/api/src/infra/worktrees/gitCodeFingerprint.ts`: modelo do índice temporário
- `packages/api/test/remote-repository-support.ts`: repositório temporário com remoto local

### Arquivos afetados

- `packages/api/src/infra/terminal/gitCommands.ts`: a falha passa a trazer `stdout`

### Decisões relacionadas

- DEC-02 (spec §17): calcular antes de tocar na pasta; não use `stash`, porque a pilha é compartilhada entre as worktrees
- DEC-03 (spec §17): mover a branch sem reescrever commits
- DEC-04 (spec §17): o servidor confere a resolução

## Premissas

- PR-04 (spec §11): arquivos que estavam na área de preparação voltam como mudanças pendentes comuns.
- `restore` guarda a tentativa em `refs/flow-dev/integracao/<id>/tentativa` antes de devolver a pasta.

## Testes atribuídos

- [x] V-02a: branch atrás da base, com arquivo novo e outro alterado sem commit, em arquivos que a base não tocou → a branch aponta para o commit da base, o conteúdo da base está na pasta e as mudanças continuam sem commit · git real
- [x] V-02b: mudança pendente no mesmo arquivo da base, em linhas distantes → o arquivo tem as duas mudanças e continua pendente · git real
- [x] V-02c: branch com um commit próprio e uma mudança pendente, sem conflito → commit de merge com dois pais (commit próprio e base), commit próprio intacto e mudança ainda pendente · git real
- [x] V-02d: conflito só em um arquivo `.md` → `conflict` com esse caminho, sem alterar a pasta · git real
- [x] V-02e: branch já enviada ao remoto, com commits próprios, e base avançada → o commit enviado continua ancestral da branch (B-08) · git real
- [x] V-02f: cálculo neste repositório, sem a busca → termina em até 2 s (NFR-01) · git real
- [x] V-02g: base já contida na branch → `current`, com `HEAD` e pasta iguais · git real
- [x] V-02h: arquivo na área de preparação antes da integração → volta como mudança pendente comum, com o mesmo conteúdo · git real
- [x] V-03a: conflito aplicado sobre arquivo alterado, novo e removido; `restore` → os três voltam ao estado anterior e a branch não mudou · git real
- [x] V-03b: a base traz `.env`, que existe na pasta e é ignorado → `refused` citando `.env`, com o conteúdo local intacto (B-01) · git real
- [x] V-03c: a pasta muda uma vez entre o cálculo e a aplicação → recalcula e integra com a mudança incluída (B-02) · git real
- [x] V-03d: a pasta muda nas duas tentativas → `refused`, sem nada alterado pelo sistema (B-02) · git real
- [x] V-03e: arquivo binário alterado dos dois lados → está em `files` (B-03) · git real
- [x] V-03f: arquivo removido na base e alterado no trabalho → está em `files` (B-03) · git real
- [x] V-03g: arquivo renomeado na base e no trabalho com nomes diferentes → está em `files` (B-03) · git real
- [x] V-03h: a primeira busca falha por trava de outra busca no mesmo clone → a segunda é tentada e devolve `fetched` (B-07) · git real
- [x] V-03i: as duas buscas falham, ou o tempo acaba → `unavailable` com o motivo; `main` local e pasta do clone não mudam · git real
- [x] V-03j: depois de `restore`, `tentativa` guarda o que foi descartado; depois de `discard`, nenhuma referência do `id` existe · git real
- [x] V-04a: um arquivo ainda tem `<<<<<<< ` → `invalid` com o nome do arquivo · git real
- [x] V-04d: a sessão criou um commit → `invalid`, e a branch não é movida · git real
- [x] V-04e: resolução válida que também alterou `src/extra.ts` → `resolved` com `extraFiles: ["src/extra.ts"]` · git real
- [x] V-04f: a sessão trocou de branch → `invalid` · git real
- [x] V-04h: resolução válida sem commits próprios → branch no commit da base e resolução pendente · git real
- [x] V-04i: conflito nos commits próprios, com outra mudança pendente → um commit de merge com dois pais, contendo a resolução e a mudança pendente (BR-02) · git real

## Critérios de sucesso

- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `git status` do clone vinculado é igual antes e depois de cada operação nos testes.
- `pnpm --dir packages/api typecheck` sem erros (o pacote `packages/api` não tem script de lint).

## Registro de execução

<!-- Uma linha por mini-tarefa: data · mini-tarefa · o que foi feito · comando → resultado · desvios -->
- 2026-12-29 · 01.4–01.5 · Valida marcas, branch e commits; calcula `extraFiles`; move a branch mantendo resolução pendente e cria merge commit quando há commits próprios · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-integrator-complete.test.ts && pnpm --dir packages/api typecheck` → 6 testes e typecheck passaram.
- 2026-12-29 · 01.1–01.5 · Reexecução conjunta dos testes Git reais da tarefa · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-branch-source.test.ts test/base-integrator-check.test.ts test/base-integrator-begin.test.ts test/base-integrator-restore.test.ts test/base-integrator-complete.test.ts && pnpm --dir packages/api typecheck` → 25 testes e typecheck passaram.
- 2026-12-29 · 01.3 · Integra árvore calculada após revalidar o snapshot, preserva commits próprios, desfaz stage e recusa sobrescrita de arquivo ignorado; cobre mudanças durante o cálculo · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-integrator-begin.test.ts` → 8 testes passaram.
- 2026-12-29 · 01.2 · Snapshot temporário, cálculo com `merge-tree` e preservação do stdout em falhas; testes cobrem `.md`, binário, remoção/alteração, rename divergente, base contida e tempo · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-integrator-check.test.ts && pnpm --dir packages/api typecheck` → 6 testes e typecheck passaram · alterado `gitRemoteFailure.test.ts` para acomodar o novo campo de stdout.
- 2026-12-29 · 01.1 · Busca da base com prazo total de 30 s e uma repetição, mais testes de retry, ausência e indisponibilidade · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-branch-source.test.ts` → 3 testes passaram · dependências instaladas com `pnpm install --frozen-lockfile` porque o worktree estava sem `node_modules`.
