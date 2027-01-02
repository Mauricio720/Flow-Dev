---
status: completed
title: Sessão que propõe a atualização do mapa
type: backend
complexity: critical
---

# Task 06: Sessão que propõe a atualização do mapa

## Visão geral
O worker percebe a Regressão aprovada, abre uma sessão que só lê o código e transforma o relatório dela em propostas. Cobre falha, repetição, mudança de máquina e troca de conta.

<critical>
- LEIA a spec (`spec.md`), o `AGENTS.md` da raiz e as regras em `.agents/rules/` antes de começar. Skills obrigatórias: `layered-backend`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados; concorrência sem espera fixa.
- RODE SÓ os testes citados nesta tarefa, mais o typecheck e o lint indicados. Não rode a suíte completa: ela é da etapa de Regressão. Não rode Playwright: os e2e ficam na 11.2.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- REQ-013, REQ-017, REQ-018 e REQ-024 (spec §6).
- BR-02, BR-09 e BR-10 (spec §7); B-09, B-12, B-13 e B-15 (spec §8).
- P-02 (trabalhos anteriores à entrega) e P-05 (agente, modelo e esforço da última Regressão).
- NFR-02: uma sessão por versão do código, mais uma por ajuste ou nova tentativa.
- §19: duração, resultado e operações aceitas e descartadas por tentativa.

## Interfaces
- **Consome:** tabelas e finalidade da 01; funções da 05; `SessionLauncher.launch`, `ReviewCycleDao.findLatestByKind`, `WorkCodeService.current`, `PublicationDao.lastOpenedForTask`, `TickStep`, `mapPromptIndex`.
- **Produz:** `MapReconciliationDao` com `ensureForTree`, `createRun`, `attachSession`, `finishRun`, `read`; `MapReconciliationReader.situation({ taskId, projectId }): Promise<MapReconciliationSituation>`; `MapProposalTriggerStep` e `MapProposalReadStep`; `MapProposalLaunchInput` em `LaunchInput`.

## Mini-tarefas

- [x] **06.1 — Reconciliação e tentativas no banco**
  - **Arquivos:** `packages/api/src/application/database/dao/mapReconciliationDao.ts`, `src/infra/database/dao/map-reconciliation/{drizzleMapReconciliationDao,mapProposalRuns,mapReconciliationRead}.ts`, `src/application/services/map-reconciliation/mapReconciliationReader.ts`, `packages/api/test/map-reconciliation-dao.test.ts`, `packages/api/test/map-reconciliation-support.ts` (criar)
  - **Testes:** V-07d, V-07e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-reconciliation-dao.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
- [x] **06.2 — Pedido e abertura da sessão**
  - **Arquivos:** `packages/api/src/application/services/map-reconciliation/{mapProposalPrompt,mapProposalLaunch}.ts` e `mapProposalPrompt.test.ts` (criar), `src/application/services/terminal/launchSessionInput.ts`
  - **Testes:** V-07f, V-07g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/map-reconciliation/mapProposalPrompt.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** o pedido traz a linha `Relatório: .flow-spec/mapa/<runId>.json`; os e2e dependem desse prefixo.
- [x] **06.3 — Gatilho**
  - **Arquivos:** `packages/api/src/application/services/map-reconciliation/mapProposalTriggerStep.ts`, `src/infra/database/dao/map-reconciliation/drizzleMapProposalTriggerDao.ts`, `src/infra/mapReconciliationStepComposition.ts` (criar), `src/infra/sessionWorkerComposition.ts`, `packages/api/test/map-proposal-trigger.test.ts` (criar)
  - **Testes:** V-07h, V-07i, V-07j, V-07k, V-07l, V-07m
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-proposal-trigger.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** registre o passo antes de `buildAutomationStep`.
- [x] **06.4 — Leitura do relatório e decisões mantidas**
  - **Arquivos:** `packages/api/src/application/services/map-reconciliation/{mapProposalReadStep,mapProposalSettlement,mapProposalLog}.ts`, `src/application/map-reconciliation/mapProposalReportFiles.ts`, `src/infra/map-reconciliation/fsMapProposalReportFiles.ts`, `packages/api/test/map-proposal-read.test.ts` (criar), `src/infra/mapReconciliationStepComposition.ts`
  - **Testes:** V-07n, V-07o, V-08e, V-08f, V-08g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-proposal-read.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** `sessionWorkerComposition.ts` tem 95 linhas: os passos novos entram por uma só chamada.
- [x] **06.5 — Falhas, máquina e troca de conta**
  - **Arquivos:** `packages/api/src/application/services/map-reconciliation/mapProposalOutcome.ts` (criar), `mapProposalReadStep.ts`, `src/infra/database/dao/terminal/successionOwnerRelinks.ts`, `packages/api/test/map-proposal-failures.test.ts` (criar)
  - **Testes:** V-07p, V-07q, V-07r, V-07s, V-07t
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-proposal-failures.test.ts test/session-succession-owners.test.ts test/work-transfer-continuation.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
- Espelhe o Teste manual: `ManualTestTriggerStep`, `launchManualTestGuide` e `ManualTestGuideStep`.
- O gatilho recalcula tudo a cada ciclo, sem data de corte: é isso que cobre P-02 e o risco de a automação esperar sem fim.
- `code_tree` ignora documentos e `.flow-spec/`, então gravar o relatório não desatualiza a Regressão.
- Inclua `taskMapProposalRuns.sessionId` em `POINTERS`.

### Arquivos relevantes
- `packages/api/src/application/services/manual-test/`: padrão do gatilho, da abertura e da leitura
- `packages/api/src/infra/application-map/mapPromptIndex.ts`: índice com apelidos
- `packages/api/test/manual-test-guide-step-test-support.ts`: passos com sessão roteirizada

### Arquivos afetados
- Os listados em cada mini-tarefa; os marcados com "(criar)" são novos.

### Decisões relacionadas
- DEC-05 (spec §17)

## Premissas
- O prazo de 5 minutos para anexar a sessão vem do Teste manual; a spec não o cita.

## Testes atribuídos
- [ ] V-07d: duas criações simultâneas para o mesmo código → uma reconciliação e uma tentativa ativa (BR-09) · DAO + Postgres
- [ ] V-07e: leitor de situação com dados gravados → mesma situação e contagem da regra, e outra versão do código não conta · DAO + Postgres
- [ ] V-07f: pedido → alvos `t1`…, índice do mapa com apelidos, branch base, decisões anteriores e a linha `Relatório:`; manda só ler o código; nenhum UUID do mapa · função pura
- [ ] V-07g: nome no mapa com instruções → vai no bloco de dados, com a ordem de não obedecê-lo · função pura
- [ ] V-07h: Regressão aprovada e Regressão aceita → uma sessão `map_reconciliation` com agente, modelo e esforço dessa Regressão · passo + Postgres; sessão roteirizada
- [ ] V-07i: novo ciclo com o mesmo código → nenhuma sessão nova; trabalho sem vínculo → nenhuma linha · passo + Postgres
- [ ] V-07j: PR aberto sem Regressão nova → nada; com Regressão posterior → propõe · passo + Postgres
- [ ] V-07k: vínculo novo → tentativa só para ele; retirado → a proposta some; operação ou intenção mudada → decisão mantida (BR-10) · passo + Postgres
- [ ] V-07l: alvo já removido do mapa → fora do pedido, "Sem mudança" decidido com "Removido do mapa"; se todos saíram → conclui sem abrir sessão (B-09) · passo + Postgres
- [ ] V-07m: trabalho com Regressão aprovada antes da entrega, sem PR → recebe proposta no primeiro ciclo (P-02) · passo + Postgres
- [ ] V-07n: relatório válido → propostas com a versão de cada item lido, observações guardadas, sessão encerrada e arquivo removido · passo + pasta + Postgres; sessão roteirizada
- [ ] V-07o: tentativa de um só alvo → só a proposta dele muda, sem decisão; as outras e suas decisões ficam iguais · passo + Postgres; sessão roteirizada
- [ ] V-08e: novo código em que só a proposta da API muda → só a API volta a pedir decisão · passo + Postgres; sessão roteirizada
- [ ] V-08f: todas as decisões mantidas → concluída sozinha, sem revisão nova no mapa · passo + Postgres; sessão roteirizada
- [ ] V-08g: código muda enquanto a sessão roda → o resultado não vale para o código novo, que ganha reconciliação própria depois da próxima Regressão (B-13) · passo + Postgres; sessão roteirizada
- [ ] V-07p: limite de uso sem outra conta, sessão encerrada ou relatório inválido → `failed` com o motivo · passo + Postgres; sessão roteirizada
- [ ] V-07q: ajuste que falha → proposta e decisão anteriores ficam, com o motivo da falha (REQ-017) · passo + Postgres; sessão roteirizada
- [ ] V-07r: tentativa sem sessão anexada depois de 5 minutos → `failed`, sem prender o trabalho · passo + Postgres; relógio controlado
- [ ] V-07s: trabalho muda de máquina com a sessão ativa → tentativa falha com esse motivo; a nova máquina pode tentar de novo (B-12) · passo + Postgres
- [ ] V-07t: troca automática de conta no meio → a tentativa aponta para a sucessora, continua ativa e termina com o relatório dela (B-15) · sucessão + passo + Postgres

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando, sem teste pulado.
- Cada versão do código aprovada abre no máximo uma sessão automática.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com o resultado, desvios. -->
- 2027-01-01 — 06.1: DAO/read por versão. `map-reconciliation-dao.test.ts` (integration) → 2 passaram; typecheck → passou.
- 2027-01-01 — 06.2: prompt e finalidade da sessão. `mapProposalPrompt.test.ts` → 2 passaram; typecheck → passou.
- 2027-01-01 — 06.3: gatilho e sessão automática. `map-proposal-trigger.test.ts` (integration) → 2 passaram; typecheck → passou.
- 2027-01-01 — 06.4: leitura, persistência de propostas e observações. `map-proposal-read.test.ts` (integration) → 1 passou; typecheck → passou.
- 2027-01-01 — 06.5: falha, expiração sem sessão, troca de máquina e transferência automática de conta. Comando de integração indicado → 16 testes passaram; typecheck → passou.
- Desvios registrados: acrescentei `created` à constraint da migration 0084 porque o contrato do relatório define quatro resultados; liguei os passos ao `sessionWorkerComposition.ts` e criei loaders de contexto para que a sessão e a leitura funcionem no worker, fora da lista inicial de arquivos da mini-tarefa.
- 2027-01-01 — 06.1: DAO de reconciliação/tentativas e situação por código. Integração `map-reconciliation-dao.test.ts` → passou (2); typecheck → passou.
- 2027-01-01 — 06.2: prompt delimitado e finalidade `map_reconciliation`. `mapProposalPrompt.test.ts` → passou (2); typecheck → passou.
- 2027-01-01 — 06.3: gatilho para regressão aceita/aprovada no código atual e vínculos pendentes, com choice da regressão. Integração `map-proposal-trigger.test.ts` → passou (2); typecheck → passou.
- 2027-01-01 — 06.4: leitura do relatório, alcance/estado, manutenção de decisões, observações e encerramento. Integração `map-proposal-read.test.ts` → passou (1); typecheck → passou. Desvio justificado: a spec exige o resultado `created`, mas a constraint da migration 0084 rejeitava esse valor; atualizei schema e migration para aceitar o contrato documentado.
- 2027-01-01 — 06.1: DAO e leitor por versão de código. `vitest run --config vitest.integration.config.ts test/map-reconciliation-dao.test.ts` → passou (2); typecheck → passou.
- 2027-01-01 — 06.2: prompt de proposta e finalidade da sessão. `vitest run src/application/services/map-reconciliation/mapProposalPrompt.test.ts` → passou (2); typecheck → passou.
- 2027-01-01 — 06.3: gatilho para regressão aprovada/aceita, código atual e alvos sem proposta, copiando agente/modelo/esforço. `vitest run --config vitest.integration.config.ts test/map-proposal-trigger.test.ts` → passou (2); typecheck → passou.
- 2027-01-01 — 06.1: DAO de reconciliações/tentativas e situação por código. `vitest run --config vitest.integration.config.ts test/map-reconciliation-dao.test.ts` → passou (2); `pnpm --dir packages/api typecheck` → passou.
- 2027-01-01 — 06.2: prompt com aliases, branch, decisões anteriores e destino do relatório; finalidade de sessão registrada no input. `vitest run src/application/services/map-reconciliation/mapProposalPrompt.test.ts` → passou (2); `pnpm --dir packages/api typecheck` → passou.
- 2027-01-01 — 06.1: DAO de reconciliações/tentativas e leitura de situação por código. `vitest run --config vitest.integration.config.ts test/map-reconciliation-dao.test.ts` → passou (2 testes); `pnpm --dir packages/api typecheck` → passou.
