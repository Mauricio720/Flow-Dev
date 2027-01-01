---
title: "Revisão de conformidade 003: Issues vinculadas ao mapa"
type: docs
complexity: low
verdict: APROVADO COM RESSALVAS
lotes: 1
---

# Revisão de conformidade 003: Issues vinculadas ao mapa

> **Data:** 2027-01-01 · **Escopo:** correções da revisão 002 e tudo o que elas tocaram, na feature inteira (Issue #90) · **Intervalo:** `ce33e10` + árvore de trabalho não commitada
> **Spec:** `docs/specs/issues-vinculadas-ao-mapa/spec.md`, `_tasks.md`, `task_01.md` a `task_09.md`, `reviews/review-002.md`, `reviews/correcoes-002.md` · **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment` e `software-testing`

## Veredito: APROVADO COM RESSALVAS

As duas ressalvas de código da revisão 002 (M-1 e M-2) estão corrigidas e conferidas. Não há achado novo no código. Resta a ressalva M-3, só de texto: a tabela de erros da spec não foi atualizada, porque a execução a tratou como fora do pedido.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 0 | 1 | 3 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web lint` | não repetido: passou na revisão 002, e nenhum arquivo de `apps/web/src` ou `apps/web/e2e` mudou depois | ✅ |
| `git diff --check` | exit 0 | ✅ |
| `vitest run` unitário da API (18 arquivos: `map-links`, `issue-author`, `draftRules`, `schemas/tasks` e controllers de tarefa e publicação) | exit 0 · 112 passaram | ✅ |
| `vitest run --config vitest.integration.config.ts` (14 arquivos: Issue Author, rascunho, origem, publicação, aceite e vínculos) | exit 0 · 76 passaram | ✅ |
| `e2e:prepare` e `playwright test e2e/map-linked-issues.spec.ts` | exit 0 · 3 passaram (V-14, V-15, V-16), 0 pulados | ✅ |
| Testes da web e os e2e `application-map*`, `task-workspace` e `work-workspace` | não repetidos: passaram nas revisões 001 e 002, e nenhum código do fluxo deles mudou depois | ✅ |
| Sondagem do corte de 20 alvos, a mesma da revisão 002 | os três casos agora dão o resultado esperado | ✅ |

As suítes completas de unidade e integração ficam para a Regressão, e o e2e completo, para a branch base. Nenhum dos dois foi executado.

## Situação dos achados da revisão 002

| Achado | Situação | Evidência desta sessão |
|---|---|---|
| M-1 | ✅ corrigido | `issueAuthorOutputSchema.ts:7` e `:52` leem a lista inteira; o corte é feito só em `suggestedTargets.ts:20`. Sondagem: 5 inválidos e 20 válidos → 20 alvos; origem na posição 21 mantém "Remover"; 25 válidos → 5 descartados. `issueAuthorTargetResolution.test.ts` cobre os três |
| M-2 | ✅ corrigido | `mapTargetRules.ts` define uma vez os limites de 20 e 500 e `normalizeIntent`; o `grep` da Conferência dá uma linha para cada |
| M-3 | ❌ aberto | `spec.md:315` continua igual; `correcoes-002.md` registra como bloqueado, fora do pedido recebido |

O limite de 20 no rascunho salvo não afrouxou: `parseMapTargets` ainda recusa 21 alvos (`issueAuthorTargetResolution.test.ts:40`), e `issueDraftSchema` não mudou.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-005, REQ-010 | ✅ | só a sugestão inválida é descartada, também acima de 20 (`issueAuthorTargetResolution.test.ts:20`) |
| REQ-014, BR-03 | ✅ | origem mantém a operação sugerida (`issueAuthorTargetResolution.test.ts:27`) |
| REQ-001, BR-04, BR-05 | ✅ | limites preservados; `mapTargetSchema.test.ts`; intenção de 501 cortada e vazia trocada pelo título |
| REQ-011, BR-06 | ✅ | `issue-author-map-refinement-case.ts:11`, repetido nesta sessão |
| §19, observabilidade | ✅ | o excedente entra na contagem de descartados |
| §15, erros | 🟡 | comportamento certo; texto da tabela desatualizado (M-3) |
| Demais REQ, BR, NFR, DEC, §9, §14, §18 e §20 | ✅ | sem mudança desde a tabela da revisão 002; testes do servidor ligados a rascunho, publicação, aceite e vínculos repetidos nesta sessão |
| Fora de escopo (§4) | ✅ | nada indevido; nenhuma dependência nova |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Até 100 linhas por `.ts` | ✅ | `suggestedTargets.ts` com 81; `issueAuthorOutputSchema.ts` com 70 |
| Funções até 30 linhas e 3 parâmetros, sem comentários | ✅ | arquivos das correções lidos por inteiro |
| Constantes no lugar de números soltos | ✅ | `MAX_MAP_TARGETS` e `MAX_MAP_INTENT` em `mapTargetRules.ts` |
| Camadas do backend | ✅ | `infra` importa de `application`, e não o contrário |

## Achados

### task_06 — Vínculos

#### M-3 (Menor) — A tabela de erros da spec não reflete a resposta de `mapLinks`
- **Onde:** `docs/specs/issues-vinculadas-ao-mapa/spec.md:315`
- **Contra:** §18 (`spec.md:398`), que pede "não encontrado" para IDs de outro projeto
- **Problema:** aberto desde a revisão 002. `mapLinks` responde `NOT_FOUND` para item de outro projeto, o que está certo. A linha de `map_target_invalid` ainda diz "item de outro mapa", sem separar os casos.
- **Correção esperada:** a coluna "Quando" passa a dizer: "em `tasks.start` e `saveDraft`, item inexistente, já removido ao entrar ou de outro mapa, item repetido e proposta alterada; em `mapLinks`, item removido. Em `mapLinks`, item inexistente ou de outro projeto responde `NOT_FOUND`". O "Histórico" ganha uma linha.
- **Teste de regressão:** não se aplica.
- **Conferência:** `grep -n "map_target_invalid" docs/specs/issues-vinculadas-ao-mapa/spec.md` → a linha da tabela cita `mapLinks` e `NOT_FOUND`.

## O que depende de você
- **Decisão (da revisão 001):** confirmar as premissas P-01 a P-05 (§11). Opções: manter ou corrigir alguma. Recomendação: manter, porque o código já as segue.
- **Verificação manual (da revisão 001):** com Claude Code e com Codex reais, gerar um rascunho que cite partes existentes e uma parte nova, conferir os alvos e aceitar a parte nova. Os testes usam respostas roteirizadas da IA.
- **Verificação manual (da revisão 001):** publicar uma issue de teste e conferir no GitHub a seção "Alvos no mapa", com crase e `@nome` na intenção. Na hora do merge, a migration 0081 (`ajuste-rapido`) precisa entrar antes da 0082 e da 0083.

## Falhas preexistentes
- Nenhuma falha.
- As 18 jornadas de `task-workspace.spec.ts:88` e `work-workspace.spec.ts:45` seguem com `test.fixme`, sem mudança neste trabalho. Não contam como verificadas.

## Divergências entre o relatório do implementador e a evidência
- Nenhuma. `correcoes-002.md` declara M-1 e M-2 corrigidos e M-3 aberto, e foi isso que encontrei.

## Prompt de correção

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | docs | low | M-3 | task_06 | — |

### Lote 1 — Tabela de erros da spec · docs · low

> Esta correção é só de texto na spec e faz parte do pedido. Leia antes `docs/specs/issues-vinculadas-ao-mapa/reviews/review-003.md` (M-3).
> 1. **M-3** (task_06) — `docs/specs/issues-vinculadas-ao-mapa/spec.md`, linha de `map_target_invalid` na tabela de erros de §15 e "Histórico": aplicar o texto descrito no achado.
>
> Restrições: mude só esses dois trechos; não altere código, requisitos, tarefas nem status.
> Ao terminar, mostre a saída da Conferência de M-3. Registre em `reviews/correcoes-003.md`.
