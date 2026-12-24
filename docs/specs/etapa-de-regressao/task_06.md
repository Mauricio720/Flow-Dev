---
status: completed
title: Publicação travada sem Regressão válida
type: backend
complexity: high
---

# Task 06: Publicação travada sem Regressão válida

## Visão geral
A publicação passa a exigir uma Regressão aprovada ou aceita para o código atual, em todas as rotas e também em "Publicar de novo". A mesma conferência vale ao mostrar a tela e no clique.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-019: DEVE bloquear a publicação enquanto a Regressão mais recente não estiver aprovada ou aceita, em todas as rotas.
- REQ-020 (bloqueio): se o código mudou depois da aprovação ou do aceite, DEVE bloquear.
- REQ-021: DEVE refazer a verificação no momento de publicar.
- B-06: sem ler o git, publicação bloqueada com "Não foi possível conferir se o código mudou".
- B-08: PR já aberto não muda; "Publicar de novo" exige a Regressão.
- Não muda (§9): a revisão continua exigida, e o motivo dela aparece antes.

## Interfaces
- **Consome:** `ReviewCycleDao.findLatestByKind(taskId, "regression")` e `codeTree` (task 03); `WorkCodeService.current` (task 02).
- **Produz:** `PublicationBlockReason` com `regression_pending`, `regression_stale` e `regression_unknown`; `EligibilityInput.regression: { state: ReviewCycleState; code: "current" | "changed" | "unknown" } | null`; fixture `seedApprovedRegression(sql, { work, operator, folder })` em `apps/web/e2e/fixtures/regressionCycleSeed.ts`.

## Mini-tarefas

- [x] **06.1 — Regra de bloqueio e textos**
  - **Arquivos:** `packages/api/src/application/services/publication/publicationRules.ts` e `publicationRules.test.ts`; `apps/web/src/features/issues/assigned-work/publicationCopy.ts` e `publicationModel.test.ts`
  - **Testes:** V-09a, V-09b, V-09c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/publication/publicationRules.test.ts` e `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/publicationModel.test.ts` passam
  - **Nota:** faça 06.1 e 06.2 na mesma sessão: o campo novo de `EligibilityInput` só compila com o carregador atualizado.
- [x] **06.2 — Carregador lê a Regressão e o código atual**
  - **Arquivos:** `publication/publicationStageLoader.ts`, `packages/api/src/infra/publicationStageComposition.ts`, `packages/api/test/publication-support.ts`; `packages/api/test/publication-regression.test.ts` (criar)
  - **Testes:** V-09d, V-09e, V-09f, V-09g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-regression.test.ts` passa; `pnpm typecheck` sem erros
- [x] **06.3 — Conferência no clique e "Publicar de novo"**
  - **Arquivos:** `packages/api/test/publication-regression-start.test.ts` (criar); `publication/publicationService.ts` só se o teste mostrar que falta algo
  - **Testes:** V-09h, V-09i
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-regression-start.test.ts` e os testes atuais `test/publication-*.test.ts` e `test/work-closed.test.ts`, com o mesmo comando, passam
- [x] **06.4 — Jornada atual de publicação com Regressão semeada**
  - **Arquivos:** `apps/web/e2e/fixtures/regressionCycleSeed.ts` (criar), `apps/web/e2e/publication.spec.ts`, `apps/web/e2e/direct-execution-review.spec.ts` (só se depender de publicação liberada)
  - **Testes:** nenhum caso novo; protege o e2e atual, como pede o §24
  - **Pronto quando:** `pnpm --dir apps/web e2e:prepare` e depois `pnpm --dir apps/web test:e2e e2e/publication.spec.ts e2e/direct-execution-review.spec.ts` passam sem spec pulado

## Detalhes de implementação
Caminhos com `publication/` são relativos a `packages/api/src/application/services/`. Skills: `layered-backend` e `e2e-environment`.

Ordem dos motivos: os atuais até a revisão, depois `regression_pending`, `regression_unknown` ou `regression_stale`, e por fim `session_busy`. Textos: `regression_pending` é "Publique depois da Regressão aprovada ou aceita" (US-05, cenário 1); `regression_unknown` é "Não foi possível conferir se o código mudou" (B-06); `regression_stale` diz que o código mudou depois da Regressão.

O carregador só chama o git quando a Regressão mais recente está aprovada ou aceita. `PublicationService.start` já passa por `stageLoader.load`; confirme que nenhum caminho usa um resultado guardado.

`stageFixture`, `startFixture` e `realPublicationFixture` precisam nascer com uma Regressão aprovada para o código atual, senão os testes atuais de publicação falham pelo motivo novo. Dê a `stageFixture` uma opção para sobrescrevê-la.

No e2e, o worktree semeado só tem um commit vazio, sem `.md` nem `docs/`; ali `git rev-parse HEAD^{tree}` é igual à impressão digital. Se a fixture ganhar arquivos excluídos por BR-03, isso deixa de valer.

### Arquivos relevantes
- `packages/api/test/{publication-stage,publication-stage-execution-review,publication-start,publication-router}.test.ts`: comportamento a preservar.
- `apps/web/e2e/fixtures/reviewCycleSeed.ts`: molde da semente.

### Arquivos afetados
- Regras e carregador da publicação, fixtures de teste e textos do web.

### Decisões relacionadas
- DEC-02 (§17) e "Publicação" no §16.

## Premissas
- Depois desta tarefa e antes da task 07, a tela bloqueia a publicação sem oferecer a aba Regressão. É aceitável porque a branch só sobe inteira (§20).

## Testes atribuídos
- [x] V-09a: sem Regressão, e com ela em andamento, esperando decisão, corrigindo, com falha ou parada → `regression_pending` · regra pura
- [x] V-09b: revisão pendente e Regressão ausente → motivo da revisão; Regressão ausente e sessão trabalhando → `regression_pending`; Regressão válida e sessão trabalhando → `session_busy` · regra pura
- [x] V-09c: os três motivos novos → os textos da spec na tela · função pública do web
- [x] V-09d: Regressão aprovada e código igual → liberada; arquivo de código muda → `regression_stale` · serviço, Postgres e git reais
- [x] V-09e: Regressão aprovada, depois só um `.md` muda ou o mesmo código vira commit → continua liberada · serviço, Postgres e git reais
- [x] V-09f: Regressão vencida e depois aceita com o código atual → liberada; aceita e o código muda de novo → `regression_stale` · serviço, Postgres e git reais
- [x] V-09g: rota direta com revisão da execução aprovada → também exige a Regressão; `code_tree` nula ou pasta sem git → `regression_unknown` · serviço, Postgres e git reais
- [x] V-09h: a tela mostra liberada, o código muda e a pessoa publica → `publication_unavailable` com `regression_stale`, sem tentativa gravada nem sessão aberta · serviço, Postgres e git reais
- [x] V-09i: PR já aberto e nenhuma Regressão → o PR continua exibido e "Publicar de novo" é recusado com `regression_pending` · serviço e Postgres

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e todos os testes atribuídos passando.
- Nenhum teste atual de publicação perde asserção; só a preparação dos dados muda.
- `pnpm --dir packages/api test`, `pnpm --dir packages/api test:integration` e `pnpm --dir apps/web test` verdes uma vez, ao final.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->
- 2026-12-23 · 06.1 · `publicationBlockReason` ganhou `regression_pending`, `regression_stale` e `regression_unknown`, entre os motivos de revisão e `session_busy`; textos no web e na mensagem do servidor (`taskErrorMessage.ts`, fora da lista: sem isso a recusa diria que falta revisão). `pnpm --dir packages/api exec vitest run src/application/services/publication/publicationRules.test.ts` → passou (36 testes); `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/publicationModel.test.ts` → passou (11 testes).
- 2026-12-23 · 06.2 · O carregador lê a última Regressão e só consulta o git quando ela está aprovada ou aceita (`regressionCodeSituation`). `realPublicationFixture` passa a criar o worktree antes de gravar a Regressão aprovada com a árvore atual; `stageFixture` aceita `regression` e `codeTree`; `qa-cycle-start` V-04j recebeu só o campo novo na preparação. Novo apoio `publication-regression-support.ts`. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-regression.test.ts` → passou (5 testes); `pnpm typecheck` → passou.
- 2026-12-23 · 06.3 · Nenhuma mudança em `publicationService`: `start` já passa por `stageLoader.load`, e o teste confirmou que não há resultado guardado. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-regression-start.test.ts test/publication-*.test.ts test/work-closed.test.ts test/review-cycle-start-execution-review.test.ts test/qa-cycle-start.test.ts` → passou (13 arquivos, 67 testes).
- 2026-12-23 · 06.4 · `seedApprovedRegression` grava a Regressão aprovada com a árvore do `HEAD` da pasta; `publication.spec.ts` usa a fixture. `direct-execution-review.spec.ts` não mudou: não clica em Publicar. `pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web test:e2e e2e/publication.spec.ts e2e/direct-execution-review.spec.ts` → 2 passaram, 0 pulados. Antes disso houve falhas de ambiente: a pasta do worktree foi para a lixeira durante uma execução (recriada a partir de uma cópia) e, sem o cache `.next-e2e`, a compilação fria estourou os 30 s do teste; com o cache quente passou sem mudar timeout nem workers. O log mostra `manual_test` sem roteiro no spec da execução direta, que não afeta o resultado.
- 2026-12-23 · Fechamento · `pnpm --dir packages/api test` → passou (225 arquivos, 1.395 testes); `pnpm --dir packages/api test:integration` → passou (422 arquivos, 1.727 testes; 2 arquivos e 5 testes pulados); `pnpm --dir apps/web test` → passou (236 arquivos, 1.319 testes).
