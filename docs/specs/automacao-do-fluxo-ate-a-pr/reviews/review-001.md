---
title: "Revisão de conformidade 001: Automação do fluxo até a publicação da PR"
type: backend
complexity: critical
verdict: REPROVADO
lotes: 4
---

# Revisão de conformidade 001: Automação do fluxo até a publicação da PR

> **Data:** 2026-12-26 · **Escopo:** feature inteira, tarefas 01 a 09 (mudanças não commitadas) · **Intervalo:** `e7a9295...árvore de trabalho`
> **Spec:** `docs/specs/automacao-do-fluxo-ate-a-pr/spec.md` · **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `code-standards.md`, `e2e-testing.md`, skills `layered-backend` e `software-testing`

## Veredito: REPROVADO

O caminho feliz está ligado, mas quase tudo que deveria conter a automação falha. Um terceiro consegue aprovar critérios de um trabalho alheio, a API aceita comandos de outra máquina e a posse não é conferida. Duas situações repetem tentativas sem limite. "Retomar" não destrava pausas por limite nem etapas paradas, e o aviso de pausa nunca é enviado. Os testes do passo trocam a leitura e as ações por dublês e, por isso, passam mesmo assim.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 12 | 4 | 3 | 3 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| Integração da API: os 33 arquivos novos ou alterados e 29 que cobrem os arquivos alterados | exit 0 · 62 arquivos, 206 testes | ✅ |
| Unitários da API: arquivos alterados, `execution-review`, `review` e `plan-run` | exit 0 · 46 arquivos, 260 testes | ✅ |
| Componentes da web: arquivos alterados e as barras e cartões afetados | exit 0 · 22 arquivos, 185 testes | ✅ |
| `pnpm --dir packages/api typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web lint` | exit 0 · 1 aviso em arquivo não alterado (`useConversationScroll.ts:10`) | ✅ |
| `scan_diff.py --worktree --max-lines 100` | nenhuma dependência nova; 3 arquivos de código passaram do limite (M-1) | — |
| Sondagem temporária, fora do repositório, com as funções e composições reais | exit 0 · confirmou os itens marcados com "sondagem" | — |
| `e2e:prepare` e os 10 arquivos e2e dos fluxos alterados, num só comando | exit 1 · 7 passaram, 5 falharam por elemento que não apareceu a tempo | ⚠️ |
| Os 5 que falharam, repetidos uma vez, um por vez (`--workers=1`) | exit 0 · 5 passaram | ✅ instáveis em lote |

Instáveis em lote: `automation` V-14, `plan-run` V-10, `publication` V-12, `direct-execution-review` V-12 e `qa-cycle` V-11b. Os quatro últimos já constavam como instáveis na task_09. A V-14 é nova e só passou sozinha (19 s de um limite de 30 s). Nenhum spec foi pulado.

`packages/api` não tem script de lint. A suíte completa não rodou: ela é da etapa de Regressão.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001, REQ-003 | ✅ | `AutomationArea.tsx`, `AutomationPlanModels.tsx`; V-12g e V-12j. O botão também aparece em trabalhos que BR-01 exclui (B-4) |
| REQ-002 | ✅ | `automationDefaults.ts:13`; `automation-defaults.test.ts` |
| REQ-004, BR-01, BR-02 | ❌ | Só "PR aberta", a forma do esquema e Revisão na rota direta são conferidas (B-4) |
| REQ-005, REQ-006 | ✅ | `automationService.ts:65`; `automation-start.test.ts` |
| REQ-007 | ✅ | `CriteriaAutomationAction.tsx`; V-12n |
| REQ-008 | ❌ | Aprova antes de autorizar; repetir a chave falha (B-1) |
| REQ-009, REQ-010 | 🟡 | Decisão correta no caminho feliz; situação e ações são dublês na integração (B-12); etapa já aberta não é assumida (I-1) |
| REQ-011 | 🟡 | Quebra pede correção; queda da sessão também pede, e é recusada (B-6) |
| REQ-012, REQ-013 | 🟡 | Publica e conclui, mas não grava `publication_id` (B-11) |
| REQ-014 | ✅ | `automationDecision.ts:48`; `automationDecision.test.ts` |
| REQ-015 | 🟡 | Aceite e correção têm rodada; nova tentativa não (I-3) |
| REQ-016, B-07, B-08, DEC-02 | ✅ | `reviewRoundLimit.ts`, `caveatsAutoFix.ts`, `executionReviewRoundRecord.ts`; testes de limite com motores e Postgres |
| REQ-017 | ❌ | Execução sem ação e sem limite (B-5); Regressão usa ação inválida (B-6) |
| REQ-018, BR-04 | ❌ | P-3, P-5, P-6, P-7 e P-9 com defeito (B-3, B-5, B-6, B-8) |
| REQ-019 | ✅ | `drizzleAutomationSituationDao.ts:25`; `automation-situation.test.ts`; V-12e |
| REQ-020 | 🟡 | Funciona na Revisão; não funciona na Execução direta (B-9) |
| REQ-021 | 🟡 | Pausa do plano ligada; só testada com dublê do plano |
| REQ-022 | ❌ | Retomar volta a pausar em P-3 e P-7 (B-8) |
| REQ-023, REQ-024, B-09 | 🟡 | `automationConfigChange.ts`; falta validar catálogo e base na alteração (B-4) |
| REQ-025, REQ-026 | ✅ | `automationService.ts:55` e `:59`; V-12b |
| REQ-027 | ✅ | `manualStartGuard.ts` chamado nos cinco controllers; V-12q |
| REQ-028 | ✅ | `AutomationBanner.tsx`; V-12a, V-12c a V-12f |
| REQ-029 | ❌ | EV-29 sem `automationId` nem motivo (B-10) |
| REQ-030, DEC-04 | ✅ | `workNotificationRecorder.ts:34`; `automation-notification-hold.test.ts` |
| REQ-031 | ❌ | "Publicar de novo" remove a worktree (B-11) |
| REQ-032 | ❌ | Outra máquina é aceita (B-2) e a posse não é conferida (B-3) |
| BR-03 | 🟡 | Ordem correta; etapa aberta não é assumida (I-1); aceite de pendências ignorado (B-9) |
| BR-05, DEC-03, DEC-05, §14 | ✅ | Migration 0078, `drizzleAutomationDao.ts`; `automations-migration.test.ts` com rollback |
| B-01, NFR-01 | 🟡 | A chave por `sequence` está certa; os testes de queda não passam pelos serviços (B-12) |
| B-02 | 🟡 | Guia `queued` ou `generating` vira `busy`; sem teste da volta logo após a Execução |
| B-03 | ❌ | Contador fixo em zero (B-7) |
| B-04 | ❌ | Sem conferência de posse (B-3) |
| B-05, B-10 | ✅ | `transferBlockersReader.ts`, `deletionPurge.ts`; testes com Postgres. Ver M-2 para a troca forçada |
| B-06 | 🟡 | Coberto só pela decisão pura |
| NFR-02 | 🟡 | Leitura a cada 3 s testada; não há teste dos 2 s da API (V-06f) |
| NFR-03 | 🟡 | Nada sensível encontrado; V-03e não existe |
| NFR-04 | ✅ | V-12f e V-12m |
| DEC-01 | ✅ | O passo só chama os serviços das etapas (`automationStepComposition.ts:34`) |
| Não muda 1, 3, 4 e 5 | ✅ | Suítes atuais das etapas passam; limite nulo sem automação |
| Não muda 2 (worktree na PR manual) | ✅ | `automation-worktree.test.ts` |
| §19 Observabilidade | ❌ | Só existe `automation.step_failed` (I-3) |
| Fora de escopo | ✅ | Nada excluído foi encontrado |
| V-14 e V-15 | ✅ | `automation.spec.ts`, `automation-direct.spec.ts` |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máximo de 100 linhas por `.ts` (`code-standards.md`, File Size) | ❌ | Três arquivos cruzaram o limite (M-1) |
| Sem comentários; sem segredos | ✅ | O scanner não encontrou nenhum |
| Funções até 30 linhas e 3 parâmetros | ✅ | Nenhuma violação nos arquivos novos |
| Camadas: borda, controller, serviço, DAO (`layered-backend`) | ✅ | `routers/automation.ts` só valida e chama o controller |
| Testes que distinguem implementação defeituosa (`software-testing`) | ❌ | B-12 |
| Next.js: estrutura e textos em português | ✅ | Componentes dentro de `assigned-work` |

## Achados

### B-1 (Bloqueante) — "Aprovar e automatizar" aprova critérios sem conferir quem pede
- **Tarefa:** task_05 · 05.5
- **Onde:**
  - `packages/api/src/application/services/automation/automationCriteriaStart.ts:13` — `decide` roda antes de qualquer autorização
  - `packages/api/src/controllers/automationController.ts:13` — desvia para `criteriaStart` sem `requireOperate`
- **Contra:** REQ-004, REQ-008, REQ-032; §16 "Ligar", passo 1
- **Problema:** a autorização só acontece em `automation.start`, depois da aprovação. Na sondagem, um pedido de quem não é operadora aprovou os critérios e só então foi recusado. O caminho atual exige a sessão própria (`criteriaController.ts:17`). Além disso, repetir a mesma chave devolve `criteria_changed`, porque a linha 21 exige critérios `pending`, e uma automação já ativa só é vista depois da aprovação.
- **Correção esperada:** autorizar operadora e máquina, devolver a automação existente para chave repetida e recusar automação ativa antes de aprovar. Se só a gravação falhar, a repetição com a mesma chave deve ligar a automação.
- **Teste de regressão:** quem não opera e outra máquina são recusados com os critérios ainda `pending`; a mesma chave duas vezes devolve a mesma automação e grava uma só mensagem (V-08d, V-08e, V-08f, com Postgres).
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-criteria-start.test.ts` → passa com esses casos.

### B-2 (Bloqueante) — A API aceita comandos de outra máquina
- **Tarefa:** task_05 · 05.4
- **Onde:**
  - `packages/api/src/infra/automationComposition.ts:29` — usa `createWorkAuthorization`
- **Contra:** REQ-032; §18 (`createMachineBoundAuthorization`, com ação própria no log)
- **Problema:** na sondagem com duas máquinas, a pausa do plano foi recusada com `work_on_other_machine`, e a pausa da automação foi aceita. "Retomar" ainda troca `host_id` para a máquina que pediu.
- **Correção esperada:** `start`, `pause`, `resume`, `update` e `cancel` usam a autorização presa à máquina, cada um com a sua ação.
- **Teste de regressão:** V-02i com o controller real e duas identidades: as cinco mutações recusadas sem efeito; leitor só lê.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-router.test.ts` → passa com esses casos.

### B-3 (Bloqueante) — O passo não confere posse, planejamento nem tarefas
- **Tarefa:** task_06 · 06.1
- **Onde:**
  - `packages/api/src/application/services/automation/automationGuards.ts:6` — só compara `hostId`
- **Contra:** BR-04 P-9, B-04, REQ-032; §16 "Cada volta", passo 2; §18
- **Problema:** a automação segue agindo em nome de `started_by` depois que a posse muda ou o planejamento é reaberto.
- **Correção esperada:** antes de decidir, conferir no banco a operadora, o planejamento aprovado, a máquina dona e as tarefas legíveis. Falha pausa por `work_changed` com o motivo e só "Retomar" destrava.
- **Teste de regressão:** V-11e e V-11g, com Postgres e as guardas reais.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-step-guards.test.ts` → passa com esses casos.

### B-4 (Bloqueante) — Ligar e alterar não validam BR-01 nem BR-02
- **Tarefa:** task_05 · 05.2 e 05.3
- **Onde:**
  - `packages/api/src/application/services/automation/automationEligibility.ts:5` — só olha a PR aberta
  - `packages/api/src/application/services/automation/automationStartChecks.ts:8` — não confere catálogo, ferramentas, base nem Revisão nula na rota com plano
  - `packages/api/src/application/services/automation/automationService.ts:49` — `update` só confere etapas bloqueadas
- **Contra:** REQ-001, REQ-004, BR-01, BR-02; US-01 cenários 3 e 4
- **Problema:** é possível ligar sem planejamento aprovado, com o trabalho encerrado, com o serviço de sessões fora do ar, com tarefa fora das sessões, com sessão vazia ou, na rota direta, sem critérios aprovados ou sem revisor. Modelo e base inválidos também passam. A mensagem "Distribua todas as tarefas nas sessões do plano. Falta: 04." não existe no código. Com `review` nulo na rota com plano, a composição não encontra ação e o passo pede o início a cada volta.
- **Correção esperada:** `get` devolve o motivo de cada condição; `start` e `update` recusam sem gravar, com o campo ou a mensagem exata da spec.
- **Teste de regressão:** V-02d a V-02g, com serviço real e Postgres; `update` com modelo fora do catálogo.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-start.test.ts test/automation-eligibility.test.ts test/automation-controls.test.ts` → passa com esses casos.

### B-5 (Bloqueante) — Nova tentativa da Execução não faz nada e se repete sem limite
- **Tarefa:** task_02 · 02.3 e 02.5; task_06 · 06.4
- **Onde:**
  - `packages/api/src/application/services/automation/automationExecutionDecision.ts:13` e `:23` — não consultam `retries`
  - `packages/api/src/infra/automationStepComposition.ts:34` — nenhum caso para `request` em `execution`
  - `packages/api/src/infra/database/dao/automation/drizzleAutomationSituationDao.ts:49` e `:55` — `usageLimited` sempre nulo; `sessionStatus` nulo no plano
  - `packages/api/src/application/services/automation/automationDecision.ts:83` — a Publicação consulta o limite de uso da Execução, que é sempre nulo
- **Contra:** REQ-017, P-5, P-6; §16 "Nova tentativa"
- **Problema:** com a sessão interrompida ou o plano pausado por falha ao abrir, o passo grava uma `sequence` e um evento `retried` a cada volta, sem retomar nada e sem pausar. Na sondagem, a decisão continuou `retry` com 5 tentativas, e a ação real devolveu vazio. Sessão do plano interrompida e limite de uso não são percebidos na Execução nem na Publicação.
- **Correção esperada:** plano com falha ao abrir é retomado; sessão interrompida recebe uma mensagem com a chave da `sequence`; a segunda falha pausa por P-5; limite de uso pausa na hora, com o horário.
- **Teste de regressão:** V-05c, V-05d e V-08i com o serviço de sessões real; na decisão, `retries: 1` pausa.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-retry-execution.test.ts test/automation-retry-publication.test.ts` → passa com esses casos.

### B-6 (Bloqueante) — Queda na Regressão pede correção em vez de nova tentativa
- **Tarefa:** task_02 · 02.2
- **Onde:**
  - `packages/api/src/application/services/automation/automationDecision.ts:73` a `:75`
- **Contra:** REQ-017; US-03 cenário 4
- **Problema:** um ciclo `failed` recebe `fix`, mas a Regressão só aceita `retry`, `accept` ou `stop` nesse estado (`regressionRules.ts:7`). O serviço recusa, e a automação pausa por P-9 já na primeira queda. Com a queda na rodada do limite, ela pausa por P-3, como se houvesse quebra. A sondagem confirmou as duas decisões.
- **Correção esperada:** `failed` pede `retry` uma vez e depois pausa por P-5, antes da regra de limite; `fix` vale só para quebras.
- **Teste de regressão:** V-01g para a Regressão, com limite 3 e com limite 1; V-05a com o motor real.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/automation/automationDecision.test.ts` → passa com esses casos.

### B-7 (Bloqueante) — Código mudado depois da Regressão a repete sem limite
- **Tarefa:** task_06 · 06.4
- **Onde:**
  - `packages/api/src/application/services/automation/automationStep.ts:29` — `regressionReruns: 0` fixo
- **Contra:** B-03
- **Problema:** a segunda mudança nunca pausa. O mesmo vale quando o código atual não pode ser lido (`unknown`): cada Regressão aprovada inicia outra, com gasto de conta sem ninguém olhando.
- **Correção esperada:** contar as repetições por código mudado desde a última retomada, a partir dos eventos, e pausar por P-5 na segunda.
- **Teste de regressão:** segunda metade de V-05f, passando pelo `AutomationStep` com eventos reais; caso `unknown`.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-retry-publication.test.ts` → passa com esses casos.

### B-8 (Bloqueante) — "Retomar" volta a pausar em limite de rodadas e etapa parada
- **Tarefa:** task_02 · 02.2; task_06 · 06.3
- **Onde:**
  - `packages/api/src/application/services/automation/automationDecision.ts:45`, `:46` e `:51`
  - `packages/api/src/application/services/automation/automationDecision.ts:60` — a Regressão parada tem o mesmo efeito
- **Contra:** REQ-022; BR-04 P-3, P-7 e P-9
- **Problema:** depois de "Retomar", a volta seguinte lê o mesmo ciclo e pausa de novo com o mesmo motivo. A operadora não consegue dar mais uma rodada nem reiniciar a etapa pela faixa. A sondagem confirmou os dois casos na Revisão.
- **Correção esperada:** depois da retomada, o limite na Revisão e no QA pede `retry`, com direito a uma rodada; etapa parada pela operadora ou pelas guardas começa de novo. Uma nova parada volta a pausar.
- **Teste de regressão:** V-04j e V-05g com retomada, nos motores reais.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-pauses.test.ts test/automation-controls-flow.test.ts` → passa com esses casos.

### B-9 (Bloqueante) — Decidir no cartão não faz a Execução direta andar
- **Tarefa:** task_02 · 02.1 e 02.3; task_06 · 06.6
- **Onde:**
  - `packages/api/src/infra/database/dao/automation/drizzleAutomationSituationDao.ts:49` — `verdict` vem da última rodada, não da decisão
  - `packages/api/src/application/services/automation/automationProgress.ts:15` — espera veredito `accepted`
  - `packages/api/src/application/services/automation/automationPausedDecision.ts:15` — espera o estado `running`
- **Contra:** REQ-020, BR-03; US-05 cenário 2
- **Problema:** "Aceitar pendências" grava `accepted` no estado e mantém a rodada como `pending`, e a automação espera para sempre. "Orientar correção" leva a `fixing`, que não conta como etapa em andamento, e a pausa não sai. Os estados reais são `implementing`, `reviewing`, `fixing`, `blocked`, `approved` e `accepted`. A sondagem confirmou `wait` nos dois casos.
- **Correção esperada:** etapa cumprida pelo estado da revisão; `implementing`, `reviewing` e `fixing` contam como em andamento.
- **Teste de regressão:** V-08b, V-08h e V-08i, com a decisão feita pelo serviço real.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-direct-journey.test.ts test/execution-review-round-limit.test.ts` → passa com esses casos.

### B-10 (Bloqueante) — O aviso de pausa nunca sai e não traz o motivo
- **Tarefa:** task_06 · 06.3
- **Onde:**
  - `packages/api/src/infra/automationStepComposition.ts:30` — `refs: { reason }`, sem `automationId` e sem `detail`
- **Contra:** REQ-029; §15 "Aviso novo"
- **Problema:** a relevância exige `refs.automationId` (`automationRelevanceReads.ts:12`). Sem ele, o envio trata o aviso como resolvido, e e-mail e Telegram não saem. O item do sino fica sem motivo. A sondagem com a composição real mostrou o aviso gravado sem os dois campos.
- **Correção esperada:** `refs: { automationId }` e o motivo em `detail`, como a task_04 definiu.
- **Teste de regressão:** V-09f com `buildAutomationStep` e o gravador reais: um aviso por pausa, relevante, com o motivo.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-pauses.test.ts test/notification-relevance-automation.test.ts` → passa com esses casos.

### B-11 (Bloqueante) — `publication_id` nunca é gravado e "Publicar de novo" apaga a worktree
- **Tarefa:** task_06 · 06.2; task_04 · 04.3
- **Onde:**
  - `packages/api/src/infra/automationStepComposition.ts:26` — o retorno do serviço é descartado
  - `packages/api/src/infra/database/dao/automation/automationPublicationOwner.ts:17` — depende de `publication_id`
- **Contra:** REQ-031; US-07 cenário 2; §14
- **Problema:** a primeira PR é reconhecida pela chave. A publicação seguinte tem outra chave e, sem `publication_id`, é tratada como manual: a worktree é removida. O teste de V-10c passa porque grava `publicationId` à mão.
- **Correção esperada:** devolver o resultado da ação e gravar o id; se o serviço cair antes disso, recuperar o vínculo pela chave.
- **Teste de regressão:** publicação iniciada por `buildAutomationStep` deixa `publication_id` preenchido, e "Publicar de novo" mantém a pasta.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-worktree.test.ts` → passa com esse caso.

### B-12 (Bloqueante) — Os testes do passo não exercitam a feature
- **Tarefa:** task_05 · 05.2 a 05.6; task_06 · 06.1 a 06.6
- **Onde:**
  - `packages/api/test/automation-step.test.ts:14` e `:25` — o segundo caso usa `situation`, que não existe ali; o erro seria engolido pelo passo
  - `packages/api/test/automation-step-guards.test.ts:25`
  - `packages/api/test/automation-plan-journey.test.ts:17`
  - `packages/api/test/automation-journey-records.test.ts:17`
  - `packages/api/test/automation-direct-journey.test.ts:17`
  - `packages/api/test/automation-pauses.test.ts:13`
  - `packages/api/test/automation-controls-flow.test.ts:16`
  - `packages/api/test/automation-retry-cycles.test.ts:18`
  - `packages/api/test/automation-retry-execution.test.ts:17`
  - `packages/api/test/automation-retry-publication.test.ts:19`
  - `packages/api/test/automation-crash.test.ts:17`, `:28` e `:44`
  - `packages/api/test/automation-router.test.ts:7` — controller inteiro dublado
  - `packages/api/test/automation-criteria-start.test.ts:10` — todas as dependências dubladas
  - `packages/api/test/automation-manual-start.test.ts:12` — só a guarda, sem os controllers
- **Contra:** §22 e §23 (V-02 a V-09 e V-11 exigem serviços, motores e Postgres); `software-testing`, dublês compatíveis com o risco
- **Problema:** a situação, as ações e a pausa são funções escritas no próprio teste. `automationStepComposition.ts` pode ser apagado sem que nenhum destes testes falhe, e B-3 e B-5 a B-11 passaram por eles. Não há teste para V-02e, V-02f, V-02i, V-03c, V-03d, V-03e, V-04h, V-04i, V-04j, V-05c, V-05d, V-05e, V-05g, V-06f, V-06i, V-06j, V-06k, V-08e, V-08f, V-08h, V-08i, V-09e, V-09f, V-11e e V-11g como a tarefa os descreve.
- **Correção esperada:** usar `createSessionWorker` com o agente roteirizado, os serviços reais e Postgres nos percursos, pausas, tentativas e quedas; dublê só do agente, do GitHub e do relógio.
- **Teste de regressão:** os próprios casos; cada um deve falhar com o defeito correspondente reintroduzido.
- **Conferência:** `grep -lE "guards: \{ read|actions: \{ apply" packages/api/test/automation-*journey*.test.ts packages/api/test/automation-pauses.test.ts packages/api/test/automation-controls-flow.test.ts packages/api/test/automation-retry-*.test.ts packages/api/test/automation-crash.test.ts` → nenhuma saída, e os mesmos arquivos passam.

### I-1 (Importante) — Etapa já aberta não é assumida ao retomar
- **Tarefa:** task_02 · 02.1
- **Onde:** `packages/api/src/application/services/automation/automationDecision.ts:14`
- **Contra:** BR-03, última regra; REQ-022
- **Problema:** se a operadora pausa na Revisão, aceita e inicia o QA à mão, "Retomar" pede `start` do QA com um ciclo aberto. A decisão foi confirmada na sondagem. O serviço recusa ciclo ativo, e a automação pausa por P-9.
- **Correção esperada:** mudar `stage` e copiar `stage_rules` sem chamar o serviço quando a próxima etapa já está aberta.
- **Teste de regressão:** QA, Regressão e Publicação abertos à mão durante a pausa são assumidos, sem segundo ciclo.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/automation/automationDecision.test.ts` → passa com esses casos.

### I-2 (Importante) — A automação para sem avisar em dois casos
- **Tarefa:** task_02 · 02.1 e 02.3
- **Onde:**
  - `packages/api/src/application/services/automation/automationDecision.ts:49` — Revisão parcial aceita
  - `packages/api/src/application/services/automation/automationExecutionDecision.ts:17` — plano concluído com tarefa aberta fora dele
- **Contra:** O-3, BR-03, REQ-018
- **Problema:** as duas situações devolvem `wait` para sempre, com a faixa em "Automação em andamento".
- **Correção esperada:** Revisão parcial aceita inicia uma Revisão completa; tarefa fora do plano pausa com "Distribua todas as tarefas nas sessões do plano. Falta: …".
- **Teste de regressão:** os dois casos na decisão pura.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/automation` → passa com esses casos.

### I-3 (Importante) — Faltam os logs da §19 e a rodada das novas tentativas
- **Tarefa:** task_05 · 05.2; task_06 · 06.1 e 06.2
- **Onde:**
  - `packages/api/src/application/services/automation/automationStep.ts:23` e `:64` — a exceção é descartada
  - `packages/api/src/application/services/automation/automationService.ts:23` a `:58` — nenhum log
  - `packages/api/src/application/services/automation/automationRetry.ts:6` — evento sem `round`
- **Contra:** §19, REQ-015
- **Problema:** dos nove logs pedidos, nenhum existe, e uma falha do passo não diz a causa. O histórico mostra a nova tentativa sem rodada.
- **Correção esperada:** os nove eventos `automation.*` com etapa, rodada, código e duração; `step_failed` com um código da causa, sem conteúdo sensível; rodada em `retried`.
- **Teste de regressão:** V-03e: eventos completos e nenhum trecho de relatório, prompt ou conta nos logs.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-journey-records.test.ts` → passa com esses casos.

### I-4 (Importante) — O motivo da pausa pode ser um código interno
- **Tarefa:** task_06 · 06.1
- **Onde:** `packages/api/src/application/services/automation/automationStep.ts:57` — `error.fieldErrors?.message ?? error.message`
- **Contra:** BR-04 P-9 ("motivo específico"); textos em português (`_tasks.md`, Restrições globais)
- **Problema:** `TaskError.message` é o código. A sondagem gravou a pausa com o motivo `task_set_unavailable`, que vai para a faixa e o histórico.
- **Correção esperada:** usar a mesma tradução de `taskErrorMessage.ts` que a API usa.
- **Teste de regressão:** recusa sem `fieldErrors` pausa com a mensagem em português.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-step-guards.test.ts` → passa com esse caso.

### M-1 (Menor) — Três arquivos passaram de 100 linhas
- **Tarefa:** task_03 · 03.1; task_04 · 04.2 e 04.4
- **Onde:**
  - `packages/api/src/application/services/review/reviewStepTurn.ts` — 102 (eram 96)
  - `packages/api/src/infra/database/dao/issue-deletion/deletionPurge.ts` — 101 (eram 99)
  - `packages/api/src/infra/database/dao/notifications/drizzleNotificationRelevanceDao.ts` — 103 (eram 100)
- **Contra:** `.agents/rules/code-standards.md`, File Size
- **Correção esperada:** extrair uma responsabilidade de cada um, sem mudar comportamento.
- **Teste de regressão:** não se aplica.
- **Conferência:** `awk 'FNR==101{print FILENAME}' packages/api/src/application/services/review/reviewStepTurn.ts packages/api/src/infra/database/dao/issue-deletion/deletionPurge.ts packages/api/src/infra/database/dao/notifications/drizzleNotificationRelevanceDao.ts` → nenhuma saída.

### M-2 (Menor) — A troca forçada sobrescreve a causa de uma automação já pausada
- **Tarefa:** task_04 · 04.4
- **Onde:** `packages/api/src/infra/database/dao/machines/transferStages.ts:41`
- **Contra:** `_tasks.md`, Premissas ("com a automação em andamento: ela pausa por P-9"); B-05
- **Problema:** a atualização vale para `running` e `paused`, então uma pausa por ressalvas vira P-9 e deixa de voltar sozinha.
- **Correção esperada:** trocar a causa só das que estão em andamento; as pausadas mudam só de máquina.
- **Teste de regressão:** troca forçada com automação pausada por `caveats` mantém código e motivo.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-transfer.test.ts` → passa com esse caso.

### M-3 (Menor) — Código sem uso e erro fora da spec
- **Tarefa:** task_01 · 01.2; task_02 · 02.5; task_05 · 05.2
- **Onde:**
  - `packages/api/src/application/services/automation/automationService.ts:90` — `viewOf` sem uso
  - `packages/api/src/application/database/dao/automationSituationDao.ts:9` — `AutomationSituationRows` sem uso
  - `docs/specs/automacao-do-fluxo-ate-a-pr/spec.md:364` — a lista de erros não traz `automation_running`
- **Contra:** clareza; §15 "Erros novos"
- **Correção esperada:** remover os dois símbolos. No §15, acrescentar: "`automation_running` (recusa de REQ-027)".
- **Teste de regressão:** não se aplica.
- **Conferência:** `grep -rnE "viewOf\(record: AutomationRecord|AutomationSituationRows" packages/api/src` → nenhuma saída; `grep -n "automation_running" docs/specs/automacao-do-fluxo-ate-a-pr/spec.md` → uma linha.

## O que depende de você
- **Decisão:** as cinco escolhas do §11 (PR-01 a PR-05) ainda esperam confirmação. Opções: confirmar todas ou mudar alguma. Recomendação: confirmar, porque o código e as tarefas já as seguem.
- **Decisão:** na troca forçada de máquina com a automação em andamento, a quebra em tarefas assumiu pausa por P-9. Opções: manter ou cancelar a automação. Recomendação: manter, porque preserva a configuração.
- **Verificação manual, depois das correções:** push e PR num repositório real, limite de uso real e troca entre duas máquinas reais (§22, "Sem prova automática").

## Falhas preexistentes
Nenhuma confirmada. As cinco falhas em lote dos e2e passaram quando repetidas sozinhas; não foram comparadas com a base.

## Divergências entre o relatório do implementador e a evidência
- task_05, "os 18 testes passando": boa parte não existe. V-02i é um controller dublado, e V-02e, V-02f, V-06f, V-08e e V-08f não têm teste.
- task_06, "os 29 testes passando": há 15 testes nos arquivos da tarefa, e nenhum passa pela composição real.
- task_06 · 06.4, "a sequência de execução direta interrompida [...] solicita continuação": a ação não existe na composição (B-5).
- task_04, V-10c: passa só porque o teste grava `publication_id`, o que o código nunca faz (B-11).

## Prompt de correção

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | critical | B-1, B-2, B-3, B-4 | task_05, task_06 | — |
| 2 | backend | critical | B-5, B-6, B-7, B-8, B-9, B-10, B-11, I-1, I-2, I-3, I-4 | task_02, task_04, task_06 | 1 |
| 3 | test | high | B-12 | task_05, task_06 | 2 |
| 4 | refactor | low | M-1, M-2, M-3 | task_01 a task_05 | 1 |

**Podem rodar em paralelo:** 2 e 4, depois do 1 (arquivos disjuntos).

### Lote 1 — Autorização, guardas e validação · backend · critical

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/automacao-do-fluxo-ate-a-pr/reviews/review-001.md` (B-1 a B-4), a spec (BR-01, BR-02, §16, §18), `AGENTS.md` e a skill `layered-backend`.
> 1. **B-2** (task_05 · 05.4) — `infra/automationComposition.ts`: autorização presa à máquina nas cinco mutações (REQ-032). Teste: V-02i com controller real e duas máquinas. Conferência: `test/automation-router.test.ts` passa.
> 2. **B-1** (task_05 · 05.5) — `automationCriteriaStart.ts`, `automationController.ts`: autorizar, tratar chave repetida e automação ativa antes de aprovar (REQ-004, REQ-008). Teste: V-08d a V-08f. Conferência: `test/automation-criteria-start.test.ts` passa.
> 3. **B-4** (task_05 · 05.2, 05.3) — `automationEligibility.ts`, `automationStartChecks.ts`, `automationService.ts` e a composição: todas as condições de BR-01 e BR-02, com as mensagens exatas e o campo, também em `update`. Teste: V-02d a V-02g. Conferência: `test/automation-start.test.ts`, `test/automation-eligibility.test.ts` e `test/automation-controls.test.ts` passam.
> 4. **B-3** (task_06 · 06.1) — `automationGuards.ts`, `automationStep.ts` e a composição: conferir posse, planejamento, máquina e tarefas a cada volta e pausar por `work_changed` (B-04, P-9). Teste: V-11e e V-11g. Conferência: `test/automation-step-guards.test.ts` passa.
>
> Restrições: arquivos `.ts` até 100 linhas, funções até 30, sem comentários, sem dependência nova. A validação da base não pode preparar branch. Registre em `reviews/correcoes-001.md`.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-router.test.ts test/automation-criteria-start.test.ts test/automation-start.test.ts test/automation-eligibility.test.ts test/automation-controls.test.ts test/automation-step-guards.test.ts test/criteria-decide.test.ts` e `pnpm --dir packages/api typecheck`.

### Lote 2 — Decisão, tentativas, retomada e avisos · backend · critical

> Depois do lote 1. Leia `reviews/review-001.md` (B-5 a B-11, I-1 a I-4) e a spec (BR-03, BR-04, §15, §16, §19). Corrija, nesta ordem:
> 1. **B-5** (task_02, task_06 · 06.4) — `automationExecutionDecision.ts`, `automationDecision.ts`, `drizzleAutomationSituationDao.ts`, `automationStepComposition.ts`: ação real para a Execução, uma tentativa só e limite de uso percebido (REQ-017, P-6).
> 2. **B-7** (06.4) — `automationStep.ts`: contar repetições da Regressão pelos eventos (B-03).
> 3. **B-6** (02.2) — `automationDecision.ts`: `retry` para `failed`; `fix` só para quebras.
> 4. **B-8** (02.2, 06.3) — `automationDecision.ts`, `automationStep.ts`: "Retomar" dá mais uma rodada em P-3 e reinicia a etapa em P-7 e P-9 (REQ-022).
> 5. **B-9** (02.1, 02.3) — `drizzleAutomationSituationDao.ts`, `automationProgress.ts`, `automationPausedDecision.ts`: usar os estados reais da revisão da execução (REQ-020).
> 6. **B-11** (06.2) — `automationStepComposition.ts`: devolver o resultado e gravar `publication_id` (REQ-031).
> 7. **B-10** (06.3) — `automationStepComposition.ts`: EV-29 com `refs.automationId` e o motivo em `detail` (REQ-029).
> 8. **I-1, I-2** (02.1, 02.3) — `automationDecision.ts`, `automationExecutionDecision.ts`: assumir etapa aberta; nunca esperar sem fim.
> 9. **I-4, I-3** (06.1, 06.2) — `automationStep.ts`, `automationRetry.ts`, `automationService.ts`: motivo em português, logs da §19 e rodada em `retried`.
>
> Cada item precisa do teste de regressão e da Conferência descritos no achado. Para os casos de integração, use a composição real, não dublês de `guards` e `actions`.
> Restrições: as mesmas do lote 1; `automationDecision` continua sem DAO, relógio ou serviço. Registre em `reviews/correcoes-001.md`.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run src/application/services/automation`, `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-situation.test.ts test/automation-pauses.test.ts test/automation-controls-flow.test.ts test/automation-retry-cycles.test.ts test/automation-retry-execution.test.ts test/automation-retry-publication.test.ts test/automation-direct-journey.test.ts test/automation-worktree.test.ts test/automation-journey-records.test.ts test/notification-relevance-automation.test.ts` e `pnpm --dir packages/api typecheck`.

### Lote 3 — Testes que provam a condução · test · high

> Depois do lote 2. Leia `reviews/review-001.md` (B-12), "Testes atribuídos" de `task_05.md` e `task_06.md` e a skill `software-testing`.
> 1. **B-12** (task_05, task_06) — nos 14 arquivos listados no achado, troque os dublês de situação, ações, pausa e controller pelo serviço de sessões e pelos controllers reais, com Postgres e agente roteirizado. Cubra os IDs que o achado lista como ausentes e ponha o ID no nome do teste. Conferência: o `grep` do achado não devolve nada, e os arquivos passam.
>
> Restrições: dublê só do agente, do GitHub e do relógio; sem aumentar `testTimeout`. Não mude produção; se um teste revelar defeito novo, registre-o. Registre em `reviews/correcoes-001.md`.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation` e, por último, uma única rodada de `pnpm --dir apps/web test:e2e e2e/automation.spec.ts e2e/automation-direct.spec.ts`.

### Lote 4 — Limites de arquivo, troca forçada e limpeza · refactor · low

> Depois do lote 1. Leia `reviews/review-001.md` (M-1 a M-3).
> 1. **M-2** (task_04 · 04.4) — `transferStages.ts`: preservar a causa das automações já pausadas. Conferência: `test/automation-transfer.test.ts` passa com o caso novo.
> 2. **M-1** (task_03, task_04) — `reviewStepTurn.ts`, `deletionPurge.ts`, `drizzleNotificationRelevanceDao.ts`: até 100 linhas, sem mudar comportamento. Conferência: o `awk` do achado não devolve nada.
> 3. **M-3** (task_01, task_02, task_05) — remover `viewOf` e `AutomationSituationRows`; acrescentar `automation_running` ao §15 da spec. Conferência: os dois `grep` do achado.
>
> Se o lote 2 estiver em andamento, não toque em outros trechos de `automationService.ts`; remova `viewOf` só depois que ele terminar. Registre em `reviews/correcoes-001.md`.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-transfer.test.ts test/work-transfer-stages.test.ts test/issue-deletion-purge.test.ts test/notification-relevance-automation.test.ts test/review-round-limit.test.ts` e `pnpm --dir packages/api typecheck`.
