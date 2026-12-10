---
status: completed
title: Gatilhos da geração no worker
type: backend
complexity: high
---

# Task 04: Gatilhos da geração no worker

## Visão geral
Entrega o `ManualTestTriggerStep`, a única peça que decide quando pedir uma geração: todas as tarefas concluídas (PRD), fim da execução direta, execução refeita e ciclos de Revisão/QA com correção (DEC-03). Ele chama `ManualTestGuideService.request` e conta com os índices para não duplicar.

<critical>
- LEIA a spec ([spec.md](spec.md)) e as regras do projeto (AGENTS.md, `.claude/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-001 / B-01 / B-02: trabalho PRD sem instruções; sessão `plan_item` assentada (waiting com turno concluído, ended ou interrupted) e conjunto de tarefas legível com todas `completed` → `request({ trigger: "tasks_completed", sourceSessionId })`; ilegível ou vazio → nada; vale para sessões avulsas.
- REQ-002: execução direta sem instruções; sessão `route` encerrada pelo fim da execução direta → `direct_finished`.
- REQ-009: com instruções, a condição de REQ-001/REQ-002 volta a valer por sessão assentada depois do `created_at` da geração mais recente → nova geração.
- REQ-004 / B-10 / B-11: ciclo `kind` review ou qa em `approved`, `caveats`, `accepted`, `failed` ou `stopped` com sessão `review_execute`/`qa_execute` do ciclo terminada depois do `created_at` da geração mais recente → `review_fixed`/`qa_fixed`; sem geração prévia → nada.
- REQ-005: fila de no máximo um (via serviço da task_03).
- US-01 cen. 4: 3 de 5 tarefas com a última sessão em falha → nenhuma geração.
- Não muda (§9): Revisão, QA, Publicação e plano mantêm gatilhos e estados.

## Interfaces
- **Consome:** `ManualTestGuideService.request` (task_03); `ManualTestGuideDao.findLatest` (task_01); leitor atual do conjunto de tarefas (o mesmo de `planRunCompleter.ts`); estado de fim da execução direta de `directExecutionFinishStep.ts`; ciclos de `reviewCycleFinisher.ts`.
- **Produz:** `ManualTestTriggerStep` em `packages/api/src/application/services/manual-test/manualTestTriggerStep.ts` (regras em `manualTestTriggerRules.ts`), consultas de candidatos num DAO de leitura `ManualTestTriggerDao` (`application/database/dao/` + `infra/database/dao/`), registrado em `sessionWorkerComposition.ts`.

## Mini-tarefas

- [x] **04.1 — Gatilho de tarefas concluídas (PRD)**
  - **Arquivos:** `manualTestTriggerStep.ts` (criar), `manualTestTriggerRules.ts` (criar), `packages/api/src/application/database/dao/manualTestTriggerDao.ts` (criar), `packages/api/src/infra/database/dao/drizzleManualTestTriggerDao.ts` (criar), `packages/api/test/manual-test-trigger-step.test.ts` (criar)
  - **Testes:** V-02a, V-02b, V-02c, V-02d, V-02g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/manual-test-trigger-step.test.ts` passa
- [x] **04.2 — Refazer a execução (REQ-009) e execução direta**
  - **Arquivos:** os mesmos de 04.1
  - **Testes:** V-02e, V-02f, V-03a, V-03b
  - **Pronto quando:** o mesmo teste passa
- [x] **04.3 — Gatilho por correção na Revisão e no QA**
  - **Arquivos:** os mesmos de 04.1, `packages/api/test/manual-test-trigger-cycles.test.ts` (criar)
  - **Testes:** V-04a, V-04b, V-04c, V-04d, V-04e, V-04f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/manual-test-trigger-cycles.test.ts` passa
- [x] **04.4 — Registro no worker**
  - **Arquivos:** `packages/api/src/infra/manualTestTriggerStepComposition.ts` (criar), `packages/api/src/infra/sessionWorkerComposition.ts`
  - **Testes:** —
  - **Pronto quando:** `pnpm --dir packages/api typecheck` sem erros; testes de 04.1–04.3 continuam passando
  - **Nota:** sem caso próprio; os testes acima já usam o step real. Verificar com o `grep` em `sessionWorkerComposition.ts` no Registro.

## Detalhes de implementação
"Assentada desde o último tick": como em DEC-03, compare com `created_at` da geração mais recente (ou ausência dela) para ser idempotente sem estado em memória; os índices únicos garantem que dois ticks não dupliquem. Use o leitor real do conjunto sobre pasta temporária nos testes.

### Arquivos relevantes
- `packages/api/src/application/services/plan-run/planRunCompleter.ts`: leitura do conjunto de tarefas.
- `packages/api/src/application/services/terminal/directExecutionFinishStep.ts`: fim da execução direta.
- `packages/api/src/application/services/review/reviewCycleFinisher.ts`: estados finais de ciclo.

### Arquivos afetados
- `packages/api/src/infra/sessionWorkerComposition.ts`.

### Decisões relacionadas
- DEC-03 (spec §17).

## Premissas
Nenhuma.

## Testes atribuídos
- [ ] V-02a: trabalho PRD com 5/5 tarefas concluídas e sessão `plan_item` assentada → 1 geração `tasks_completed` com agente/modelo/esforço da sessão · step + Postgres + pasta temporária
- [ ] V-02b: 3/5 concluídas com a última sessão do plano em falha → nenhuma geração (US-01 cen. 4) · idem
- [ ] V-02c: conjunto ilegível ou vazio → nenhuma geração (B-02) · idem
- [ ] V-02d: dois ticks seguidos com 5/5 → 1 linha só · idem
- [ ] V-02g: 5/5 concluídas por sessões avulsas, sem execução do plano → 1 geração (B-01) · idem
- [ ] V-02e: com instruções prontas, nova sessão `plan_item` assentada depois com 5/5 → nova geração reusando a escolha da primeira · idem
- [ ] V-02f: sessão assentada antes da última geração → nada · idem
- [ ] V-03a: sessão `route` encerrada pelo fim da execução direta → geração `direct_finished` · step + Postgres
- [ ] V-03b: execução direta refeita e encerrada depois da geração pronta → nova geração · step + Postgres
- [ ] V-04a: ciclo de Revisão com uma sessão `review_execute` terminada depois da geração e ciclo `approved` → nova geração `review_fixed` · step + Postgres
- [ ] V-04b: ciclo de QA `approved` sem sessão de correção → nada · idem
- [ ] V-04c: geração em curso + dois ciclos com correção terminando → exatamente 1 `queued` · idem (índices reais)
- [ ] V-04d: correção terminada antes do `created_at` da última geração → nada · idem
- [ ] V-04e: ciclo com correção sem nenhuma geração prévia → nada (B-11) · idem
- [ ] V-04f: ciclo `caveats` → corrige → `caveats` de novo pede uma geração; parar de novo sem nova correção não pede (B-10) · idem

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `ManualTestTriggerStep` registrado no worker.
- Typecheck do pacote sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · id · o que foi feito · comandos e resultado · desvios. -->
- 2026-12-09 · 04.1 · Criados os candidatos de sessão, leitor real do conjunto e gatilho idempotente PRD; testes para conjunto completo/incompleto/ausente e sessões avulsas. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/manual-test-trigger-step.test.ts` → passou (2 testes). Sem desvios.
- 2026-12-09 · 04.2 · Coberta a regeneração por sessão posterior, o descarte de sessão anterior à última geração, o fim de execução direta e conjunto vazio; timestamps SQL são normalizados como `Date`. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/manual-test-trigger-step.test.ts` → passou (3 testes). Sem desvios.
- 2026-12-09 · 04.3 · Testados ciclo review/QA com correção, ciclo sem execução, ausência/recência de geração, fila única e caveats repetido sem nova correção. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/manual-test-trigger-cycles.test.ts` → passou (3 testes). Sem desvios.
- 2026-12-09 · 04.4 · Step registrado no worker após a conclusão de guias. Compartilhada a composição do serviço com `manualTestGuideStepComposition.ts` para manter um único carregador de contexto. `pnpm --dir packages/api typecheck` → passou; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/manual-test-trigger-step.test.ts test/manual-test-trigger-cycles.test.ts` → passou (6 testes); `rg` confirmou a composição no `sessionWorkerComposition.ts`. Desvio: alteração no arquivo compartilhado para evitar duplicação da composição do serviço.
- 2026-12-09 · Revalidação 04 · Restringidos gatilhos diretos a sessões `ended` e correções a sessões terminadas/interrompidas. Os dois arquivos de integração passaram (6 testes) e `pnpm --dir packages/api typecheck` passou.
