---
title: "Revisão de conformidade 001: Critérios aprovados, revisão e escolha de modelo na execução direta (parcial)"
type: frontend
complexity: medium
verdict: REPROVADO
lotes: 3
---

# Revisão de conformidade 001: Critérios aprovados, revisão e escolha de modelo na execução direta (parcial)

> **Data:** 2026-11-27 · **Escopo:** feature inteira, **revisão parcial**: a task_06 está `in_progress` e a 06.2 (gate V-13 na publicação) segue bloqueada pela Issue #20. · **Intervalo:** mudanças não commitadas sobre `f7aa529` (branch `flow/issue-22`, sem commits próprios)
> **Spec:** `docs/specs/revisao-na-execucao-direta/spec.md`, `_tasks.md`, `task_01.md`–`task_07.md` · **Regras lidas:** `CLAUDE.md`, `AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `software-testing`, `e2e-environment`

## Veredito: REPROVADO

Backend, migration, prompts, ciclo de revisão e cartões cumprem a spec, e todas as verificações passaram. O veredito vem de um requisito parcial: a frase "Revisa contra: Issue #N …" da US-03/US-04 não aparece em trabalhos de Issue externa, porque a tela lê o número só da publicação feita pelo Flow Dev (I-1). O resto é menor. REQ-021/V-13 ficaram fora do julgamento, porque estão bloqueados pela #20.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 0 | 1 | 4 | 5 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api test` | exit 0 · 150 arquivos, 978 passaram | ✅ |
| `pnpm --dir packages/api test:integration` (sem `TEST_DATABASE_URL`, rodado sozinho) | exit 0 · 238 arquivos passaram, 2 pulados · 1037 testes passaram, 5 pulados (os de sempre) | ✅ |
| `pnpm --dir apps/web test` | exit 0 · 137 arquivos, 749 passaram | ✅ |
| `pnpm typecheck` | exit 0 (API `tsc`; web `next typegen && tsc --noEmit`) | ✅ |
| `pnpm lint` | exit 0 (eslint do web; a API não tem lint) | ✅ |
| `pnpm --dir apps/web e2e:prepare` | exit 0 | ✅ |
| `pnpm --dir apps/web test:e2e e2e/direct-execution-review.spec.ts` (shell limpo) | exit 1 · revisão "Parada por falha na rodada 1: Repository OAuth environment is incomplete" | ❌ ambiente (M-3) |
| o mesmo, exportando `GITHUB_REPOSITORY_CLIENT_ID/SECRET` de `apps/web/.env.local` | exit 0 · 1 passou (48,6 s), 0 falhas, 0 pulados | ✅ |
| `tasks_status.py docs/specs/revisao-na-execucao-direta` | 22/24 mini-tarefas; ERRO: `task_02.md` completed com 1 mini-tarefa desmarcada | ❌ registro (M-2) |
| `scan_diff.py --worktree --max-lines 100` | 163 arquivos; 1 comentário (regex, aceitável); `schema.ts` com 130 linhas (já passava do limite antes: +1 linha); asserções "removidas" são fixtures atualizados com os campos novos | — |

A falha do e2e no shell limpo não é regressão de código. O worker de sessões do Playwright (`apps/web/e2e/sessionWorkerSetup.ts`) não lê `.env.local`, e o início da revisão monta `oauthClient()`. Com as variáveis exportadas, a jornada passa. Ver M-3.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 | ✅ | `directPromptCopy.ts:19` `DIRECT_WITHOUT_CRITERIA_INSTRUCTION` (prefixo executor, três seções, bloco, aguardar); `terminalPromptCopy.ts:18`; `criteria-prompts.test.ts` V-03a |
| REQ-002 | ✅ | `terminalPromptBuilder.ts:42` usa `directWithCriteriaInstruction(path)` com `approvedCriteriaPath` da decisão vigente (`terminalPromptSource.ts:42`); V-03b |
| REQ-003 | ✅ | `criteriaService.ts:44` captura na detecção e só aceita com versão (`criteriaReads.ts:52`, sem `lastFailure`); `criteria-propose.test.ts` V-04a |
| REQ-004 | ✅ | `criteriaRules.ts:25-29` + `criteriaPromptCopy.ts` (motivos exatos da §7.5); chave idempotente por mensagem; V-05a/V-05c |
| REQ-005 | ✅ | `hasPendingProposal` → `ignore` (`criteriaRules.ts:25`); V-04b |
| REQ-006 / REQ-007 | ✅ | `criteriaDecision.ts:45-50`: update condicionado + mensagem na mesma transação; V-04c/V-04d/V-04f (rollback provado) |
| REQ-008 | ✅ | `criteriaDecision.ts:30-35` confere a captura mais nova **da mesma sessão**; V-06a e V-06g |
| REQ-009 | ✅ | replay pela chave antes de `already_decided` (`criteriaDecision.ts:40`); corrida do índice único vira `already_decided`; V-06b/c/e |
| REQ-010 | ✅ | `criteriaState` calcula `expired` (`criteriaRules.ts:33`); decisão recusada com sessão final (`criteriaService.ts:37`); V-02f, V-06h, V-12b |
| REQ-011 | ✅ | `CriteriaController.decide` → `control.requireOwnActive` (`criteriaController.ts:17`); `criteria-contract.test.ts` V-06d |
| REQ-012 | ✅ | `RouteSwitchCard.tsx:35-45` agente fixo + `ModelAndEffort` com a escolha da sessão; catálogo do `fetchTerminalPreflight`; V-12f |
| REQ-013 | ✅ | `routeSwitchChoice.ts` valida no catálogo; `routeSwitchDecision.ts:40-49` grava escolha, sessão e mensagem na transação; `messageDelivery.ts:27-39` aplica antes do `push`; V-07a/V-07c/V-08a/V-08c |
| REQ-014 | ✅ | validação antes da transação mantém a proposta pendente; V-07b, V-12g |
| REQ-015 | ✅ | `switchChoice` no DTO da sessão + `switchChoiceChange` (`routeSwitchCopy.ts:39`); `ExecutionHistorySwitch.test.tsx` V-12k |
| REQ-016 | ✅ | `ROUTE_SWITCH_CONFIRMED_MESSAGE` pede critérios e pausa (`terminalPromptCopy.ts:25`); V-03c |
| REQ-017 | ✅ | `reviewModel.ts:48` (`directReviewAvailable`: rota efetiva + sessão `route`); `OperatorStagesReview.test.tsx` V-12h |
| REQ-018 | ✅ | `reviewBasis.ts:24-29` + `reviewStartTarget.ts`; `review-direct-start.test.ts` V-09a |
| REQ-019 | ✅ | `review_criteria_missing` sem `withoutCriteria`; base `issue` em `docs/specs/issue-<N>`; V-10a/V-10b/V-10c; tela com a confirmação exata (V-12j) |
| REQ-020 | ✅ | `reviewStepGuards.ts:35` exige o conjunto só na base `tasks`; `DIRECT_EXECUTION_RULE` nas execuções (`reviewPrompts.ts:35-38`); V-09d/V-09e/V-09f |
| REQ-021 / RN-08 / US-03 cen. 3 | ⏸ fora do escopo desta revisão | task_06.2 bloqueada pela #20 (`publicationRules.ts` não existe). D-02 aplicada na spec #20 (06.1): US-02, REQ-002, REQ-004 e V-01/V-13 reescritos, `direct_not_run` removido |
| US-01 cen. 1–4 | ✅ | API + cartão + e2e V-14a (cartão, aprovação, implementação depois da mensagem) |
| US-02 cen. 1–4 | ✅ | V-12f, V-07a, V-07b, V-03c |
| US-03 cen. 1 | 🟡 | "Revisa contra: …" depende de `detail.publication?.issueNumber` (`ReviewStage.tsx:27`) e some nas Issues de origem `external` (I-1) |
| US-03 cen. 2 | ✅ | V-09e; e2e chega a "Aprovada na rodada 1" |
| US-04 cen. 1–3 | 🟡 | lógica ✅ (V-10, V-12h/j); a frase "Revisa contra: Issue #N, sem critérios" tem a mesma lacuna da I-1 |
| RN-01 | ✅ | `criteriaBlock.ts:8` regex de um segmento; CHECK extra na migration; V-01c/V-01f |
| RN-02 / RN-03 / RN-04 / RN-05 | ✅ | `criteriaRules.ts`; `readCriteriaProposalContext` usa a decisão vigente (V-05d); controle de sessão |
| RN-06 / RN-07 | ✅ | `basis`/`criteria_id` gravados no ciclo; checagens de início preservadas (`reviewCycleService.ts:40-49`) |
| RN-09 | ✅ | agente não muda; sem escolha mantém a atual (V-07d) |
| B-01 | ✅ | V-04e (retomada pela fila), V-07c |
| B-02 | ✅ | V-06e |
| B-03 | ✅ | início sem critérios só por "Revisar mesmo assim" |
| B-04 | ✅ | `DrizzleReviewContractSource` lê a versão por `criteria_id`; V-09c com v2 regravada |
| B-05 / B-06 | ✅ | V-05b / V-05d |
| B-07 | ✅ | detecção só no `SessionRecorder.text` do assistente; V-01g |
| B-08 | ✅ | `deletionCriteriaPurge.ts`; `issue-deletion-criteria.test.ts` V-15a |
| B-09 | ✅ | V-10c; tela V-12i (ciclo `issue` continua "sem critérios") |
| Não muda #1 (PRD/Tech Spec) | ✅ | `basis` opcional; sem ela a saída é idêntica; `review-cycle-*` + `review-direct-regression` (V-11a) com os mesmos oráculos |
| Não muda #2 (diálogo de abertura) | ✅ | `TerminalLaunchChoice.test.tsx` V-51e sem mudança |
| Não muda #3 (recusa da troca) | ✅ | recusa não calcula escolha (`routeSwitchService.ts:33`); V-11e |
| Não muda #4 (ciclo) | ✅ | estados, ações e textos inalterados |
| Não muda #5 (perguntas/permissões) | ✅ | `SessionEntry.tsx` mantém os cartões |
| NFR-01 | ✅ | cartão na mesma releitura (timeline); transação única |
| NFR-02 | ✅ | origem do bloco, caminho e dona validados |
| NFR-03 | ✅ | `aria-busy`, rótulo "O que ajustar", `role="status"` (`CriteriaCard.tsx:62`); V-12d |
| NFR-04 | ✅ | ajuste 1..2000 no schema, no serviço e na tela; conteúdo inteiro até 1 MiB (V-12b) |
| DEC-01 / DEC-02 | ✅ | detectores separados (V-01h); `artifact_id/artifact_version` |
| DEC-03 | ✅ | um ciclo só, com `basis` |
| DEC-04 | 🔀 menor | aplicação antes do `push` ✅; na recusa do runtime as mensagens viram "não entregue", mas o motivo fica só no log e a sessão segue com escolha divergente (M-1) |
| §19 | ✅ | `criteria.proposed/discarded/decided`, `route_switch.choice_applied` |
| D-01 / §14 / §20 | ✅ | `0060_acceptance_criteria.sql` + rollback, journal, `FEATURE_MIGRATIONS`; V-11b/c/d |
| Fora de escopo | ✅ | nenhuma troca de agente, reaprovação, mudança de skill ou memória da escolha da troca |
| V-01…V-12, V-14, V-15 | ✅ | testes existentes e verdes nesta sessão. V-14 só passa com OAuth no ambiente (M-3) |
| V-13 | ⏸ | bloqueada pela #20 |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máx. 100 linhas por `.ts` (`code-standards.md`, "File Size") | ✅ | nenhum arquivo novo ou alterado passa do limite, exceto `infra/database/schema.ts` (130), que já passava antes (+1 linha de export) |
| Funções ≤ 30 linhas, ≤ 3 parâmetros, sem blank lines internas | ✅ | objetos de parâmetro em todo o código novo; lint verde |
| Sem comentários (`code-standards.md`, "Comments") | ✅ | único comentário explica a regex de `criteriaBlock.ts:7`, exceção prevista |
| Sem números/strings mágicos | ✅ (menor) | constantes nomeadas; resta `basis === "tasks"` literal em `reviewPrompts.ts:42,47` ao lado de `TASKS_BASIS`, sem impacto |
| Camadas (`layered-backend`): contrato em `application/`, implementação em `infra/`, controller em classe, router fino | ✅ | `criteriaDao.ts` / `drizzleCriteriaDao.ts`; `CriteriaController`; `routers/session.ts` com uma linha |
| tRPC (`trpc-nextjs`): Zod `.strict()`, erros mapeados, tipos inferidos | ✅ | `sessionDecideCriteriaInputSchema`; `sessionErrorCatalog.ts`; `sessionContract.ts` infere do AppRouter |
| Frontend no owner `assigned-work` (`nextjs-folder-structure`) | ✅ | componentes, hooks e copy em `features/issues/assigned-work` |
| Autorização no servidor | ✅ | `requireOwnActive` nos dois controllers |
| E2E: locators acessíveis, sem sleeps, credenciais fora do código (`e2e-testing.md`) | ✅ | `getByRole`/`getByText`; `timeout: 10_000` segue o padrão dos specs existentes |
| Verificação proporcional (`AGENTS.md` "Verificação") | ✅ | suítes completas uma vez; e2e só do spec afetado |
| Novas dependências | ✅ | nenhum arquivo de dependência mudou |

## Achados

### I-1 (Importante) — "Revisa contra: Issue #N …" some nos trabalhos de Issue externa · task_05 · 05.4
- **Onde:** `apps/web/src/features/issues/assigned-work/components/ReviewStage.tsx:27`: `reviewBasisLine(view, detail.publication?.issueNumber ?? null)`; `reviewModel.ts:58`: `if (issueNumber === null) return null;`
- **Contra:** US-03 cen. 1, US-04 (texto da aba), §7.4 "Aba Revisão".
- **Problema:** `detail.publication` só existe quando a Issue foi publicada pelo Flow Dev. Trabalhos com origem `external` (`task_issue_sources_origin_check in ('flow_dev','external')`) têm o número em `detail.planning.source.issueNumber` e `publication: null` (`planningModel.ts:35`). Nesses trabalhos a aba direta não mostra contra o que revisa. A própria API já resolve o número na ordem certa (`taskWorkspaceDtoMapper.ts:27`: `planning.source?.issueNumber ?? publication?.issueNumber`). Os testes V-12i usam só o fixture publicado, e o e2e não confere a frase.
- **Correção esperada:** a frase aparece para qualquer origem, com o número vindo de `planning.source` antes de `publication` (ou do `tasks.review.get`), e um teste V-12i cobre uma Issue externa sem publicação.

### M-1 (Menor) — Recusa da troca de modelo pelo runtime fica invisível e sem saída · task_03 · 03.4
- **Onde:** `packages/api/src/application/services/terminal/messageDelivery.ts:35-38`: `log.error("delivery_failed", …); markUndelivered(…); return false;`
- **Contra:** DEC-04 ("a entrega falha com o motivo e a sessão segue o caminho de falha de entrega que já existe").
- **Problema:** o motivo fica só no log, e a operadora vê apenas "não entregue". A sessão continua com `model/effort` novos no banco e o runtime no antigo, então toda mensagem seguinte tenta aplicar de novo e também fica não entregue. O caminho de falha que já existe (`sessionResume.fail`) encerra a sessão e grava uma nota de sistema. Depende de P-03, que não foi provada.
- **Correção esperada:** na recusa, a conversa mostra uma nota de sistema com o motivo e a sessão para de tentar em silêncio: segue `fail` (encerrar com nota) ou outro desfecho registrado na spec. V-08d confere a nota.

### M-2 (Menor) — Registro da task_02 contradiz o estado · task_02 · 02.6
- **Onde:** `task_02.md:170`: `- [ ] **02.6 — Exclusão sem propostas órfãs**`, com `status: completed`, o registro da 02.6 preenchido e `_tasks.md` dizendo "6/6".
- **Contra:** protocolo do `_tasks.md` ("Marque [x] apenas após passar o Pronto quando"); `tasks_status.py` acusa erro.
- **Problema:** o código e o teste existem e passam (`deletionCriteriaPurge.ts`, `issue-deletion-criteria.test.ts` V-15a verde nesta sessão). Só a caixa não foi marcada, e o checker fica em erro.
- **Correção esperada:** marcar 02.6 depois de rodar o "Pronto quando"; `tasks_status.py` sem erro.

### M-3 (Menor) — A jornada V-14 depende de credencial OAuth vinda do shell · task_07 · 07.1
- **Onde:** `apps/web/e2e/sessionWorkerSetup.ts:28`: o worker recebe `process.env` + `e2eServerEnvironment`, sem `.env.local`. `packages/api/src/infra/composition.ts:91`: `oauthClient()` lança "Repository OAuth environment is incomplete".
- **Contra:** §24 ("`e2e:prepare` e depois o spec Playwright da V-14 passando"); `e2e-testing.md` (testes independentes do ambiente da pessoa).
- **Problema:** num shell limpo, depois de `e2e:prepare`, a revisão para por falha na rodada 1 e o spec falha. Ele passa só com `GITHUB_REPOSITORY_CLIENT_ID/SECRET` exportados. É a primeira jornada que inicia uma revisão no worker, então a lacuna do harness apareceu aqui. O registro da task_07 dá a jornada como verde sem citar essa dependência.
- **Correção esperada:** o harness e2e fornece credenciais OAuth de teste ao worker (por exemplo em `e2eServerEnvironment`, valores falsos, já que o token semeado não expira), e o spec passa num shell sem essas variáveis. Registrar na skill `e2e-environment` se for o caso.

### M-4 (Menor) — Linha da base usa os critérios atuais, não os do ciclo · task_05 · 05.4
- **Onde:** `reviewModel.ts:59`: `if (basis === "criteria" && view.criteria) return reviewsAgainstCriteria(issueNumber, view.criteria.path);`
- **Contra:** RN-06 ("a base … é gravada no ciclo e nunca muda nele").
- **Problema:** `view.criteria` vem da decisão vigente (`reviewCycleService.ts:89`), não do `criteria_id` do ciclo. Depois de um replan, um ciclo antigo com base `criteria` fica sem a frase ou mostra outro caminho.
- **Correção esperada:** para ciclo existente, a frase usa o caminho dos critérios do próprio ciclo (expor `criteriaPath` no `ReviewCycleView` ou equivalente); sem ciclo, segue a base prevista.

## Atualizações de spec a discutir
- **Timeline:** o discriminante real é `type: "acceptance_criteria"` com `criteria: CriteriaView`, e não `kind` como na §15. Já está registrado no `_tasks.md`; falta refletir na spec.
- **`CriteriaView.proposedAt`** e o erro `criteria_not_found` ("Estes critérios não existem para esta sessão.") existem no contrato e não estão na §15/§7.4.
- **`switchChoice` no DTO da sessão** (`previous/chosen Model/Effort`) foi necessário para a REQ-015 e não aparece na §15.
- **Migration:** além da §14, há CHECK do caminho (RN-01) e FK `artifact_id → task_artifacts` (RESTRICT). Por causa da FK, `terminal-tracking-migration.test.ts` teve de reverter a 0060 antes da 0047.
- **§16 item 1** diz que o recorder "grava sem o bloco". A implementação grava o texto completo e esconde os blocos na leitura (`sessionTimelineMerge.ts`), como já fazia a troca de rota. A spec deve dizer qual das duas vale.
- **DEC-04 (ver M-1):** definir o desfecho da sessão quando o runtime recusa a troca.

## Divergências entre o relatório do implementador e a evidência
- task_07: "`e2e:prepare && test:e2e e2e/direct-execution-review.spec.ts` — passou". → Num shell limpo falhou por OAuth; passa só com as credenciais exportadas (M-3).
- task_02 marcada `completed` e `_tasks.md` com "6/6" → a 02.6 está desmarcada no arquivo (M-2). O código dela existe e passa.
- Demais contagens (API 978, integração 1037 + 5 pulados, web 749, typecheck e lint verdes) batem com as execuções desta sessão.

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | frontend | medium | I-1, M-4 | task_05 | — |
| 2 | backend | medium | M-1 | task_03 | — |
| 3 | test | low | M-3, M-2 | task_07, task_02 | — |

**Podem rodar em paralelo:** 1, 2 e 3 (arquivos disjuntos).

### Lote 1 — Frase "Revisa contra" para qualquer origem e pela base do ciclo · frontend · medium

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/revisao-na-execucao-direta/reviews/review-001.md` (I-1, M-4), a spec (US-03 cen. 1, US-04, §7.4, RN-06), `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md` e as skills `nextjs-folder-structure` e `software-testing`.
>
> 1. **I-1:** em `apps/web/src/features/issues/assigned-work/components/ReviewStage.tsx` (e, se preciso, `reviewModel.ts`), resolva o número da Issue como a API faz (`planning.source?.issueNumber ?? publication?.issueNumber`, ver `packages/api/src/controllers/mappers/taskWorkspaceDtoMapper.ts:27`). Resultado: "Revisa contra: Issue #N e critérios em {caminho}" e "Revisa contra: Issue #N, sem critérios" aparecem também em trabalhos de Issue externa sem `publication`.
> 2. **M-4:** para ciclo existente com base `criteria`, a frase usa o caminho dos critérios gravados no ciclo, e não `view.criteria` da decisão vigente. Se faltar dado, exponha `criteriaPath` no `ReviewCycleView` da API (`reviewCycleView.ts`, `drizzleReviewCycleView.ts`, lendo por `criteria_id`) e consuma pelos tipos inferidos.
> 3. **Testes:** em `ReviewStageDirect.test.tsx` (ou num arquivo irmão, para respeitar 100 linhas), acrescente V-12i com Issue externa (`publication: null`, `planning.source.issueNumber = 42`) e um ciclo `criteria` cujo caminho difere dos critérios vigentes.
>
> Restrições: não mudar textos da §7.4, a lógica de início nem a de confirmação; limite de 100 linhas por arquivo.
> Verificação: `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/ReviewStageDirect.test.tsx src/features/issues/assigned-work/components/ReviewStageContent.test.tsx`, `pnpm --dir apps/web typecheck`, `pnpm --dir apps/web lint`. Se tocar a API: `pnpm --dir packages/api typecheck` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-direct-rounds.test.ts test/review-direct-start.test.ts`.

### Lote 2 — Recusa da troca de modelo visível e com desfecho · backend · medium

> Leia antes o relatório (M-1), DEC-04 e §17 da spec, `layered-backend` e `software-testing`.
>
> 1. **M-1:** em `packages/api/src/application/services/terminal/messageDelivery.ts`, quando `handle.applyChoice` lançar, além de marcar as mensagens como não entregues, grave na conversa uma mensagem de sistema com o motivo (reuse `insertSystemMessage` e o padrão de `sessionResume.fail`), e não deixe a sessão repetir a tentativa em silêncio a cada tick. O desfecho recomendado é o caminho de falha que já existe: encerrar com nota, como em `sessionResume.ts:73-78`. Se escolher outro, registre-o como atualização de spec na task_03.
> 2. **Teste:** amplie V-08d em `packages/api/test/session-delivery.test.ts` para conferir a nota de sistema com o motivo e o estado final da sessão.
>
> Restrições: não alterar a aplicação bem-sucedida (V-08a/V-08c/V-07c), nem os adaptadores Claude/Codex.
> Verificação: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-delivery.test.ts test/route-switch-choice-resume.test.ts` e `pnpm --dir packages/api typecheck`.

### Lote 3 — E2E reproduzível e registro da task_02 · test · low

> Leia antes o relatório (M-3, M-2), a skill `e2e-environment` e `.agents/rules/e2e-testing.md`.
>
> 1. **M-3:** faça o worker de sessões do Playwright receber credenciais OAuth de teste sem depender do shell: por exemplo, `GITHUB_REPOSITORY_CLIENT_ID`/`GITHUB_REPOSITORY_CLIENT_SECRET` com valores falsos em `apps/web/e2e/fixtures/serverEnvironment.ts`, já que o token semeado não expira e o cliente OAuth não é chamado. Não grave segredos reais. Atualize a seção "GitHub falso" da skill `e2e-environment`, mantendo `.agents/skills` e `.claude/skills` iguais, se a regra mudar.
> 2. **M-2:** em `docs/specs/revisao-na-execucao-direta/task_02.md`, rode o "Pronto quando" da 02.6 e só então marque `[x]`; confira que `_tasks.md` continua "6/6".
>
> Verificação: num shell sem `GITHUB_REPOSITORY_*`, rode `pnpm --dir apps/web e2e:prepare && pnpm --dir apps/web test:e2e e2e/direct-execution-review.spec.ts` (1 passed, 0 skipped) e `python3 -I <spec-to-tasks>/scripts/tasks_status.py docs/specs/revisao-na-execucao-direta` sem erro.
