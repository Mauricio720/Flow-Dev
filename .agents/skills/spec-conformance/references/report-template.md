# Conformance report template

Write in the user's language; Portuguese headings below. Save as `<spec-dir>/reviews/review-NNN.md`, using the next free number.

## Frontmatter rules (same labels as spec-to-tasks tasks)

- **`title`:** must match the H1.
- **`type`:** the type of the correction work, with the same values the tasks use (`[tasks].types` from `.compozy/config.toml`; otherwise `frontend`, `backend`, `docs`, `test`, `infra`, `refactor`, `chore`, `bugfix`). When the batches differ, use the type of the highest-complexity batch.
- **`complexity`:** `low` | `medium` | `high` | `critical`, the highest among the batches. It rates the risk of the fixes, not their size. With no batches, `low`.
- **`verdict`:** `REPROVADO` | `APROVADO COM RESSALVAS` | `APROVADO`, the same as the "Veredito" heading.
- **`lotes`:** the number of correction batches; `0` when there is nothing to fix.
- **No `status` key.** The implementer must not edit review reports; progress shows up in the next review.

## Batch complexity guide

Rate each batch by what could go wrong while fixing it, so the user can pick the model:

- **`low`:** mechanical and local. Renames, splitting a file over the size limit without changing behavior, removing comments or debug leftovers, copy. Any fast model can do it.
- **`medium`:** a contained behavior change in one layer with an existing pattern to mirror. A missing branch, a missing test for an implemented item, a hollow assertion to rewrite.
- **`high`:** behavior across layers or packages, a missing requirement, a divergence from a DEC, contract or migration changes, flaky tests to diagnose.
- **`critical`:** authorization, data integrity, security, concurrency, or a broken "não muda" item. Use the strongest model available.

```markdown
---
title: "Revisão de conformidade NNN: <feature ou tarefa>"
type: backend
complexity: high
verdict: REPROVADO
lotes: 3
---

# Revisão de conformidade NNN: <feature ou tarefa>

> **Data:** AAAA-MM-DD · **Escopo:** <feature inteira | tarefa T0X | mudanças não commitadas> · **Intervalo:** `<base>...<head>`
> **Spec:** <caminho(s)> · **Regras lidas:** <AGENTS.md, apps/web/AGENTS.md, .agents/rules/code-standards.md, skills obrigatórias…>

## Veredito: REPROVADO | APROVADO COM RESSALVAS | APROVADO

<2–3 lines: the decisive reason. E.g. "2 requisitos ausentes (REQ-004, REQ-007), testes de autorização ocos e 3 arquivos acima do limite de 100 linhas.">

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 2 | 3 | 1 | 1 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api exec vitest run src/...` | exit 0 · 24 passed | ✅ |
| `pnpm --dir apps/web typecheck` | exit 2 · 3 errors (first: …) | ❌ |
| `scan_diff.py --base main --max-lines 100` | 4 hints, 2 confirmed | — |

<If something could not run: what and why. Never mark it as passing.>

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 | ✅ | `path/file.ts:42` · teste `file.test.ts › "cria comentário"` |
| REQ-004 | ❌ | Nenhum caminho de código trata a edição após 15 min |
| US-02 cen. 2 | 🟡 | Implementado em `x.ts:88`; sem teste |
| Não muda #1 | ✅ | `deletionPurge.ts:30` inclui a tabela nova; `UT-024` cobre |
| DEC-02 | 🔀 | Spec: polling 15 s; código: websocket (`useComments.ts:12`) |
| Fora de escopo | ⛔ | Menções `@usuário` adicionadas (`CommentBody.tsx:20`), não pedidas |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máx. 100 linhas por `.ts` (`.agents/rules/code-standards.md:45`) | ❌ | `commentsService.ts` 180 linhas; `commentsDao.ts` 131 |
| Sem comentários no código (`code-standards.md:5`) | ✅ | |
| Autorização junto aos dados (`AGENTS.md:…` / spec NFR-02) | ❌ | `comments.list` sem checagem no DAO |

## Achados

### B-1 (Bloqueante) — <título curto>
- **Onde:** <todos os locais, um por linha; nunca "os da tabela acima">
  - `path:line` — "<trecho curto>"
  - `path2:line`
- **Contra:** REQ-004 / `AGENTS.md:14`
- **Problema:** <o que está errado e por que importa>
- **Correção esperada:** <o resultado certo, não o código>
- **Teste de regressão:** <o teste que deve existir e falhar sem a correção, ou "não se aplica">
- **Conferência:** `<comando objetivo>` → <resultado esperado, ex.: "passa", "sem avisos", "nenhuma saída">

### I-1 (Importante) — …

### M-1 (Menor) — …

## O que depende de você
- **Decisão:** <o que precisa ser decidido> — opções: <A>, <B>. Recomendação: <A, porque…>
- **Verificação manual:** <o que só uma pessoa consegue conferir e como>
<!-- ou "Nada." Itens daqui não mudam o veredito. Mudanças de spec já decididas viram achado Menor do tipo docs. -->

## Falhas preexistentes
- `<comando>` falha também em `<base>`: <evidência>   <!-- ou "Nenhuma." Não mudam o veredito. -->

## Divergências entre o relatório do implementador e a evidência
- <claim> → <what the evidence shows>   <!-- or "nenhuma" -->

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | critical | B-1, B-2 | task_02 | — |
| 2 | frontend | medium | I-1 | task_03 | 1 |
| 3 | refactor | low | I-2, M-1 | task_01, task_02 | — |

**Podem rodar em paralelo:** 1 e 3 (arquivos disjuntos).

### Lote 1 — <título curto> · backend · critical

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes o relatório `reviews/review-NNN.md` (achados B-1 e B-2) e as regras do projeto.
> 1. **B-1** (task_02 · 02.3) — `path`, `path2`: <resultado esperado> (REQ-004). Teste: <caso que deve existir/passar>. Conferência: `<comando>` → <resultado esperado>.
> 2. **B-2** — …
>
> Restrições: <regras relevantes, ex.: arquivos ≤ 100 linhas, sem comentários, sem novas dependências>.
> Ao terminar, rode e mostre a saída de: `<comando 1>`, `<comando 2>`. Não marque como concluído sem essa saída.

### Lote 2 — <título curto> · frontend · medium

> Depois do lote 1. Corrija, nesta ordem, …

### Lote 3 — <título curto> · refactor · low

> …
```

With a single batch, keep the table and the one batch. With nothing to fix, write "Nenhuma correção." and set `lotes: 0`.

## Severity guide

- **Bloqueante:** blocks merge.
  - A requirement in scope is ❌.
  - A "não muda" item is broken.
  - A security, authorization or data-integrity risk.
  - A failing verification command.
  - A disabled or hollow test covering spec behavior.
  - Behavior that contradicts the spec in a user-visible way.
- **Importante:** fix before merge unless the user accepts the risk.
  - A 🟡 item.
  - A 🔀 divergence from a DEC.
  - An unrequested dependency or feature.
  - A rule violation with real maintenance impact (layering, file limits, placement).
- **Menor:** convention or clarity problems that do not affect behavior.
- **Depende de você:** not a finding and never part of the verdict. A decision only the user can take, or a check only a person can do. When the spec is outdated but the answer is already decided, it is a Menor `docs` finding instead.
