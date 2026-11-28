---
status: completed
title: Propor e decidir critérios capturados na execução direta
type: backend
complexity: high
---

# Task 02: Propor e decidir critérios capturados na execução direta

## Visão geral

Entrega critérios aprováveis pela API, captura da versão no momento da proposta e mensagens transacionais. Inclui prompts, timeline e exclusão para a fatia funcionar antes da tela.

> Spec: [spec.md](spec.md). Dependências e ordem: [_tasks.md](_tasks.md).

<critical>
- LEIA spec.md, AGENTS.md/CLAUDE.md e regras aplicáveis antes de começar. Siga .agents/rules/code-standards.md (inclusive limite de 100 linhas de código por arquivo) e mantenha espelhos .claude quando forem alterados.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque [x] após executar e ver passar o Pronto quando. Caminhos novos estão identificados; divida helpers/testes por responsabilidade para respeitar limites de tamanho.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Não implemente sugestões fora do escopo, não altere skills, estados/vereditos do ciclo ou publique código.
- TESTES JUNTO COM O CÓDIGO: leia .agents/skills/software-testing/SKILL.md e references/escolha-e-desenho.md. Use cenário → resultado da spec → fronteira real; asserções específicas, relógio/IDs controlados e dublês só nos runtimes externos. Não copie o resultado da implementação nem use mera ausência de exceção.
- Ao começar, mude status para in_progress aqui e no manifesto. Atualize contagem e anote comandos, resultados e desvios por mini-tarefa. completed exige todas as provas; nenhuma revisão individual é exigida.
- A revisão spec-conformance acontece uma vez na feature inteira, depois de todas as tarefas completed; se reprovada, corrigir e revisar novamente.
</critical>

## Requisitos

- REQ-001, REQ-002 e REQ-016: DEVE pedir critérios e pausa antes de implementar; com aprovação vigente, implementar usando os critérios sem alterá-los (§7.5).
- REQ-003, REQ-004 e REQ-005: DEVE capturar a versão elegível, descartar com motivo exato e manter uma única pendente silenciosamente nas repetições.
- REQ-006 e REQ-007: DEVE decidir e enfileirar a mensagem na mesma transação, com autoria, horário e versão.
- REQ-008 e REQ-009: DEVE recusar versão velha e nova decisão; replay da mesma chave devolve o resultado original.
- REQ-010 e REQ-011: DEVE calcular expirada sem ações e restringir decisão à dona com permissão de operar.
- RN-01, RN-02, RN-03, RN-04 e RN-05: DEVE validar caminho, estados, elegibilidade, vínculo à decisão vigente e controle de sessão.
- NFR-01, NFR-02 e NFR-04: DEVE integrar a leitura da conversa, validar checkout/origem principal da IA, respeitar limite de artefato existente e ajuste de 1..2000.
- US-01 cenários 1–4; B-01, B-02, B-05, B-06, B-07 e B-08: DEVE cobrir retomada, concorrência, replan, origem do bloco e exclusão.
- DEC-01 e DEC-02: DEVE separar detectores e prender aprovação a artifact_id/artifact_version; P-01 e P-02 são premissas da spec.
- §19: DEVE emitir criteria.proposed, criteria.discarded com motivo e criteria.decided sem comprometer a gravação da conversa.
- §9: perguntas e permissões DEVEM CONTINUAR nos cartões atuais.

## Interfaces

- **Consome:** Tabela task_acceptance_criteria; ArtifactCaptureService.capture({ extra }); RecorderEvents.capture; SessionControlAuthorization e fila task_terminal_messages.
- **Produz:** CriteriaService.propose/decide; CriteriaDao; CriteriaView { id,path,version,markdown,state,decidedBy,decidedAt,adjustment }; tasks.session.decideCriteria conforme §15; entrada acceptance_criteria na timeline; leitura de critérios aprovados da decisão vigente.

## Mini-tarefas

- [x] **02.1 — Parser e regras de elegibilidade**
  - **Arquivos:** `packages/api/src/application/services/terminal/criteriaBlock.ts (criar)`, `packages/api/src/application/services/terminal/criteriaBlock.test.ts (criar)`, `packages/api/src/application/services/tasks/criteriaRules.ts (criar)`, `packages/api/src/application/services/tasks/criteriaRules.test.ts (criar)`.
  - **Testes:** V-01a, V-01b, V-01c, V-01d, V-01e, V-01f, V-02a, V-02b, V-02c, V-02d, V-02e, V-02f, V-02g, V-02h.
  - **Pronto quando:** `rtk pnpm --dir packages/api exec vitest run src/application/services/terminal/criteriaBlock.test.ts src/application/services/tasks/criteriaRules.test.ts` passa.
  - **Nota:** Espelhar routeSwitchBlock/routeSwitchRules; validar um único segmento [a-z0-9-]{1,60}, sem absolutos, travessia ou escape do checkout.

- [x] **02.2 — Proposta com captura imediata e detecção isolada**
  - **Arquivos:** `packages/api/src/application/database/dao/criteriaDao.ts (criar)`, `packages/api/src/infra/database/dao/terminal/drizzleCriteriaDao.ts (criar)`, `packages/api/src/application/services/terminal/criteriaService.ts (criar)`, `packages/api/src/application/services/terminal/sessionRecorder.ts`, `packages/api/src/application/services/terminal/artifactCaptureService.ts`, `packages/api/src/infra/sessionWorkerParts.ts`, `packages/api/test/criteria-propose.test.ts (criar)`, `packages/api/test/criteria-recorder.test.ts (criar)`.
  - **Testes:** V-01g, V-01h, V-04a, V-04b, V-05a, V-05b, V-05c, V-05d.
  - **Pronto quando:** `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/criteria-propose.test.ts test/criteria-recorder.test.ts` passa.
  - **Nota:** Capturar candidato extra mesmo sem skill ativa; aceitar só com versão existente. Um detector falhar não impede texto, outro detector ou captura. Repetição pendente não enfileira resposta. Para replan, consultar somente a decisão vigente.

- [x] **02.3 — Decisão e mensagem em uma transação**
  - **Arquivos:** `packages/api/src/application/database/dao/criteriaDao.ts`, `packages/api/src/infra/database/dao/terminal/drizzleCriteriaDao.ts`, `packages/api/src/infra/database/dao/terminal/criteriaDecision.ts (criar)`, `packages/api/src/application/services/terminal/criteriaService.ts`, `packages/api/test/criteria-decide.test.ts (criar)`.
  - **Testes:** V-04c, V-04d, V-04f, V-06a, V-06b, V-06c, V-06e, V-06f, V-06g, V-06h.
  - **Pronto quando:** `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/criteria-decide.test.ts` passa.
  - **Nota:** Usar update condicionado e checar versão capturada naquela sessão, não apenas latest por trabalho/caminho. Conferir chave antes de tratar replay como nova decisão. Falha na fila deve desfazer decisão.

- [x] **02.4 — Mutation autorizada e timeline versionada**
  - **Arquivos:** `packages/api/src/controllers/criteriaController.ts (criar)`, `packages/api/src/controllers/terminalErrorMapper.ts`, `packages/api/src/application/services/tasks/taskErrors.ts`, `packages/api/src/schemas/session.ts`, `packages/api/src/routers/session.ts`, `packages/api/src/infra/sessionInteractionComposition.ts`, `packages/api/src/application/database/dao/sessionTimelineDao.ts`, `packages/api/src/application/services/terminal/sessionTimelineMerge.ts`, `packages/api/src/infra/database/dao/terminal/sessionTimelineQueries.ts`, `packages/api/test/criteria-contract.test.ts (criar)`, `packages/api/test/criteria-timeline.test.ts (criar)`, `packages/api/test/session-delivery.test.ts`.
  - **Testes:** V-04e, V-06d.
  - **Pronto quando:** `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/criteria-contract.test.ts test/criteria-timeline.test.ts test/session-delivery.test.ts` passa.
  - **Nota:** Retornar conteúdo da versão capturada, não do checkout. O discriminante real da timeline é type; manter a união existente e acrescentar acceptance_criteria, documentando a tradução do kind ilustrativo da spec. O cartão deve aparecer junto da mensagem na mesma releitura; esconder ambos os blocos só no texto da IA.

- [x] **02.5 — Prompts de abertura, troca, ajuste e aprovação**
  - **Arquivos:** `packages/api/src/application/services/terminal/terminalPromptCopy.ts`, `packages/api/src/application/services/terminal/terminalPromptBuilder.ts`, `packages/api/src/infra/database/dao/terminal/terminalPromptSource.ts`, `packages/api/src/application/services/terminal/terminalPromptBuilder.test.ts`, `packages/api/test/criteria-prompts.test.ts (criar)`, `packages/api/test/route-switch-effective-prompt.test.ts`.
  - **Testes:** V-03a, V-03b, V-03c, V-03d, V-03e.
  - **Pronto quando:** `rtk pnpm --dir packages/api exec vitest run src/application/services/terminal/terminalPromptBuilder.test.ts && rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/criteria-prompts.test.ts test/route-switch-effective-prompt.test.ts` passa.
  - **Nota:** Começar abertura/aprovação por /flow-dev:direct-executor. Preservar instrução de verificações e proibição de commit/push/PR sem pedido. Não editar skills.

- [x] **02.6 — Exclusão sem propostas órfãs**
  - **Arquivos:** `packages/api/src/infra/database/dao/issue-deletion/drizzleIssueDeletionDao.ts`, `packages/api/src/infra/database/dao/issue-deletion/deletionPurge.ts`, `packages/api/test/issue-deletion-criteria.test.ts (criar)`.
  - **Testes:** V-15a.
  - **Pronto quando:** `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/issue-deletion-criteria.test.ts && rtk pnpm --dir packages/api typecheck` passa.
  - **Nota:** Apagar ciclos/FKs dependentes antes das propostas; espelhar issue-deletion-route-switch.test.ts.

## Detalhes de implementação

Espelhe os padrões existentes abaixo e os contratos da spec; não crie abstrações ou decisões novas para preencher lacunas. Cada teste atribuído especifica sua fronteira. Testes em packages/api/test exigem --config vitest.integration.config.ts; a configuração padrão inclui apenas src/**/*.test.ts.

### Arquivos relevantes

- `packages/api/src/application/services/terminal/routeSwitchService.ts`: padrão ou restrição a consultar.
- `packages/api/src/application/services/terminal/routeSwitchBlock.ts`: padrão ou restrição a consultar.
- `packages/api/src/infra/database/dao/terminal/routeSwitchDecision.ts`: padrão ou restrição a consultar.
- `packages/api/test/route-switch-recorder.test.ts`: padrão ou restrição a consultar.
- `packages/api/test/issue-deletion-route-switch.test.ts`: padrão ou restrição a consultar.

### Arquivos afetados

Os caminhos exatos e a indicação de criação constam em cada mini-tarefa. Os arquivos de publicação da task 06 são previstos e não existem ainda.

### Decisões relacionadas

DEC-01, DEC-02 e §16; contrato de erros/textos em §7.4/§15.

### Skills obrigatórias

- `.agents/skills/layered-backend/SKILL.md`.
- `.agents/skills/trpc-nextjs/SKILL.md`.
- `.agents/skills/software-testing/SKILL.md`.

## Premissas

P-01/P-02 aceitas na spec; não há prova automática da obediência de agentes reais. Captura não deve depender de skill ativa. Novos testes e helpers devem ser divididos pelo limite de linhas do projeto.

## Testes atribuídos

- [x] V-01a: Bloco único ao fim, arquivo docs/specs/login-sem-senha/criterios.md → caminho válido · parser real.
- [x] V-01b: Sem bloco, cabeçalho/linha arquivo inválidos → sem proposta ou malformed conforme presença do marcador · parser real.
- [x] V-01c: Caminhos absolutos, .., outra raiz ou subpasta extra → recusados · parser real.
- [x] V-01d: Dois blocos de critérios → proposta malformada, nenhum aceito · parser real.
- [x] V-01e: Bloco válido com texto anterior → texto preservado sem o bloco · parser real.
- [x] V-01f: Segmento com 1/60 caracteres válidos versus 0/61, maiúscula ou underscore → apenas RN-01 aceita · parser real.
- [x] V-01g: Bloco em Issue, mensagem user, ferramenta ou subagente → nenhum critério nem mensagem de descarte; texto principal assistant → detecção · ingestão/recorder reais.
- [x] V-01h: Mesma mensagem com dois tipos de bloco, ou falha de um detector → outro detector e gravação funcionam; blocos ocultos só no assistant · recorder, persistência e timeline reais.
- [x] V-02a: Sessão de rota direta ativa, sem aprovação e arquivo válido → elegível · regra pura.
- [x] V-02b: Sessão de finalidade fora da rota → inelegível · regra pura.
- [x] V-02c: PRD/Tech Spec sem troca confirmada → descarte de rota não direta · regra pura.
- [x] V-02d: PRD/Tech Spec com troca confirmada nesta sessão → elegível · regra pura.
- [x] V-02e: Aprovação na decisão vigente → nova proposta recusada com caminho aprovado · regra pura.
- [x] V-02f: Sessão ended/launch_failed → nova proposta inelegível; pendente existente aparece expired, sem ações · regra pura parametrizada.
- [x] V-02g: Sessão interrompida com pendente → não expirada e decidível · regra pura.
- [x] V-02h: Pending/approved/adjust_requested → estados e ações exatos da RN-02; finais não reabrem · regra pura.
- [x] V-03a: Abertura direta sem aprovação → pede três seções, bloco e pausa antes de qualquer implementação · builder real.
- [x] V-03b: Nova sessão com aprovação → implementa contra caminho aprovado, sem novos critérios, mantendo regra de verificações/commits · builder real.
- [x] V-03c: Confirmação de troca → pede critérios e pausa, usa respostas anteriores como decisões · mensagem real.
- [x] V-03d: Pedido de ajuste → inclui texto e caminho, pede regravação/bloco e não implementação · mensagem real.
- [x] V-03e: Aprovação → prefixo executor, critérios/testes imutáveis e instrução original de verificações/commit/push/PR · mensagem real.
- [x] V-04a: Propor arquivo existente → captura v1 no momento da detecção, grava referência e timeline retorna conteúdo v1 · serviço, Postgres e arquivo reais.
- [x] V-04b: Repetir bloco pendente → uma proposta e nenhuma mensagem extra · serviço/Postgres reais.
- [x] V-04c: Pedir ajuste, regravar e propor → ajuste final com autoria/texto e novo cartão v2 · serviço/Postgres/captura reais.
- [x] V-04d: Aprovar v2 → decisão com autoria/horário e uma mensagem user para implementar na mesma transação · serviço/Postgres/fila reais.
- [x] V-04e: Decidir com sessão interrompida → fila entrega pela retomada existente, sem nova sessão · Postgres, entrega e runtime roteirizado.
- [x] V-04f: Falha controlada ao inserir mensagem → transação reverte decisão; nenhum estado parcialmente aprovado · Postgres real.
- [x] V-05a: Arquivo inexistente → sem proposta; mensagem 'não encontrei {caminho}' · serviço/Postgres/arquivo reais.
- [x] V-05b: Outra sessão propõe após aprovação → descarte 'já foram aprovados' com caminho, sem segunda aprovação · serviço/Postgres reais.
- [x] V-05c: Rota não direta ou bloco malformado → sem cartão e mensagem com motivo exato §7.5, idempotente por mensagem · serviço/Postgres reais.
- [x] V-05d: Replan após aprovação → nenhuma aprovação vigente, prompt volta a pedir critérios e aceita proposta para nova decisão · leituras/serviço/Postgres reais.
- [x] V-06a: Versão enviada anterior à última captura da mesma sessão → CONFLICT 'Os critérios mudaram. Confira a versão nova.', cartão intacto · Postgres/captura reais.
- [x] V-06b: Nova decisão com chave diferente após decidida → CONFLICT 'Esses critérios já foram decididos.' · serviço/Postgres reais.
- [x] V-06c: Mesma chave/decisão repetidas → resultado original e uma só mensagem · serviço/Postgres reais.
- [x] V-06d: Leitor, outra dona ou dona sem operação → FORBIDDEN do controle atual e nenhuma escrita · controller/autorizações/Postgres reais.
- [x] V-06e: Duas decisões simultâneas → uma vence e outra recebe CONFLICT; uma mensagem e um decisor · concorrência/Postgres reais.
- [x] V-06f: Ajuste vazio, só espaços ou >2000 → BAD_REQUEST; limites 1/2000 aceitos com texto válido · schema/serviço/Postgres reais.
- [x] V-06g: Outra sessão captura o mesmo caminho após v1 → isso não torna v1 velha naquela sessão; captura posterior na própria sessão torna · Postgres/captura reais.
- [x] V-06h: Decidir proposta pendente após sessão ended/launch_failed → controle de sessão recusa, sem decisão nem mensagem; estado permanece expirada calculado · controller/serviço/Postgres reais.
- [x] V-15a: Excluir Issue com propostas e ciclo apontando para critérios → exclusão conclui e nenhuma proposta órfã permanece · DAO/Postgres reais.

## Critérios de sucesso

- Todas as mini-tarefas marcadas somente após seus comandos passarem e todos os casos atribuídos comprovados.
- API e fila realizam o ciclo proposta → ajuste → aprovação, com versão imutável, exclusão e controle de sessão comprovados.
- Ao fechar a tarefa, executar rtk pnpm --dir packages/api test e rtk pnpm --dir packages/api test:integration uma vez, sem TEST_DATABASE_URL; typecheck API após agrupar edições.
- Não aumentar timeouts nem reduzir workers. Explicar qualquer verificação bloqueada; não descrevê-la como aprovada.

## Registro de execução

- 2026-11-27 · 02.1 — Criados `criteriaBlock.ts` (bloco `flow-dev-criterios`, linha `arquivo:` e caminho da RN-01 por regex de um único segmento) e `criteriaRules.ts` (elegibilidade, estado calculado e ações). Os tipos ficam em `application/terminal/acceptanceCriteria.ts`, um arquivo novo no padrão de `routeSwitch.ts`. `vitest run criteriaBlock.test.ts criteriaRules.test.ts` → 36/36.
- 2026-11-27 · 02.2 — Contrato `criteriaDao.ts`, `drizzleCriteriaDao.ts` + `criteriaReads.ts`, `CriteriaService.propose`. A captura roda na detecção com o caminho como candidato extra (`events.capture(sessionId, "stop", [{ path, skill: "direct-executor" }])`), sem depender de skill ativa, e a proposta só é aceita com versão capturada e sem falha de leitura. O recorder chama os dois detectores, cada um isolado em seu próprio try/catch. `vitest run --config vitest.integration.config.ts test/criteria-propose.test.ts test/criteria-recorder.test.ts` → 11/11. Desvios: `artifactCaptureService.ts` não precisou mudar. A montagem dos detectores saiu para `infra/sessionDetectorParts.ts` (novo), para `sessionWorkerParts.ts` continuar abaixo de 100 linhas. A chave idempotente do descarte usa `messageDerivedKey`, extraída de `routeSwitchDiscardKey.ts`, com outro namespace, para não colidir com o descarte da troca na mesma mensagem. Os textos de descarte ficam em `criteriaPromptCopy.ts` (novo). O bloco também é escondido em `sessionTimelineMerge.ts` (arquivo da 02.4) para provar a V-01h. Suporte em `test/criteria-support.ts`.
- 2026-11-27 · 02.3 — `criteriaDecision.ts`: um update condicionado a pendente, à versão enviada e à ausência de captura mais nova da mesma sessão (`task_artifact_versions.session_id`); a chave é conferida antes de tratar como nova decisão, e a mensagem é inserida na mesma transação. A violação do índice de aprovado único vira `already_decided`. `CriteriaService.decide` valida o ajuste (1..2000, sem só espaços) e recusa sessão encerrada ou que falhou ao abrir. Novos motivos `criteria_decided`, `criteria_changed`, `criteria_adjustment_required` e `criteria_not_found` em `taskErrors.ts`, e seus códigos e textos em `sessionErrorCatalog.ts` (fora da lista, necessário para o mapeamento tRPC). `vitest run --config vitest.integration.config.ts test/criteria-decide.test.ts` → 14/14.
- 2026-11-27 · 02.4 — `CriteriaController`, `tasks.session.decideCriteria` (schema, router e `infra/criteriaComposition.ts`, novo) e a timeline com a entrada `{ type: "acceptance_criteria", id, criteria: CriteriaView, at }`. O discriminante real é `type`; o `kind` da §15 é ilustrativo, e a união existente foi mantida. O conteúdo vem da versão capturada (`criteriaTimelineQueries.ts`, novo), e `countEntries` passou a contar as propostas. No web, `SessionEntry.tsx` ganhou `if (entry.type === "acceptance_criteria") return null;` só para compilar; o cartão real é da task 05. `CriteriaView` não tem `truncated`, porque a captura já limita a 1 MB e o corte visual fica com o cartão. `vitest run --config vitest.integration.config.ts test/criteria-contract.test.ts test/criteria-timeline.test.ts test/session-delivery.test.ts` → 9/9. Os suítes de timeline e de troca de rota seguem com 38/38.
- 2026-11-27 · 02.5 — `directPromptCopy.ts` (novo) concentra o comando do executor, a frase de verificações, a instrução de gravar os critérios (RN-01) e as mensagens de aprovação e ajuste, e assim evita import circular com `terminalPromptCopy.ts`. A abertura direta sem critérios passou a pedir critérios e pausa; com critérios aprovados da decisão vigente, `buildDefaultPrompt` usa `directWithCriteriaInstruction(path)` (`approvedCriteriaPath` em `ApprovedPlanning`/`PromptSource`, lido em `terminalPromptSource.ts`). `ROUTE_SWITCH_CONFIRMED_MESSAGE` agora pede critérios e pausa. O oráculo `DIRECT_COMMAND` de `terminalPromptBuilder.test.ts` foi atualizado porque a REQ-001 muda a abertura. `vitest run terminalPromptBuilder.test.ts` → 12/12; `test/criteria-prompts.test.ts test/route-switch-effective-prompt.test.ts` → 6/6.
- 2026-11-27 · 02.6 — Passo `task_acceptance_criteria` em `deletionPurge.ts` logo após as trocas, com helper `deletionCriteriaPurge.ts` (novo; `drizzleIssueDeletionDao.ts` não precisou mudar). Ele apaga as rodadas e os ciclos com `criteria_id` e depois as propostas, antes dos artefatos e das sessões. `vitest run --config vitest.integration.config.ts test/issue-deletion-criteria.test.ts` → 1/1; `pnpm --dir packages/api typecheck` sem erros.
- Fechamento: `pnpm --dir packages/api test` → 970 passaram. `pnpm --dir packages/api test:integration` (sem TEST_DATABASE_URL) → 1015 passaram e 5 foram pulados. `pnpm --dir apps/web test` → 710 passaram. `tsc --noEmit` do web, depois de `next typegen`, sem erros. Playwright `route-switch.spec.ts` não foi executado: o spec só confere o prefixo `/flow-dev:direct-executor A troca para execução direta foi confirmada.`, que não mudou. Fica para a 05, que é a dona dessa execução.
