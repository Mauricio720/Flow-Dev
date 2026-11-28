---
title: "Revisão de conformidade 005: Critérios aprovados, revisão e escolha de modelo na execução direta"
type: docs
complexity: low
verdict: APROVADO COM RESSALVAS
lotes: 0
---

# Revisão de conformidade 005: Critérios aprovados, revisão e escolha de modelo na execução direta

> **Data:** 2026-11-28 · **Escopo:** feature inteira após completar task_06 · **Intervalo:** mudanças não commitadas sobre `f7aa529` (`flow/issue-22`), mais evidência compartilhada de `origin/main` em `8f86de9`
> **Spec:** `docs/specs/revisao-na-execucao-direta/spec.md`, `_tasks.md`, `task_01.md`–`task_07.md`; `docs/specs/publicacao-com-commits-e-pr/spec.md` e `task_02.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `software-testing`, `e2e-environment` e `spec-conformance`

## Veredito: APROVADO COM RESSALVAS

As 24 mini-tarefas estão concluídas. O gate da task_06 foi comprovado pela implementação e pelos testes já mantidos pela Issue #20 na main, sem duplicação na Issue #22. Não há achados de código; permanecem cinco atualizações de spec a discutir, já registradas na review-004.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 0 | 0 | 0 | 5 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `rtk pnpm --dir packages/api exec vitest run src/application/services/publication/publicationRules.test.ts` em worktree isolado de `origin/main` | exit 0 · 1 arquivo, 19 testes | ✅ |
| `rtk pnpm --dir packages/api typecheck` em worktree isolado de `origin/main` | exit 0 · `tsc --noEmit` | ✅ |
| `rtk python3 -I .../tasks_status.py docs/specs/revisao-na-execucao-direta` | 7 tarefas, 24/24 mini-tarefas, validação OK | ✅ |
| `rtk python3 -I .agents/skills/spec-conformance/scripts/scan_diff.py --repo . --worktree --max-lines 100` | 174 arquivos listados; nenhum novo arquivo de dependência; dicas confirmadas como falsos positivos ou itens já existentes | ✅ |
| `rtk git diff --check` | sem erros de whitespace | ✅ |
| Gates de API, web e E2E do estado anterior | API: 150 arquivos/978 testes e integração: 239 arquivos/1038 testes; web: 750 testes; V-14: 1 E2E aprovado | ✅ · evidência registrada em review-004 e task_07; não repetidos, pois esta conclusão só atualizou documentação e referenciou implementação existente |

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001…REQ-020, RN-01…RN-09, B-01…B-09, NFR-01…NFR-04, DEC-01…DEC-04 e comportamento que não muda | ✅ | Rechecados na review-004; mudanças de código não foram alteradas nesta conclusão. |
| V-01…V-12, V-14 e V-15 | ✅ | Cobertura e gates anteriores documentados nas tasks e reviews; jornada V-14 passou sem skip/fixme. |
| REQ-021, RN-08, US-03 cenário 3 | ✅ | `publicationRules.ts:9-15` exige que o ciclo mais recente esteja em `approved` ou `accepted` antes de liberar publicação. |
| V-13a–V-13d | ✅ | `publicationRules.test.ts:7-16,27-40` cobre ciclo aprovado/accepted, ausência de ciclo, estados não aprovados e ciclo recente que substitui aprovação antiga; `task_02.md:45-49` atribui os casos à mini-tarefa 02.1. |
| D-02 e propriedade única da regra | ✅ | A spec da publicação inclui RN-08; o `_tasks.md` da #20 declara a mini-tarefa 02.1 dona de V-13 e manda a task_06.2 referenciar a evidência. |
| Provas e status das tarefas | ✅ | Checker confirmou 24/24 e task_06 `completed` 2/2; o teste e o typecheck foram executados no snapshot da main que contém a implementação real. |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Contratos em `application/`, implementação em `infra/`, controller e router finos (`layered-backend`, `trpc-nextjs`) | ✅ | A regra de publicação segue a localização e o contrato já entregues pela #20; nenhuma camada foi duplicada na #22. |
| Frontend em `features/`; testes Playwright cobrem jornada real sem skip/fixme (`apps/web/AGENTS.md`, `.agents/rules/e2e-testing.md`) | ✅ | Revisão anterior e V-14; a fixture substitui apenas runtimes externos. |
| Limites e comentários (`.agents/rules/code-standards.md`) | ✅ | O único comentário novo explica a restrição de formato da RN-01, uma regra de negócio; o arquivo grande `schema.ts` já tinha 129 linhas no baseline e não foi criado por esta feature. |
| Testes com oráculo independente e dublês só em runtimes externos (`software-testing`) | ✅ | V-13 compara estados explícitos ao resultado contratado; os testes executam a função real. |
| Sem commit, push ou PR | ✅ | Nenhum foi criado nesta execução. |

## Achados

Nenhum.

## Atualizações de spec a discutir

As cinco observações abaixo permanecem as mesmas da review-004; são ajustes documentais, não divergências de comportamento:

- Registrar na spec o discriminante `type: "acceptance_criteria"` usado pela timeline.
- Registrar os campos `CriteriaView.proposedAt`, `switchChoice` no DTO da sessão e o erro `criteria_not_found` nos contratos correspondentes.
- Registrar o CHECK do caminho (RN-01) e a FK `artifact_id → task_artifacts` na seção de persistência.
- Ajustar a frase da §16 item 1: o recorder persiste o texto completo e a leitura oculta o bloco, conforme o padrão da troca de rota.
- Registrar em DEC-04 que a recusa do runtime encerra a sessão com `route_switch_choice_rejected` e a nota correspondente.

## Divergências entre o relatório do implementador e a evidência

Nenhuma. O teste e o typecheck da task_06 foram repetidos neste review contra o snapshot de `origin/main` que contém o módulo integrado da Issue #20.

## Prompt de correção

Não há correções de código. A operadora pode aceitar as cinco ressalvas documentais ou atualizar a spec em uma tarefa própria.
