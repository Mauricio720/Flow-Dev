---
status: completed
title: Laço da revisão no worker de sessões
type: backend
complexity: critical
---

# Task 04: Laço da revisão no worker de sessões

## Visão geral
Cria o `ExecutionReviewStep`, que a cada tick do worker inicia rodadas, lê os blocos de revisão, captura o `revisao.md`, registra o veredito e avança o estado (correção, encerramento ou bloqueio), nos modos "mesmo modelo" e "outro modelo". Faz o `DirectExecutionFinishStep` ignorar sessões do fluxo novo e grava os avisos EV-23/EV-24, suprimindo o EV-09 no fluxo novo.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-005: sessão elegível (`listEligibleForRound`) → inicia rodada (estado `reviewing`, rodada + 1) e enfileira o pedido, na mesma transação.
- REQ-006 / NFR-02: modo `same` → pedido à própria sessão de execução, sem sessão nova.
- REQ-007 / B-04: modo `other` → sessão purpose `execution_review` com agente, modelo e esforço gravados, aberta na rodada 1 com o pedido como prompt inicial, reaproveitada enquanto aberta, reaberta se encerrada. Conta pela regra de conta por trabalho (P-03).
- REQ-008: bloco válido → captura a versão do relatório, grava a rodada (contagens, veredito, critérios, artefato, versão) e o cartão aparece na conversa da execução (leitura pela task 05).
- REQ-009 / B-05: bloco inválido, arquivo inexistente, versão repetida ou veredito ilegível → manda `refusalPrompt` ao revisor, sem registrar rodada; pergunta em vez de bloco mantém `reviewing`.
- REQ-010: aprovada → estado `approved` e encerramento da sessão de execução e da de revisão.
- REQ-011: pendente → estado `fixing` e `fixRequestPrompt` à sessão de execução, sem limite de rodadas.
- REQ-012: bloqueada → estado `blocked` (o cartão e as ações são da task 05/07).
- REQ-023 / REQ-024 / REQ-025: EV-23 (grupo concluídos) ao aprovar; EV-24 (grupo aguardando você) ao bloquear, uma vez por rodada (ocorrência `<review_id>:<round>`); EV-09 não sai para sessões do fluxo novo.
- REQ-026 / DEC-02: `DrizzleDirectExecutionFinishDao` ignora sessões com registro; sessões antigas encerram como hoje.
- NFR-01: cada pedido/encerramento sai no tick seguinte ao evento.
- B-01: falha, limite de uso ou interrupção do revisor seguem as regras atuais (EV-13, EV-20, EV-21); a revisão fica em `reviewing`.
- B-02: execução encerrada pela operadora → sem novas rodadas, estado mantido.
- §19: logs `execution_review.round_started`, `round_recorded`, `report_refused`, `blocked`, `approved` no `SessionLog`, com `taskId`, `sessionId`, `reviewId`, `round`.

## Interfaces
- **Consome:** `ExecutionReviewDao` (task 01); `executionReviewRules`, `parseExecutionReviewBlock`, `validateReportPath`, `readExecutionReviewReport`, `reviewRequestPrompt`, `fixRequestPrompt`, `refusalPrompt` (task 02); `SessionRecorder.text`, a captura de artefato usada pelo bloco de critérios, o enfileirador de mensagens e o pedido de encerramento usados por `directExecutionFinishStep.ts`, o lançador de sessões automáticas (`review-session-launcher` como molde), `notificationCatalog.ts`/`captureNotificationPoints.ts`.
- **Produz:** `ExecutionReviewStep` registrado em `sessionWorkerComposition.ts`; códigos `EV-23` e `EV-24` no catálogo.

## Mini-tarefas

- [x] **04.1 — Encerramento antigo ignora o fluxo novo**
  - **Arquivos:** `packages/api/src/infra/database/dao/terminal/drizzleDirectExecutionFinishDao.ts`, `packages/api/test/direct-execution-finish.test.ts`
  - **Testes:** V-10a
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/direct-execution-finish.test.ts` passa
- [x] **04.2 — Início de rodada no modo "mesmo modelo" e registro no worker**
  - **Arquivos:** `packages/api/src/application/services/execution-review/executionReviewStep.ts` (criar), `executionReviewRoundStart.ts` (criar), `packages/api/src/infra/sessionWorkerComposition.ts`, `packages/api/test/execution-review-step-support.ts` (criar), `packages/api/test/execution-review-step.test.ts` (criar)
  - **Testes:** V-06a, V-06d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/execution-review-step.test.ts` passa
- [x] **04.3 — Leitura do bloco, captura do relatório e registro da rodada**
  - **Arquivos:** `executionReviewRoundRecord.ts` (criar), `executionReviewCapture.ts` (criar), `packages/api/test/execution-review-step-report.test.ts` (criar)
  - **Testes:** V-02c, V-02d, V-06e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/execution-review-step-report.test.ts` passa
- [x] **04.4 — Efeitos do veredito: correção, encerramento e bloqueio**
  - **Arquivos:** `executionReviewOutcome.ts` (criar), `packages/api/test/execution-review-step-loop.test.ts` (criar)
  - **Testes:** V-06b, V-06c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/execution-review-step-loop.test.ts test/execution-review-step.test.ts` passa
- [x] **04.5 — Modo "outro modelo": sessão própria de revisão**
  - **Arquivos:** `executionReviewerSession.ts` (criar), `packages/api/test/execution-review-step-other.test.ts` (criar)
  - **Testes:** V-07a, V-07b, V-07c, V-07d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/execution-review-step-other.test.ts` passa
- [x] **04.6 — Avisos EV-23, EV-24 e EV-09 fora do fluxo novo**
  - **Arquivos:** `packages/api/src/application/services/notifications/notificationCatalog.ts`, `notificationCatalog.test.ts`, `captureNotificationPoints.ts`, `packages/api/test/notification-points-execution-review.test.ts` (criar)
  - **Testes:** V-11a, V-11b, V-11c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-points-execution-review.test.ts test/notification-points-turn-end.test.ts` e `pnpm --dir packages/api exec vitest run src/application/services/notifications/notificationCatalog.test.ts` passam; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Skill: `layered-backend`. Espelhe `directExecutionFinishStep.ts` (estrutura do passo no tick), o caminho do bloco de critérios (`criteriaService.ts`, `criteria-recorder.test.ts`) para captura do artefato e o `review-session-launcher` para abrir sessão automática com agente/modelo/esforço e conta por trabalho. Nos testes, use o runtime roteirizado (`FLOW_DEV_SESSION_FAKE_SCRIPT`) ou o dublê de runtime que os testes de step já usam; relógio controlado para "um tick".

### Arquivos relevantes
- `packages/api/src/application/services/terminal/directExecutionFinishStep.ts`, `sessionWorkerLoop.ts`, `packages/api/src/infra/sessionWorkerComposition.ts`.
- `packages/api/test/direct-execution-finish.test.ts`, `packages/api/test/review-session-launcher.test.ts`, `packages/api/test/notification-points-turn-end.test.ts`.

### Arquivos afetados
- Novos em `packages/api/src/application/services/execution-review/`; `drizzleDirectExecutionFinishDao.ts`; catálogo e pontos de aviso; composição do worker.

### Decisões relacionadas
- DEC-02 (§17): passo próprio no worker.
- DEC-03 (§17): relatório em arquivo + bloco; veredito recalculado.

## Premissas
- P-02: turno terminado após critérios aprovados = implementação concluída.

## Testes atribuídos
- [x] V-10a: sessão direta sem registro, critérios aprovados, turno terminado → encerrada como hoje; sessão com registro na mesma condição → não encerrada pelo passo antigo
- [x] V-06a: modo same, revisão `implementing` elegível → após um tick: `reviewing`, rodada 1, pedido de revisão enfileirado à sessão de execução, nenhuma sessão nova criada (NFR-02)
- [x] V-06d: execução encerrada pela operadora com revisão `fixing` → ticks seguintes não iniciam rodada; estado continua `fixing` (B-02)
- [x] V-02c: bloco aponta `revisao.md` inexistente no worktree → `refusalPrompt("missing_file")` ao revisor, nenhuma rodada gravada
- [x] V-02d: bloco com o mesmo `revisao.md` sem mudança desde a rodada anterior → `repeated_version`, nenhuma rodada gravada
- [x] V-06e: revisor (same) termina com pergunta e sem bloco → pergunta pendente como hoje, estado `reviewing`, sem rodada (B-05)
- [x] V-06b: relatório rodada 1 com CA-03 pendente → no tick seguinte: rodada gravada (3/1/0, `pending`), estado `fixing`, `fixRequestPrompt` enfileirado à execução; fim do turno de correção → rodada 2 `reviewing` (US-03 cen. 1)
- [x] V-06c: relatório rodada 2 com 4 de 4 cumpridos → `approved`, encerramento da sessão de execução pedido no mesmo tick (US-01 cen. 1–2); relatório com bloqueado → `blocked`, nenhuma mensagem enfileirada
- [x] V-07a: modo other, rodada 1 → sessão purpose `execution_review` aberta com Codex · gpt-5 · Alto e o pedido como prompt inicial, `reviewer_session_id` gravado, sessão listada no histórico do trabalho
- [x] V-07b: rodada 2 com a sessão de revisão aberta → pedido enfileirado a ela, nenhuma sessão nova
- [x] V-07c: sessão de revisão encerrada entre rodadas → rodada seguinte abre sessão nova com a mesma escolha (B-04); aprovada → as duas sessões encerradas
- [x] V-07d: sessão de revisão interrompida por limite de uso → segue a regra atual (interrompida com motivo e hora), revisão continua `reviewing`, nenhuma sessão nova aberta pelo passo (B-01)
- [x] V-11a: revisão aprovada → um EV-23 "a revisão da execução aprovou, você pode publicar" no grupo concluídos
- [x] V-11b: revisão bloqueada na rodada 2 e dois ticks seguidos → exatamente um EV-24 "a revisão da execução encontrou bloqueio" (grupo aguardando você) com ocorrência `<review_id>:2`
- [x] V-11c: fim da implementação de sessão do fluxo novo → nenhum EV-09; sessão antiga na mesma condição → EV-09 como hoje

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando; `direct-execution-finish` e `notification-points-*` existentes continuam verdes.
- O passo está registrado na composição do worker.
- Typecheck e lint do pacote sem erros; arquivos ≤ 100 linhas e funções ≤ 30.

## Registro de execução
- 2026-12-16 — Tarefa 04 concluída. Passo `ExecutionReviewStep` (`application/services/execution-review/`) registrado em `sessionWorkerComposition.ts` antes do `DirectExecutionFinishStep`; leitura do relatório por polling (sessão-alvo em `waiting`, sem pedido pendente nem mensagem na fila, último texto do agente com o bloco após a última mensagem da operadora); modo `other` grava a rodada antes de abrir a sessão (chave determinística por revisão+rodada, evita relançar em laço). `directExecutionFinishDao` ignora sessões com revisão (V-10a); EV-23/EV-24 adicionados ao catálogo com relevância; EV-09 suprimido para sessão com revisão.
- Desvio: a revisão aprovada/bloqueada é gravada junto com as mensagens/encerramentos numa transação do DAO (`ReviewEffects`), como registrado na tarefa 01.
- Comandos: `test/execution-review-step{,-loop,-report,-other}.test.ts` (3+5+6+5), `test/direct-execution-finish.test.ts` (5), `test/notification-points-execution-review.test.ts` + `notification-points-turn-end.test.ts` (8), `notificationCatalog.test.ts` (3), `pnpm --dir packages/api typecheck` limpo.
- Limitação conhecida: mensagem da operadora no meio da revisão reinicia a janela de leitura (B-03); queda da sessão de revisão no meio da rodada deixa o estado `reviewing` (B-01).
