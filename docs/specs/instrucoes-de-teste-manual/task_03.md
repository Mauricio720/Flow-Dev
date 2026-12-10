---
status: completed
title: Geração por sessão e conclusão no worker
type: backend
complexity: high
---

# Task 03: Geração por sessão e conclusão no worker

## Visão geral
Entrega o `ManualTestGuideService` (pedir geração com fila de no máximo um, lançar a sessão `manual_test` com o prompt e a escolha certa) e o `ManualTestGuideStep`, que conclui a geração ao fim do turno no molde do `PublicationStep`. Depois desta tarefa, um pedido vira instruções guardadas no banco.

<critical>
- LEIA a spec ([spec.md](spec.md)) e as regras do projeto (AGENTS.md, `.claude/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-003: a geração usa agente, modelo e esforço da sessão de origem; as seguintes reusam a escolha da primeira (`findFirst`).
- REQ-005: com geração em curso, o pedido entra como `queued` (no máximo um); senão, `generating` e lança.
- REQ-006: prompt com Issue, rota, spec ou critérios aprovados quando existirem, pasta das tarefas quando existir, branch base, caminho `.flow-spec/teste-manual/<id>.md` e a skill `manual-test-guide`; NFR-02: sem conteúdo de `.env`.
- REQ-007: turno concluído com relatório válido → `ready` com conteúdo e preparo, arquivo apagado, `requestEnd`.
- REQ-008 / B-07: sem relatório, inválido, interrompida ou falha ao iniciar → `failed` com motivo, sessão encerrada.
- F3 (§16): ignora `asking`/pendência; aceita waiting com turno concluído, ended, interrupted, launch_failed; promove a `queued` e lança a sessão dela.
- §19: logs `manual_test.requested`, `manual_test.started`, `manual_test.finished` via `sessionLog`, sem comandos.
- B-09 / §9: a sessão `manual_test` conta como sessão ativa na pasta (sem mudança na Publicação).

## Interfaces
- **Consome:** `ManualTestGuideDao`, `ManualTestGuideTrigger` (task_01); `parseManualTestReport`, `ManualTestReportFiles`, `MANUAL_TEST_REPORT_DIR` (task_02); lançamento de sessão e resolução de pasta de `publicationLaunch.ts`.
- **Produz:**
  - `ManualTestGuideService.request(input: { taskId; projectId; hostId; trigger: ManualTestGuideTrigger; sourceSessionId?: string; sourceCycleId?: string }): Promise<{ guideId: string; queued: boolean } | null>` (`null` quando a fila já está cheia) em `packages/api/src/application/services/manual-test/manualTestGuideService.ts`.
  - `ManualTestGuideService.launchNext(taskId)` usado pelo step para promover a fila.
  - `ManualTestGuideStep` em `manualTestGuideStep.ts` e sua composição em `packages/api/src/infra/manualTestGuideStepComposition.ts`, registrada em `packages/api/src/infra/sessionWorkerComposition.ts`.

## Mini-tarefas

- [x] **03.1 — Prompt da geração**
  - **Arquivos:** `packages/api/src/application/services/manual-test/manualTestPrompt.ts` (criar), `manualTestPrompt.test.ts` (criar)
  - **Testes:** V-05a
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/manual-test/manualTestPrompt.test.ts` passa
- [x] **03.2 — Serviço: pedir, enfileirar e lançar**
  - **Arquivos:** `manualTestGuideService.ts` (criar), `manualTestGuideLaunch.ts` (criar), `manualTestLog.ts` (criar), todos em `packages/api/src/application/services/manual-test/`; `packages/api/test/manual-test-guide-service.test.ts` (criar)
  - **Testes:** V-05b, V-05c, SV-01
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/manual-test-guide-service.test.ts` passa
- [x] **03.3 — Step de conclusão: pronta e falha**
  - **Arquivos:** `packages/api/src/application/services/manual-test/manualTestGuideStep.ts` (criar), `manualTestSessionOutcome.ts` (criar), `packages/api/test/manual-test-guide-step.test.ts` (criar)
  - **Testes:** V-06a, V-06b, V-06c, V-06e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/manual-test-guide-step.test.ts` passa
- [x] **03.4 — Promoção da fila e registro no worker**
  - **Arquivos:** `manualTestGuideStep.ts`, `packages/api/src/infra/manualTestGuideStepComposition.ts` (criar), `packages/api/src/infra/sessionWorkerComposition.ts`, `packages/api/test/manual-test-guide-step.test.ts`
  - **Testes:** V-06d
  - **Pronto quando:** o teste acima passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Espelhe `publicationLaunch.ts` (lançamento, falha de lançamento vira `failed`), `publicationStep.ts`/`publicationSessionOutcome.ts` (guardas do fim do turno) e `publicationStepComposition.ts`. Use o runtime roteirizado (`scriptedSessionRuntime.ts`) nos testes, como em `publication-step.test.ts`.

### Arquivos relevantes
- `packages/api/src/application/services/publication/{publicationLaunch,publicationStep,publicationSessionOutcome,publicationPrompt}.ts`.
- `packages/api/test/publication-step.test.ts`, `publication-step-sessions.test.ts`, `publication-support.ts`.

### Arquivos afetados
- `packages/api/src/infra/sessionWorkerComposition.ts`: registra `ManualTestGuideStep`.

### Decisões relacionadas
- DEC-01, DEC-02 (spec §17).

## Premissas
Nenhuma.

## Testes atribuídos
- [ ] V-05a: prompt de um trabalho PRD com spec e pasta de tarefas → contém o número da Issue, a branch base, o caminho da pasta de tarefas, `.flow-spec/teste-manual/<id>.md` e `manual-test-guide`; não contém conteúdo de `.env` presente na pasta · função pura
- [ ] V-05b: `request` com sessão de origem `claude`/`opus`/`high` → geração `generating` com essa escolha, sessão `manual_test` lançada e `sessionId` gravado · serviço + Postgres + runtime roteirizado
- [ ] V-05c: segunda geração (origem com outro agente/modelo) → reusa agente, modelo e esforço da primeira · serviço + Postgres
- [ ] SV-01: `request` com `generating` ativa → `queued: true`, nenhuma sessão lançada; terceiro pedido → `null` e continua uma `queued`; lançamento que falha → `failed` com motivo · serviço + Postgres
- [ ] V-06a: turno concluído com relatório válido → `ready` com conteúdo e preparo, arquivo apagado, `requestEnd` chamado · step + Postgres + pasta temporária + runtime roteirizado
- [ ] V-06b: turno concluído sem arquivo → `failed` com "A sessão terminou sem as instruções."; arquivo de outro id na pasta não é lido · idem
- [ ] V-06c: sessão `interrupted` (pausa por limite de uso) → `failed` com o motivo da interrupção (B-07) · idem
- [ ] V-06e: sessão `asking` ou com pendência → nada muda · idem
- [ ] V-06d: com uma `queued` no trabalho, a `generating` conclui → a `queued` vira `generating` e ganha sessão lançada · idem

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- O worker de sessões registra o novo passo.
- Typecheck do pacote sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · id · o que foi feito · comandos e resultado · desvios. -->
- 2026-12-09 · 03.4 · Composição do step no worker; após concluir/falhar uma geração, promove e inicia a próxima da fila; teste V-06d com Postgres e typecheck. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/manual-test-guide-step.test.ts` passou (4 testes); `pnpm --dir packages/api typecheck` passou.
- 2026-12-09 · 03.3 · Step do worker com guardas, parser, persistência pronta/falha, remoção do relatório, pedido de encerramento e logs; cobertura V-06a/b/c/e com Postgres e filesystem temporário. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/manual-test-guide-step.test.ts` passou (3 testes).
- 2026-12-09 · 03.2 · Serviço de geração, fila única, escolha da primeira, lançamento e falha; logs estruturados sem comandos; teste Postgres com runtime roteirizado. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/manual-test-guide-service.test.ts` passou (4 testes). Arquivo fora da lista: `application/services/terminal/launchSessionInput.ts`, porque a união de propósitos do SessionLauncher precisava aceitar `manual_test` para o lançamento funcionar tipado.
- 2026-12-09 · 03.1 · Prompt inclui issue, pasta, rota, branch base, spec/critério/tarefas quando disponíveis, caminho do relatório e skill; teste de conteúdo e ausência de valor de env. `pnpm --dir packages/api exec vitest run src/application/services/manual-test/manualTestPrompt.test.ts` passou (1 teste).
