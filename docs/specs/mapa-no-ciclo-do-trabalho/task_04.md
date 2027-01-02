---
status: completed
title: Entrega do contexto às etapas
type: backend
complexity: high
---

# Task 04: Entrega do contexto às etapas

## Visão geral
Faz o contexto chegar a toda sessão nova de BR-01, ao planejamento e à sessão que continua outra na troca de conta. Expõe as versões e as entregas para a tela.

<critical>
- LEIA a spec (`spec.md`), o `AGENTS.md` da raiz e as regras em `.agents/rules/` antes de começar. Skills obrigatórias: `layered-backend` e `trpc-nextjs`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados; concorrência sem espera fixa.
- RODE SÓ os testes citados nesta tarefa, mais o typecheck e o lint indicados. Não rode a suíte completa: ela é da etapa de Regressão. Não rode Playwright: os e2e ficam na 11.2.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- REQ-001, REQ-006, REQ-008 e REQ-009 (spec §6); BR-01.
- B-05, B-07 e B-15 (spec §8).
- NFR-04: registros sem nomes, intenções nem texto; §19: tarefa, finalidade, versão, bytes, alvos e ausências.
- Não muda (§9): pedidos de issue sem vínculo, corte do texto em 20.000 caracteres e limites de anexos.

## Interfaces
- **Consome:** `MapContextService`, `mapContextFile` (03); `SessionPrepareStep.run`, `AttachmentFileStore.writeSessionFile`, `readPlanningInput`, `buildPlanningPrompt`, `DrizzleSessionSuccessionDao.succeed`.
- **Produz:** `SessionMapContext.deliver(session, attachmentsDir): Promise<string | null>` (caminho do arquivo); `appendMapContextSection(prompt, path)`; `PlanningDispatch.mapContext: string | null`; router `mapContext` com `byTask` e `content` (spec §15).

## Mini-tarefas

- [x] **04.1 — Arquivo no preparo da sessão**
  - **Arquivos:** `packages/api/src/application/services/terminal/{terminalOpenSteps,sessionLauncher}.ts`, `src/application/services/map-context/{sessionMapContext,mapContextPurposes,mapContextPrompt,mapContextLog}.ts` (criar), `src/infra/{mapContextComposition.ts (criar),terminalComposition.ts}`, `packages/api/test/map-context-session.test.ts` (criar)
  - **Testes:** V-02a, V-02b, V-02c, V-02d, V-02e, V-02f, V-02g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-context-session.test.ts test/terminal-open.test.ts test/terminal-open-attachments.test.ts test/work-account-open.test.ts test/review-session-launcher.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** a falha segue o caminho de `SessionPrepareStep.fail`, como a dos anexos.
- [x] **04.2 — Ligações ausentes na pasta**
  - **Arquivos:** `packages/api/src/application/services/map-context/missingGuides.ts` (criar), `sessionMapContext.ts`, `packages/api/test/map-context-missing.test.ts` (criar)
  - **Testes:** V-04d, V-04e, V-04f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-context-missing.test.ts test/map-context-session.test.ts` passa
  - **Nota:** confira a existência com `FsCheckoutFileReader`, que já impede sair da pasta.
- [x] **04.3 — Contexto no planejamento**
  - **Arquivos:** `packages/api/src/infra/database/dao/tasks/planningWorkerInput.ts`, `planningMapContext.ts` (criar), `src/application/services/tasks/planningContracts.ts`, `src/infra/planning/planningPrompt.ts`, `localPlanningGateway.test.ts`, `packages/api/test/planning-map-context.test.ts` (criar)
  - **Testes:** V-03a, V-03b, V-03c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/infra/planning/localPlanningGateway.test.ts` passa; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/planning-map-context.test.ts test/planning-worker.test.ts test/planning-worker-more.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** o contexto fica fora de `buildSourcePlanningInput`, que calcula o hash de entrada.
- [x] **04.4 — Entrega à sessão sucessora**
  - **Arquivos:** `packages/api/src/infra/database/dao/terminal/drizzleSessionSuccessionDao.ts`, `src/infra/database/dao/map-context/successorDelivery.ts` (criar), `packages/api/test/map-context-succession.test.ts` (criar)
  - **Testes:** V-04g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-context-succession.test.ts test/session-succession-dao.test.ts test/session-succession-owners.test.ts` passa
  - **Nota:** copie a entrega na mesma transação da sucessão.
- [x] **04.5 — Consulta das versões**
  - **Arquivos:** `packages/api/src/schemas/mapContext.ts`, `src/controllers/mapContextController.ts`, `src/routers/mapContext.ts` (criar), `src/routers/index.ts`, `src/infra/database/dao/map-context/mapContextHistory.ts`, `packages/api/test/map-context-router.test.ts` (criar)
  - **Testes:** V-04h, V-12e, V-12f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-context-router.test.ts` passa; `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` sem erros

## Detalhes de implementação
- `SessionPrepareStep` é criado em `SessionLauncher`; a dependência nova entra por `LaunchDeps` e por `terminalComposition.ts`.
- Use uma lista de finalidades permitidas (BR-01), para que uma finalidade nova comece sem contexto de propósito, e não por esquecimento: o tipo deve exigir a escolha.
- Ordem no preparo: anexos, contexto, `writePrompt`, entrega, `markPrepared`.

### Arquivos relevantes
- `packages/api/src/application/services/terminal/sessionAttachmentDelivery.ts`: gravação na pasta da sessão
- `packages/api/test/session-succession-support.ts`: mundo da sucessão

### Arquivos afetados
- Os listados em cada mini-tarefa; os marcados com "(criar)" são novos.

### Decisões relacionadas
- DEC-01 e DEC-03 (spec §17)

## Premissas
- P-04 da spec: QA e Regressão recebem o contexto.

## Testes atribuídos
- [ ] V-02a: spec, geração de tarefas, execução direta e do plano, Revisão, revisão da execução, QA, Regressão e suas correções → arquivo `contexto/anexos/mapa-contexto.md` e caminho no pedido · preparo + pasta temporária + Postgres
- [ ] V-02b: Publicação, Teste manual e `map_reconciliation` → sem arquivo, sem seção e sem entrega · preparo + pasta temporária + Postgres
- [ ] V-02c: pedido no limite de 20.000 caracteres → texto da issue idêntico ao de hoje, com a seção do contexto depois dele · preparo + pasta temporária
- [ ] V-02d: issue sem vínculo → pedido idêntico, byte a byte, sem arquivo e sem linha nova no banco · preparo + pasta temporária + Postgres
- [ ] V-02e: falha ao gravar o arquivo → sessão em `launch_failed`, pasta descartada e nenhuma entrega · preparo + Postgres; armazenamento que falha
- [ ] V-02f: anexos no limite de quantidade e de tamanho, com contexto → sessão abre com todos · preparo + pasta temporária
- [ ] V-02g: registro da entrega → tarefa, finalidade, versão, bytes, alvos e ausências; não contém nome, intenção nem texto do contexto · registro capturado
- [ ] V-04d: skill ligada e inexistente na pasta → sessão abre, arquivo diz "não encontrado nesta pasta", a entrega guarda a ausência e o texto da versão não muda · serviço + pasta temporária + Postgres
- [ ] V-04e: a mesma skill existente na pasta de outra sessão → mesma versão, sem ausência nessa entrega · serviço + pasta temporária + Postgres
- [ ] V-04f: rule em dois caminhos: um existe → presente; nenhum existe → ausente uma vez (B-05) · serviço + pasta temporária
- [ ] V-03a: planejamento e sessão seguinte sem mudança → mesma versão e mesmo texto · DAO + prompt + Postgres; agente dublado
- [ ] V-03b: planejamento com ligações → "não conferido" e entrega ligada à operação (B-07) · DAO + prompt + Postgres; agente dublado
- [ ] V-03c: issue sem vínculo → prompt idêntico; com vínculo → `inputHash` igual ao de antes do vínculo · DAO + prompt + Postgres
- [ ] V-04g: troca automática de conta → a sucessora tem entrega da mesma versão, mesmo que uma ligação tenha mudado no meio (B-15) · DAO + Postgres
- [ ] V-04h: planejamento e spec feitos → `byTask` traz a versão 1 com as duas etapas, datas e ausências; `content` devolve o texto · router + Postgres
- [ ] V-12e: membro e repositório arquivado → leem; sem acesso ao projeto → recusado nos dois procedimentos · router + Postgres
- [ ] V-12f: tarefa de outro projeto ou versão inexistente → `NOT_FOUND` · router + Postgres

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando, sem teste pulado.
- Nenhuma finalidade de BR-01 abre sem contexto quando a issue tem vínculo.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com o resultado, desvios. -->
- **04.1 (2027-01-01):** `SessionPrepareStep` grava o arquivo do contexto depois dos anexos, acrescenta a orientação ao pedido e registra a entrega sem conteúdo sensível; finalidades fora de BR-01 não montam contexto. Integração passou (5 arquivos, 25 testes); após ampliar as asserções, `map-context-session.test.ts` passou isolado (7 testes).
- **04.2 (2027-01-01):** confere cada caminho e alias com `FsCheckoutFileReader`, marca ausências no arquivo e guarda só os caminhos na entrega. Integração passou (2 arquivos, 6 testes).
- **04.3 (2027-01-01):** planejamento compartilha a versão, recebe o arquivo não conferido e registra a entrega na operação sem incluir o mapa no `inputHash`; issue sem vínculo continua com contexto nulo. Teste unitário passou (8 testes), integração passou (3 arquivos, 19 testes) e typecheck API passou.
- **04.4 (2027-01-01):** na transação de sucessão, copia a entrega da versão mais recente e as ausências para a nova sessão. Integração passou (3 arquivos, 11 testes).
- **04.5 (2027-01-01):** endpoints `mapContext.byTask` e `mapContext.content` autorizam leitura por projeto, exibem versões/entregas e mantêm o conteúdo por número. Router passou (3 testes), typechecks de API e web passaram e `pnpm lint` passou sem erros (um aviso existente em `useConversationScroll.ts`).
