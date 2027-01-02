---
title: "Revisão de conformidade 003: Contexto do mapa para os agentes e reconciliação antes de publicar"
type: backend
complexity: medium
verdict: REPROVADO
lotes: 2
---

# Revisão de conformidade 003: Contexto do mapa para os agentes e reconciliação antes de publicar

> **Data:** 2027-01-01 · **Escopo:** correções de `correcoes-002.md`, tudo o que elas tocaram, a mudança da aba Publicação feita junto e a feature inteira, mudanças não commitadas em `flow/issue-92` · **Intervalo:** `1a0313a...árvore de trabalho`
> **Spec:** `docs/specs/mapa-no-ciclo-do-trabalho/spec.md`, `_tasks.md`, `task_01.md` a `task_11.md` · **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment`, `software-testing`

Caminhos abreviados neste relatório: `api/` = `packages/api/`, `web/` = `apps/web/`.

## Veredito: REPROVADO

Os sete achados da revisão 002 passam nas conferências, e não há bloqueio. Resta um caso do I-2 que aquela correção não cobriu: uma proposta "Removido" sem a operação de remoção pode ser confirmada e concluída, e o item continua no mapa (I-1).

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 1 | 2 | 4 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web lint` | exit 0 · 0 erros, 1 aviso (`'Follow' is defined but never used`, arquivo fora desta entrega) | ✅ |
| `vitest run` em `packages/api`: testes unitários criados ou alterados, mais automação, publicação, reconciliação e sessões | exit 0 · 93 arquivos, 608 testes | ✅ |
| `vitest run --config vitest.integration.config.ts`: testes de integração criados ou alterados e os que cobrem os arquivos alterados | exit 0 · 67 arquivos, 264 testes | ✅ |
| `vitest run` em `apps/web`: testes criados ou alterados, mais os de publicação | exit 0 · 17 arquivos, 93 testes | ✅ |
| `pnpm --dir apps/web e2e:prepare` e `playwright test` com `map-work-cycle`, `map-work-cycle-automation`, `publication`, `automation` e `terminal-execution` | exit 0 · 8 testes em 2,3 min, sem repetição | ✅ |
| `git diff HEAD --check` e busca por importação de `infra/` em `application/` | sem saída | ✅ |
| Sonda descartável em `/tmp`, com os serviços reais e Postgres de teste | reproduziu I-1 | ❌ |

- `terminal-execution` entrou porque as correções mudaram a abertura de sessões e a entrega de anexos.
- Os e2e de `map-linked-issues` (V-14, V-15, V-16) e `application-map` (V-13a) não foram repetidos: passaram na revisão 001, e as correções da 002 não mudaram o código desses fluxos.
- As suítes completas não rodaram: pertencem à etapa de Regressão.
- A sonda foi apagada e não deixou arquivo no repositório.

## Correções da revisão 002

| Achado | Situação | Evidência |
|---|---|---|
| B-1 | ✅ corrigido | Dados em `mapa-proposta.md`, na pasta da sessão. `map-proposal-volume.test.ts` abre a sessão com 300 entidades e 600 conexões, e o pedido não cresce com o mapa |
| B-2 | ✅ corrigido | `mapDecisionWriter.ts` filtra pela reconciliação; serviço e controller usam o código atual. `map-reconciliation-code-version.test.ts`, 4 casos |
| I-1 | ✅ corrigido | `decisionCarryOver.ts` ignora o `ref` inventado; `decisionCarryOver.test.ts` |
| I-2 | 🟡 conferência passa | "Sem mudança" não altera mais o mapa, e planejada não construída fica sem operações. Os outros resultados continuam sem conferência: I-1 desta revisão |
| I-3 | ✅ corrigido | `keptDecisions.ts`; `map-proposal-carry-over.test.ts` cobre as duas tentativas e a decisão tomada à mão |
| M-1 | ✅ corrigido | As oito funções têm até 3 parâmetros |
| M-2 | ✅ corrigido | `spec.md` §14, §15 e §16 |

**Aba Publicação**, mudada a pedido da operadora: correta e testada em `OperatorStagesMapTab.test.tsx` (7 casos). Trabalho sem motivo do mapa continua abrindo como antes, e uma sessão ativa ainda tem prioridade. Falta registrar na documentação (M-1).

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 a REQ-012, BR-01, BR-03 | ✅ | Testes `map-context-*`, `map-guides*`, `planning-map-context`, `EntityGuides`, `GuidePicker`, `WorkMapContext`; e2e V-14 |
| REQ-013 | ✅ | `map-proposal-volume.test.ts`, `map-proposal-trigger.test.ts` |
| REQ-014 | 🟡 | O resultado mostrado pode não corresponder às operações (I-1) |
| REQ-015 a REQ-019 | ✅ | `proposalScope.test.ts`, `map-proposal-settlement.test.ts`, `map-reconciliation-code-version.test.ts` |
| REQ-020 | 🟡 | A lista é mostrada e confirmada; em I-1 ela vem vazia e nada é removido |
| REQ-021, REQ-022, BR-11 | ✅ | `map-reconciliation-conclude.test.ts`, `map-reconciliation-conflict.test.ts` |
| REQ-023, REQ-025 a REQ-027 | ✅ | `publication-map-reconciliation.test.ts`, `application-map-history.test.ts`, `automation-map-reconciliation.test.ts`; e2e V-15 e V-16 |
| REQ-024, BR-06, B-13 | ✅ | `map-proposal-carry-over.test.ts`, `decisionCarryOver.test.ts`, `map-reconciliation-code-version.test.ts` |
| BR-02, BR-04, BR-05, BR-07 a BR-10 | ✅ | `reconciliationRules.test.ts`, `proposalStateOperations.test.ts`, `map-reconciliation-decide.test.ts`, `-active-run`, `-reopen` |
| B-01 a B-12, B-14, B-15 | ✅ | Testes citados acima; `map-context-succession.test.ts` |
| NFR-01 a NFR-04, §19 | ✅ | `map-context-volume.test.ts`, `map-proposal-trigger.test.ts`, testes de teclado, `mapReconciliationLog.test.ts` |
| DEC-01 a DEC-06 | ✅ | Conferidas no código |
| Não muda (§9) | ✅ | `map-context-session.test.ts`, `planning-map-context.test.ts`, `publicationRules.test.ts`, `skill-human-list.test.ts`, `OperatorStagesMapTab.test.tsx`; e2e `terminal-execution` (anexos) |
| §14, §20 | ✅ | `map-work-cycle-migration.test.ts`, `map-work-cycle-constraints.test.ts` |
| Fora de escopo (§4) | ✅ | Nenhum item excluído foi construído |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máximo de 100 linhas por `.ts` (`code-standards.md`, File Size) | ✅ | Só `schema.ts` e `planning-worker.test.ts` passam, e já passavam na base |
| Máximo de 3 parâmetros em funções e métodos | ❌ | M-2. Os construtores com mais de 3 dependências não são achado: seguem um uso que já existe no repositório |
| Sem comentários, sem segredos | ✅ | Nenhum caso no diff |
| `application/` não depende de `infra/` (`layered-backend`) | ✅ | Busca sem resultado |
| tRPC, estrutura do Next.js e e2e | ✅ | Sem mudança de padrão nas correções |

## Achados

### I-1 (Importante) — "Removido" pode ser confirmado sem remover nada
- **Tarefa:** task_05 · 05.3
- **Onde:**
  - `packages/api/src/application/services/map-reconciliation/proposalResult.ts:15` — todo resultado diferente de `unchanged` passa sem conferir as operações
  - `packages/api/src/application/services/map-reconciliation/proposalStateOperations.test.ts:55` — o caso fixa uma remoção como `changed`
- **Contra:** REQ-014, REQ-020
- **Problema:** **reproduzido** em uma entidade Identificada, com aceite e conclusão:

  | Relatório do agente | O que a tela mostra | O que acontece no mapa |
  |---|---|---|
  | `removed`, sem operações | "Removido", com confirmação de lista vazia | nada; a entidade continua, e a publicação é liberada |
  | `removed`, só com `update_entity` | "Removido", com confirmação de lista vazia | troca a tecnologia e o estado; a entidade continua |
  | `changed`, sem operações | "Alterado", sem antes e depois | nada |
  | `changed`, com `remove` do alvo | "Alterado", com a lista de remoção | remove a entidade |

  Nos dois primeiros, a pessoa confirma uma remoção que não ocorre. A correção da 002 só tratou o `unchanged`.
- **Correção esperada:** o resultado sai do efeito das operações, para entidade e conexão.
  - Remoção do próprio alvo → `removed`, qualquer que seja o resultado informado.
  - `removed` sem remoção do alvo → não é proposta válida. Segue o caminho do alvo omitido (REQ-018), com um motivo próprio, e permite "Tentar de novo" ou "Sem mudança".
  - `changed` sem efeito no mapa → `unchanged`, sem operações.
  - Entidade planejada e não construída e `created` sem operações em entidade planejada continuam como hoje.
- **Teste de regressão:** as quatro linhas da tabela em `proposalStateOperations.test.ts`, com a expectativa da linha 55 trocada para `removed`. Em `packages/api/test/map-proposal-settlement.test.ts`, `removed` sem remoção em entidade Identificada → tentativa com falha e motivo, alvo sem proposta válida e mapa igual.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/map-reconciliation/proposalStateOperations.test.ts src/application/services/map-reconciliation/proposalScope.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-proposal-settlement.test.ts test/map-reconciliation-removal.test.ts` → passam, com os casos novos.

### M-1 (Menor) — A abertura na aba Publicação não está documentada
- **Tarefa:** task_11 · 11.1
- **Onde:**
  - `apps/web/PRODUCT.md:64`, item "Reconciliação antes de publicar"
  - `docs/specs/mapa-no-ciclo-do-trabalho/spec.md:261`, §13, linha "Trabalho" da tabela de componentes
- **Contra:** comportamento já decidido pela operadora e implementado em `OperatorStages.tsx`, sem registro
- **Problema:** um trabalho que espera o mapa agora abre em Publicação, e não em Tarefas. Nenhum documento diz isso.
- **Correção esperada:** acrescentar aos dois lugares: "Enquanto o mapa estiver em preparo, pendente ou com falha, e sem outra etapa ativa, o trabalho abre na aba Publicação e continua nela depois da conclusão, durante a visita."
- **Teste de regressão:** não se aplica (documentação).
- **Conferência:** `grep -c "abre na aba Publicação" apps/web/PRODUCT.md docs/specs/mapa-no-ciclo-do-trabalho/spec.md` → 1 em cada arquivo.

### M-2 (Menor) — Função de teste nova com 4 parâmetros
- **Tarefa:** task_05 · 05.4
- **Onde:** `packages/api/src/application/services/map-reconciliation/decisionCarryOver.test.ts:27` — `link(ref, target, type, source)`
- **Contra:** `code-standards.md`, Parameters
- **Problema:** criada na correção do I-1 da 002, passa do limite de 3.
- **Correção esperada:** reunir `type` e `source` em um objeto opcional, sem mudar os casos.
- **Teste de regressão:** não se aplica (refatoração).
- **Conferência:** `grep -n "const link = (" packages/api/src/application/services/map-reconciliation/decisionCarryOver.test.ts` → até 3 parâmetros; `pnpm --dir packages/api exec vitest run src/application/services/map-reconciliation/decisionCarryOver.test.ts` → 7 testes passam.

## O que depende de você
- **Decisão (aberta desde a 001):** premissas P-03 a P-06. Opções: confirmar todas ou ajustar alguma. Recomendação: confirmar; o código já as segue.
- **Decisão (aberta desde a 001):** ordem das migrations. A 0081, em outra branch, tem `when` menor que o da 0084 e será ignorada se a 0084 entrar antes. Opções: publicar a 0081 antes ou dar a ela um `when` maior. Recomendação: conferir o `when` no merge dela.
- **Verificação manual (aberta desde a 001):** abrir uma sessão real com Claude Code e outra com Codex e conferir se leem `mapa-proposta.md` e produzem um relatório válido (spec §22). Os testes usam respostas prontas.
- **Verificação manual (aberta desde a 002):** se você aplicou uma versão anterior da 0084 em algum banco seu, rode o rollback e aplique de novo. Bancos sem a 0084 não precisam de nada.

## Falhas preexistentes
Nenhuma.

## Divergências entre o relatório do implementador e a evidência
- O lote 3 registra que "Alterado" sem operações "não muda o mapa" → confirmado. O registro não cita o caso mais grave, "Removido" sem remoção (I-1).
- Nenhuma correção declarada como feita falhou na conferência.

## Prompt de correção

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | medium | I-1 | task_05 | — |
| 2 | docs | low | M-1, M-2 | task_05, task_11 | — |

**Podem rodar em paralelo:** 1 e 2 (arquivos disjuntos).

**Restrições de todos os lotes:** não altere nada fora do listado. Arquivos `.ts` com até 100 linhas, funções com até 30 linhas e 3 parâmetros, sem comentários nem linhas em branco dentro de funções, sem dependência nova. Contratos em `application/`, implementações em `infra/`. Nenhum teste usa GitHub, IA ou banco de produção; não defina `TEST_DATABASE_URL`. Não rode a suíte completa nem o e2e completo. Registre cada correção em `docs/specs/mapa-no-ciclo-do-trabalho/reviews/correcoes-003.md`, com comando e saída.

### Lote 1 — Resultado fiel às operações · backend · medium

> Leia `docs/specs/mapa-no-ciclo-do-trabalho/reviews/review-003.md` (achado I-1 e "Restrições de todos os lotes") e a spec §7 (REQ-014, REQ-018, REQ-020, BR-04, BR-05). Corrija:
> 1. **I-1** (task_05 · 05.3) — `proposalResult.ts`, `proposalScope.ts` e, se preciso, `mapProposalSettlement.ts`, em `packages/api/src/application/services/map-reconciliation/`: o resultado sai do efeito das operações, como na "Correção esperada". Confira também alvo que é conexão e conexão entre dois alvos, que aparece só no de origem. Não enfraqueça os casos de entidade planejada. Testes: os do achado.
>
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api typecheck`; `pnpm --dir packages/api exec vitest run src/application/services/map-reconciliation`; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-proposal-settlement.test.ts test/map-proposal-state.test.ts test/map-proposal-carry-over.test.ts test/map-reconciliation-removal.test.ts test/map-reconciliation-conclude.test.ts test/map-reconciliation-view.test.ts`. Por último, sozinho: `pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web exec playwright test e2e/map-work-cycle.spec.ts e2e/map-work-cycle-automation.spec.ts`. Não marque como concluído sem essa saída.

### Lote 2 — Documentação e parâmetros · docs · low

> Independente do lote 1. Leia `docs/specs/mapa-no-ciclo-do-trabalho/reviews/review-003.md` (achados M-1 e M-2, e "Restrições de todos os lotes"). Não mude comportamento.
> 1. **M-1** (task_11 · 11.1) — o texto do achado em `apps/web/PRODUCT.md` e na linha "Trabalho" da tabela de componentes de `spec.md`.
> 2. **M-2** (task_05 · 05.4) — `decisionCarryOver.test.ts`: `link` com até 3 parâmetros.
>
> Ao terminar, rode e mostre a saída das Conferências de M-1 e M-2.
