---
title: "Revisão de conformidade 008: Critérios aprovados, revisão e escolha de modelo na execução direta"
type: docs
complexity: low
verdict: APROVADO COM RESSALVAS
lotes: 0
---

# Revisão de conformidade 008: Critérios aprovados, revisão e escolha de modelo na execução direta

> **Data:** 2026-11-28 · **Escopo:** feature inteira, **revisão final**. As 7 tarefas estão `completed` (24/24), e o checker valida; o pedido falava em tarefas não concluídas, mas a premissa não vale desde a review-005. · **Intervalo:** mudanças locais sobre `origin/main` `8f86de9` (`HEAD` de `flow/issue-22`, 0 commits atrás depois de `git fetch`)
> **Spec:** `docs/specs/revisao-na-execucao-direta/spec.md`, `_tasks.md`, `task_01.md`–`task_07.md` · **Regras lidas:** `CLAUDE.md`, `AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `software-testing` e `e2e-environment`

## Veredito: APROVADO COM RESSALVAS

As duas correções da review-007 estão feitas e verificadas. A US-03 cen. 3 agora tem prova de ponta a ponta na V-14a, e os nomes dos testes dizem o que eles provam. Não há achados de código. As ressalvas são só as cinco atualizações de spec que continuam abertas.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 0 | 0 | 0 | 5 |

## Verificação executada

Shell sem `TEST_DATABASE_URL` e sem `GITHUB_REPOSITORY_CLIENT_ID/SECRET`. Depois da review-007 só mudaram arquivos de teste e documentos de tarefa, então rodei os testes afetados, o typecheck, o lint e o e2e afetado. As suítes completas e o build passaram na review-007, e o código de produção não mudou desde então.

| Comando | Saída | Resultado |
|---|---|---|
| `git rev-list --count HEAD..origin/main` (depois de `git fetch`) | 0 | ✅ |
| `pnpm --dir apps/web exec vitest run …/SessionDialogPanelSwitch.test.tsx` | exit 0 · 1 arquivo, 3 passaram | ✅ |
| `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-stage.test.ts` | exit 0 · 1 arquivo, 6 passaram | ✅ |
| `pnpm typecheck` / `pnpm lint` | exit 0 / exit 0 | ✅ |
| `pnpm --dir apps/web e2e:prepare` | exit 0 | ✅ |
| `pnpm --dir apps/web test:e2e e2e/direct-execution-review.spec.ts` | 1 passou (54,2 s), 0 falhas, 0 pulados | ✅ |
| `tasks_status.py docs/specs/revisao-na-execucao-direta` | 24/24, validação OK | ✅ |

## Conferência das correções da review-007

| Achado | Status | Evidência |
|---|---|---|
| M-1: US-03/3 sem prova de ponta a ponta; teste "direct-route" enganoso; linha em branco | ✅ corrigido | `direct-execution-review.spec.ts`: depois de "Aprovada na rodada 1", encerra a sessão direta pela interface, recarrega e confere a aba "Publicação", o botão "Publicar" e a ausência de "Publique depois de uma revisão aprovada" (o texto exato de `publicationCopy.ts:33` para `review_not_approved`); não publica. `publication-stage.test.ts`: caso renomeado para "blocks publication without a review and releases it for the latest approved cycle", sem linha em branco interna |
| M-2: `ExecutionHistorySwitch.test.tsx` com nome de componente apagado | ✅ corrigido | renomeado para `SessionDialogPanelSwitch.test.tsx`, os três oráculos V-12k preservados; o arquivo antigo saiu do tree e do índice |
| Registros das tasks 05 e 06 | ✅ | entradas novas batem com as execuções desta sessão |

**Observação, sem ser achado:** a V-14a confere que "Publicar" está visível e que o bloqueio de revisão sumiu. Como o `PublicationForm` desabilita o botão por qualquer motivo de bloqueio (`PublicationForm.tsx:43`), um `toBeEnabled()` deixaria a prova mais forte contra outros bloqueios. Para o gate desta spec, a ausência do texto `review_not_approved` já basta.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001…REQ-021, RN-01…RN-09, B-01…B-09, NFR-01…04, DEC-01…04 | ✅ | sem mudança de produção desde a review-007, quando as suítes completas (API 1065, integração 1141 + 5 pulados, web 777), o build e os três e2e passaram |
| US-03 cen. 3 | ✅ | agora provado na V-14a, pela interface |
| V-01…V-15 | ✅ | |
| "Comportamento que não muda" | ✅ | inalterado desde a review-007 |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Sem linhas em branco dentro de funções (`code-standards.md`) | ✅ | caso corrigido em `publication-stage.test.ts` |
| E2E: locators acessíveis, sem sleeps, sem timeout maior (`e2e-testing.md`) | ✅ | `getByRole`/`getByText`; `WITHIN_TEN_SECONDS` no padrão dos specs |
| Sem commit/push/PR sem pedido | ✅ | nenhum commit novo |

## Achados

Nenhum.

## Atualizações de spec a discutir
As cinco da review-004 continuam abertas:
- timeline com o discriminante `type` em vez de `kind` (§15);
- `CriteriaView.proposedAt`, `criteria_not_found` e `switchChoice` fora dos contratos da §15/§7.4;
- CHECK do caminho (RN-01) e FK `artifact_id → task_artifacts` na 0060, além da §14;
- §16 item 1: o bloco é gravado e só escondido na leitura;
- DEC-04: sessão encerrada com `route_switch_choice_rejected` e a nota correspondente.

## Divergências entre o relatório do implementador e a evidência
- Nenhuma.

## Prompt de correção

Nada a corrigir no código. Falta a operadora aceitar as ressalvas de spec (ou atualizar a `spec.md`) e publicar o trabalho, que segue como mudanças locais sobre a main, pela skill `flow-pull-request`.
