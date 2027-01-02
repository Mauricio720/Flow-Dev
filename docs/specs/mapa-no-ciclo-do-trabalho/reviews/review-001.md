---
title: "Revisão de conformidade 001: Contexto do mapa para os agentes e reconciliação antes de publicar"
type: backend
complexity: critical
verdict: REPROVADO
lotes: 7
---

# Revisão de conformidade 001: Contexto do mapa para os agentes e reconciliação antes de publicar

> **Data:** 2027-01-01 · **Escopo:** feature inteira, mudanças não commitadas em `flow/issue-92` · **Intervalo:** `1a0313a...árvore de trabalho`
> **Spec:** `docs/specs/mapa-no-ciclo-do-trabalho/spec.md`, `_tasks.md`, `task_01.md` a `task_11.md` · **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment`, `software-testing`

Caminhos abreviados neste relatório: `api/` = `packages/api/`, `web/` = `apps/web/`.

## Veredito: REPROVADO

A entrega do contexto, as ligações, o bloqueio da publicação e a automação estão no lugar. O problema está na reconciliação: a conclusão pode gravar a mudança no item errado do mapa (B-1), passar por cima de uma mudança feita pelo chat (B-2) e remover uma entidade sem confirmação (B-3). Também faltam a manutenção das decisões entre versões do código (B-4) e o tratamento de alvo já removido (B-7). Os testes passam porque não exercitam esses casos (I-6).

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 10 | 8 | 4 | 3 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web lint` | exit 0 · 0 erros, 1 aviso (`'Follow' is defined but never used`) | ✅ |
| `vitest run` em `packages/api`: testes unitários criados ou alterados, mais `services/automation` e `services/publication` | exit 0 · 33 arquivos, 234 testes | ✅ |
| `vitest run --config vitest.integration.config.ts`: testes de integração criados ou alterados, mais os de mapa, publicação, automação, sucessão, exclusão e Skill Human ligados aos arquivos alterados | exit 0 · 50 arquivos, 203 testes | ✅ |
| `vitest run` em `apps/web`: testes criados ou alterados, mais os de publicação e ligações | exit 0 · 16 arquivos, 81 testes | ✅ |
| `pnpm --dir apps/web e2e:prepare` e Playwright com `map-work-cycle`, `map-linked-issues`, `application-map`, `publication` e `automation`, em um só comando | exit 0 · 9 testes passaram em 2,4 min, sem repetição | ✅ |
| `scan_diff.py --repo . --worktree --max-lines 100` | 245 arquivos, 73 de teste, nenhuma dependência nova, 7 arquivos longos | M-1 |
| `git diff HEAD --check` | sem saída | ✅ |
| Script descartável em `/tmp`, com as funções reais do repositório e dados montados (sondas A a K) | defeitos reproduzidos em B-1, B-2, B-3, B-5, B-6, B-10, I-2, I-3 e I-7 | ❌ |

As suítes completas não rodaram: pertencem à etapa de Regressão. As sondas não deixaram arquivo no repositório. Cada achado diz se foi **reproduzido** por sonda ou **lido** no código.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001, BR-01 | ✅ | `map-context-session.test.ts` V-02a, V-02b e "BR-01"; `planning-map-context.test.ts` V-03a |
| REQ-002 | ✅ | `mapContextContent.test.ts` |
| REQ-003 | 🟡 | O alvo volta à revisão do vínculo; as conexões não (I-3) |
| REQ-004 | ✅ | `mapAtRevision.test.ts`; aviso em `mapContextContent.test.ts` |
| REQ-005 | ✅ | `mapContextContent.test.ts:43` |
| REQ-006 | ✅ | `map-context-session.test.ts:49` (V-02c) |
| REQ-007 | ✅ | `map-context.test.ts:22` (V-04b) |
| REQ-008 | 🟡 | A sessão abre e a ausência é registrada; o texto pode marcar o caminho errado (I-7) |
| REQ-009 | ✅ | `map-context-router.test.ts:14`; `WorkMapContext.test.tsx` |
| REQ-010, REQ-011, REQ-012, BR-03 | ✅ | `map-guides.test.ts`, `map-guides-router.test.ts`, `EntityGuides.test.tsx`, `GuidePicker.test.tsx` |
| REQ-013 | 🟡 | Abre sozinha (`map-proposal-trigger.test.ts:13`), mas pode reabrir a cada ciclo (B-5) e o pedido não explica o formato (B-8) |
| REQ-014 | 🟡 | Exibido na tela; o antes e depois usa apelidos que mudam de dono (B-1) |
| REQ-015 | 🟡 | A observação não diz qual era a mudança (I-2) |
| REQ-016 | 🟡 | O ajuste pode devolver a decisão antiga (I-4) |
| REQ-017 | ✅ | `MapProposalAdjust.test.tsx:27`; `finishRun` não toca em propostas |
| REQ-018 | 🟡 | Cobre a falha da sessão; não cobre o alvo omitido do relatório (B-5) |
| REQ-019 | ✅ | `map-reconciliation-decide.test.ts:11`; `MapProposalDecision.test.tsx` |
| REQ-020 | ❌ | Remoção aceita sem confirmação quando o resultado declarado não é `removed` (B-3) |
| REQ-021 | 🔀 | Grava de uma vez, mas pode gravar no item errado (B-1) |
| REQ-022 | 🔀 | Só confere a versão do alvo; marca todos os aceitos quando o plano recusa algo (B-2) |
| REQ-023 | ✅ | `publication-map-reconciliation.test.ts:35` (V-10e) |
| REQ-024, BR-06 | ❌ | Nada é herdado entre versões do código nem concluído sozinho (B-4) |
| REQ-025 | ✅ | `application-map-history.test.ts:25`; `MapInspector.test.tsx:58` |
| REQ-026, REQ-027 | ✅ | `automation-map-reconciliation.test.ts` V-11f e V-11g; `automationMapDecision.test.ts` |
| BR-02 | ✅ | `reconciliationRules.test.ts`; `publication-map-reconciliation.test.ts` V-10f |
| BR-04 | 🟡 | Conexão que chega ao alvo é descartada; conexão entre dois alvos aparece nos dois (I-2) |
| BR-05 | ❌ | O estado é calculado e jogado fora (B-6) |
| BR-07, BR-08 | ✅ | `map-reconciliation-decide.test.ts:19` e `:26` |
| BR-09 | ✅ | Índice único parcial; `map-reconciliation-dao.test.ts:12`. Falta teste de decidir outro alvo (I-6) |
| BR-10 | ❌ | Vínculo novo depois de concluir não reabre (B-9) |
| BR-11 | ✅ | `map-reconciliation-conclude.test.ts:35` |
| B-01 a B-04 | ✅ | `mapAtRevision.test.ts`, `mapContextLimit.test.ts`, `mapContextContent.test.ts` |
| B-05, B-06, B-07 | ✅ | `map-context-missing.test.ts:44`; `map-guides.test.ts:25` e `:42`; `planning-map-context.test.ts:13` |
| B-08 | 🟡 | Mudança fora do alcance vira observação; alvo omitido repete a sessão (B-5) |
| B-09 | ❌ | Nenhum código trata alvo removido; `grep -rn "Removido do mapa" packages/api/src` não traz nada (B-7) |
| B-10 | 🟡 | O hash é conferido na conclusão, só quando houve confirmação (B-3); sem teste (I-6) |
| B-11 | 🟡 | Uma gravação só; a segunda resposta traz revisões erradas em produção (I-1) |
| B-12 | ❌ | Ajuste em andamento fica preso ao trocar de máquina (B-10) |
| B-13 | 🟡 | Concluir com outro código é recusado; falta o que depende de B-4 |
| B-14 | ✅ | `EntityGuides.test.tsx:48`, `WorkMapContext.test.tsx:46`, `MapReconciliationSection.test.tsx:48` |
| B-15 | ✅ | `map-context-succession.test.ts:9`; `session-succession-owners.test.ts`, caso "B-15" |
| NFR-01 | ✅ | `map-context-volume.test.ts:10` |
| NFR-02 | ❌ | Uma sessão nova por ciclo do worker com o mesmo código (B-5) |
| NFR-03 | ✅ | Testes de teclado e anúncio em `GuidePicker`, `MapProposalDecision` e `MapRemovalConfirm` |
| NFR-04 | ✅ | Os registros não levam nomes nem motivos; faltam contagens de §19 (I-5) |
| DEC-01 a DEC-04 | ✅ | `terminalOpenSteps.ts`, `mapAtRevision.ts`, `drizzleMapContextDao.ts`, `map_entity_guides` |
| DEC-05 | 🟡 | Sessão própria e presa ao `code_tree`; pedido incompleto (B-8) |
| DEC-06 | 🔀 | Uma transação, sem as versões lidas que §16 "Concluir" 3 exige (B-2) |
| Não muda 1 a 6 (§9) | ✅ | `map-context-session.test.ts:40`; `planning-map-context.test.ts:31`; `publicationRules.test.ts`; `publication-map-reconciliation.test.ts:47`; `skill-human-list.test.ts` |
| §14 e §20 | ✅ | `map-work-cycle-migration.test.ts:41`; `issue-deletion-map-cycle.test.ts:9`. Casos do banco incompletos (I-6) |
| Fora de escopo (§4) | ✅ | Nenhum item excluído foi construído |
| §24, documentos | ✅ | `arquitetura.md:241` (DEC-14) e DEC-13 reposta; `PRODUCT.md` atualizado |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máximo de 100 linhas por `.ts` (`code-standards.md`, File Size) | ❌ | M-1 |
| Máximo de 30 linhas por função (Function and Method Size) | ❌ | `readMapContext`, 40 linhas (M-1) |
| Máximo de 3 parâmetros (Parameters) | ❌ | `setPreviousState`, 4 parâmetros (M-1) |
| Sem comentários, sem segredos no código | ✅ | Nenhum caso no diff |
| `application/` não depende de `infra/` (skill `layered-backend`) | ❌ | 5 arquivos (I-8) |
| tRPC e estrutura do Next.js (skills `trpc-nextjs`, `nextjs-folder-structure`) | ✅ | Routers finos; componentes e hooks dentro da feature |
| E2E independentes, localizadores acessíveis, sem produção (`e2e-testing.md`) | ✅ | `map-work-cycle.spec.ts` |

## Achados

### task_06 e task_07 — proposta e conclusão

### B-1 (Bloqueante) — A conclusão pode mudar o item errado do mapa
- **Onde:**
  - `api/src/infra/database/dao/map-reconciliation/mapConclusionReferences.ts:6` — refaz os apelidos com o mapa e os vínculos do momento
  - `api/src/infra/database/dao/map-reconciliation/mapConclusion.ts:22` — "const references = conclusionReferences(snapshot, links)"
  - `api/src/infra/database/dao/map-reconciliation/mapProposalRemoval.ts:17` — mesma releitura na tela e na lista de remoção
  - `api/src/infra/database/dao/map-reconciliation/mapReconciliationView.ts:33`
  - `api/src/infra/map-reconciliation/mapProposalReadContextLoader.ts:19` — refaz os apelidos ao ler o relatório
  - `api/src/infra/map-reconciliation/mapProposalContextLoader.ts:21` — apelidos enviados à sessão, não guardados
  - `api/src/application/services/map-reconciliation/mapProposalSettlement.ts:20` — grava as operações com os apelidos
- **Contra:** REQ-021, REQ-022, BR-10, DEC-06
- **Problema:** os apelidos são posições (`e2` é a segunda entidade por nome; `t2` é o segundo vínculo) e a proposta guarda o apelido, não o item. **Reproduzido:** com a entidade "Banco" criada depois da proposta, uma conexão nova para `e2` (Mongo) passou a apontar para Banco. Ao retirar o primeiro vínculo, a proposta de `t2` (Banco) passou a alterar Cache. Nos dois casos `outdatedLinkIds` veio vazio: o mapa é corrompido sem aviso.
- **Correção esperada:** cada proposta fica presa aos IDs dos itens que a sessão viu. Os apelidos enviados à sessão são guardados com a tentativa e usados ao ler o relatório; tela, lista de remoção e conclusão usam os IDs gravados, nunca um índice refeito.
- **Teste de regressão:** integração: (a) entidade com nome anterior criada entre a proposta e a conclusão; (b) primeiro vínculo retirado depois da proposta; (c) entidade criada entre a abertura da sessão e a leitura. Nos três, a mudança cai no item original.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-reconciliation-references.test.ts` → passa, com os três casos.

### B-2 (Bloqueante) — Mudança feita no mapa depois da proposta não é detectada
- **Onde:**
  - `api/src/application/services/map-reconciliation/mapProposalSettlement.ts:19` — "itemVersions = reference ? { [reference.id]: reference.version } : {}"
  - `api/src/infra/map-reconciliation/mapProposalReadContextLoader.ts:16` — a versão vem do mapa na hora da leitura
  - `api/src/infra/database/dao/map-reconciliation/mapConclusionPlan.ts:13` — confere só as versões guardadas
  - `api/src/infra/database/dao/map-reconciliation/mapConclusionPlan.ts:15` — "if (plan.refused.length) outdatedLinkIds.push(...accepted…)"
- **Contra:** REQ-022; spec §16 "Propor" 3 e "Concluir" 3 e 4; V-09m
- **Problema:** só a versão do próprio alvo é guardada. **Reproduzido:** uma conexão alterada pelo chat depois da proposta foi sobrescrita sem conflito. Como a versão é a da hora da leitura, mudanças feitas enquanto a sessão roda também passam (lido). Quando o plano recusa uma operação, todos os alvos aceitos perdem a decisão, e não só os afetados (lido).
- **Correção esperada:** guardar a versão de todo item citado pelas operações, como estava quando a sessão recebeu o índice. Na conclusão, divergência em qualquer um deles marca só os alvos que o citam. Operação que o mapa já recusa na leitura não vira proposta válida.
- **Teste de regressão:** conexão do alvo mudada pelo chat depois da proposta; item mudado com a sessão rodando; operação recusada de um alvo com outro alvo aceito e válido. Só o alvo afetado volta a pedir decisão e nada é gravado.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-reconciliation-conflict.test.ts` → passa, com os três casos.

### B-3 (Bloqueante) — Entidade pode sair do mapa sem confirmação
- **Onde:**
  - `api/src/application/services/map-reconciliation/decisionRules.ts:10` — "input.proposalOutcome === \"removed\""
  - `api/src/application/services/map-reconciliation/mapReconciliationService.ts:21` — só calcula a lista se o resultado é `removed`
  - `api/src/infra/database/dao/map-reconciliation/mapReconciliationView.ts:34` — a tela só mostra a lista nesse caso
  - `api/src/infra/database/dao/map-reconciliation/mapConclusionPlan.ts:17` — confere o hash só se `removal !== null`
- **Contra:** REQ-020, B-10
- **Problema:** a proteção confia no resultado declarado pelo agente, não nas operações. **Reproduzido:** resultado `changed` com a operação `remove` do alvo foi aceito sem `listHash`, e o plano removeu a entidade e suas conexões.
- **Correção esperada:** a confirmação é exigida sempre que as operações removem uma entidade, qualquer que seja o resultado declarado. A conclusão recusa remoção aceita sem lista confirmada.
- **Teste de regressão:** proposta `changed` com `remove`: aceitar sem hash devolve `map_decision_conflict`; a leitura traz a lista; com o hash certo é aceita.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-reconciliation-decide.test.ts test/map-reconciliation-view.test.ts` → passa, com o caso novo.

### B-4 (Bloqueante) — Decisões não passam para a nova versão do código e nada se conclui sozinho
- **Onde:**
  - `api/src/infra/map-reconciliation/mapProposalContextLoader.ts:37` — lê propostas só da mesma reconciliação
  - `api/src/infra/map-reconciliation/mapProposalReadContextLoader.ts:16` — idem
  - `api/src/application/services/map-reconciliation/mapProposalReadStep.ts:33` — depois de gravar, não verifica se tudo foi mantido
- **Contra:** REQ-024, BR-06, US-05 cen. 2; spec §16 "Propor" 2 a 4; V-08e, V-08f, V-08g
- **Problema:** um `code_tree` novo cria outra reconciliação, sem propostas. Por isso as decisões anteriores não vão ao pedido, `keepsDecision` nunca as recebe e a pessoa decide tudo outra vez a cada Regressão. A conclusão automática não existe (lido).
- **Correção esperada:** na primeira proposta de uma versão nova, usar as propostas e decisões da reconciliação anterior do trabalho, no pedido e em BR-06. Se todas forem mantidas, concluir sozinha, sem revisão nova no mapa, sem reaplicar mudanças já gravadas.
- **Teste de regressão:** V-08e (só a API reabre), V-08f (todas mantidas → concluída, mapa na mesma revisão) e V-08g (código muda com a sessão ativa), com Postgres e os carregadores reais.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-proposal-carry-over.test.ts` → passa, com V-08e, V-08f e V-08g.

### B-5 (Bloqueante) — Sessões de IA repetidas a cada ciclo com o mesmo código
- **Onde:**
  - `api/src/application/services/map-reconciliation/mapProposalTriggerStep.ts:35` — alvo sem linha volta a ser "missing"
  - `api/src/application/services/map-reconciliation/mapProposalTriggerStep.ts:38` — só evita repetir tentativa `failed`, não `ready`
  - `api/src/application/services/map-reconciliation/proposalScope.ts:20` — "if (!entry) continue" não deixa registro
- **Contra:** NFR-02, B-08, REQ-018, V-07i
- **Problema:** se o relatório omite um alvo, a tentativa termina como `ready` e nenhuma linha é criada. **Reproduzido:** 5 ciclos abriram 5 sessões para o mesmo código. O custo de IA não tem limite e o trabalho nunca sai de "Preparando".
- **Correção esperada:** alvo omitido fica como em REQ-018: motivo visível, "Tentar de novo" e "Sem mudança" com motivo, sem nova sessão automática para a mesma versão do código.
- **Teste de regressão:** relatório sem um dos alvos e três ciclos do gatilho → uma sessão; o alvo aceita "Sem mudança" e "Tentar de novo".
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-proposal-trigger.test.ts` → passa, com o caso novo.

### B-6 (Bloqueante) — O estado da entidade depois do aceite não segue BR-05
- **Onde:**
  - `api/src/application/services/map-reconciliation/mapProposalSettlement.ts:14` — `toProposalWrite` ignora `proposal.state`
  - `api/src/application/services/map-reconciliation/proposalScope.ts:24` — calcula o estado
  - `api/src/application/services/map-reconciliation/proposalScope.test.ts:20` — confere só o campo calculado
- **Contra:** BR-05, US-04 cen. 1, V-06c, V-06d
- **Problema:** `state` é calculado e descartado; vale o que o agente escreveu. **Reproduzido:** "Cupons" Planejado, com arquivo real, continuou `planned`; uma entidade só com arquivos inexistentes pôde ficar `identified`. O mapa passa a dizer que há prova onde não há.
- **Correção esperada:** o estado de BR-05 entra nas operações gravadas e vence o valor do agente. Uma mudança que não toca em arquivos considera os arquivos que a entidade já tem.
- **Teste de regressão:** do relatório à conclusão: arquivo real → `identified` no mapa; só inexistentes → `inferred`, sem arquivos; planejada e não construída → `planned`.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-proposal-state.test.ts` → passa, lendo o estado em `map_entities`.

### B-7 (Bloqueante) — Alvo já removido do mapa não é tratado
- **Onde:**
  - `api/src/application/services/map-reconciliation/mapProposalTriggerStep.ts:34`
  - `api/src/infra/database/dao/map-reconciliation/drizzleMapProposalTriggerDao.ts:10`
  - `api/src/infra/map-reconciliation/mapProposalContextLoader.ts:22` — o alvo removido vai ao pedido
- **Contra:** B-09, V-07l
- **Problema:** o alvo removido vai ao agente como os outros. Não entra como "Sem mudança" já decidido, e um trabalho só com alvos removidos abre sessão e espera decisão (lido; "Removido do mapa" não existe em `packages/api/src`).
- **Correção esperada:** alvo removido fica fora do pedido, com "Sem mudança" decidido e o motivo "Removido do mapa". Se todos saíram, a reconciliação conclui sem abrir sessão.
- **Teste de regressão:** V-07l, nas duas situações: um de dois alvos removido, e todos removidos.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-proposal-removed-target.test.ts` → passa.

### B-8 (Bloqueante) — O pedido não diz ao agente como escrever as operações
- **Onde:**
  - `api/src/application/services/map-reconciliation/mapProposalPrompt.ts:21` — "{ targets: [{ target, outcome, explanation, operations }], notes: [] }"
  - `api/src/infra/map-reconciliation/mapProposalReport.ts:9` — o esquema que recusa qualquer desvio
- **Contra:** REQ-013, DEC-05, spec §15
- **Problema:** o pedido não lista os quatro valores de `outcome`, os tipos de operação, seus campos nem os limites de 60 operações e 20 observações. O chat do mapa entrega esse formato por `mapAgentJsonSchema()` (`localMapAgentGateway.ts:23`); esta sessão não recebe nada parecido. Um agente real teria de adivinhar, e o esquema estrito recusaria o relatório inteiro. Os e2e não mostram isso porque o relatório é roteirizado (lido; não testado com agente real).
- **Correção esperada:** o pedido descreve o relatório completo: valores de `outcome`, cada operação com seus campos e valores aceitos, regra de apelidos e limites. A descrição sai do mesmo esquema usado na validação.
- **Teste de regressão:** o pedido contém os quatro resultados, as operações permitidas com seus campos e os limites; o exemplo incluído no pedido é aceito por `parseMapProposalReport`.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/map-reconciliation/mapProposalPrompt.test.ts` → passa, com o caso novo.

### B-9 (Bloqueante) — Vínculo novo depois de concluir não pede decisão
- **Onde:**
  - `api/src/application/services/map-reconciliation/reconciliationRules.ts:11` — "if (input.concluded) return { state: \"settled\" … }"
  - `api/src/application/services/map-reconciliation/mapReconciliationReader.ts:27`
  - `api/src/infra/database/dao/map-reconciliation/mapDecisionWriter.ts:9` — só grava decisão com `state = open`
  - `api/src/application/services/map-reconciliation/mapProposalTriggerStep.ts:40` — abre tentativa em reconciliação concluída
- **Contra:** BR-10, BR-11, REQ-023; tabela de situações de §7 ("Concluída → Preparando")
- **Problema:** com a reconciliação concluída e o PR ainda não aberto, um vínculo novo mantém `settled`. A publicação segue sem decidir esse alvo; o gatilho gasta uma sessão cuja proposta ninguém consegue decidir (lido).
- **Correção esperada:** vínculo sem decisão reabre a reconciliação só para ele. As decisões e mudanças já gravadas ficam e não são reaplicadas na conclusão seguinte.
- **Teste de regressão:** concluir, criar vínculo → `preparing` e publicação bloqueada; proposta do alvo novo pode ser decidida; a segunda conclusão grava só a mudança dele.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-reconciliation-reopen.test.ts` → passa.

### B-10 (Bloqueante) — Trocar de máquina durante um ajuste prende o trabalho
- **Onde:**
  - `api/src/application/services/map-reconciliation/mapProposalTriggerStep.ts:36` — sai antes de encerrar a tentativa da outra máquina
  - `api/src/application/services/map-reconciliation/mapReconciliationService.ts:45` — `retry` usa `failed.hostId`
  - `api/src/application/services/map-reconciliation/mapReconciliationService.ts:56` — `restartOutdated` usa `record.run.hostId`
  - `api/src/controllers/mapReconciliationController.ts:32` — `adjust` usa `prior.hostId`
- **Contra:** B-12, REQ-018, V-07s
- **Problema:** se todos os alvos já têm proposta, `missing` é vazio e a função retorna antes de falhar a tentativa antiga. **Reproduzido:** 0 tentativas encerradas e 0 abertas. O trabalho fica em "Preparando", sem concluir nem publicar. Novas tentativas também nascem presas à máquina antiga (lido). O teste de B-12 só cobre a lista de propostas vazia.
- **Correção esperada:** a tentativa ativa de outra máquina falha com o motivo de B-12, com ou sem propostas. Ajuste, nova tentativa e reproposta usam a máquina atual do trabalho.
- **Teste de regressão:** ajuste ativo na máquina antiga com todos os alvos propostos → falha com motivo; "Tentar de novo" cria a tentativa na máquina atual.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-proposal-failures.test.ts test/map-reconciliation-adjust.test.ts` → passa, com os casos novos.

### I-1 (Importante) — Quantidade de mudanças errada depois de concluir
- **Onde:**
  - `api/src/application/services/map-reconciliation/mapProposalTriggerStep.ts:27` — "revisionFrom: 0"
  - `api/src/infra/database/dao/map-reconciliation/mapConclusion.ts:27` — grava `revisionTo` sem corrigir `revisionFrom`
  - `web/src/features/issues/assigned-work/components/MapReconciliationSection.tsx:29` — mostra `revisionTo - revisionFrom`
- **Contra:** B-11, V-09o, V-10i
- **Problema:** em um mapa na revisão 40, aceitar uma mudança mostra "41 mudanças no mapa", e a segunda resposta de "Concluir" traz revisões diferentes da primeira. Os testes passam `revisionFrom: 3`, igual ao mapa de teste, e o e2e começa na revisão 0 (lido).
- **Correção esperada:** a conclusão grava a revisão do mapa imediatamente antes das mudanças. As duas respostas trazem as mesmas revisões e a mesma contagem.
- **Teste de regressão:** reconciliação criada pelo gatilho em mapa na revisão 3, uma aceita, duas conclusões simultâneas → `revisionFrom` 3 e `revisionTo` 4 nas duas e na releitura.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-reconciliation-conclude.test.ts` → passa, com o caso novo.

### I-2 (Importante) — Alcance da proposta diferente de BR-04
- **Onde:**
  - `api/src/application/services/map-reconciliation/proposalScope.ts:23` — observação genérica
  - `api/src/application/services/map-reconciliation/proposalScope.ts:32` — só aceita conexão que sai do alvo
  - `api/src/application/services/map-reconciliation/proposalScope.ts:37` — aceita `restore` do alvo
  - `api/src/application/services/map-reconciliation/proposalScope.ts:38` — conexão existente entre dois alvos fica nos dois
- **Contra:** BR-04, REQ-015, V-06f, V-06g, V-06h
- **Problema:** **reproduzido:** conexão nova que chega ao alvo, vinda de um item que não é alvo, foi descartada; conexão já existente entre dois alvos apareceu nas duas propostas. Restaurar o alvo é aceito, e a observação não diz o que o agente encontrou (lido).
- **Correção esperada:** conexão nova que sai ou chega pertence ao alvo; entre dois alvos, só ao de origem; restauração vira observação; a observação descreve a mudança com o nome do item e a operação.
- **Teste de regressão:** V-06f nos dois sentidos, V-06g com conexão existente, V-06h com entidade nova e item restaurado, conferindo o texto.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/map-reconciliation/proposalScope.test.ts` → passa, com os casos novos.

### I-4 (Importante) — Ajuste pode voltar já decidido e apaga as observações
- **Onde:**
  - `api/src/application/services/map-reconciliation/mapProposalSettlement.ts:16` — aplica `keepsDecision` também ao ajuste
  - `api/src/infra/database/dao/map-reconciliation/drizzleMapReconciliationDao.ts:29` — troca as observações de toda a reconciliação
- **Contra:** REQ-016, REQ-015, V-07o
- **Problema:** uma proposta recusada que volta do ajuste com os mesmos valores continua recusada, sem pedir decisão. Um ajuste de um alvo substitui as observações dos demais (lido).
- **Correção esperada:** resultado de ajuste sempre volta sem decisão. As observações anteriores ficam, e as novas são somadas sem repetir.
- **Teste de regressão:** V-07o com Postgres: ajuste de um alvo recusado, com valores iguais → só ele sem decisão; decisões dos outros e observações anteriores iguais.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-proposal-settlement.test.ts` → passa.

### I-5 (Importante) — Registros sem as contagens pedidas
- **Onde:**
  - `api/src/application/services/map-reconciliation/mapReconciliationLog.ts:7` — sem contagem por decisão
  - `api/src/application/services/map-reconciliation/mapProposalReadStep.ts:35` — conta como aceitas todas as operações do relatório
  - `api/src/application/services/map-reconciliation/mapProposalReadStep.ts:52` — "discarded: 0"
- **Contra:** spec §19, V-09l
- **Problema:** operações descartadas aparecem sempre como 0, e a conclusão não diz quantas foram aceitas, recusadas ou "Sem mudança" (lido).
- **Correção esperada:** a tentativa registra as operações mantidas e as descartadas; a conclusão registra a contagem por decisão e as revisões, sem nomes, intenções ou motivos.
- **Teste de regressão:** V-09l, e uma tentativa com uma operação fora do alcance.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/map-reconciliation/mapReconciliationLog.test.ts src/application/services/map-reconciliation/mapProposalLog.test.ts` → passa.

### I-6 (Importante) — Casos de teste atribuídos ausentes ou que não provam o caso
- **Onde:**
  - `api/test/map-proposal-read.test.ts:11` — um caso com tudo dublado para V-07n, V-07o, V-08e, V-08f e V-08g; não confere as versões gravadas
  - `api/test/map-proposal-trigger.test.ts:39` — o título cita publicação sem Regressão nova, mas só testa código antigo (V-07j); faltam V-07k e V-07l
  - `api/test/map-proposal-failures.test.ts:29` — V-07s só com a lista de propostas vazia
  - `api/test/map-reconciliation-adjust.test.ts:30` — falta decidir outro alvo e o próprio alvo com tentativa ativa (V-09f)
  - `api/test/map-reconciliation-conflict.test.ts:12` — operações vazias; faltam V-09n, V-09p e V-09q
  - `api/test/map-reconciliation-conclude.test.ts:14` — falta V-09l
  - `api/test/map-reconciliation-router.test.ts:15` — só `decide`; faltam `adjust`, `retry` e `conclude` (V-12g) e outro projeto ou sem acesso (V-12h)
  - `api/test/map-work-cycle-migration.test.ts:21` — faltam segunda tentativa ativa, proposta repetida e recusa sem motivo (V-13b), entidade de outro mapa e `kind` desconhecido (V-13c)
  - `api/test/map-work-cycle-migration.test.ts:41` — faltam valores desconhecidos de finalidade e pausa (V-13d)
- **Contra:** spec §22 e §23; "Testes" de 01.1, 06.3, 06.4, 06.5, 07.2, 07.3, 07.4 e 07.5; skill `software-testing`
- **Problema:** com as suítes verdes, os defeitos B-1 a B-10 passaram. Autorização de três das quatro ações, ausência de deadlock e restrições do banco não têm prova.
- **Correção esperada:** cada caso citado existe, usa Postgres quando a garantia é do banco e leva o ID no título.
- **Teste de regressão:** os próprios casos.
- **Conferência:** `for id in V-07j V-07k V-07l V-07n V-07o V-07s V-08e V-08f V-08g V-09f V-09l V-09n V-09p V-09q V-12g V-12h V-13b V-13c V-13d; do grep -rqE "(it|test).*$id" packages/api/test/map-*.test.ts packages/api/src/application/services/map-reconciliation || echo "falta $id"; done` → nenhuma saída; e os arquivos acima passam no Vitest.

### task_03 e task_04 — contexto do mapa

### I-3 (Importante) — O contexto mostra conexões que não existiam na revisão do vínculo
- **Onde:**
  - `api/src/application/application-map/mapAtRevision.ts:20` — "const previous = revision.before ?? revision.after"
  - `api/src/infra/database/dao/map-context/mapContextRead.ts:30` — percorre todas as conexões, sem olhar `removedAt`
- **Contra:** REQ-003
- **Problema:** usar o primeiro estado registrado vale para o alvo (B-01), não para os vizinhos. **Reproduzido:** conexão criada na revisão 10 apareceu no contexto da revisão 8. Conexões já removidas naquela revisão também aparecem como atuais (lido).
- **Correção esperada:** o alvo mantém B-01; conexões só aparecem se existiam e não estavam removidas na revisão do vínculo.
- **Teste de regressão:** alvo na revisão 8, conexão criada na 10 → fora; removida na 5 → fora; removida na 9 → aparece.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-context-revision.test.ts` → passa.

### I-7 (Importante) — A marca "não encontrado" cai em caminhos que existem
- **Onde:**
  - `api/src/application/services/map-context/mapContextContent.ts:10` — "content.replaceAll(path, …)"
- **Contra:** REQ-008, V-04d
- **Problema:** a troca é feita no texto inteiro. **Reproduzido:** com `docs/spec.md` ausente, a intenção que citava o caminho e a ligação `old/docs/spec.md`, que existia, também foram marcadas.
- **Correção esperada:** só a linha da ligação ausente recebe a marca, sem mudar o texto da versão.
- **Teste de regressão:** uma ligação ausente cujo caminho é parte de outro presente e aparece na intenção → uma marca, na linha certa.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/map-context/mapContextContent.test.ts` → passa, com o caso novo.

### Várias tarefas

### I-8 (Importante) — `application/` depende de `infra/`
- **Onde:**
  - `api/src/application/services/map-reconciliation/mapProposalTriggerStep.ts:6`
  - `api/src/application/services/map-reconciliation/mapProposalOutcome.ts:2`
  - `api/src/application/services/map-reconciliation/mapProposalSettlement.ts:2`
  - `api/src/application/services/map-reconciliation/proposalScope.ts:4`
  - `api/src/application/services/map-reconciliation/mapProposalReadStep.ts:10`
- **Contra:** skill `layered-backend` (contratos em `application/`, implementações em `infra/`), obrigatória por `AGENTS.md`
- **Problema:** serviços importam tipos e uma função da infraestrutura. Na base, nenhum arquivo de produção de `application/` faz isso.
- **Correção esperada:** tipos do relatório e do gatilho em `application/`; a leitura do relatório entra por dependência recebida.
- **Teste de regressão:** não se aplica (refatoração); os testes atuais continuam passando.
- **Conferência:** `grep -rnE 'from "(\.\./)+infra/' packages/api/src/application --include=*.ts | grep -v "\.test\.ts"` → nenhuma saída.

### M-1 (Menor) — Limites de tamanho e de parâmetros
- **Onde:**
  - `api/src/infra/terminalComposition.ts` — 101 linhas (97 antes)
  - `api/test/publication-support.ts` — 101 linhas (100 antes)
  - `api/test/map-context-session.test.ts` — 109 linhas (novo)
  - `api/test/session-succession-owners.test.ts` — 109 linhas (99 antes)
  - `web/e2e/map-work-cycle.spec.ts` — 136 linhas (novo)
  - `api/src/infra/database/dao/map-context/mapContextRead.ts:8` — `readMapContext` com 40 linhas
  - `api/src/application/application-map/mapAtRevision.ts:19` — `setPreviousState` com 4 parâmetros
- **Contra:** `.agents/rules/code-standards.md` (File Size, Function and Method Size, Parameters)
- **Problema:** ultrapassam 100 linhas por arquivo, 30 por função e 3 parâmetros.
- **Correção esperada:** dividir sem mudar comportamento.
- **Teste de regressão:** não se aplica.
- **Conferência:** `wc -l packages/api/src/infra/terminalComposition.ts packages/api/test/publication-support.ts packages/api/test/map-context-session.test.ts packages/api/test/session-succession-owners.test.ts apps/web/e2e/map-work-cycle.spec.ts` → todos com até 100.

### M-2 (Menor) — Alvo "Investigar" aparece sem rótulo
- **Onde:**
  - `web/src/features/issues/assigned-work/mapReconciliationCopy.ts:5` — tem `use`, falta `investigate`
- **Contra:** spec §15; operações aceitas em `api/src/infra/database/schema/taskMapLinks.ts:25`
- **Problema:** o banco aceita `create`, `change`, `remove` e `investigate`. O rótulo de `investigate` não existe, e `use` não é uma operação.
- **Correção esperada:** um rótulo para cada uma das quatro operações, com tipo que acuse a falta.
- **Teste de regressão:** alvo `investigate` mostra "Investigar".
- **Conferência:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/MapReconciliationSection.test.tsx` → passa, com o caso novo.

### M-3 (Menor) — Lista de finalidades não obriga a escolha; importações sem uso
- **Onde:**
  - `api/src/application/services/map-context/mapContextPurposes.ts:3` — `Set` de finalidades
  - `api/src/infra/database/dao/map-context/drizzleMapContextDao.ts:1` — `asc`
  - `api/src/infra/map-reconciliation/mapProposalContextLoader.ts:10` — `FsCheckoutFileReader`
  - `api/src/controllers/mapReconciliationController.ts:7` — `TaskError`
- **Contra:** `task_04.md:61` ("o tipo deve exigir a escolha"); clareza
- **Problema:** uma finalidade nova fica sem contexto por esquecimento, sem erro de tipo. As três importações não são usadas.
- **Correção esperada:** mapa completo de finalidade para sim ou não, verificado pelo tipo; importações removidas.
- **Teste de regressão:** não se aplica; o typecheck passa a cobrir.
- **Conferência:** `grep -nE "Record<SessionPurposeKind, boolean>" packages/api/src/application/services/map-context/mapContextPurposes.ts` → uma linha; `pnpm --dir packages/api typecheck` → exit 0.

### M-4 (Menor) — Decisões do plano que faltam na spec
- **Onde:**
  - `docs/specs/mapa-no-ciclo-do-trabalho/spec.md` §8 (B-03), §14 e §15
- **Contra:** `_tasks.md`, "Premissas e bloqueios"
- **Problema:** o código segue decisões registradas só em `_tasks.md`.
- **Correção esperada:** acrescentar à spec:
  - §8, B-03: "Se ainda passar de 64 KB depois dos cortes, o texto restante vai inteiro e o tamanho fica no registro da entrega."
  - §14, `task_map_proposal_runs`: campos `request_key` e `requested_by`, com o pedido repetido devolvendo a mesma tentativa.
  - §15, erros: "`operation_active`: ajuste ou nova tentativa com sessão ativa" e "`map_reconciliation_incomplete`: também quando o código mudou".
  - §15, publicação: `mapPendingTargets`, a contagem de alvos sem decisão.
- **Teste de regressão:** não se aplica.
- **Conferência:** `grep -cE "request_key|mapPendingTargets|operation_active" docs/specs/mapa-no-ciclo-do-trabalho/spec.md` → 3 ou mais.

## O que depende de você
- **Decisão:** as premissas P-03 a P-06 seguem sem confirmação: aviso de item mudado, contexto também para QA e Regressão, agente da última Regressão na proposta e os limites de 20, 64 KB, 50, 500 e 2.000. Opções: confirmar todas ou ajustar alguma. Recomendação: confirmar; o código já as segue.
- **Decisão:** ordem das migrations. A 0081 está em outra branch com `when` menor que o da 0084. Se a 0084 entrar antes, a 0081 será ignorada. Opções: publicar a 0081 antes ou dar a ela um `when` maior. Recomendação: conferir o `when` da 0081 no merge dela.
- **Verificação manual:** abrir uma sessão real com Claude Code e outra com Codex, depois das correções, e conferir se leem o contexto e produzem um relatório válido (spec §22). Os testes usam agentes roteirizados, então B-8 só fica provado assim.

## Falhas preexistentes
Nenhuma.

## Divergências entre o relatório do implementador e a evidência
- 05.3 marcada com V-06c, V-06d, V-06f, V-06g e V-06h → o estado não chega ao mapa (B-6) e o alcance difere (I-2).
- 06.3 marcada com V-07j, V-07k e V-07l → V-07l não foi implementado (B-7); V-07k falha depois de concluir (B-9); V-07j não é exercitado (I-6).
- 06.4 marcada com V-08e, V-08f e V-08g → a herança entre versões do código e a conclusão automática não existem (B-4).
- 06.5 marcada com V-07s → falha quando todos os alvos já têm proposta (B-10).
- 07.3 marcada com V-09l → a contagem por decisão não é registrada (I-5).
- 07.4 marcada com V-09m, V-09n, V-09p e V-09q → V-09m só vale para o próprio alvo (B-2); os outros três não têm teste (I-6).
- 07.5 marcada com V-12g e V-12h → só `decide` é testado (I-6).

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | critical | B-1, B-2, B-3 | task_06, task_07 | — |
| 2 | backend | high | B-4, B-5, B-7, B-9, B-10, I-4 | task_05, task_06, task_07 | 1 |
| 3 | backend | high | B-6, B-8, I-2 | task_05, task_06 | 2 |
| 4 | backend | medium | I-3, I-7, M-1 (parte do contexto), M-3 (parte do contexto) | task_03, task_04 | — |
| 5 | backend | medium | I-1, I-5 | task_06, task_07 | 3 |
| 6 | test | high | I-6 | task_01, task_06, task_07 | 5 |
| 7 | refactor | low | I-8, M-1 (restante), M-2, M-3 (restante), M-4 | task_04 a task_11 | 4, 6 |

**Podem rodar em paralelo:** 1 e 4 (arquivos disjuntos).

**Restrições de todos os lotes:** não altere nada fora do listado. Arquivos `.ts` com até 100 linhas, funções com até 30 linhas e 3 parâmetros, sem comentários nem linhas em branco dentro de funções, sem dependência nova. Contratos em `application/`, implementações em `infra/`. Nenhum teste usa GitHub, IA ou banco de produção; não defina `TEST_DATABASE_URL`. Não rode a suíte completa nem o e2e completo. Registre cada correção em `docs/specs/mapa-no-ciclo-do-trabalho/reviews/correcoes-001.md`, com comando e saída.

### Lote 1 — Conclusão segura do mapa · backend · critical

> Leia `docs/specs/mapa-no-ciclo-do-trabalho/reviews/review-001.md` (achados B-1, B-2 e B-3, e "Restrições de todos os lotes"), a spec §7, §14 e §16 e `.agents/rules/code-standards.md`. Corrija nesta ordem:
> 1. **B-1** (task_06 · 06.2 e 06.4; task_07 · 07.3) — `mapConclusionReferences.ts`, `mapConclusion.ts`, `mapProposalRemoval.ts`, `mapReconciliationView.ts`, `mapProposalContextLoader.ts`, `mapProposalReadContextLoader.ts`, `mapProposalSettlement.ts`: as operações ficam presas aos IDs dos itens que a sessão viu (REQ-021, BR-10). Se precisar de coluna, altere a 0084, que ainda não foi publicada, com rollback e testes. Teste: os três casos de B-1 em `test/map-reconciliation-references.test.ts`.
> 2. **B-2** (task_06 · 06.4; task_07 · 07.4) — `mapProposalSettlement.ts`, `mapProposalReadContextLoader.ts`, `mapConclusionPlan.ts`: versão de todo item citado, da abertura da sessão; só os alvos afetados voltam (REQ-022). Teste: três casos em `test/map-reconciliation-conflict.test.ts`.
> 3. **B-3** (task_07 · 07.1 e 07.3) — `decisionRules.ts`, `mapReconciliationService.ts`, `mapReconciliationView.ts`, `mapConclusionPlan.ts`: confirmação definida pelas operações, não pelo resultado declarado (REQ-020). Teste: `changed` com `remove`.
>
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api typecheck` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-reconciliation-references.test.ts test/map-reconciliation-conflict.test.ts test/map-reconciliation-decide.test.ts test/map-reconciliation-view.test.ts test/map-reconciliation-conclude.test.ts test/map-work-cycle-migration.test.ts`. Não marque como concluído sem essa saída.

### Lote 2 — Ciclo de vida da reconciliação · backend · high

> Depois do lote 1. Leia `docs/specs/mapa-no-ciclo-do-trabalho/reviews/review-001.md` (achados B-4, B-5, B-7, B-9, B-10 e I-4, e "Restrições de todos os lotes") e a spec §7, §8 e §16. Corrija nesta ordem:
> 1. **B-10** (task_06 · 06.5) — `mapProposalTriggerStep.ts`, `mapReconciliationService.ts`, `mapReconciliationController.ts`: a tentativa de outra máquina falha mesmo com todos os alvos propostos; novas tentativas usam a máquina atual (B-12).
> 2. **B-5** (task_06 · 06.3) — `mapProposalTriggerStep.ts`, `proposalScope.ts`: alvo omitido fica como em REQ-018, sem nova sessão automática (NFR-02).
> 3. **B-7** (task_06 · 06.3) — gatilho, `drizzleMapProposalTriggerDao.ts` e `mapProposalContextLoader.ts`: "Removido do mapa" decidido; todos removidos conclui sem sessão (B-09).
> 4. **B-9** (task_05 · 05.1; task_06 · 06.3) — `reconciliationRules.ts`, `mapReconciliationReader.ts`, `mapDecisionWriter.ts`, `mapProposalTriggerStep.ts`: vínculo novo reabre só para ele, sem reaplicar mudanças (BR-10).
> 5. **B-4** (task_06 · 06.4) — os dois carregadores e `mapProposalReadStep.ts`: herdar da versão anterior do código e concluir sozinha quando tudo foi mantido (REQ-024, BR-06).
> 6. **I-4** (task_06 · 06.4) — `mapProposalSettlement.ts`, `drizzleMapReconciliationDao.ts`: ajuste volta sem decisão; observações são somadas (REQ-016).
>
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api typecheck`; `pnpm --dir packages/api exec vitest run src/application/services/map-reconciliation`; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-proposal-failures.test.ts test/map-proposal-trigger.test.ts test/map-proposal-removed-target.test.ts test/map-reconciliation-reopen.test.ts test/map-proposal-carry-over.test.ts test/map-proposal-settlement.test.ts test/map-reconciliation-adjust.test.ts test/publication-map-reconciliation.test.ts test/automation-map-reconciliation.test.ts`.

### Lote 3 — Alcance, estado e pedido da proposta · backend · high

> Depois do lote 2. Leia `docs/specs/mapa-no-ciclo-do-trabalho/reviews/review-001.md` (achados B-6, B-8 e I-2, e "Restrições de todos os lotes") e a spec §7 (BR-04, BR-05) e §15. Corrija nesta ordem:
> 1. **B-8** (task_06 · 06.2) — `mapProposalPrompt.ts`: formato completo do relatório, vindo do mesmo esquema da validação. Mantenha a linha `Relatório: `, usada pelos e2e.
> 2. **B-6** (task_05 · 05.3) — `proposalScope.ts`, `mapProposalSettlement.ts`: o estado de BR-05 chega a `map_entities`.
> 3. **I-2** (task_05 · 05.3) — `proposalScope.ts`: conexões que chegam, conexão entre dois alvos, restauração e texto da observação.
>
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api typecheck`; `pnpm --dir packages/api exec vitest run src/application/services/map-reconciliation src/infra/map-reconciliation`; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-proposal-state.test.ts test/map-proposal-read.test.ts`.

### Lote 4 — Contexto fiel à revisão e à pasta · backend · medium

> Independente dos lotes 1 a 3. Leia `docs/specs/mapa-no-ciclo-do-trabalho/reviews/review-001.md` (achados I-3, I-7, M-1 e M-3, e "Restrições de todos os lotes"). Corrija nesta ordem:
> 1. **I-3** (task_03 · 03.1 e 03.4) — `mapAtRevision.ts`, `mapContextRead.ts`: só conexões existentes e não removidas na revisão do vínculo; o alvo mantém B-01 (REQ-003). Teste em `test/map-context-revision.test.ts`.
> 2. **I-7** (task_04 · 04.2) — `mapContextContent.ts`: a marca só na linha da ligação ausente (REQ-008).
> 3. **M-1, parte do contexto** — divida `readMapContext` e reduza os parâmetros de `setPreviousState`.
> 4. **M-3, parte do contexto** — `mapContextPurposes.ts` com `Record<SessionPurposeKind, boolean>`; tire `asc` de `drizzleMapContextDao.ts`.
>
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api typecheck`; `pnpm --dir packages/api exec vitest run src/application/application-map/mapAtRevision.test.ts src/application/services/map-context`; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-context.test.ts test/map-context-missing.test.ts test/map-context-revision.test.ts test/map-context-session.test.ts test/map-context-volume.test.ts test/planning-map-context.test.ts`.

### Lote 5 — Revisões e registros da conclusão · backend · medium

> Depois do lote 3. Leia `docs/specs/mapa-no-ciclo-do-trabalho/reviews/review-001.md` (achados I-1 e I-5, e "Restrições de todos os lotes") e a spec §19. Corrija nesta ordem:
> 1. **I-1** (task_07 · 07.3 e 07.4) — `mapConclusion.ts`, `mapProposalTriggerStep.ts`: `revisionFrom` é a revisão do mapa antes das mudanças; as duas respostas são iguais (B-11, V-10i).
> 2. **I-5** (task_06 · 06.4; task_07 · 07.3) — `mapProposalReadStep.ts`, `mapProposalLog.ts`, `mapReconciliationLog.ts`: contagens reais, sem conteúdo (NFR-04).
>
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api typecheck`; `pnpm --dir packages/api exec vitest run src/application/services/map-reconciliation`; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-reconciliation-conclude.test.ts test/map-proposal-read.test.ts`.

### Lote 6 — Testes que faltam · test · high

> Depois do lote 5. Leia `docs/specs/mapa-no-ciclo-do-trabalho/reviews/review-001.md` (achado I-6 e "Restrições de todos os lotes"), a matriz de `_tasks.md` e a skill `software-testing`.
> 1. **I-6** (task_01 · 01.1; task_06 · 06.3 a 06.5; task_07 · 07.2 a 07.5) — escreva os casos listados, com o ID no título. Use Postgres nos que dependem do banco e transações simultâneas, sem espera fixa, em V-09p e V-09q. O valor esperado vem da spec. Se um caso revelar defeito, corrija-o e registre em `correcoes-001.md`.
>
> Ao terminar, rode e mostre a saída de: o comando `for id in …` da Conferência de I-6 → nenhuma saída; `pnpm --dir packages/api typecheck`; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts` com os arquivos alterados.

### Lote 7 — Camadas, limites, rótulos e spec · refactor · low

> Depois dos lotes 4 e 6. Leia `docs/specs/mapa-no-ciclo-do-trabalho/reviews/review-001.md` (achados I-8 e M-1 a M-4, e "Restrições de todos os lotes"). Não mude comportamento além do rótulo de M-2.
> 1. **I-8** — os cinco arquivos listados: nenhum `import` de `infra/` em `application/`.
> 2. **M-1, restante** — os cinco arquivos acima de 100 linhas, divididos.
> 3. **M-2** (task_10 · 10.1) — `mapReconciliationCopy.ts`: rótulo das quatro operações.
> 4. **M-3, restante** — importações sem uso em `mapProposalContextLoader.ts` e `mapReconciliationController.ts`.
> 5. **M-4** — os quatro textos na `spec.md`.
>
> Ao terminar, rode e mostre a saída de: as Conferências de I-8, M-1, M-2, M-3 e M-4; `pnpm --dir packages/api typecheck`; `pnpm --dir apps/web typecheck`; `pnpm --dir apps/web lint`; os testes dos arquivos divididos. Por último, sozinho: `pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web exec playwright test e2e/map-work-cycle.spec.ts e2e/publication.spec.ts`.
