---
status: completed
title: Ações da dona e router da revisão da execução
type: backend
complexity: high
---

# Task 05: Ações da dona e router da revisão da execução

## Visão geral
Cria o `ExecutionReviewService` (aceitar pendências e orientar correção, idempotentes e autorizados) e o router tRPC `tasks.executionReview` (`get`, `accept`, `guide`), com a leitura `ExecutionReviewView` que a tela consome.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-013: aceitar → grava quem e quando, estado `accepted`, encerra as duas sessões.
- REQ-014: orientar com 1–2.000 caracteres → mensagem `user` à execução com `fixRequestPrompt({ guidance })` e estado `fixing`, na mesma transação.
- REQ-015 / B-07: fora de `blocked` → CONFLICT "Essa revisão já foi decidida."; mesma `requestKey` → resultado original.
- REQ-016 / NFR-03: só a dona da sessão de execução com permissão de operar; senão o erro de controle de sessão atual (FORBIDDEN), checado no serviço como nas decisões de critérios.
- B-08: texto vazio ou > 2.000 → validação de entrada atual (BAD_REQUEST).
- Contrato §15: `ExecutionReviewView` exato, `null` no fluxo antigo; `actions` vazio para leitora; `blockedReasons` por rodada; erro NOT_FOUND quando a sessão não tem revisão.
- §7.5: leitura para quem tem acesso ao trabalho.
- REQ-008 (parte de leitura): a view expõe `reportArtifactId`/`reportVersion` para "Ver relatório".
- §19: logs `execution_review.accepted` e `guided`.

## Interfaces
- **Consome:** `ExecutionReviewDao` (task 01), `canTransition`, `fixRequestPrompt` (task 02), checagem de controle de sessão de `criteriaService.ts`/`criteriaController.ts`, enfileirador e encerramento de sessões.
- **Produz:** `tasks.executionReview.get({ projectId, taskId }) → ExecutionReviewView`, `tasks.executionReview.accept({ projectId, taskId, sessionId, requestKey })`, `tasks.executionReview.guide({ projectId, taskId, sessionId, requestKey, guidance })`; tipo `ExecutionReviewView` exportado para a web.

## Mini-tarefas

- [x] **05.1 — Serviço de decisões (aceitar e orientar)**
  - **Arquivos:** `packages/api/src/application/services/execution-review/executionReviewService.ts` (criar), `packages/api/test/execution-review-decide.test.ts` (criar)
  - **Testes:** V-08a, V-08b, V-08c, V-08d, V-08e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/execution-review-decide.test.ts` passa
- [x] **05.2 — View, controller e router `tasks.executionReview`**
  - **Arquivos:** `packages/api/src/application/services/execution-review/executionReviewView.ts` (criar), `packages/api/src/controllers/executionReviewController.ts` (criar), `packages/api/src/infra/executionReviewComposition.ts` (criar), `packages/api/src/routers/executionReview.ts` (criar), `packages/api/src/routers/tasks.ts` (montar), `packages/api/test/execution-review-router.test.ts` (criar)
  - **Testes:** V-08f, V-08g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/execution-review-router.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** `tasks.ts` tem 8 KB; se passar de 100 linhas ao montar, só importe o sub-router.

## Detalhes de implementação
Skills: `trpc-nextjs` (router, Zod, TRPCError), `layered-backend` (controller → serviço → DAO). Espelhe `criteriaController.ts`, `criteriaComposition.ts`, `criteriaService.ts` e `criteria-decide.test.ts`.

### Arquivos relevantes
- `packages/api/src/application/services/terminal/criteriaService.ts`, `criteriaView.ts`: molde de decisão e view.
- `packages/api/test/criteria-decide.test.ts`: molde dos testes de permissão e idempotência.

### Arquivos afetados
- Os listados nas mini-tarefas.

### Decisões relacionadas
- DEC-01 (§17): decisões gravadas na própria revisão, sem ciclo de review.

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-08a: dona aceita revisão `blocked` → `accepted`, `decided_by_user_id`/`decided_at` gravados, encerramento das sessões de execução e de revisão pedido (US-03 cen. 4)
- [x] V-08b: dona orienta com "use o dublê de e-mail dos testes" → estado `fixing`, `guidance` gravado e mensagem `user` na execução contendo "Orientação da operadora" + o texto; falha forçada no enfileiramento desfaz o estado (mesma transação)
- [x] V-08c: aceitar duas vezes com a mesma `requestKey` → segundo devolve o resultado original, uma escrita só
- [x] V-08d: segunda decisão com outra chave → CONFLICT "Essa revisão já foi decidida."; decisão com revisão em `reviewing` → mesma recusa
- [x] V-08e: membro com leitura ou outro operador tenta aceitar → FORBIDDEN do controle de sessão, nada gravado
- [x] V-08f: `guide` com texto vazio ou 2.001 caracteres → BAD_REQUEST da validação de entrada; 2.000 aceito
- [x] V-08g: `get` no fluxo novo bloqueado → view com estado, revisor, rodadas (contagens, `reportArtifactId`, `reportVersion`, `blockedReasons` CA-04/motivo) e `actions` ["accept","guide"] para a dona, [] para a leitora; fluxo antigo → `null`; aceita → `decision` { kind: "accepted", by, at }

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- Typecheck e lint do pacote sem erros.

## Registro de execução
- 2026-12-16 — Tarefa 05 concluída. `ExecutionReviewService` (accept/guide) confere o controle de sessão (`requireOwn`), carrega a revisão da sessão e decide em uma transação do DAO com `ReviewEffects`; `ExecutionReviewReader` monta a `ExecutionReviewView` (motivos de bloqueio lidos da versão do relatório de cada rodada); `ExecutionReviewController`, `executionReviewComposition.ts`, `schemas/executionReview.ts` e `routers/executionReview.ts` montado como `tasks.executionReview`.
- Desvios: (1) dois motivos novos no catálogo de erros de sessão: `execution_review_decided` (CONFLICT, "Essa revisão já foi decidida.") e `execution_review_not_found` (NOT_FOUND). (2) `ExecutionReviewDao.reportContent(artifactId, version)` adicionado para ler os motivos. (3) `applyReviewEffects` agora lança se uma mensagem não for inserida (chave repetida), o que faz a decisão desfazer o estado (V-08b). (4) `guide` recusa com `session_not_active` quando a revisão está `blocked` e a sessão de execução não está viva (a orientação se perderia); fora de `blocked` segue para o DAO, que devolve CONFLICT/resultado original. (5) A autorização fica no serviço (e não no controller) para os testes de serviço cobrirem V-08e. (6) `decision` da view é `null` enquanto o estado for `blocked`, para não mostrar a decisão anterior de uma orientação já superada.
- Comandos: `test/execution-review-decide.test.ts` (6) e `test/execution-review-router.test.ts` (4) passam; `pnpm --dir packages/api typecheck` limpo. `src/infra/database/schema.ts` já passava de 100 linhas antes (140) e ganhou 1 linha de export.
- Ajustes fora dos arquivos listados (necessários para as suítes completas): `test/terminal-tracking-migration.test.ts` e `test/acceptance-criteria-migration.test.ts` passam a reverter `0070_execution_reviews_rollback` antes de reverter 0047/0060 (as tabelas da 0070 dependem delas) e reaplicar `0070` depois; `apps/web/src/features/issues/assigned-work/sessionDialogCopy.ts` ganhou o rótulo "Revisão da execução" para o novo `purpose` não quebrar o typecheck do web (a tela completa é da tarefa 07).
- Suítes completas (uma vez, ao final): `pnpm --dir packages/api test` 218 arquivos / 1341 testes passaram; `pnpm --dir packages/api test:integration` 394 arquivos passaram (2 pulados), 1599 testes (5 pulados); `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` sem erros. Sem lint configurado em `packages/api`; `pnpm build` e Playwright não se aplicam (sem rota/fluxo visível alterado).
