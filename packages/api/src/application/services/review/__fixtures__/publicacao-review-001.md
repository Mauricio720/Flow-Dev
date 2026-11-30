---
title: "Revisão de conformidade 001: Publicar o trabalho com commits e PR depois da Revisão"
type: backend
complexity: high
verdict: REPROVADO
lotes: 3
---

# Revisão de conformidade 001: Publicar o trabalho com commits e PR depois da Revisão

> **Data:** 2026-11-28 · **Escopo:** feature inteira (task_01 a task_08, todas `completed`, 24/24 mini-tarefas) · **Intervalo:** mudanças não commitadas sobre `HEAD` (`24f37d6`)
> **Spec:** `docs/specs/publicacao-com-commits-e-pr/spec.md` (versão com a D-02 da Issue #22), `_tasks.md`, `task_01.md`…`task_08.md`
> **Regras lidas:** `CLAUDE.md`, `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment`, `software-testing`

## Veredito: REPROVADO

Sem worktree, o Flow Dev cria `flow/issue-<N>` mas não grava a branch de origem (`flowbase`), e a base do PR vem da branch padrão em vez da branch atual da pasta: REQ-011 está parcial, DEC-04 diverge e US-04 cen. 1 está ausente. O teste V-04a, marcado como feito, não confere o `flowbase` que a própria tarefa exigia. Além disso, a falha ao abrir a sessão mostra o código interno do erro, e o log `publication_finished` grava o motivo escrito no relatório.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 1 | 2 | 4 | 4 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `tasks_status.py docs/specs/publicacao-com-commits-e-pr` | 8 tarefas `completed`, 24/24, validação OK | ✅ |
| `scan_diff.py --worktree --max-lines 100` | 155 arquivos; 8 dicas, 2 confirmadas (M-1; `.preflight.tmp.ts` é anterior à feature) | — |
| `pnpm --dir packages/api test` | exit 0 · 162 arquivos, 1021 testes | ✅ |
| `pnpm --dir packages/api test:integration` (1ª, em paralelo com web/typecheck/lint) | exit 1 · 3 falhas de tempo: `session-latency` (p95 2483 > 2000 ms), `plan-run-resume` V-06n, `review-cycle-shell-writes`; load average ~15 | ❌ (carga minha) |
| mesmos 3 arquivos isolados | exit 0 · 3 arquivos, 5 testes | ✅ |
| `pnpm --dir packages/api test:integration` (2ª, sem carga paralela) | exit 0 · 250 arquivos, 1061 testes, 2 arquivos e 5 testes pulados | ✅ |
| `pnpm --dir apps/web test` | exit 0 · 137 arquivos, 737 testes | ✅ |
| `pnpm typecheck` | exit 0 | ✅ |
| `pnpm lint` | exit 0 | ✅ |
| `pnpm --dir apps/web e2e:prepare` | exit 0 · banco `flow_dev_e2e` recriado e migrado | ✅ |
| `pnpm --dir apps/web test:e2e e2e/publication.spec.ts` | exit 0 · 1 passed (V-12), 0 skipped | ✅ |
| `diff -r .claude/skills/flow-pull-request .agents/skills/flow-pull-request` | idênticas; `packages/api/resources/pull-request` removida | ✅ |

A primeira integração falhou com a máquina carregada pelos meus próprios comandos em paralelo. Os testes que falharam passaram isolados, e a suíte completa passou na repetição. São testes de tempo que a task_08 já tinha registrado como sensíveis à carga. Por isso não contam como falha da feature.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001, REQ-002, US-02 cen. 1–4, V-13a–d | ✅ | `publicationRules.ts:14` só libera `approved`/`accepted`; `publicationRules.test.ts` cobre ausência de ciclo, `caveats`, ciclo novo após aprovado |
| REQ-003, REQ-004 | ✅ | `publicationRules.ts:9-16`, ordem com `no_issue` primeiro (premissa registrada em `_tasks.md`) · teste de prioridade |
| REQ-005, REQ-008 | ✅ | `publicationDefaults.ts:6-12`; `publicationStageLoader.ts:41` usa a última escolha · `publicationDefaults.test.ts` |
| REQ-006 (worktree) | ✅ | `gitBranchOrigin.ts:5-10` (`flowbase` > `origin/HEAD`) · `branch-origin.test.ts` |
| REQ-007, §7.4 base | ✅ | `publicationBaseRules.ts`, `check-ref-format` em `publicationStartChecks.ts:11` |
| REQ-009, REQ-010, REQ-019 | ✅ | `publicationService.ts:25-36`; índice parcial `0059:38` · `publication-dao.test.ts` (Postgres real, concorrência), `publication-start.test.ts` V-03a com launcher real |
| **REQ-011** | 🟡 | `gitCheckoutBranchPreparer.ts:17` roda `git switch -c`, mas nada grava `branch.flow/issue-<N>.flowbase` (ver B-1) |
| **US-04 cen. 1** (base preenchida com `feature/x`) | ❌ | `publicationStageLoader.ts:37` lê `defaultBase`, que, sem `flowbase`, devolve a branch padrão do origin; `createsBranchFrom` não entra na base |
| REQ-012, US-04 cen. 2–3 | ✅ | `publicationStartChecks.ts:13-15`; mensagem em `taskErrorMapper.ts` · `publication-start-checkout.test.ts` |
| REQ-013, V-04e | ✅ | `worktreeGit.ts:41-44` · `worktree-open.test.ts:34` |
| REQ-014 a REQ-018, §7.3, B-04, B-05, B-07, B-09 | ✅ | `publicationStep.ts`, `publicationSessionOutcome.ts`, `publicationReport.ts` · `publication-step*.test.ts` com Postgres e arquivo real |
| §7.3 "sessão não abriu: <motivo>" | 🟡 | `publicationLaunch.ts:20` usa `error.message`, que num `TaskError` é o código (ver I-1) |
| REQ-020, REQ-021, NFR-03 (polling) | ✅ | `publicationModel.ts:41`, `usePublicationPolling.ts` · `usePublicationTab.test.tsx` V-09b |
| REQ-022, REQ-023, REQ-024, REQ-026, B-08, NFR-02 | ✅ | `worktreeRemovalService.ts`, `worktreeRemoval.ts` (sem `--force` nem `-D`) · `worktree-removal.test.ts`, `worktree-remove.test.ts` em git real com bare |
| REQ-025, DEC-05, V-08a–d | ✅ (ver M-3) | `sessionFolderService.ts:30-32`, `reviewCycleService.ts:40` · `work-closed.test.ts` |
| REQ-027, B-06 | ✅ | `publicationController.ts:17`, `worktreeChoiceController.ts:23` · `publication-router.test.ts`, `worktree-remove.test.ts` V-07h |
| NFR-01 | 🟡 | relatório fora do log (V-05b), mas `publication_finished.reason` leva o `reason:` do relatório (ver I-2) |
| NFR-04 | ✅ | `PublicationStatus.tsx:29` `aria-live="polite"`; motivos em `<p>` visível com `aria-describedby` |
| §7.1, §7.2, V-09a–i | ✅ | componentes e testes em `assigned-work/components/Publication*.test.tsx` |
| §9 não muda (V-11a, V-11b) | ✅ | `publicationPrompt.test.ts` e testes de prompt existentes; `OperatorStagesPublication.test.tsx` V-11b |
| DEC-01, DEC-02, DEC-03 | ✅ | finalidade `publish`, tabela `task_publications`, relatório por ID apagado (`publicationFinisher.ts:15`) |
| **DEC-04** | 🔀 | o `flowbase` só é gravado no worktree; sem worktree, não (ver B-1) |
| §12 skill, V-10a–b, DP-02 | ✅ | `FLOW_DEV_SKILLS` com `flow-pull-request`; espelho idêntico · `session-context-builder.test.ts` |
| §19 logs | 🟡 | `publication_started` e `worktree_removed` presentes; falha de lançamento não registra `publication_finished` (ver I-2) |
| §20 migration, DP-01 | ✅ | `0059_task_publications.sql` + rollback, `_journal.json`, `databaseMigrations.ts` · `task-publications-migration.test.ts` |
| V-12, DP-03, DP-04 | ✅ | e2e passou nesta sessão; `PRODUCT.md` atualizado; suítes, typecheck e lint verdes |
| Fora de escopo (§4) | ✅ | nada de merge, escrita no GitHub pela API nem marca nas listas |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máx. 100 linhas por `.ts` (`code-standards.md` "File Size") | ❌ | `packages/api/test/session-context-builder.test.ts` passou de 91 para 103 linhas (M-1). `schema.ts` já tinha 129 linhas antes e ganhou 1 (anterior à feature) |
| Funções com no máximo 30 linhas, no máximo 3 parâmetros, sem linhas em branco internas | ✅ | funções novas curtas e com objeto de parâmetros |
| Sem comentários (`code-standards.md` "Comments") | ✅ | scanner sem `comment-added` no código |
| Constantes para strings e números mágicos | ✅ | `REMOVAL_MESSAGES`, `PUBLICATION_POLL_MS`, `publicationReasons.ts` |
| Sem segredos no código | ✅ | o `secret-like` do scanner é o texto de teste de `publication-step.test.ts:14` |
| Camadas: contrato em `application/`, implementação em `infra/` (`layered-backend`) | ✅ | portas `BranchOriginReader`, `CheckoutBranchPreparer`, `PublicationReportFiles`; Drizzle só em `infra/` |
| Erros tRPC traduzidos no mapper (`trpc-nextjs`) | ✅ | `taskErrorMapper.ts`, `worktreeErrorCatalog.ts` |
| Pastas da web (`nextjs-folder-structure`) | ✅ | tudo em `features/issues/assigned-work/{components,hooks}` |
| E2E sem `skip`/`fixme`, locators acessíveis (`e2e-testing.md`) | ✅ | `publication.spec.ts` usa `getByRole`/`getByLabel`/`getByText` |
| Não aumentar `testTimeout` nem reduzir workers (`AGENTS.md`) | ✅ | nenhum config de teste alterado |
| Testes git em repositórios temporários com bare; `gh` nunca roda (`_tasks.md`) | ✅ | `worktree-removal-support.ts`, `branch-origin.test.ts`; e2e com remoto bare `published` |

## Achados

### B-1 (Bloqueante): sem worktree, a origem não é registrada e a base não vem da branch atual
- **Onde:**
  - `packages/api/src/infra/worktrees/gitCheckoutBranchPreparer.ts:17-18`: "`runGit(input.path, ["switch", "-c", input.branch])`" e o retorno, sem nenhum `git config branch.<branch>.flowbase`;
  - `packages/api/src/application/services/publication/publicationStageLoader.ts:37`: "`baseBranch = … this.deps.origins.defaultBase(...)`", e `createsBranchFrom` (linha 41) não é usado para a base.
- **Contra:**
  - REQ-011 ("registrar a branch anterior como origem");
  - DEC-04 ("gravar `branch.flow/issue-<N>.flowbase` … no worktree (REQ-013) e sem worktree (REQ-011)");
  - US-04 cen. 1 ("a base preenchida com `feature/x`");
  - V-04a em `task_03.md:77` ("… e `flowbase = feature/x`").
- **Problema:**
  - Num trabalho sem worktree com a pasta em `feature/x`, a tela mostra como base a branch padrão do origin (por exemplo `main`), não `feature/x`. O PR sai contra a base errada, levando os commits herdados de `feature/x` (risco listado em §21).
  - Depois da primeira publicação, B-03 ("mantém a origem já registrada") fica sem origem para manter, e "Publicar de novo" também cai na branch padrão.
  - O teste `checkout-branch-preparer.test.ts:26-35` (V-04a) não confere o `flowbase`, e a mini-tarefa 03.2 foi marcada como feita com ele.
  - O teste de tela `PublicationStage.test.tsx:39` injeta `baseBranch: "feature/x"` à mão, por isso passa sem a API produzir esse valor.
- **Correção esperada:**
  - `prepare`, ao criar a branch a partir de uma branch nomeada, grava `branch.flow/issue-<N>.flowbase` = branch anterior; com HEAD destacado (B-02), não grava nada.
  - Enquanto a branch ainda não existe (`plan.kind === "create"` com `from`), `defaults.baseBranch` é `from`; com `from: null`, é a branch padrão.
  - V-04a confere o `flowbase`, e um teste da etapa confere `baseBranch = feature/x` com `createsBranchFrom = feature/x`.

### I-1 (Importante): a falha ao abrir a sessão mostra o código interno do erro
- **Onde:** `packages/api/src/application/services/publication/publicationLaunch.ts:20`: "`launchFailedReason(error instanceof Error ? error.message : "erro desconhecido")`". O `TaskError` usa o próprio `reason` como `message` (`taskErrors.ts`, `super(reason, …)`), e o launcher lança `TaskError` em quase toda recusa (`terminalOpenGuard.ts:32-83`: `session_service_offline`, `claude_unavailable`, `agent_unavailable`, `skill_missing`…).
- **Contra:** §7.3 ("Não foi possível abrir a sessão de publicação: <motivo do lançamento>"); textos em pt-BR (`_tasks.md`, Restrições globais; `PRODUCT.md`: "Interface em português").
- **Problema:** com o serviço de sessões parado, caso comum, a operadora lê "Não foi possível abrir a sessão de publicação: session_service_offline". O teste `publication-start.test.ts` ("stores launch failures…") usa `new Error("runtime indisponível")` e não pega esse caminho.
- **Correção esperada:** para um `TaskError`, o motivo usa a mesma mensagem em pt-BR que a API devolveria para aquele `reason` (e `fieldErrors.message` quando houver), sem a camada `application` importar `controllers`. Um teste cobre um `TaskError("session_service_offline")` e confere o texto final.

### I-2 (Importante): o log `publication_finished` grava o motivo escrito no relatório, e a falha de lançamento não gera log
- **Onde:**
  - `packages/api/src/application/services/publication/publicationFinisher.ts:17`: "`reason: outcome.reason`". Num `BLOCKED`, `outcome.reason` é a linha `reason:` do relatório (`publicationReport.ts:10`);
  - `publicationLaunch.ts:19-23`: grava `blocked` sem chamar nenhum log.
- **Contra:**
  - NFR-01 ("O Flow Dev não grava em log o conteúdo do relatório");
  - §19 (`publication_finished` com "motivo resumido de §7.3, sem o texto do relatório");
  - §18 ("nem o relatório nem a saída do git vão para os logs").
- **Problema:**
  - O texto livre do agente, que pode citar a saída de um hook ou do `gh`, vai para o log do serviço. V-05b confere só a linha de commit, não o `reason`.
  - A publicação que falhou ao abrir termina sem `publication_finished`, por isso esse fim não aparece na observabilidade.
- **Correção esperada:**
  - O log leva só uma categoria (por exemplo `report_blocked`, `no_report`, `malformed`, `invalid_url`, `session_ended`, `launch_failed`), nunca o texto do `reason:` do relatório.
  - A falha de lançamento também registra `publication_finished` com `state: blocked`.
  - Um teste com `BLOCKED` e `reason` marcado confere que o texto não aparece nos logs.

### M-1 (Menor): arquivo de teste acima de 100 linhas
- **Onde:** `packages/api/test/session-context-builder.test.ts`, 103 linhas (era 91 antes da task 05.1).
- **Contra:** `.agents/rules/code-standards.md`, "File Size".
- **Correção esperada:** mover os casos V-10a/V-10b para um arquivo próprio (por exemplo `session-context-publication-skill.test.ts`) ou um helper compartilhado, sem mudar asserções.

### M-2 (Menor): `hasActiveSessionAtPath` opcional na porta e usado com `!`
- **Onde:** `application/database/dao/terminalSessionDao.ts:98`: "`hasActiveSessionAtPath?(path: string)`"; `infra/publicationComposition.ts:19`: "`sessions.hasActiveSessionAtPath!(path)`".
- **Contra:** `layered-backend` (contrato explícito em `application/`); a asserção não-nula esconde, em tempo de compilação, uma implementação ausente.
- **Correção esperada:** método obrigatório na interface, com os dublês de teste atualizados, e sem `!`.

### M-3 (Menor): `planRun.start` aceita trabalho encerrado e só falha no lançamento
- **Onde:** registro de execução da task_06 (06.1): "`planRun.start` grava a execução do plano sem passar por `resolve`; as sessões dela são recusadas no lançamento".
- **Contra:** REQ-025 ("recusar novas sessões … com 'O trabalho local foi encerrado'"); DEC-05.
- **Problema:** uma chamada direta cria uma execução de plano num trabalho encerrado, e as sessões terminam como falha de abertura em vez de recusa com o motivo. A tela esconde a ação, mas a API não recusa.
- **Correção esperada:** `planRun.start` chama `requireOpenWork` antes de gravar, como o `ReviewCycleService.start`; um caso em `work-closed.test.ts`.

### M-4 (Menor): a checagem da remoção roda `git ls-remote` a cada leitura da etapa e confunde falha de rede com branch ausente
- **Onde:** `infra/worktrees/worktreeRemoval.ts:15-16`: "`ls-remote --exit-code --heads …`; `if (!existsRemote.ok) return … "no_upstream"`". `publicationWorktreeBlock` chama essa checagem em todo `publication.get` com o último estado `opened`.
- **Contra:** REQ-023 / B-08 (o motivo deve ser o real); NFR-03 (resposta da leitura).
- **Problema:**
  - Sem rede ou sem credencial, a tela diz "A branch não está no origin", e cada visita faz uma chamada de rede de até 10 s.
  - A checagem é necessária para B-08, mas a falha do comando não deveria virar esse motivo.
- **Correção esperada:**
  - Distinguir "comando falhou" (motivo próprio, por exemplo "Não foi possível consultar o origin agora") de "branch ausente" (exit 2 do `ls-remote --exit-code`).
  - Opcional: fazer a consulta remota só no `worktree.remove`, deixando a leitura da etapa com as checagens locais.

## Atualizações de spec a discutir
- **Aba escondida × US-01 cen. 4 / US-02 cen. 1:**
  - §7.2 só mostra a aba "quando a publicação está liberada ou já existe alguma publicação". Os cenários pedem "Publicar desabilitado com 'Publique depois de uma revisão aprovada'".
  - Sem publicação anterior, o código segue §7.2 (`publicationModel.ts:21`), e o texto nunca aparece. Decidir qual dos dois vale.
- **Idempotência de `worktree.remove`:** o contrato recebe `requestKey`, mas a 0059 não tem onde guardá-la. O código devolve a etapa sem erro quando a mesma pessoa repete o pedido (`worktreeChoiceService.ts:30`). Registrar essa regra na spec ou prever a coluna.
- **Sessão da publicação aberta na remoção:** `worktreeRemovalService.ts:40-41` ignora a sessão da última publicação `opened`, mesmo se ela ainda não terminou. REQ-022 diz "sem sessão não encerrada". A mudança veio do e2e e é razoável, mas a spec deve dizer isso.
- **Textos de REQ-022 inventados:** "Remova o worktree depois de uma publicação aberta", "Há uma revisão em andamento neste trabalho" e outros (`worktreeRemovalRules.ts:8-18`) não estão na spec. Confirmar ou ajustar.

## Divergências entre o relatório do implementador e a evidência
- **task_03 · 03.2** foi marcada `[x]` com V-04a, cujo texto exige `flowbase = feature/x`. O teste não confere isso, e o código não grava o valor (B-1).
- **task_08** diz "Gate (DP-04) … passaram". Confirmado nesta sessão, com a ressalva de que a integração é sensível à carga, como o próprio registro já dizia.
- Fora da feature: `packages/api/.preflight.tmp.ts` (2026-11-24, com IDs fixos e `console.log`) e `.playwright-mcp/` estão sem rastreamento na árvore. Não entram na feature e não devem ir para o commit da publicação.

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | high | B-1 | task_03, task_04 | — |
| 2 | backend | medium | I-1, I-2, M-3 | task_04, task_05, task_06 | — |
| 3 | refactor | low | M-1, M-2, M-4 | task_03, task_04, task_05 | 1 |

**Podem rodar em paralelo:** 1 e 2 (arquivos disjuntos). O 3 vem depois do 1, porque os dois mexem no modo sem worktree e nos testes de checkout.

### Lote 1: origem e base no modo sem worktree · backend · high

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/publicacao-com-commits-e-pr/reviews/review-001.md` (achado B-1), a spec (REQ-006, REQ-011, DEC-04, US-04 cen. 1, B-02, B-03) e `.agents/rules/code-standards.md`.
> 1. **B-1** (task_03 · 03.2): `packages/api/src/infra/worktrees/gitCheckoutBranchPreparer.ts`: ao criar `flow/issue-<N>` a partir de uma branch nomeada, grave `git config branch.flow/issue-<N>.flowbase <branch anterior>`. Com HEAD destacado, não grave. Com a branch já existente ou já em uso na pasta, não mexa no valor. Teste: em `packages/api/test/checkout-branch-preparer.test.ts`, V-04a passa a conferir `flowbase = main` (ou `feature/x`, se o cenário mudar para essa branch, como na spec); V-04f continua conferindo a ausência.
> 2. **B-1** (task_04 · 04.1): `packages/api/src/application/services/publication/publicationStageLoader.ts`: no modo sem worktree com plano `create` e `from` preenchido, `defaults.baseBranch = from`; nos demais casos, mantenha `defaultBase` (`flowbase` > `origin/HEAD`). Teste: um caso em `packages/api/test/publication-stage.test.ts` com `mode: "checkout"` e `inspect → { kind: "create", from: "feature/x" }` espera `defaults.baseBranch = "feature/x"` e `createsBranchFrom = "feature/x"`.
>
> Restrições: arquivos `.ts` com até 100 linhas, funções com até 30 linhas, sem comentários, sem `--force` nem `branch -D`, git só em repositórios temporários reais nos testes, sem novas dependências.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/checkout-branch-preparer.test.ts test/publication-stage.test.ts test/publication-start-checkout.test.ts` e `pnpm --dir packages/api typecheck`. Não marque como concluído sem essa saída.

### Lote 2: motivo de lançamento e logs sem o relatório · backend · medium

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `reviews/review-001.md` (achados I-1, I-2, M-3), a spec (§7.3, §18, §19, NFR-01, REQ-025, DEC-05) e as skills `layered-backend` e `trpc-nextjs`.
> 1. **I-1** (task_04 · 04.2): `packages/api/src/application/services/publication/publicationLaunch.ts`: quando o erro de lançamento for `TaskError`, o motivo gravado usa a mensagem em pt-BR do `reason` (a mesma que `taskErrorMapper` devolveria, incluindo `fieldErrors.message`), não o código. Não importe `controllers/` na camada `application/`: extraia ou exponha o catálogo de mensagens num lugar que as duas camadas possam usar. Teste: `packages/api/test/publication-start.test.ts` com o launcher lançando `new TaskError("session_service_offline")` espera um motivo sem `session_service_offline` e com o texto em pt-BR.
> 2. **I-2** (task_05 · 05.2): `publicationFinisher.ts` e `publicationLog.ts`: `publication_finished` leva uma categoria do resultado (`report_blocked`, `no_report`, `malformed`, `invalid_url`, `session_ended`, `launch_failed`, ou `null` quando aberto), nunca o texto do `reason:` do relatório. Em `publicationLaunch.ts`, a falha de lançamento também registra `publication_finished` com `state: "blocked"` (injete o log pelo `PublicationService` e pela composição). Teste: em `publication-step.test.ts`, um `BLOCKED` com `reason:` contendo um marcador confere que o marcador não aparece em `world.logs`; em `publication-start.test.ts`, a falha de lançamento gera um evento `publication_finished`.
> 3. **M-3** (task_06 · 06.1): o serviço de `planRun.start` chama `requireOpenWork(await choices.state(taskId))` antes de gravar a execução, como em `ReviewCycleService.start`. Teste: um caso em `packages/api/test/work-closed.test.ts` em que `planRun.start` num trabalho encerrado recusa com `work_closed` e não grava execução.
>
> Restrições: arquivos `.ts` com até 100 linhas, funções com até 30 linhas, no máximo 3 parâmetros, sem comentários, textos em pt-BR, sem novas dependências.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-start.test.ts test/publication-step.test.ts test/publication-step-sessions.test.ts test/work-closed.test.ts`, `pnpm --dir packages/api test` e `pnpm --dir packages/api typecheck`.

### Lote 3: limites, contrato do DAO e motivo do origin · refactor · low

> Depois do lote 1. Corrija, nesta ordem, sem alterar comportamento além do descrito. Leia antes `reviews/review-001.md` (achados M-1, M-2, M-4).
> 1. **M-1** (task_05 · 05.1): `packages/api/test/session-context-builder.test.ts` tem 103 linhas. Mova os casos V-10a/V-10b para um arquivo novo em `packages/api/test/`, sem mudar asserções, deixando os dois com até 100 linhas.
> 2. **M-2** (task_04 · 04.2): `application/database/dao/terminalSessionDao.ts`: `hasActiveSessionAtPath` passa a ser obrigatório. Atualize os dublês que implementam `TerminalSessionDao` e remova o `!` de `infra/publicationComposition.ts`.
> 3. **M-4** (task_03 · 03.3): `infra/worktrees/worktreeRemoval.ts`: diferencie a falha do `ls-remote` (rede ou credencial) da branch ausente (exit 2 com `--exit-code`). A falha ganha um motivo próprio em `worktreeRemovalRules.ts` (por exemplo "Não foi possível consultar o origin agora; tente de novo"). Teste em `packages/api/test/worktree-removal.test.ts` com um remoto inacessível.
>
> Restrições: arquivos `.ts` com até 100 linhas, sem comentários, sem `--force` nem `branch -D`.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-context-builder.test.ts test/worktree-removal.test.ts test/worktree-remove.test.ts`, `pnpm --dir packages/api typecheck` e `pnpm lint`. Depois dos três lotes, rode uma vez `pnpm --dir packages/api test:integration`, `pnpm --dir apps/web test`, e `pnpm --dir apps/web e2e:prepare` seguido de `pnpm --dir apps/web test:e2e e2e/publication.spec.ts`.
