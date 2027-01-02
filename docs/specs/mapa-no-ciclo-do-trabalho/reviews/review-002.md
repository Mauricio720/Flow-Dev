---
title: "Revisão de conformidade 002: Contexto do mapa para os agentes e reconciliação antes de publicar"
type: backend
complexity: critical
verdict: REPROVADO
lotes: 4
---

# Revisão de conformidade 002: Contexto do mapa para os agentes e reconciliação antes de publicar

> **Data:** 2027-01-01 · **Escopo:** correções de `correcoes-001.md`, tudo o que elas tocaram e a feature inteira, mudanças não commitadas em `flow/issue-92` · **Intervalo:** `1a0313a...árvore de trabalho`
> **Spec:** `docs/specs/mapa-no-ciclo-do-trabalho/spec.md`, `_tasks.md`, `task_01.md` a `task_11.md` · **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment`, `software-testing`

Caminhos abreviados neste relatório: `api/` = `packages/api/`, `web/` = `apps/web/`.

## Veredito: REPROVADO

Os 22 achados da revisão 001 foram corrigidos, com testes que exercitam o ciclo real no Postgres. A revisão mais funda do mesmo código mostrou dois bloqueios que a 001 não tinha apontado: a sessão de proposta não abre em mapas com cerca de 60 entidades e 60 conexões (B-1), e uma decisão pode ser gravada também em outra versão do código, o que prende o trabalho quando o código volta atrás (B-2).

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 2 | 3 | 2 | 4 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web lint` | exit 0 · 0 erros, 1 aviso (`'Follow' is defined but never used`, arquivo fora desta entrega) | ✅ |
| `vitest run` em `packages/api`: testes unitários criados ou alterados, mais automação, publicação e reconciliação | exit 0 · 36 arquivos, 258 testes | ✅ |
| `vitest run --config vitest.integration.config.ts`: testes de integração criados ou alterados, mais os que cobrem os arquivos alterados | exit 0 · 65 arquivos, 256 testes | ✅ |
| `vitest run` em `apps/web`: testes criados ou alterados, mais os de publicação e ligações | exit 0 · 16 arquivos, 86 testes | ✅ |
| `pnpm --dir apps/web e2e:prepare` e Playwright com `map-work-cycle`, `map-work-cycle-automation`, `publication` e `automation`, em um só comando | exit 0 · 5 testes em 2,2 min, sem repetição | ✅ |
| `map-linked-issues` e `application-map` (e2e) | não repetidos: passaram na revisão 001 e o código desses fluxos não mudou depois | ✅ |
| `scan_diff.py --repo . --worktree --max-lines 100` | 302 arquivos, 104 de teste, nenhuma dependência nova; 2 arquivos longos, ambos já acima do limite na base | — |
| `git diff HEAD --check` | sem saída | ✅ |
| Contagem de linhas e parâmetros por função, com o parser do TypeScript | M-1 | ❌ |
| Sondas descartáveis em `/tmp`, com os carregadores e serviços reais e Postgres de teste | reproduziram B-1, B-2, I-1, I-2 e I-3 | ❌ |

As suítes completas não rodaram: pertencem à etapa de Regressão. As sondas não deixaram arquivo no repositório.

## Correções da revisão 001

Conferi cada achado no código e nos testes que rodei nesta sessão.

| Achado | Situação | Evidência |
|---|---|---|
| B-1 | ✅ corrigido | Apelidos guardados em `item_references`; operações gravadas com IDs (`boundOperations.ts`); `map-reconciliation-references.test.ts` |
| B-2 | ✅ corrigido | `citedVersions` e `outdatedProposals`; `map-reconciliation-conflict.test.ts`, `map-proposal-versions.test.ts` |
| B-3 | ✅ corrigido | `decisionRules.ts`, `needsConfirmation`; `map-reconciliation-removal.test.ts` |
| B-4 | ✅ corrigido | `priorProposals.ts`, `mapAutoConclusion.ts`; `map-proposal-carry-over.test.ts`. Resta I-3 |
| B-5 | ✅ corrigido | `saveMapProposals.ts` registra o alvo omitido; `map-proposal-trigger.test.ts` |
| B-6 | ✅ corrigido | `proposalStateOperations.ts`; `map-proposal-state.test.ts` lê `map_entities`. Resta I-2 |
| B-7 | ✅ corrigido | `mapReconciliationLifecycle.ts`; `map-proposal-removed-target.test.ts` |
| B-8 | ✅ corrigido | `mapProposalReportGuide.ts` e esquema no pedido; `mapProposalPrompt.test.ts`. O pedido maior agrava B-1 desta revisão |
| B-9 | ✅ corrigido | `settled_at` e reabertura; `map-reconciliation-reopen.test.ts` |
| B-10 | ✅ corrigido | `map-proposal-machine.test.ts`, `map-proposal-failures.test.ts` |
| I-1 | ✅ corrigido | `mapConclusionWrite.ts` grava a revisão anterior às mudanças; `map-reconciliation-conclude.test.ts` |
| I-2 | ✅ corrigido | `proposalOwnership.ts`, `proposalNotes.ts`; `proposalScope.test.ts` |
| I-3 | ✅ corrigido | `mapContextConnections.ts`; `map-context-revision.test.ts` |
| I-4 | ✅ corrigido | `carryableProposals` e `appendNotes`; `map-proposal-settlement.test.ts` |
| I-5 | ✅ corrigido | `mapReconciliationLog.test.ts`, `mapProposalLog.test.ts` |
| I-6 | ✅ corrigido | O comando da Conferência não devolve nenhum ID; V-09q segura a trava do mapa e espera cada escritor bloquear, sem espera fixa |
| I-7 | ✅ corrigido | A marca fica só na linha da ligação (`mapContextTarget.ts`) |
| I-8 | ✅ corrigido | A busca por `infra/` em `application/` não devolve nada |
| M-1 | ✅ corrigido | Os cinco arquivos têm até 99 linhas; `readMapContext` dividido. Outros casos de parâmetros em M-1 desta revisão |
| M-2 | ✅ corrigido | Rótulos vindos de `OPERATION_LABELS` |
| M-3 | ✅ corrigido | `Record<SessionPurposeKind, boolean>`; importações removidas |
| M-4 | ✅ corrigido | `spec.md:174`, `:273`, `:333` e `:335` |

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 a REQ-012, BR-01, BR-03 | ✅ | Testes `map-context-*`, `map-guides*`, `planning-map-context`, `EntityGuides`, `GuidePicker`, `WorkMapContext`; e2e V-14 |
| REQ-013 | ❌ | Não abre em mapas médios e grandes (B-1) |
| REQ-014 | 🟡 | "Sem mudança" pode trazer mudanças (I-2) |
| REQ-015 a REQ-018 | ✅ | `proposalScope.test.ts`, `map-proposal-settlement.test.ts`, `map-proposal-trigger.test.ts` |
| REQ-019 | 🔀 | A decisão pode atingir outra versão do código (B-2) |
| REQ-020, REQ-022 | ✅ | `map-reconciliation-removal.test.ts`, `map-reconciliation-conflict.test.ts` |
| REQ-021, BR-11 | 🟡 | Gravação única correta; não conclui quando o código volta a uma versão anterior (B-2) |
| REQ-023, REQ-025 a REQ-027 | ✅ | `publication-map-reconciliation.test.ts`, `application-map-history.test.ts`, `automation-map-reconciliation.test.ts`; e2e V-15 e V-16 |
| REQ-024, BR-06 | 🟡 | Herda decisões; falha com outro `ref` (I-1) e em duas tentativas (I-3) |
| BR-02, BR-04, BR-07 a BR-10 | ✅ | `reconciliationRules.test.ts`, `proposalScope.test.ts`, `map-reconciliation-decide.test.ts`, `-active-run`, `-reopen` |
| BR-05 | 🟡 | Estado correto; planejada e não construída ainda pode mudar outros campos (I-2) |
| B-01 a B-12, B-14, B-15 | ✅ | Testes citados acima; `map-context-succession.test.ts` |
| B-13 | 🟡 | O resultado antigo não vale para o código novo; a volta ao código antigo falha (B-2) |
| NFR-01 | ✅ | `map-context-volume.test.ts` |
| NFR-02 a NFR-04, §19 | ✅ | `map-proposal-trigger.test.ts`, testes de teclado, `mapReconciliationLog.test.ts` |
| DEC-01 a DEC-06 | ✅ | Conferidas no código |
| Não muda (§9) | ✅ | `map-context-session.test.ts`, `planning-map-context.test.ts`, `publicationRules.test.ts`, `skill-human-list.test.ts` |
| §14, §20 | ✅ | `map-work-cycle-migration.test.ts`, `map-work-cycle-constraints.test.ts`; colunas novas sem registro na spec (M-2) |
| Fora de escopo (§4) | ✅ | Nenhum item excluído foi construído |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máximo de 100 linhas por `.ts` (`code-standards.md`, File Size) | ✅ | Só `schema.ts` (148 na base) e `planning-worker.test.ts` (174 na base) passam |
| Máximo de 30 linhas por função | ✅ | Só `taskErrorMessage`, que já passava na base |
| Máximo de 3 parâmetros | ❌ | M-1 |
| Sem comentários, sem segredos | ✅ | Nenhum caso no diff |
| `application/` não depende de `infra/` (`layered-backend`) | ✅ | Busca sem resultado |
| tRPC, estrutura do Next.js e e2e | ✅ | Sem mudança de padrão nas correções |

## Achados

### B-1 (Bloqueante) — A sessão de proposta não abre em mapas médios e grandes
- **Onde:**
  - `api/src/application/services/map-reconciliation/mapProposalPrompt.ts:34` — o índice inteiro do mapa vai no pedido
  - `api/src/application/services/map-reconciliation/mapProposalPrompt.ts:19` — só o corpo da issue pode ser cortado
  - `api/src/infra/map-reconciliation/mapProposalContextLoader.ts:29` — devolve o pedido sem conferir o tamanho
  - `api/src/application/services/terminal/terminalOpenGuard.ts:40` — recusa pedidos acima de 20.000 caracteres
- **Contra:** REQ-013, REQ-018; spec §16 "Propor" 2; volume de referência de NFR-01
- **Problema:** **reproduzido** com o carregador real e uma issue curta:
  - 30 entidades e 30 conexões: 15.423 caracteres;
  - 60 e 60: 23.075, acima do limite;
  - 300 e 600 (o volume de NFR-01): 130.918.

  Acima do limite a tentativa falha, e "Tentar de novo" falha igual. Resta marcar "Sem mudança" em cada alvo, e o mapa nunca é atualizado. Mesmo antes do limite, o corpo da issue é cortado para dar lugar ao índice. Quem corrigiu registrou a pendência em `correcoes-001.md` (lote 3).
- **Correção esperada:** os dados da proposta (índice, alvos, decisões e esquema) vão em um arquivo na pasta da sessão, como o contexto do mapa (DEC-01), e o pedido traz só a orientação e o caminho. O arquivo continua tratado como dado, sem IDs do mapa, e a linha `Relatório: ` continua no pedido. Falha ao gravar o arquivo faz a abertura falhar com motivo.
- **Teste de regressão:** mapa com 300 entidades e 600 conexões e issue com 20.000 caracteres: o pedido fica dentro do limite, passa por `promptProblem`, e todos os itens estão no arquivo.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-proposal-volume.test.ts` → passa.

### B-2 (Bloqueante) — A decisão pode cair em outra versão do código e prender o trabalho
- **Onde:**
  - `api/src/infra/database/dao/map-reconciliation/mapDecisionWriter.ts:9` — a gravação filtra por trabalho, vínculo e versão da proposta, sem a reconciliação
  - `api/src/application/services/map-reconciliation/mapReconciliationService.ts:17` — `decide` usa a reconciliação mais recente, não a do código atual
  - `api/src/application/services/map-reconciliation/mapReconciliationService.ts:58` — `conclude` faz o mesmo
  - `api/src/controllers/mapReconciliationController.ts:18` — a leitura devolve o registro mais recente junto com alvos do código atual
  - `api/src/controllers/mapReconciliationController.ts:46` — ajuste e nova tentativa partem do mais recente
- **Contra:** REQ-019, REQ-021, DEC-05, B-13
- **Problema:** **reproduzido**, em dois passos:
  - Com uma reconciliação anterior ainda aberta, recusar "Banco" no código novo gravou a recusa também na proposta do código antigo, que a pessoa não estava vendo.
  - Ao voltar ao código antigo (por exemplo, desfazendo uma correção) e aprovar a Regressão, a tela mostra as propostas antigas, mas as ações agem na outra versão. Uma decisão respondeu "A proposta mudou"; "Concluir" respondeu `map_reconciliation_incomplete` mesmo com zero alvos pendentes. A publicação fica bloqueada até o código mudar de novo.
- **Correção esperada:** leitura, decisão, ajuste, nova tentativa e conclusão usam a reconciliação do código atual. A gravação da decisão é limitada àquela reconciliação. Sem reconciliação para o código atual, as ações são recusadas.
- **Teste de regressão:** (a) duas reconciliações abertas com propostas na mesma versão: decidir em uma não muda a outra; (b) código A, depois B, depois A: decidir, ajustar e concluir funcionam em A, e a situação fica `settled`.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-reconciliation-code-version.test.ts` → passa, com os dois casos.

### I-1 (Importante) — Recusa reabre quando só o nome provisório da conexão muda
- **Onde:**
  - `api/src/application/services/map-reconciliation/decisionCarryOver.ts:16` — `sameOperations` compara também o `ref`
  - `api/src/application/services/map-reconciliation/decisionCarryOver.ts:22` — `normalize` só troca apelidos de itens existentes
- **Contra:** BR-06, V-08d
- **Problema:** **reproduzido:** a mesma conexão nova, recusada com `ref` "n1" e proposta de novo com "n2", voltou sem decisão. O `ref` é um nome inventado pelo agente a cada sessão, não um valor proposto.
- **Correção esperada:** a comparação ignora o `ref` de itens novos, mantendo as referências entre operações da mesma proposta.
- **Teste de regressão:** conexão nova recusada, com outro `ref` → mantida; com outro destino ou tipo → reaberta.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/map-reconciliation/decisionCarryOver.test.ts` → passa, com os casos novos.

### I-2 (Importante) — Proposta "Sem mudança" pode mudar o mapa
- **Onde:**
  - `api/src/application/services/map-reconciliation/proposalScope.ts:32` — só corrige o resultado quando a operação veio de outro alvo
  - `api/src/application/services/map-reconciliation/proposalStateOperations.test.ts` — o caso "keeps an unbuilt planned entity planned" aceita operações em alvo `unchanged`
- **Contra:** REQ-014, BR-05
- **Problema:** **reproduzido:** o relatório trouxe `unchanged` com uma troca de tecnologia em uma entidade planejada. A proposta foi guardada como "Sem mudança", foi aceita e mudou a tecnologia no mapa.
- **Correção esperada:** o resultado mostrado corresponde às operações. Com operações que mudam o mapa, um `unchanged` vira "Alterado". Entidade planejada e não construída fica sem operações, e o que o agente propôs vira observação.
- **Teste de regressão:** `unchanged` com mudança em entidade identificada → `changed`; em planejada → sem operações e com observação; `unchanged` com valores iguais aos atuais → continua `unchanged`.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/map-reconciliation/proposalScope.test.ts src/application/services/map-reconciliation/proposalStateOperations.test.ts` → passa, com os casos novos.

### I-3 (Importante) — Não conclui sozinha quando a proposta veio em duas tentativas
- **Onde:**
  - `api/src/application/services/map-reconciliation/mapProposalReadStep.ts:40` — exige que todos os alvos tenham sido mantidos na mesma tentativa
  - `api/src/application/services/map-reconciliation/mapProposalSettlement.ts:20` — `carriedLinkIds` só tem os alvos da tentativa atual
- **Contra:** REQ-024, spec §16 "Propor" 4, V-08f
- **Problema:** **reproduzido:** no código novo, a primeira tentativa omitiu um alvo e a segunda o trouxe. As três decisões foram mantidas, mas a reconciliação continuou aberta. A automação pausa à espera de um clique sem nada para decidir.
- **Correção esperada:** a conclusão automática olha todas as decisões da reconciliação. Se todas foram mantidas da versão anterior ou são "Removido do mapa", conclui, em quantas tentativas for. Decisão tomada pela pessoa nesta versão continua esperando o clique dela.
- **Teste de regressão:** o caso reproduzido → `concluded` sem revisão nova; o mesmo com uma decisão tomada à mão → continua aberta.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-proposal-carry-over.test.ts` → passa, com os dois casos.

### M-1 (Menor) — Funções com mais de 3 parâmetros
- **Onde:**
  - `api/src/infra/database/dao/map-guides/drizzleMapGuideDao.ts:40` — `entityInProject`, 4
  - `api/src/infra/database/dao/map-guides/drizzleMapGuideDao.ts:46` — `findGuide`, 5
  - `api/src/application/services/map-context/mapContextTestFixtures.ts:4` — `entity`, 5
  - `api/test/map-context-missing.test.ts:68` — `addGuide`, 6
  - `api/test/map-proposal-trigger.test.ts:73` — `trigger`, 7
  - `api/test/map-reconciliation-adjust.test.ts:51` — `adjustInput`, 4
  - `api/test/map-reconciliation-decide.test.ts:43` — `serviceFor`, 4
  - `api/test/map-reconciliation-decide.test.ts:50` — `input`, 6
- **Contra:** `.agents/rules/code-standards.md` (Parameters)
- **Problema:** passam do limite de 3 parâmetros. A revisão 001 não os listou.
- **Correção esperada:** um objeto de parâmetros, sem mudar comportamento.
- **Teste de regressão:** não se aplica.
- **Conferência:** `cd packages/api && grep -nE "function (entityInProject|findGuide|entity|addGuide|trigger|adjustInput|serviceFor|input)\(" src/infra/database/dao/map-guides/drizzleMapGuideDao.ts src/application/services/map-context/mapContextTestFixtures.ts test/map-context-missing.test.ts test/map-proposal-trigger.test.ts test/map-reconciliation-adjust.test.ts test/map-reconciliation-decide.test.ts` → cada função com até 3 parâmetros; `pnpm --dir packages/api typecheck` → exit 0.

### M-2 (Menor) — Campos novos do banco sem registro na spec
- **Onde:**
  - `docs/specs/mapa-no-ciclo-do-trabalho/spec.md` §14, linhas de `task_map_proposal_runs` e `task_map_proposals`
- **Contra:** spec §14; `correcoes-001.md`, "Lote 6, mudanças a conferir"
- **Problema:** as correções criaram `item_references` e `settled_at` na 0084, e a spec não os cita.
- **Correção esperada:** acrescentar:
  - em `task_map_proposal_runs`: "`item_references`: apelido, ID e versão de cada item, como a sessão os recebeu; as operações são gravadas com os IDs";
  - em `task_map_proposals`: "`settled_at`: quando a decisão foi gravada no mapa; depois disso ela não muda nem é reaplicada se um vínculo novo reabrir a reconciliação".
- **Teste de regressão:** não se aplica.
- **Conferência:** `grep -cE "item_references|settled_at" docs/specs/mapa-no-ciclo-do-trabalho/spec.md` → 2 ou mais.

## O que depende de você
- **Decisão (aberta desde a 001):** premissas P-03 a P-06. Opções: confirmar todas ou ajustar alguma. Recomendação: confirmar; o código já as segue.
- **Decisão (aberta desde a 001):** ordem das migrations. A 0081, em outra branch, tem `when` menor que o da 0084 e será ignorada se a 0084 entrar antes. Opções: publicar a 0081 antes ou dar a ela um `when` maior. Recomendação: conferir o `when` no merge dela.
- **Verificação manual (aberta desde a 001):** depois das correções, abrir uma sessão real com Claude Code e outra com Codex e conferir se produzem um relatório válido (spec §22). Os testes usam respostas prontas.
- **Verificação manual:** a 0084 mudou durante as correções. Se você aplicou a versão anterior em algum banco seu, rode o rollback e aplique de novo. Bancos sem a 0084 não precisam de nada.

## Falhas preexistentes
Nenhuma. As duas instabilidades registradas no lote 6 (`map-work-cycle` V-15 e `automation` V-14) passaram de primeira nesta rodada, em 21,3 s e 24,6 s.

## Divergências entre o relatório do implementador e a evidência
- As linhas de B-1, B-2, B-3, B-4, B-7, B-9 e I-4 aparecem como "bloqueado" no começo de `correcoes-001.md` → o lote 6 as substitui, e a correção existe no código.
- Nenhuma correção declarada como feita falhou na conferência.

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | critical | B-2 | task_07 | — |
| 2 | backend | high | B-1 | task_06 | — |
| 3 | backend | medium | I-1, I-2, I-3 | task_05, task_06 | — |
| 4 | refactor | low | M-1, M-2 | task_02, task_03, task_04, task_06, task_07 | 1, 2, 3 |

**Podem rodar em paralelo:** 1, 2 e 3 (arquivos disjuntos).

**Restrições de todos os lotes:** não altere nada fora do listado. Arquivos `.ts` com até 100 linhas, funções com até 30 linhas e 3 parâmetros, sem comentários nem linhas em branco dentro de funções, sem dependência nova. Contratos em `application/`, implementações em `infra/`. Nenhum teste usa GitHub, IA ou banco de produção; não defina `TEST_DATABASE_URL`. Não rode a suíte completa nem o e2e completo. Registre cada correção em `docs/specs/mapa-no-ciclo-do-trabalho/reviews/correcoes-002.md`, com comando e saída.

### Lote 1 — Ações presas à versão atual do código · backend · critical

> Leia `docs/specs/mapa-no-ciclo-do-trabalho/reviews/review-002.md` (achado B-2 e "Restrições de todos os lotes") e a spec §7, §16 e DEC-05. Corrija:
> 1. **B-2** (task_07 · 07.1 a 07.5) — `mapDecisionWriter.ts`, `mapReconciliationService.ts`, `mapReconciliationController.ts` e, se preciso, `mapReconciliationDao.ts` e `mapReconciliationComposition.ts`: leitura e ações usam a reconciliação do código atual; a decisão grava em uma só reconciliação (REQ-019, REQ-021). Teste: os dois casos do achado em `test/map-reconciliation-code-version.test.ts`. Conferência: o comando do achado → passa.
>
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api typecheck` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-reconciliation-code-version.test.ts test/map-reconciliation-decide.test.ts test/map-reconciliation-adjust.test.ts test/map-reconciliation-conclude.test.ts test/map-reconciliation-conflict.test.ts test/map-reconciliation-access.test.ts test/map-reconciliation-router.test.ts test/map-reconciliation-view.test.ts test/map-reconciliation-reopen.test.ts test/map-proposal-carry-over.test.ts`. Não marque como concluído sem essa saída.

### Lote 2 — Pedido da proposta em arquivo · backend · high

> Independente do lote 1. Leia `docs/specs/mapa-no-ciclo-do-trabalho/reviews/review-002.md` (achado B-1 e "Restrições de todos os lotes"), a spec §16, §18 e DEC-01, e como o contexto do mapa é gravado no preparo da sessão. Corrija:
> 1. **B-1** (task_06 · 06.2) — `mapProposalPrompt.ts`, `mapProposalContextLoader.ts`, `mapProposalLaunch.ts` e o preparo da sessão: dados da proposta em arquivo, pedido sempre dentro de 20.000 caracteres (REQ-013). Mantenha a linha `Relatório: `, usada pelos e2e, a ordem de não obedecer aos dados e a ausência de IDs do mapa. O arquivo não pode mudar o `code_tree` nem entrar no commit. Teste: `test/map-proposal-volume.test.ts`, com o volume de NFR-01.
>
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api typecheck`; `pnpm --dir packages/api exec vitest run src/application/services/map-reconciliation/mapProposalPrompt.test.ts`; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-proposal-volume.test.ts test/map-proposal-trigger.test.ts test/map-proposal-carry-over.test.ts test/map-proposal-removed-target.test.ts test/map-context-session.test.ts test/map-context-purposes.test.ts test/terminal-open.test.ts test/terminal-open-attachments.test.ts`. Por último, sozinho: `pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web exec playwright test e2e/map-work-cycle.spec.ts e2e/map-work-cycle-automation.spec.ts`.

### Lote 3 — Decisões mantidas e resultado fiel · backend · medium

> Independente dos lotes 1 e 2. Leia `docs/specs/mapa-no-ciclo-do-trabalho/reviews/review-002.md` (achados I-1, I-2 e I-3, e "Restrições de todos os lotes") e a spec §7 (BR-05, BR-06) e §16. Corrija nesta ordem:
> 1. **I-2** (task_05 · 05.3) — `proposalScope.ts` e, se preciso, `proposalStateOperations.ts`: resultado coerente com as operações (REQ-014, BR-05).
> 2. **I-1** (task_05 · 05.4) — `decisionCarryOver.ts`: ignorar o `ref` de itens novos (V-08d).
> 3. **I-3** (task_06 · 06.4) — `mapProposalReadStep.ts`, `mapProposalSettlement.ts` e, se preciso, `mapProposalReadContextLoader.ts`: concluir sozinha olhando todas as decisões (V-08f).
>
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api typecheck`; `pnpm --dir packages/api exec vitest run src/application/services/map-reconciliation`; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-proposal-carry-over.test.ts test/map-proposal-state.test.ts test/map-proposal-settlement.test.ts test/map-proposal-read.test.ts test/map-proposal-removed-target.test.ts`.

### Lote 4 — Parâmetros e spec · refactor · low

> Depois dos lotes 1, 2 e 3. Leia `docs/specs/mapa-no-ciclo-do-trabalho/reviews/review-002.md` (achados M-1 e M-2, e "Restrições de todos os lotes"). Não mude comportamento.
> 1. **M-1** — as oito funções listadas no achado, com objeto de parâmetros.
> 2. **M-2** — os dois textos em `spec.md` §14. Se o lote 2 criou um arquivo novo para a proposta, descreva-o em §15 e §16.
>
> Ao terminar, rode e mostre a saída de: as Conferências de M-1 e M-2; `pnpm --dir packages/api typecheck`; `pnpm --dir packages/api exec vitest run src/application/services/map-context`; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-guides.test.ts test/map-guides-router.test.ts test/map-context-missing.test.ts test/map-proposal-trigger.test.ts test/map-reconciliation-adjust.test.ts test/map-reconciliation-decide.test.ts`.
