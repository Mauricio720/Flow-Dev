---
title: "Revisão de conformidade 004: Contexto do mapa para os agentes e reconciliação antes de publicar"
type: backend
complexity: low
verdict: APROVADO COM RESSALVAS
lotes: 1
---

# Revisão de conformidade 004: Contexto do mapa para os agentes e reconciliação antes de publicar

> **Data:** 2027-01-01 · **Escopo:** correções de `correcoes-003.md`, tudo o que elas tocaram e a feature inteira, mudanças não commitadas em `flow/issue-92` · **Intervalo:** `1a0313a...árvore de trabalho`
> **Spec:** `docs/specs/mapa-no-ciclo-do-trabalho/spec.md`, `_tasks.md`, `task_01.md` a `task_11.md` · **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment`, `software-testing`

## Veredito: APROVADO COM RESSALVAS

Os três achados da revisão 003 foram corrigidos, e nenhum requisito da spec está ausente ou parcial. Resta um achado menor: aceitar a remoção de uma conexão pede confirmação com a lista vazia (M-1). A remoção em si funciona.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 0 | 1 | 4 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web lint` | exit 0 · 0 erros, 1 aviso (`'Follow' is defined but never used`, arquivo fora desta entrega) | ✅ |
| `vitest run` em `packages/api`: testes unitários criados ou alterados, mais automação, publicação e reconciliação | exit 0 · 40 arquivos, 285 testes | ✅ |
| `vitest run --config vitest.integration.config.ts`: testes de integração criados ou alterados | exit 0 · 48 arquivos, 167 testes | ✅ |
| `vitest run` em `apps/web`: testes criados ou alterados | exit 0 · 13 arquivos, 69 testes | ✅ |
| `pnpm --dir apps/web e2e:prepare` e `playwright test` com `map-work-cycle` e `map-work-cycle-automation` | exit 0 · 3 testes (V-14, V-15, V-16) em 1,4 min, sem repetição | ✅ |
| `git diff HEAD --check` e busca por importação de `infra/` em `application/` | sem saída | ✅ |

- Só os e2e do ciclo do mapa foram repetidos, porque as correções da 003 mudaram só a leitura da proposta e o texto enviado ao agente.
- Os de `publication`, `automation` e `terminal-execution` passaram na revisão 003; os de `map-linked-issues` e `application-map`, na 001. O código desses fluxos não mudou depois.
- As suítes completas não rodaram: pertencem à etapa de Regressão.

## Correções da revisão 003

| Achado | Situação | Evidência |
|---|---|---|
| I-1 | ✅ corrigido | `proposalResult.ts` tira o resultado do efeito das operações, e `removed` sem remoção do alvo é recusado com motivo. Testes: `proposalStateOperations.test.ts` (as quatro linhas da tabela), `proposalResult.test.ts` (conexões), `map-proposal-settlement.test.ts` (tentativa com falha e mapa igual), `map-reconciliation-removal.test.ts` |
| M-1 | ✅ corrigido | Texto em `apps/web/PRODUCT.md:64` e `spec.md:261`; a conferência devolve 1 em cada arquivo |
| M-2 | ✅ corrigido | `decisionCarryOver.test.ts:27`, `link` com 3 parâmetros; os casos foram mantidos |

Conferi também as escolhas registradas pelo implementador, e nenhuma contraria a spec:
- "Criado" sem efeito, fora de entidade planejada, vira "Sem mudança".
- "Removido" sem remoção também é recusado em entidade planejada.
- Uma recusa cujos valores já entraram no mapa por outro caminho volta como "Sem mudança", sem decisão. A proposta passou a dizer outra coisa, então pedir nova decisão é coerente com BR-06.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 a REQ-012, BR-01, BR-03 | ✅ | Testes `map-context-*`, `map-guides*`, `planning-map-context`, `EntityGuides`, `GuidePicker`, `WorkMapContext`; e2e V-14 |
| REQ-013 | ✅ | `map-proposal-volume.test.ts`, `map-proposal-trigger.test.ts` |
| REQ-014 | ✅ | `proposalStateOperations.test.ts`, `proposalResult.test.ts` |
| REQ-015 a REQ-019 | ✅ | `proposalScope.test.ts`, `map-proposal-settlement.test.ts`, `map-reconciliation-code-version.test.ts` |
| REQ-020 | ✅ | `map-reconciliation-removal.test.ts`: a entidade só sai com a lista confirmada. Conexão em M-1 |
| REQ-021, REQ-022, BR-11 | ✅ | `map-reconciliation-conclude.test.ts`, `map-reconciliation-conflict.test.ts` |
| REQ-023, REQ-025 a REQ-027 | ✅ | `publication-map-reconciliation.test.ts`, `application-map-history.test.ts`, `automation-map-reconciliation.test.ts`; e2e V-15 e V-16 |
| REQ-024, BR-06, B-13 | ✅ | `map-proposal-carry-over.test.ts`, `decisionCarryOver.test.ts`, `map-reconciliation-code-version.test.ts` |
| BR-02, BR-04, BR-05, BR-07 a BR-10 | ✅ | `reconciliationRules.test.ts`, `proposalStateOperations.test.ts`, `map-reconciliation-decide.test.ts`, `-active-run`, `-reopen` |
| B-01 a B-12, B-14, B-15 | ✅ | Testes citados acima; `map-context-succession.test.ts` |
| NFR-01 a NFR-04, §19 | ✅ | `map-context-volume.test.ts`, `map-proposal-trigger.test.ts`, testes de teclado, `mapReconciliationLog.test.ts` |
| DEC-01 a DEC-06 | ✅ | Conferidas no código |
| Não muda (§9) | ✅ | `map-context-session.test.ts`, `planning-map-context.test.ts`, `publicationRules.test.ts`, `skill-human-list.test.ts`, `OperatorStagesMapTab.test.tsx` |
| §14, §20 | ✅ | `map-work-cycle-migration.test.ts`, `map-work-cycle-constraints.test.ts` |
| Fora de escopo (§4) | ✅ | Nenhum item excluído foi construído |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máximo de 100 linhas por `.ts` (`code-standards.md`, File Size) | ✅ | Só `schema.ts` e `planning-worker.test.ts` passam, e já passavam na base |
| Funções com até 30 linhas e 3 parâmetros | ✅ | `scopeProposals`, a maior função alterada, tem 21 linhas; M-2 da 003 corrigido |
| Sem comentários, sem segredos | ✅ | Nenhum caso no diff |
| `application/` não depende de `infra/` (`layered-backend`) | ✅ | Busca sem resultado |
| tRPC, estrutura do Next.js e e2e | ✅ | Sem mudança de padrão nas correções |

## Achados

### M-1 (Menor) — Remover uma conexão pede confirmação com a lista vazia
- **Tarefa:** task_07 · 07.1
- **Onde:**
  - `packages/api/src/application/services/map-reconciliation/decisionRules.ts:15`
  - `packages/api/src/application/services/map-reconciliation/mapReconciliationService.ts:32`
  - `packages/api/src/infra/database/dao/map-reconciliation/mapReconciliationView.ts:36`
- **Contra:** REQ-020, que pede a confirmação para entidade
- **Problema:** confirmado por leitura. Os três pontos exigem confirmação sempre que o resultado é `removed`, mas `removalSet` só parte de entidades. Para um alvo que é conexão, o painel diz "Ao concluir, estes itens saem do mapa." e não lista nada. O cartão mostra a conexão como "Sai do mapa", e a conclusão a remove. O implementador registrou este ponto como pendente.
- **Correção esperada:** a remoção de um alvo que é conexão é aceita sem o painel, porque o cartão já mostra o que sai. A remoção de entidade continua exigindo a lista, inclusive com resultado `removed` e lista ausente ou mudada. Não altere `removalSet`, que o chat do mapa também usa.
- **Teste de regressão:** em `packages/api/test/map-reconciliation-removal.test.ts`, o caso "removes a linked connection reported as changed, after the confirmation" passa a aceitar sem `listHash`; em `packages/api/test/map-reconciliation-view.test.ts`, conexão removida → `removal` nulo e a mudança `removed` presente. Os casos de entidade ficam como estão.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-reconciliation-removal.test.ts test/map-reconciliation-view.test.ts test/map-reconciliation-decide.test.ts` → passa, com os casos novos.

## O que depende de você
- **Decisão (aberta desde a 001):** premissas P-03 a P-06. Opções: confirmar todas ou ajustar alguma. Recomendação: confirmar; o código já as segue.
- **Decisão (aberta desde a 001):** ordem das migrations. A 0081, em outra branch, tem `when` menor que o da 0084 e será ignorada se a 0084 entrar antes. Opções: publicar a 0081 antes ou dar a ela um `when` maior. Recomendação: conferir o `when` no merge dela.
- **Verificação manual (aberta desde a 001):** abrir uma sessão real com Claude Code e outra com Codex e conferir se leem `mapa-proposta.md` e produzem um relatório válido, inclusive com uma remoção (spec §22). Os testes usam respostas prontas.
- **Verificação manual (aberta desde a 002):** se você aplicou uma versão anterior da 0084 em algum banco seu, rode o rollback e aplique de novo. Bancos sem a 0084 não precisam de nada.

## Falhas preexistentes
Nenhuma.

## Divergências entre o relatório do implementador e a evidência
Nenhuma. As correções declaradas passaram nas conferências.

## Prompt de correção

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | low | M-1 | task_07 | — |

### Lote 1 — Confirmação só quando há lista · backend · low

> Leia `docs/specs/mapa-no-ciclo-do-trabalho/reviews/review-004.md` (achado M-1) e a spec §7 (REQ-020) e B-10. Corrija:
> 1. **M-1** (task_07 · 07.1) — `decisionRules.ts`, `mapReconciliationService.ts` e `mapReconciliationView.ts`: alvo que é conexão não pede confirmação de lista; entidade continua pedindo. Testes: os do achado.
>
> Restrições: não altere nada fora do listado, nem `removalSet`. Arquivos `.ts` com até 100 linhas, funções com até 30 linhas e 3 parâmetros, sem comentários nem linhas em branco dentro de funções, sem dependência nova. Não defina `TEST_DATABASE_URL` nem rode a suíte completa ou o e2e completo. Registre a correção em `docs/specs/mapa-no-ciclo-do-trabalho/reviews/correcoes-004.md`, com comando e saída.
>
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api typecheck`; `pnpm --dir packages/api exec vitest run src/application/services/map-reconciliation`; a Conferência do achado; e, por último e sozinho, `pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web exec playwright test e2e/map-work-cycle.spec.ts`. Não marque como concluído sem essa saída.
