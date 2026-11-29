---
status: completed
title: Início do ciclo com Padrão e escolhas por tipo
type: backend
complexity: medium
---

# Task 03: Início do ciclo com Padrão e escolhas por tipo

## Visão geral
Troca a entrada `executor` por `fixes` em `tasks.review.start`, valida o Padrão e cada tipo no catálogo, grava as escolhas próprias e devolve `fixes` e os padrões no `tasks.review.get`. Depois dela, a web pode ser ligada (task 06) e o motor pode ler as escolhas (task 04).

<critical>
- LEIA a spec e as regras do projeto (AGENTS.md/CLAUDE.md, `.claude/rules/code-standards.md`) e as skills `trpc-nextjs` e `layered-backend` antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-004: gravar Padrão (`executor_*`) e as escolhas próprias (`chosen = true`) na mesma transação do ciclo (§16.1).
- REQ-005: agente indisponível ou modelo/esforço fora do catálogo no Padrão ou num tipo → mesma mensagem da Execução acrescida do tipo, `fieldErrors.type`, nenhum ciclo.
- REQ-006 / DEC-06: tipo fora da RN-01, tipo repetido ou campo `executor` → `BAD_REQUEST` (Zod `.strict()` + refine).
- REQ-003 (fonte de dados): `tasks.review.get` devolve `defaults: { reviewer; fixes }` pela RN-03.
- REQ-020 (fonte de dados): `ReviewCycleView.fixes` no lugar de `executor`.
- §9: conta do trabalho por agente e `requestKey` contra ciclos repetidos continuam valendo.

## Interfaces
- **Consome:** `saveChosenLabels`, `listLabels` (task 01); `FIX_TYPES`, `fixDefaults` (task 02); `requireReviewChoices` em `reviewStartChecks.ts`.
- **Produz:**
  - `packages/api/src/schemas/review.ts`: `fixChoicesSchema`, `reviewStartInputSchema` com `fixes` (spec §15)
  - Tipos de saída `FixChoices`, `ReviewGetView.defaults.fixes`, `ReviewCycleView.fixes` (o campo `executor` sai)
  - `apps/web/src/features/issues/assigned-work/reviewContract.ts` atualizado só nos tipos inferidos, se ele os redeclara

## Mini-tarefas

- [x] **03.1 — Contrato de entrada `fixes`**
  - **Arquivos:** `packages/api/src/schemas/review.ts` (alterar), `packages/api/src/schemas/review.test.ts` (criar)
  - **Testes:** V-04c, V-04d, V-04e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/schemas/review.test.ts` passa
- [x] **03.2 — Validação e gravação no `start`**
  - **Arquivos:** `reviewCycleService.ts`, `reviewStartChecks.ts` (alterar), `reviewCycleDao.ts` + `drizzleReviewCycleDao.ts` (alterar para gravar os labels na transação), `packages/api/test/review-cycle-start.test.ts` (alterar), suporte em `test/review-cycle-support.ts` e `test/review-direct-support.ts` (trocar `executor` por `fixes`)
  - **Testes:** V-04a, V-04b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-cycle-start.test.ts test/review-direct-start.test.ts` passa
  - **Nota:** só troque `executor` por `fixes` nos suportes; não mude oráculos das suítes existentes (V-09c roda na task 04).
- [x] **03.3 — `fixes` e padrões na leitura**
  - **Arquivos:** `reviewCycleView.ts`, `reviewDefaults.ts` (alterar), `drizzleReviewCycleView.ts` (alterar), `packages/api/test/review-cycle-finished-read.test.ts` (alterar) ou `test/review-fix-defaults.test.ts` (criar)
  - **Testes:** V-04f
  - **Pronto quando:** o teste acima passa com `vitest.integration.config.ts`; `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` sem erros

## Detalhes de implementação
`requireReviewChoices` já aceita uma lista; passe o Padrão e cada tipo e anexe o tipo ao erro. A web ainda envia `executor` até a task 06: o typecheck da web pode exigir trocar o envio para `fixes: { default: <executor atual>, byType: [] }` em `useReviewStartFlow.ts`; faça só essa troca mínima e registre.

### Arquivos relevantes
- `packages/api/src/application/services/review/reviewCycleService.ts`, `reviewStartChecks.ts`, `reviewDefaults.ts`, `reviewCycleView.ts`
- `packages/api/src/routers/` (router `tasks.review`)

### Arquivos afetados
- Listados nas mini-tarefas.

### Decisões relacionadas
- DEC-01, DEC-06.

## Premissas
Nenhuma.

## Testes atribuídos
- [ ] V-04a: start com Padrão Claude Code · Opus · Máximo, `backend` Claude Code · Opus · Máximo e `refactor` Claude Code · Sonnet · Baixo → ciclo com `executor_*` = Padrão e exatamente 2 labels `chosen = true` · serviço + Postgres
- [ ] V-04b: Codex indisponível e `test` = Codex → erro com a mensagem da Execução citando "test", `fieldErrors.type = "test"`, nenhuma linha em `task_review_cycles` · serviço + Postgres + catálogo
- [ ] V-04c: `byType` com `backend` duas vezes → `BAD_REQUEST`
- [ ] V-04d: `byType` com `database` → `BAD_REQUEST`
- [ ] V-04e: entrada com `executor` (formato antigo) → `BAD_REQUEST`
- [ ] V-04f: `get` de um trabalho cujo último ciclo tem Padrão Codex · gpt-5 · Alto e `refactor` próprio → `defaults.fixes` = Padrão Codex + só `refactor`; o ciclo devolve `fixes` com os mesmos valores · DAO + Postgres

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `executor` não existe mais na entrada nem na saída do ciclo.
- Typecheck e lint de `packages/api` e `apps/web` sem erros.

## Registro de execução
- 03.3: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-fix-defaults.test.ts test/review-cycle-start.test.ts test/review-cycle-finished-read.test.ts test/review-cycle-dao.test.ts test/review-cycle-request.test.ts` (20 testes), `pnpm --dir packages/api typecheck`, `pnpm --dir apps/web typecheck` e `pnpm lint` passaram.
- Registro de escopo: como remover `executor` da resposta do ciclo alterou tipos consumidos, adaptei os consumidores mínimos em `ReviewStartForm`, `ReviewCycleStatus`, `reviewModel` e fixtures/testes da web; o formulário completo por tipo segue para task 06.
- 03.2: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-cycle-start.test.ts test/review-direct-start.test.ts test/review-cycle-start-fixes.test.ts` (15 testes), `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` passaram.
- Registro de escopo: atualizei `review-cycle-request.test.ts`, `review-cycle-finished-read.test.ts`, `review-cycle-dao.test.ts` e `work-closed.test.ts` para trocar inputs antigos `executor` por `fixes`; a web passou a enviar `fixes: { default: executor atual, byType: [] }` em `useReviewStartFlow.ts`, conforme nota da task. `review-cycle-start-fixes.test.ts` foi separado porque `review-cycle-start.test.ts` já tinha 99 linhas.
- 2026-11-29 · Review-002, lote 1 (B-1): V-04a agora ordena a consulta com `COLLATE "C"`, mantendo os mesmos valores esperados. Arquivo: `packages/api/test/review-cycle-start-fixes.test.ts`. Testes com `LANG=pt_BR.UTF-8` para V-04a, V-05b e recuperação `openMissing` → 3 passed; suíte `pnpm --dir packages/api test:integration` → 282 arquivos passaram, 2 skipped; 1181 testes passaram, 5 skipped.
- 2026-11-29 · Review-002, lote 3 (M-4): registrado o lote 1 da review-002, arquivos e resultados; nenhum código alterado nesta tarefa nesta rodada. O verificador `tasks_status.py` foi executado após atualizar os registros.
- 03.1: `pnpm --dir packages/api exec vitest run src/schemas/review.test.ts` passou (4 testes).
