---
status: completed
title: Sucessão de sessão e serviço de troca
type: backend
complexity: high
---

# Task 04: Sucessão de sessão e serviço de troca

## Visão geral
Resolve S-1 (inventário de donos da sessão em curso), cria o `SessionSuccessionDao` que, numa transação, encerra a antiga, cria a sucessora e religa os donos, e o `AccountSwitchService.onLimit` que decide se troca. Ainda não está ligado à saída da sessão (task_05).

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.agents/rules/code-standards.md`: arquivos ≤ 100 linhas, funções ≤ 30, sem comentários) antes de começar. Leia as skills obrigatórias citadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico, nada de `toBeTruthy`; valor esperado tirado da spec; dublês só em dependências lentas ou externas; relógio (`now`) e ids controlados.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso comprovados por comando. A revisão contra a spec (spec-conformance) acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- S-1 (spec, Questões em aberto): confirmar como a tela e os workers acham a "sessão atual" da rota, das instruções de teste manual e dos critérios, e se há outro dono; atualizar a seção 14 da spec com o inventário confirmado.
- REQ-009, REQ-010, REQ-011, REQ-012, REQ-017.
- Seção 7: estados — `ended` (turno/retomada) ou `launch_failed` (abertura); a antiga não pode ser retomada pela pessoa.
- DEC-01, DEC-02; NFR-01 (sucessora criada em até 5 s, sem CLI).
- Seção 19: log `[accounts] switch_skipped session=<id> reason=disabled|requested_stop|no_candidate`.

## Interfaces
- **Consome:** `AccountFailoverDao` (task_01); `pick` e `AccountCandidateSource` (task_02); `buildContinuationPrompt` e `ContinuationTranscriptSource` (task_03); `TerminalSessionRecord`.
- **Produz:**
  - `application/database/dao/sessionSuccessionDao.ts`: `succeed(input: { oldSessionId: string; oldStatus: "ended" | "launch_failed"; successor: NewSessionFields }): Promise<{ successorId: string } | "already_succeeded">` (o índice único de `continues_session_id` garante uma sucessora).
  - `infra/database/dao/terminal/drizzleSessionSuccessionDao.ts` + um arquivo por grupo de donos (`successionOwnerRelinks.ts`).
  - `application/services/agent-accounts/accountSwitchService.ts`: `onLimit(input: { session: TerminalSessionRecord; detail?: string; pendingMessage?: PendingMessage }): Promise<{ switched: true; successorId: string; fromLabel: string; toLabel: string } | { switched: false; reason: "disabled" | "requested_stop" | "no_candidate" }>`. (A task_05 transforma `reason` na nota; o contrato da spec `note` é montado lá.)
  - `chainLeftAccounts(sessionId): Promise<(string | null)[]>` (contas deixadas pela cadeia).

## Mini-tarefas

- [x] **04.1 — S-1: confirmar o inventário**
  - **Arquivos:** `spec.md` (seção 14 e Questões em aberto), Registro de execução desta task
  - **Testes:** nenhum (mini-tarefa de leitura; o resultado vira casos em 04.3)
  - **Pronto quando:** a seção 14 lista cada dono confirmado com arquivo:linha da leitura, S-1 marcada como resolvida, e a tabela de V-04 abaixo tem um caso por dono confirmado
  - **Nota:** procure `current_session_id`, `session_id`, `*_session_id` em `schema/tasks/` e as leituras de "sessão atual" (`terminalLastOpened.ts`, `routeSwitchReads.ts`, `criteriaReads.ts`, teste manual). Se a rota/teste manual/critérios lerem "a mais recente da finalidade", registre que não precisam religar.
- [x] **04.2 — Sucessão: criar sucessora e encerrar a antiga**
  - **Arquivos:** `sessionSuccessionDao.ts`, `drizzleSessionSuccessionDao.ts` (criar), `packages/api/test/session-succession-dao.test.ts` (criar)
  - **Testes:** V-04a, V-04b, V-04c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-succession-dao.test.ts` passa
- [x] **04.3 — Religação dos donos na mesma transação**
  - **Arquivos:** `successionOwnerRelinks.ts` (criar; dividir por dono se passar de 100 linhas), `packages/api/test/session-succession-owners.test.ts` (criar)
  - **Testes:** V-04d, V-04e, V-04f, V-04g, V-04h, V-04i, V-04j
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-succession-owners.test.ts` passa
- [x] **04.4 — `AccountSwitchService.onLimit`**
  - **Arquivos:** `accountSwitchService.ts`, `accountSwitchChain.ts` (criar), composição do worker de sessões, `packages/api/test/account-switch-service.test.ts` (criar)
  - **Testes:** V-04k, V-04l, V-04m, V-04n, V-04o
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/account-switch-service.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Fluxo 1, passos 2–4 (§16). A sucessora nasce `queued` com mesma finalidade, agente, modelo, esforço, `plan_item_id`, ciclo e checkout, `agent_account_id` da candidata, `continues_session_id` = antiga e o prompt de continuação (abertura: prompt original sem conversa). Religar só a coluna que aponta para a antiga. Skill: `layered-backend`.

### Arquivos relevantes
- `infra/database/dao/terminal/terminalSessionWrites.ts`, `drizzleTerminalSessionDao.ts`: criação de sessão.
- `schema/tasks/sessionPlanRuns.ts`, `reviewCycles.ts`, `reviewFixBatches.ts`, `publications.ts`, `manualTestGuides.ts`, `executionReviews.ts`: donos.
- `services/terminal/sessionAccountGate.ts`: o worker confere o login da sucessora (B-02, sem mudança).

### Decisões relacionadas
- DEC-01, DEC-02, DEC-03 (spec §17).

## Premissas
- Até 04.1 concluir, o inventário é o da seção 14 da spec.

## Testes atribuídos
- [x] V-04a: `succeed` de sessão `running` com `oldStatus: "ended"` → antiga `ended`, sucessora `queued` com `continues_session_id` = antiga e todos os campos de REQ-010 copiados · Postgres
- [x] V-04b: `oldStatus: "launch_failed"` → antiga `launch_failed` · Postgres
- [x] V-04c: duas chamadas concorrentes para a mesma antiga → uma sucessora, a outra `already_succeeded` · Postgres
- [x] V-04d: `task_session_plan_runs.current_session_id` religado; `plan_item_id` copiado · Postgres
- [x] V-04e: ciclo de revisão/QA com `review_session_id` = antiga → religado; `execute_session_id` de outra sessão intocado (e vice-versa), também em `task_review_rounds` · Postgres
- [x] V-04f: `task_review_fix_batches.session_id` e `task_review_fix_labels.session_id` religados · Postgres
- [x] V-04g: `task_publications.session_id` religado · Postgres
- [x] V-04h: `task_manual_test_guides.session_id` religado e `source_session_id` mantido · Postgres
- [x] V-04i: `task_execution_reviews.reviewer_session_id`/`execution_session_id` (e rodadas) religados só onde apontam para a antiga · Postgres
- [x] V-04j: mensagens, eventos, artefatos, critérios, trocas de rota e tokens continuam na antiga; donos extras achados em 04.1 religados · Postgres
- [x] V-04k: interruptor desligado → `{ switched: false, reason: "disabled" }`, nenhuma sessão criada, log `switch_skipped ... reason=disabled`
- [x] V-04l: `endRequestedAt` ou `interruptRequestedAt` preenchido → `requested_stop`, sem sucessora (REQ-017)
- [x] V-04m: ligada, "Trabalho" 40% e "Extra" 85% → sucessora em "Trabalho"; `task_agent_accounts` inalterado (REQ-007)
- [x] V-04n: cadeia antiga("Pessoal") → sucessora("Trabalho") estoura → nova sucessora nunca em "Pessoal" (REQ-011, B-03); sem outras → `no_candidate`
- [x] V-04o: sucessora criada em menos de 5 s com `now` controlado e sem nenhuma chamada ao inspetor de CLI (NFR-01)

## Critérios de sucesso
- [x] S-1 resolvida e registrada na spec.
- [x] Todas as mini-tarefas marcadas; testes passando.
- [x] Typecheck de `packages/api` sem erros.

## Registro de execução

- 04.1 (2026-12-18): S-1 resolvida. Não há ponteiro da "sessão atual" da rota, dos critérios nem das trocas de rota: `DrizzleTerminalExecutionDao.sessionsOf` (`drizzleTerminalExecutionDao.ts:22`) lista todas as sessões do trabalho e `readLastOpened` (`terminalLastOpened.ts:6`) pega a mais recente; critérios e trocas de rota são por `session_id` e ficam na antiga. `task_execution_review_rounds` aponta para `review_id` (sem sessão). Nenhum dono novo além do inventário; `operations.initiated_session_id` e `boundaries.session_id` são sessões web. Seção 14 e S-1 da `spec.md` atualizadas.
- 04.2: `application/database/dao/sessionSuccessionDao.ts` (`succeed({ oldSessionId, oldStatus, reason, at, successor: { id, requestKey, agentAccountId } })`) e `DrizzleSessionSuccessionDao` (uma transação com `for update` na antiga; "already_succeeded" se a antiga já é final ou já tem sucessora; a sucessora nasce `opening` com `prepared_at` preenchido — o status `queued` da tarefa é o `opening` do código). O prompt da sucessora é gravado em disco ANTES da transação (o worker lê `prompt.md` ao reivindicar), por isso o DAO recebe o id da sucessora pronto. A antiga ganha `endedAt/endReason` ou `launchFailedAt/launchError` com o `reason` recebido e não dispara notificação. `TerminalSessionRecord` ganhou `continuesSessionId?`. `test/session-succession-dao.test.ts` → 3 passaram.
- 04.3: `infra/database/dao/terminal/successionOwnerRelinks.ts` (lista de 11 colunas religadas: plano, ciclos e rodadas, lote e rótulo de correção, publicação, instruções de teste manual, revisão da execução). `test/session-succession-owners.test.ts` (+ `session-succession-owners-support.ts`, `session-succession-support.ts`) → 7 passaram.
- 04.4: `accountSwitchService.ts` (`onLimit({ session, oldStatus, reason, pendingMessage? })` — `reason` é o texto que a task_05 monta; saídas `{ switched: true, successorId, fromLabel, toLabel }` ou `{ switched: false, reason: disabled|requested_stop|no_candidate|already_switched }`; relê a sessão no banco para os pedidos de parar), cadeia em `application/database/dao/sessionChainDao.ts` + `DrizzleSessionChainDao` (no lugar de `accountSwitchChain.ts`), composição `infra/accountSwitchComposition.ts` (ainda não ligada ao worker; a task_05 liga). Para a abertura (`launch_failed`) o prompt da sucessora é o original sem conversa. `test/account-switch-service.test.ts` (+ `account-switch-support.ts`) → 5 passaram; typecheck sem erros.

