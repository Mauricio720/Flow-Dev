---
title: "Revisão de conformidade 003: Alertas no navegador e formatação das notificações"
type: refactor
complexity: low
verdict: APROVADO
lotes: 0
---

# Revisão de conformidade 003: Alertas no navegador e formatação das notificações

> **Data:** 2026-12-10 · **Escopo:** feature inteira, depois da rodada de correções da review-002 · **Intervalo:** mudanças não commitadas sobre `HEAD` (`932e0bb`) na branch `flow/issue-43`
> **Spec:** `docs/specs/alertas-e-formatacao-das-notificacoes/spec.md`, `_tasks.md`, `task_01.md` a `task_06.md`; `reviews/review-002.md` e `reviews/correcoes-002.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `.claude/rules/code-standards.md`, skills `layered-backend`, `software-testing`

## Veredito: APROVADO

Os dois achados da review-002 estão corrigidos e passaram na Conferência que rodei. A falha de montagem tem um erro com nome próprio, e a spec registra a decisão sobre a reedição da pergunta de múltipla escolha. Nenhum achado novo no código que as correções tocaram. A suíte de integração completa passou sem nada rodando em paralelo.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 0 | 0 | 1 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm typecheck` | exit 0 (api e web) | ✅ |
| `pnpm lint` | 1ª execução exit 2, enquanto a integração rodava em paralelo; repetida logo depois, exit 0 (só `apps/web` tem lint) | ✅ |
| `pnpm --dir packages/api test` | exit 0 · 203 arquivos, 1.249 testes | ✅ |
| `pnpm --dir packages/api test:integration` (sem `TEST_DATABASE_URL`), junto com typecheck, lint e unitários em paralelo | exit 1 · 1.495 passaram, 1 falhou: `session-latency.test.ts` (`inputP95Ms` 2.427 > 2.000) | ⚠️ carga da máquina (ver abaixo) |
| A mesma suíte na `main` (`HEAD`, worktree temporária e já removida), sozinha | exit 0 · 363 arquivos, 1.483 testes | ✅ |
| A mesma suíte nesta feature, sozinha | exit 0 · 367 arquivos passaram, 2 pulados; 1.496 testes passaram, 5 pulados | ✅ |
| `grep -n "EmailSendError" packages/api/src/application/services/notifications/notificationDispatcher.ts` | nenhuma saída | ✅ |
| `grep -n "reeditada em texto simples\|Reedição formatada\|Review-002" docs/specs/alertas-e-formatacao-das-notificacoes/spec.md` | linhas 104, 341 e 347 | ✅ |
| Playwright e `apps/web test` | não rodei de novo: esta rodada não tocou `apps/web`. Na review-002, `apps/web test` teve 1.191 testes verdes e o e2e V-11a/V-11b passou na review-001 | — |

`session-latency.test.ts` mede a latência das sessões de terminal e não importa nada de notificações. Ele falhou só quando a suíte dividiu a máquina com outros comandos, e a suíte completa passou com a feature e com a `main` rodando sozinhas. Não é falha desta feature.

## Conferência dos achados da review-002

| Achado | Conferência | Resultado |
|---|---|---|
| M-1 | `notificationDispatcher.ts:68` lança `UnbuildableMessageError` (`application/notifications/unbuildableMessageError.ts`, com `failure` `rejected` não transitória); `notificationDispatchRetry.ts:29` o reconhece antes dos ramos por canal; `notification-dispatch-unbuildable.test.ts` passa na suíte completa (1 tentativa, `lastError: "rejected"`, o resto do lote é enviado) | ✅ corrigido |
| M-2 | REQ-019 (`spec.md:104`), "Sugestões fora do escopo" (`spec.md:341`) e Histórico (`spec.md:347`) com o texto pedido | ✅ corrigido |

## Conformidade com a spec

Nada mudou desde a review-002 além dos dois pontos acima. Os itens REQ-001 a REQ-023, NFR-01 a NFR-05, US-01 a US-04, B-01 a B-10, "Comportamento que não muda", DEC-01 a DEC-06, §14 e §24 continuam ✅, com as evidências das reviews 001 e 002. REQ-019 agora inclui a reedição em texto simples do rascunho de múltipla escolha, que é o comportamento de `telegramAnswerService.ts:27-28`. Não sobra nenhum `[PRECISA ESCLARECER]` nem questão em aberto na spec.

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| `.ts` até 100 linhas | ✅ | `notificationDispatcher.ts` 95, `notificationDispatchRetry.ts` 39, `unbuildableMessageError.ts` 10 |
| Sem comentários, constantes e nomes claros | ✅ | `UnbuildableMessageError` com nome do conceito |
| Camadas (`layered-backend`) | ✅ | o erro fica em `application/notifications/`, ao lado de `EmailSendError` e `TelegramClientError` |

## Achados

Nenhum.

## O que depende de você
- **Verificação manual (§22, sem prova automática):** num navegador real, o som audível e o bloqueio por autoplay antes do primeiro clique, a aparência e o clique da notificação nativa, e o atraso com a aba oculta por mais de 5 min. Num cliente real do Telegram, um aviso de review com relatório que tenha listas aninhadas e uma pergunta de múltipla escolha, conferindo a reedição em texto simples.

## Falhas preexistentes
- Nenhuma que afete o veredito. A falha de `session-latency.test.ts` dependia da carga da máquina (ver "Verificação executada").

## Divergências entre o relatório do implementador e a evidência
- Nenhuma. O `correcoes-002.md` diz que `session-latency` é "preexistente e fora desta feature". Na verdade ele passa na `main` e nesta feature quando a suíte roda sozinha: a falha vem da carga, não de um defeito anterior. Isso não muda o veredito.

## Prompt de correção

Nenhuma correção.
