---
title: "Revisão de conformidade 007: Critérios aprovados, revisão e escolha de modelo na execução direta"
type: test
complexity: low
verdict: APROVADO COM RESSALVAS
lotes: 1
---

# Revisão de conformidade 007: Critérios aprovados, revisão e escolha de modelo na execução direta

> **Data:** 2026-11-28 · **Escopo:** feature inteira, **revisão final**. As 7 tarefas estão `completed` (24/24), e o checker valida; o pedido falava em tarefas não concluídas, mas a premissa não vale mais desde a review-005. · **Intervalo:** mudanças locais (staged + não staged + 63 arquivos novos) sobre `origin/main` `8f86de9`, que agora é o `HEAD` de `flow/issue-22`
> **Spec:** `docs/specs/revisao-na-execucao-direta/spec.md`, `_tasks.md`, `task_01.md`–`task_07.md`; `docs/specs/publicacao-com-commits-e-pr/spec.md` · **Regras lidas:** `CLAUDE.md`, `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `nextjs-folder-structure`, `layered-backend`, `software-testing`, `e2e-environment`, `git-rebase`

## Veredito: APROVADO COM RESSALVAS

A integração pedida na review-006 está feita. A branch está sobre a main atual, sem conflitos pendentes, e a 0060 está depois da 0059. A REQ-015 e a REQ-017 foram reaplicadas na estrutura nova da #13. Todas as verificações da §24 passaram no tree integrado, inclusive `build` e os três specs e2e afetados. Restam dois achados menores sobre testes e as cinco atualizações de spec que continuam abertas.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 0 | 0 | 2 | 5 |

## Verificação executada

Shell sem `TEST_DATABASE_URL` e sem `GITHUB_REPOSITORY_CLIENT_ID/SECRET`; um comando de cada vez, no tree integrado.

| Comando | Saída | Resultado |
|---|---|---|
| `git rev-list --count HEAD..origin/main` (depois de `git fetch`) | 0; `HEAD` = `8f86de9` | ✅ |
| `git diff --name-only --diff-filter=U` e busca por marcadores de conflito | nada | ✅ |
| `_journal.json` / `FEATURE_MIGRATIONS` | `…, 57: 0058_session_plan_runs, 58: 0059_task_publications, 59: 0060_acceptance_criteria`; `"0059_task_publications", "0060_acceptance_criteria"` | ✅ D-01 |
| `pnpm --dir packages/api test` | exit 0 · 165 arquivos, 1065 passaram | ✅ |
| `pnpm --dir packages/api test:integration` | exit 0 · 267 arquivos passaram, 2 pulados · 1141 testes passaram, 5 pulados (os de sempre) | ✅ |
| `pnpm --dir apps/web test` | exit 0 · 143 arquivos, 777 passaram | ✅ |
| `pnpm typecheck` / `pnpm lint` / `pnpm build` | exit 0 / exit 0 / exit 0 | ✅ |
| `pnpm --dir apps/web e2e:prepare` | exit 0 | ✅ |
| `test:e2e e2e/direct-execution-review.spec.ts` (V-14a) | 1 passou (39,3 s), 0 falhas, 0 pulados | ✅ |
| `test:e2e e2e/route-switch.spec.ts` | 1 passou (24,8 s) | ✅ |
| `test:e2e e2e/publication.spec.ts` (#20) | 1 passou (23,7 s) | ✅ |
| `tasks_status.py` | 24/24, validação OK | ✅ |
| `scan_diff.py --worktree --base origin/main --max-lines 100` | sem dependências novas; `schema.ts` com 131 linhas (já passava do limite na main, +1 export); "secret-like" é o client secret falso do e2e; o comentário é o da regex RN-01 | ✅ |

## Conferência da correção da review-006

| Item do lote | Status | Evidência |
|---|---|---|
| Integrar com `origin/main` | ✅ | `HEAD` = `8f86de9`, 0 commits atrás, sem conflitos; o `ExecutionHistory.tsx` apagado na main continua fora do tree |
| REQ-015 no `SessionDialogPanel` | ✅ | `SessionDialogPanel.tsx`: `switchChoiceChange(session.switchChoice)` substitui a escolha da sessão na linha de histórico. `ExecutionHistorySwitch.test.tsx` renderiza o `SessionDialogPanel` e confere o texto exato "Ana · PRD → Execução direta · Opus · Máximo → Sonnet · Alto", sem duplicar "Sonnet · Alto", além dos casos de escolha igual e de troca legada |
| REQ-017 nas abas novas | ✅ | `OperatorStages.tsx`: `enabled: tasks.readable \|\| directReviewAvailable(detail)` na estrutura da main (`review.tab`, `publication.tab`); V-12h em `OperatorStagesReview.test.tsx` confere a Revisão ao lado da Publicação |
| Frase "Revisa contra" (I-1/M-4 da review-001) | ✅ | preservada em `ReviewStage.tsx` (`planning.source ?? publication`) |
| 0060 depois da 0059 | ✅ | ver a tabela acima |
| US-03/3 integrado | 🟡 menor | a regra da main não depende de rota (`publicationRules.ts:9-15`) e lê o último ciclo da tarefa, qualquer que seja a base. Como a rota direta agora cria ciclos (V-14 chega a "Aprovada"), a liberação segue por construção. O teste novo, porém, não prova isso como diz o nome (M-1) |
| V-14 no fluxo de diálogo | ✅ | `direct-execution-review.spec.ts` espera o diálogo "Terminal", decide os critérios dentro dele e o fecha antes de abrir o relatório; sem sleeps e com o `timeout` no padrão dos specs |
| Registros das tasks 05/06/07 | ✅ | entradas "Integração com a main · review-006" e "Revalidação após integração"; as contagens batem com as desta sessão |

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001…REQ-021, RN-01…RN-09, B-01…B-09, NFR-01…04, DEC-01…04 | ✅ | suítes da API, integração e web verdes no tree integrado; REQ-021 pela regra da #20 (V-13 em `publicationRules.test.ts`, 19 testes, já verificada na review-006) |
| US-01…US-04 | ✅ | V-14a no fluxo novo; US-03/3, ver M-1 |
| "Comportamento que não muda" | ✅ | `route-switch.spec.ts`, `publication.spec.ts` e as suítes da #9/#14 verdes; os testes do diálogo da #13 passam com a linha de histórico acrescentada |
| V-01…V-15 | ✅ | |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máx. 100 linhas por `.ts`, funções ≤ 30 linhas, ≤ 3 parâmetros | ✅ | sem arquivo novo acima do limite |
| Sem linhas em branco dentro de funções (`code-standards.md`, "Blank Lines") | ❌ menor | `packages/api/test/publication-stage.test.ts`, no caso novo, separa os dois blocos com linha em branco (M-1) |
| Placement (`nextjs-folder-structure`) | ✅ | tudo continua em `features/issues/assigned-work` |
| E2E (`e2e-testing.md`) | ✅ | locators acessíveis, sincronização por estado |
| Sem commit/push/PR sem pedido | ✅ | nenhum commit novo; o trabalho segue como mudanças locais |

## Achados

### M-1 (Menor) — O teste "direct-route" da publicação não exercita a rota direta · task_06 · 06.2
- **Onde:** `packages/api/test/publication-stage.test.ts`, caso "blocks a direct-route publication without a review and releases it for the latest approved cycle", com `stageFixture({ cycleState: null | "approved" })`.
- **Contra:** `software-testing` (o nome e o cenário devem corresponder ao que o teste prova); `code-standards.md`, "Blank Lines".
- **Problema:** `stageFixture` (`publication-support.ts:20-33`) é toda feita de dublês e não tem rota nem base de ciclo. Se a regra passasse a liberar a rota direta sem revisão, o teste continuaria verde, porque a rota não chega ao loader. Ele repete o V-13a/b da #20 com outro nome, e o cenário US-03/3 de ponta a ponta (revisão direta Aprovada → aba Publicação liberada) não tem prova automática. Há também uma linha em branco dentro da função de teste.
- **Correção esperada:** um destes dois caminhos.
  - Renomear o caso para o que ele prova (bloqueio e liberação pelo último ciclo) e tirar a linha em branco.
  - De preferência, provar US-03/3 de verdade: acrescentar ao fim da V-14a a checagem de que a aba Publicação aparece liberada depois de "Aprovada na rodada 1"; ou fazer um teste de serviço com Postgres real, trabalho de rota direta e ciclo de base `criteria` aprovado.

### M-2 (Menor) — Nome do arquivo de teste aponta para um componente que não existe mais · task_05 · 05.5
- **Onde:** `apps/web/src/features/issues/assigned-work/components/ExecutionHistorySwitch.test.tsx` testa o `SessionDialogPanel`.
- **Contra:** convenção de nomes do projeto (teste junto do componente que exercita); clareza.
- **Correção esperada:** renomear para `SessionDialogPanelSwitch.test.tsx` (ou nome equivalente), sem mudar os oráculos.

## Atualizações de spec a discutir
As cinco da review-004 continuam abertas:
- timeline com o discriminante `type` em vez de `kind`;
- `CriteriaView.proposedAt`, `criteria_not_found` e `switchChoice` fora dos contratos da §15;
- CHECK do caminho e FK `artifact_id` na 0060, além da §14;
- §16 item 1: o bloco é gravado e só escondido na leitura;
- DEC-04: sessão encerrada com `route_switch_choice_rejected` e nota.

Uma observação de processo, que não é achado: o trabalho está como mudanças locais sobre `8f86de9`, com parte staged e parte não (`MM` em `OperatorStagesReview.test.tsx`). Para publicar, a skill `flow-pull-request` vai separar os commits a partir desse estado.

## Divergências entre o relatório do implementador e a evidência
- task_06: "acrescentei prova no `PublicationStageLoader` real" para a rota direta. → O loader é real, mas as dependências são dublês sem rota; o caso não distingue a rota direta (M-1).
- As demais contagens batem com esta sessão: API 1065, integração 1141 + 5 pulados, web 777, três e2e verdes.

## Prompt de correção

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | test | low | M-1, M-2 | task_06, task_05 | — |

### Lote 1 — Prova honesta da US-03/3 e nomes de testes · test · low

> Leia `docs/specs/revisao-na-execucao-direta/reviews/review-007.md` (M-1, M-2), a US-03 cen. 3 da spec, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md` e as skills `software-testing` e `e2e-environment`.
>
> 1. **M-1:** em `apps/web/e2e/direct-execution-review.spec.ts`, depois de "Aprovada na rodada 1", confira pela interface que a aba Publicação aparece e que a ação de publicar não fica bloqueada por "Publique depois de uma revisão aprovada". Não publique de fato. Em `packages/api/test/publication-stage.test.ts`, renomeie o caso para o que ele prova (último ciclo, sem rota) e remova a linha em branco interna.
> 2. **M-2:** renomeie `ExecutionHistorySwitch.test.tsx` para `SessionDialogPanelSwitch.test.tsx`, sem mudar os oráculos.
> 3. Anote no registro das tasks 05 e 06.
>
> Verificação:
> - `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/SessionDialogPanelSwitch.test.tsx`;
> - `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-stage.test.ts`;
> - `pnpm --dir apps/web e2e:prepare && pnpm --dir apps/web test:e2e e2e/direct-execution-review.spec.ts` (1 passou, 0 pulados);
> - `pnpm --dir apps/web lint`.
