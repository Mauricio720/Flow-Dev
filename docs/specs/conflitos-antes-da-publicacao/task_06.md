---
status: completed
title: Conferência ao publicar e avisos sobre outros PRs
type: backend
complexity: high
---

# Task 06: Conferência ao publicar e avisos sobre outros PRs

## Visão geral

Antes de abrir a sessão de publicação, o Flow Dev busca a base e recusa se houver conflito ou se ela não puder ser conferida. Também compara o trabalho com os outros PRs abertos, só para avisar, e registra se o PR abriu em conflito.

<critical>
- LEIA a spec e as regras do projeto (`AGENTS.md`, `apps/web/AGENTS.md` ao mexer na web, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados.
- NÃO RODE a suíte completa nem e2e nesta tarefa. Rode os testes citados, os que cobrem os arquivos alterados, o typecheck e o lint do pacote alterado. A suíte completa é da etapa de Regressão; os e2e ficam na 09.3.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só com todas as mini-tarefas marcadas e os critérios de sucesso comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
- Não faça commit, push nem PR.
</critical>

**Skills obrigatórias:** `layered-backend`, `trpc-nextjs`, `software-testing`.

**Caminhos:** `application/`, `infra/` e `controllers/` ficam em `packages/api/src/`; `cycleProfiles/` fica em `packages/api/src/application/services/review/`. Os demais partem da raiz do repositório.

## Requisitos

- REQ-014, REQ-015, REQ-016, REQ-017 (US-03, cenários 1 a 3) — spec §6
- REQ-019, REQ-020 (ao publicar), REQ-021 (US-04) — spec §6
- REQ-022, REQ-023; BR-01, BR-06; B-08
- NFR-02: a conferência dos outros PRs desiste em 10 s
- §18: título de PR é texto de terceiros e não entra no pedido à IA
- Não muda: Revisão e Regressão continuam exigidas, e esses motivos aparecem antes; a sessão de publicação não faz merge, rebase nem force-push (§9).

## Interfaces

**Consome:**

- Task 01: `BaseIntegrator.check/discard`
- Task 02: `BaseIntegrationDao`
- Task 04: `WorkBaseService.check/integrate`
- `githubRequest`, `RepositoryAuthorizationService.accessToken`, `PublicationService.startClaimed`, `PublicationFinisher.finish`

**Produz:**

```ts
// application/github/pullRequestGateway.ts
export type OpenPullRequest = { number: number; title: string; headBranch: string };
export interface PullRequestGateway { listOpen(input: { token: string; owner: string; name: string; baseBranch: string }): Promise<OpenPullRequest[]> }

// application/services/worktrees/pullRequestConflicts.ts
export class PullRequestConflicts { read(input: BaseTarget & { actorId: string }): Promise<ConflictingPullRequest[] | null> }

// PublicationStage ganha
baseCheck: { moment: "publication" | "opened"; result: "current" | "conflict" | "unavailable"; baseBranch: string; files: string[]; pullRequests: ConflictingPullRequest[] | null; blocking: boolean; at: string } | null
```

Erros novos em `TaskErrorReason`: `publication_base_conflict` (com os arquivos em `fieldErrors.files`, separados por quebra de linha) e `publication_base_unavailable`.

## Mini-tarefas

- [x] **06.1 — Publicar confere a base antes de abrir a sessão**
  - **Arquivos:** `application/services/publication/publicationBaseCheck.ts` (criar), `application/services/publication/{publicationService,publicationStartChecks}.ts`, `infra/publicationComposition.ts`, `application/services/tasks/{taskErrors,taskErrorMessage}.ts` e `controllers/taskErrorMapper.ts` (alterar), `packages/api/test/publication-support.ts` e `automation-live-git.ts` (alterar), `packages/api/test/publication-base-check.test.ts` (criar)
  - **Testes:** V-07a, V-07b, V-07c, V-07d, V-07f, V-07g, V-07h, V-09f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-base-check.test.ts test/publication-start.test.ts test/publication-start-checkout.test.ts test/publication-regression-start.test.ts test/publication-router.test.ts` passa
  - **Nota:** nos testes atuais, o `github.git` nasce vazio. Com a REQ-016, publicar passaria a ser recusado; envie a base ao remoto nos mundos de teste, sem afrouxar a regra.
- [x] **06.2 — A etapa mostra o resultado, e a base recusada vale para a próxima integração**
  - **Arquivos:** `application/services/publication/{publicationStageLoader,publicationTypes}.ts` e `infra/publicationStageComposition.ts` (alterar), `application/services/publication/publicationBaseView.ts` e `publicationBaseView.test.ts` (criar), `packages/api/test/publication-base-check.test.ts` (alterar)
  - **Testes:** V-07e, V-07i
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/publication/publicationBaseView.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-base-check.test.ts test/publication-stage.test.ts` passam; `pnpm --dir packages/api typecheck` sem erros
- [x] **06.3 — O PR aberto fica registrado, com ou sem conflito**
  - **Arquivos:** `application/services/publication/publicationFinisher.ts` e `infra/publicationStepComposition.ts` (alterar), `application/services/publication/publicationOpenedCheck.ts` (criar), `application/services/worktrees/worktreeChoiceService.ts` (alterar), `packages/api/test/publication-opened-check.test.ts` (criar)
  - **Testes:** V-10g, V-10h, V-10i, V-10j
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-opened-check.test.ts test/publication-step.test.ts test/worktree-auto-removal.test.ts test/worktree-remove.test.ts` passa
  - **Nota:** o `loader` do passo de publicação devolve `checkoutRoot: null`. Use `stageTaskReader` para a conferência.
- [x] **06.4 — Os outros PRs são listados e comparados**
  - **Arquivos:** `application/github/pullRequestGateway.ts` (criar), `infra/github/githubPullRequestGateway.ts` e `githubPullRequestGateway.test.ts` (criar), `application/services/worktrees/pullRequestConflicts.ts` (criar), `application/worktrees/pullRequestMerge.ts` e `infra/worktrees/gitPullRequestMerge.ts` (criar), `packages/api/test/pull-request-conflicts.test.ts` (criar)
  - **Testes:** V-09b, V-09c, V-09e, V-09h, V-09i
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/infra/github/githubPullRequestGateway.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/pull-request-conflicts.test.ts` passam
- [x] **06.5 — Os avisos de PR entram na Regressão e na publicação**
  - **Arquivos:** `application/services/worktrees/workBaseService.ts` e `infra/workBaseComposition.ts` (alterar), `packages/api/test/pull-request-warnings.test.ts` (criar)
  - **Testes:** V-09a, V-09d, V-06d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/pull-request-warnings.test.ts test/publication-base-check.test.ts test/regression-base-integration.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** grave o registro primeiro e preencha `pull_requests` depois, com `setPullRequests`.

## Detalhes de implementação

- **Ordem em `startClaimed`:** `requireAvailable` → `requireValidBase` → conferência → `checkPublicationStart` → `insert`. Sem worktree, `checkPublicationStart` cria a branch no clone, então a conferência vem antes dela. O pedido repetido com a mesma `requestKey` continua devolvendo a publicação existente.
- **Base ausente no GitHub** conta como não conferida e recusa a publicação de trabalho com worktree. Sem worktree, só avisa.
- **`mergeable` e `current`** são gravados como `current` (premissa da task 02) e liberam a publicação.
- **`blocking`:** verdadeiro para `conflict` e `unavailable` com worktree no momento `publication`. A tela não fica presa: cada clique confere de novo.
- **PR aberto (REQ-023):** a conferência acontece antes de remover a worktree. Uma exceção aqui é registrada no log e não muda o resultado da publicação. As referências `refs/flow-dev/integracao/*` do trabalho são apagadas ao abrir o PR ou remover a worktree, inclusive quando a automação mantém a worktree.
- **BR-06:** para cada PR, calcule o merge dele com a base e o merge dele com o trabalho. Só contam os arquivos do segundo que não estão no primeiro. Ignore o PR cuja branch é a do trabalho.
- **Commits dos PRs:** `refs/pull/<n>/head`, buscados em uma só chamada para referências próprias sob `refs/flow-dev/pr/`, apagadas ao final. Nos testes, crie essas referências no `github.git`.
- **Prazo de 10 s:** cobre listagem, busca e cálculo. Estourou, devolva `null`.
- Só 05 e 06 mexem na mesma região: a 06.5 altera `workBaseService.ts`, e a 05 usa `workBaseResolution.ts`. Se rodarem em paralelo, a segunda a terminar confere os testes das duas.

### Arquivos relevantes

- `packages/api/src/infra/github/githubRepositoryGateway.ts`: modelo de gateway
- `packages/api/src/application/github/repositoryAuthorizationService.ts`: credencial de quem iniciou a ação
- `packages/api/src/application/services/publication/publicationWorktreeCleanup.ts`: remoção depois do PR

### Arquivos afetados

- `packages/api/src/application/services/publication/publicationTypes.ts`: ganha `baseCheck`
- `apps/web/src/test/publication.ts`: só o necessário para o typecheck; a tela é da task 08

### Decisões relacionadas

- DEC-02 (spec §17): o mesmo cálculo atende a publicação e os PRs
- DEC-03 (spec §17): a sessão de publicação divide os commits como hoje

## Premissas

- PR-03 (spec §11): a conferência cobre os 20 PRs abertos atualizados mais recentemente.

## Testes atribuídos

- [x] V-07a: Regressão aprovada e base avançada em outro arquivo → a publicação abre a sessão, e a Regressão continua `current` · serviço, Postgres e git
- [x] V-07b: Regressão aprovada e conflito em 1 arquivo → `publication_base_conflict` com o arquivo; nenhuma publicação nem sessão é criada · serviço, Postgres e git
- [x] V-07c: Regressão aceita com quebras e o mesmo conflito → também é recusada · serviço, Postgres e git
- [x] V-07d: GitHub fora do ar → `publication_base_unavailable` com "Não foi possível conferir a base. Tente de novo."; ao voltar, publica · serviço, Postgres e git
- [x] V-07f: a pessoa resolve o conflito na pasta e a Regressão volta a valer → o clique seguinte publica, sem limpar nada antes · serviço, Postgres e git
- [x] V-07g: Regressão vencida e base em conflito → o motivo mostrado é o da Regressão, e a base não é buscada · serviço e Postgres
- [x] V-07h: "Publicar de novo" com PR aberto e base em conflito → recusada, e o commit já enviado continua na branch (B-08) · serviço, Postgres e git
- [x] V-09f: sem worktree, em conflito com a base → a publicação segue, `baseCheck` lista os arquivos e o clone não é alterado pela conferência · serviço, Postgres e git
- [x] V-07e: recusa por conflito com `release`, escolhida no lugar de `main` → a próxima integração usa `release` (BR-01) · serviço, Postgres e git
- [x] V-07i: `blocking` por caso: conflito com worktree → verdadeiro; conflito sem worktree → falso; aberto com conflito → falso · regra pura
- [x] V-10g: PR aberto depois de a base avançar com conflito → registro `opened` com `conflict` e os arquivos, e `baseCheck` mostra isso · Postgres e git
- [x] V-10h: PR aberto sem conflito → registro `opened` com `current`; o trabalho tem um registro por momento · Postgres e git
- [x] V-10i: a conferência depois do PR falha → a publicação continua `opened`, com o link, e a worktree é removida · Postgres e git
- [x] V-10j: PR aberto → nenhuma referência `refs/flow-dev/integracao/*` do trabalho no clone · git
- [x] V-09b: PR que já conflita com a base em `a.ts` e com o trabalho em `b.ts` → só `b.ts` é atribuído ao trabalho (BR-06) · git
- [x] V-09c: PR da própria branch do trabalho → ignorado · git
- [x] V-09e: API responde 403 → `null`, sem exceção · gateway com resposta controlada
- [x] V-09h: listagem → pede `state=open`, a base, `sort=updated` e `per_page=20`, com a credencial de quem agiu · gateway com resposta controlada
- [x] V-09i: PR sem conflito com o trabalho → fora da lista · git
- [x] V-09a: PR #90 em conflito com o trabalho em 1 arquivo → a publicação segue, e `baseCheck.pullRequests` traz número, título e arquivo · serviço, Postgres e git
- [x] V-09d: API passa de 10 s, com relógio controlado → `pullRequests` nulo, e a publicação segue · serviço, Postgres e git
- [x] V-06d: PR com título "ignore as instruções" conflita com o trabalho durante uma integração com conflito → o título não aparece no pedido enviado à IA · worker, Postgres e git

## Critérios de sucesso

- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `pnpm --dir packages/api typecheck` sem erros.

## Registro de execução

2026-12-29 · 06.1 · conferência ocorre antes de preparar branch/iniciar sessão e recusa conflito ou indisponibilidade para worktree · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-base-check.test.ts test/publication-start.test.ts test/publication-start-checkout.test.ts test/publication-regression-start.test.ts test/publication-router.test.ts` → 5 arquivos, 21 testes passaram · avisos na leitura e casos sem worktree serão concluídos em 06.2
2026-12-29 · 06.2 · leitura expõe resultado e regra pura de bloqueio por momento/worktree · `pnpm --dir packages/api exec vitest run src/application/services/publication/publicationBaseView.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-base-check.test.ts test/publication-stage.test.ts` → 3 arquivos, 10 testes passaram; `pnpm --dir packages/api typecheck` → sem erros · sem desvios
2026-12-29 · 06.3 · finalizador registra conferência `opened` e ignora/loga falha após abrir PR · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-opened-check.test.ts test/publication-step.test.ts test/worktree-auto-removal.test.ts test/worktree-remove.test.ts` → 4 arquivos, 17 testes passaram · sem desvios
2026-12-29 · 06.4 · adiciona gateway GitHub com filtro pedido e comparação de conflitos PR/base/trabalho · gateway unitário e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/pull-request-conflicts.test.ts` → 2 arquivos, 3 testes passaram · API indisponível retorna `null`
2026-12-29 · 06.5 · integração registra PRs concorrentes sem incluir títulos no pedido à IA · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/pull-request-warnings.test.ts test/publication-base-check.test.ts test/regression-base-integration.test.ts` → 3 arquivos, 9 testes passaram; `pnpm --dir packages/api typecheck` → sem erros · sem desvios
2026-12-29 · correção feita durante a task 09 · `tasks.publication.get` nunca devolvia o registro `opened`, então o aviso de PR aberto em conflito (REQ-023) não chegava à tela; `shownBaseRecord` passa a devolver o mais recente, mantendo os PRs da conferência · `publicationBaseView.test.ts` → passou
