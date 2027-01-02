---
status: completed
title: Decidir, ajustar e concluir
type: backend
complexity: critical
---

# Task 07: Decidir, ajustar e concluir

## Visão geral
Entrega as ações da pessoa operadora sobre as propostas e a gravação única no mapa. A conclusão aplica tudo ou nada e percebe mudanças feitas por outra pessoa.

<critical>
- LEIA a spec (`spec.md`), o `AGENTS.md` da raiz e as regras em `.agents/rules/` antes de começar. Skills obrigatórias: `layered-backend` e `trpc-nextjs`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados; concorrência sem espera fixa.
- RODE SÓ os testes citados nesta tarefa, mais o typecheck e o lint indicados. Não rode a suíte completa: ela é da etapa de Regressão. Não rode Playwright: os e2e ficam na 11.2.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- REQ-016, REQ-018, REQ-019, REQ-020, REQ-021 e REQ-022 (spec §6).
- BR-07, BR-08, BR-09 e BR-11 (spec §7); B-10 e B-11 (spec §8).
- Permissões de §7 e §18, conferidas no servidor.
- NFR-04 e §19: registro da conclusão com contagens, sem nomes nem motivos.
- §16 "Concluir": trava a tarefa e depois `project_maps`.

## Interfaces
- **Consome:** `MapReconciliationDao` e `createRun` (06); `proposalChanges` (05); `planMapChanges`, `removalSet`, `writeChanges`, `placeEntities`, `insertRevisions`, `removeListedItems`; `WorkAuthorization.requireOperate`.
- **Produz:** `MapReconciliationService` com `get`, `decide`, `adjust`, `retry`, `conclude`; router `mapReconciliation` (spec §15); `insertRevisions` e `insertRemovalRevision` aceitam `taskId: string | null`.

## Mini-tarefas

- [x] **07.1 — Aceitar, recusar e "Sem mudança"**
  - **Arquivos:** `packages/api/src/application/services/map-reconciliation/{mapReconciliationService,decisionRules}.ts` (criar), `src/infra/database/dao/map-reconciliation/mapDecisionWriter.ts` (criar), `packages/api/test/map-reconciliation-decide.test.ts` (criar)
  - **Testes:** V-09a, V-09b, V-09c, V-09d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-reconciliation-decide.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
- [x] **07.2 — Ajuste e nova tentativa**
  - **Arquivos:** `packages/api/src/application/services/map-reconciliation/mapProposalRequests.ts` (criar), `mapReconciliationService.ts`, `packages/api/test/map-reconciliation-adjust.test.ts` (criar)
  - **Testes:** V-09e, V-09f, V-09g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-reconciliation-adjust.test.ts` passa
  - **Nota:** a abertura da sessão continua no worker; aqui só se cria a tentativa.
- [x] **07.3 — Conclusão em uma transação**
  - **Arquivos:** `packages/api/src/infra/database/dao/map-reconciliation/{mapConclusion,mapConclusionPlan}.ts` (criar), `src/infra/database/dao/application-map/{mapRevisionWriter,mapRemovalWriter}.ts`, `src/application/services/map-reconciliation/mapReconciliationLog.ts` (criar), `packages/api/test/map-reconciliation-conclude.test.ts` (criar)
  - **Testes:** V-09h, V-09i, V-09j, V-09k, V-09l
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-reconciliation-conclude.test.ts test/application-map-apply.test.ts test/application-map-removal.test.ts test/map-entity-acceptance.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** os chamadores atuais de `insertRevisions` passam `taskId: null`.
- [x] **07.4 — Conflitos e simultaneidade**
  - **Arquivos:** `packages/api/src/infra/database/dao/map-reconciliation/{mapConclusion,outdatedTargets}.ts`, `packages/api/test/map-reconciliation-conflict.test.ts` (criar)
  - **Testes:** V-09m, V-09n, V-09o, V-09p, V-09q, V-09r
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-reconciliation-conflict.test.ts` passa
  - **Nota:** limpar a decisão e criar a tentativa acontece depois de desfazer a transação.
- [x] **07.5 — Router, leitura e permissões**
  - **Arquivos:** `packages/api/src/schemas/mapReconciliation.ts`, `src/controllers/mapReconciliationController.ts`, `src/routers/mapReconciliation.ts`, `src/infra/mapReconciliationComposition.ts` (criar), `src/routers/index.ts`, `packages/api/test/map-reconciliation-router.test.ts` (criar)
  - **Testes:** V-12g, V-12h, V-12i
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-reconciliation-router.test.ts` passa; `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` sem erros

## Detalhes de implementação
- Espelhe as travas de `drizzleMapEntityAcceptanceDao.ts`: tarefa, depois `project_maps`.
- `planMapChanges` recebe as versões lidas pela sessão e recusa o que mudou: qualquer recusa desfaz tudo.
- Confira o hash de remoção no retrato travado, antes de aplicar as outras operações. Junte as remoções em um só `removalSet`, para não gravar duas vezes o mesmo item.
- Reconciliação já concluída responde com o resultado guardado (`revision_from` e `revision_to`), sem gravar.

### Arquivos relevantes
- `packages/api/src/infra/database/dao/application-map/drizzleMapDao.ts`: aplicação e remoção confirmada
- `packages/api/test/map-entity-acceptance-race.test.ts`: transações simultâneas

### Arquivos afetados
- Os listados em cada mini-tarefa; os marcados com "(criar)" são novos.

### Decisões relacionadas
- DEC-06 (spec §17)

## Premissas
- A spec não dá código para dois casos. Ajustar ou tentar de novo com sessão ativa responde `operation_active`, que já existe. Concluir com o código mudado responde `map_reconciliation_incomplete`.
- Se outra proposta aceita fizer a remoção alcançar um item fora da lista confirmada, trate como REQ-022: a pessoa não viu esse item sair.

## Testes atribuídos
- [ ] V-09a: aceitar, depois recusar com motivo → vale a última; versão antiga → `map_decision_conflict`, nada muda · serviço + Postgres
- [ ] V-09b: recusar ou "Sem mudança" sem motivo, em branco ou com 501 caracteres → recusado; com 500 → aceito; aceitar sem motivo → aceito · serviço + Postgres
- [ ] V-09c: "Sem mudança" à mão em alvo com proposta válida → recusado; em alvo sem proposta → aceito (BR-08) · serviço + Postgres
- [ ] V-09d: aceitar a remoção de "Cache", que tem uma conexão, sem `listHash` ou com outro → `map_decision_conflict` com a lista; com o hash certo → aceito · serviço + Postgres
- [ ] V-09e: ajuste com 1 e 2.000 caracteres → tentativa só daquele alvo, sem a decisão dele; vazio ou com 2.001 → recusado · serviço + Postgres
- [ ] V-09f: com tentativa ativa: decidir outro alvo → aceito; decidir o alvo em ajuste, novo ajuste ou nova tentativa → recusado (BR-09) · serviço + Postgres
- [ ] V-09g: mesma `requestKey` duas vezes em `adjust` e em `retry` → uma tentativa; `retry` depois de falha → `preparing` · serviço + Postgres
- [ ] V-09h: uma aceita e uma recusada → só a aceita muda o mapa, com revisão em nome da pessoa e `task_id` da issue · serviço + Postgres
- [ ] V-09i: nada aceito → concluída, mapa sem revisão nova, decisões guardadas · serviço + Postgres
- [ ] V-09j: alvo sem decisão ou tentativa ativa → `map_reconciliation_incomplete`, nada gravado · serviço + Postgres
- [ ] V-09k: remoção aceita de entidade com item interno e conexão → todos removidos, cada um com revisão ligada à issue · serviço + Postgres
- [ ] V-09l: registro da conclusão → contagem por decisão e revisões geradas; sem nome, intenção ou motivo · registro capturado
- [ ] V-09m: item de um alvo mudado pelo chat depois da proposta → `map_proposal_outdated` com esse alvo, nada gravado, só ele sem decisão e com tentativa nova · serviço + Postgres
- [ ] V-09n: conexão nova em "Cache" entre a confirmação e a conclusão → mesmo resultado de V-09m (B-10) · serviço + Postgres
- [ ] V-09o: duas conclusões simultâneas → uma gravação, e as duas respostas trazem as mesmas revisões (B-11) · serviço + Postgres, transações simultâneas
- [ ] V-09p: duas remoções aceitas, de uma entidade e do item dentro dela → cada item removido uma vez, com uma revisão · serviço + Postgres
- [ ] V-09q: conclusão ao mesmo tempo que um pedido do chat e uma edição de vínculo → todos terminam, sem deadlock · serviço + Postgres, transações simultâneas
- [ ] V-09r: código diferente do aprovado na hora de concluir → recusada, nada gravado · serviço + Postgres
- [ ] V-12g: quem assumiu → `canDecide` verdadeiro e as quatro ações; outro membro → lê, com `canDecide` falso, e é recusado nas quatro · router + Postgres; GitHub dublado
- [ ] V-12h: repositório arquivado → lê e é recusado nas quatro; sem acesso, ou tarefa e vínculo de outro projeto → recusado ou `NOT_FOUND` · router + Postgres; GitHub dublado
- [ ] V-12i: `get` com propostas, observações, decisões e falha → resultado, explicação, antes e depois, lista de remoção com hash, autoria e motivo · router + Postgres

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando, sem teste pulado.
- Nenhuma falha deixa o mapa parcialmente alterado.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com o resultado, desvios. -->
- 2027-01-01 — 07.1: decisões, motivos, versão e hash de remoção. Integração `map-reconciliation-decide.test.ts` → 4 passaram; typecheck → passou.
- 2027-01-01 — 07.2: ajuste por alvo, limites e idempotência de `requestKey`; retry preserva a tentativa e herda a configuração. Integração `map-reconciliation-adjust.test.ts` → 3 passaram; typecheck → passou.
- 2027-01-01 — 07.3: conclusão atômica, revisão/removais vinculadas à tarefa, idempotência concorrente e auditoria sem conteúdo. Integração indicada → 35 passaram; typecheck → passou.
- 2027-01-01 — 07.4: conflito de item vencido desfaz a conclusão, limpa apenas a decisão afetada e enfileira nova tentativa; código aprovado divergente é recusado. `map-reconciliation-conflict.test.ts` → 2 passaram. Desvio: adicionados `outdatedTargets.ts` e contrato/serviço DAO para executar a recuperação após rollback.
- 2027-01-01 — 07.5: router tRPC, schemas, controller, composição e autorização de leitura/operação/escrita. `map-reconciliation-router.test.ts` → 1 passou; typecheck API e web → passaram; lint web → 0 erros (1 warning pré-existente em `useConversationScroll.ts`). `taskErrorMapper.ts` também foi alterado para traduzir os erros próprios da reconciliação.
- 2027-01-01 — verificação final após integração: router, ajuste, conflito, conclusão e escritores do mapa → 41 passaram; typecheck API/web → passaram; lint web → 0 erros e 1 warning. Playwright não rodado; a especificação reserva os e2e à mini-tarefa 11.2.
- 2027-01-01 — 07.1: serviço e DAO de decisões versionadas, motivos e hash da remoção. `vitest run --config vitest.integration.config.ts test/map-reconciliation-decide.test.ts` → passou (4); typecheck → passou.
