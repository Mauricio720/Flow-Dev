---
title: "Revisão de conformidade 002: Notificações por e-mail (feature inteira, após correções)"
type: docs
complexity: low
verdict: APROVADO COM RESSALVAS
lotes: 1
---

# Revisão de conformidade 002: Notificações por e-mail (feature inteira, após correções)

> **Data:** 2026-11-30 · **Escopo:** feature inteira, com foco nas correções da review-001 e em tudo o que elas tocaram · **Intervalo:** mudanças não commitadas sobre `79b273c` (worktree `flow/issue-32`)
> **Spec:** `docs/specs/notificacoes-por-email/spec.md` (agora com DEC-07), `_tasks.md`, `task_01.md`…`task_06.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `.claude/rules/code-standards.md`, `.claude/rules/e2e-testing.md`; skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment`; `software-testing` como régua dos testes.

## Veredito: APROVADO COM RESSALVAS

Os 7 achados da review-001 (B-1, B-2, I-1, I-2, M-1, M-2, M-3) foram corrigidos, e cada correção tem um teste que falharia com o código anterior. Todas as verificações passam. Sobram um achado menor de registro (as correções não foram anotadas nas tarefas nem no histórico da spec) e três atualizações de spec da review-001 ainda em aberto.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 0 | 0 | 1 | 3 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web typecheck` | exit 0 | ✅ |
| `pnpm --dir packages/api test` | exit 0 · 175 arquivos, 1114 testes passaram | ✅ |
| `PATH=/usr/lib/postgresql/19/bin:$PATH pnpm --dir packages/api test:integration` | exit 0 · 306 arquivos passaram, 2 pulados (já existentes) · 1263 testes passaram, 5 pulados | ✅ |
| `pnpm --dir apps/web test` | exit 0 · 151 arquivos, 821 testes passaram | ✅ |
| `pnpm lint` | exit 0 | ✅ |
| `pnpm --dir apps/web e2e:prepare` | exit 0 | ✅ |
| `pnpm --dir apps/web test:e2e e2e/notifications.spec.ts` (V-14) | exit 0 · 1 passed, sem skip nem fixme | ✅ |
| `pnpm --dir apps/web build` | exit 0 | ✅ |
| `scan_diff.py --worktree --max-lines 100` | Só `schema.ts` acima de 100 linhas, como na review-001 (já estourava na main); nenhum comentário adicionado; `secret-like` são fixtures de teste (`TEST_TOKEN_SECRET`, `e2e-resend-key`) | — |

## Conferência das correções da review-001

| Achado | Status | Evidência |
|---|---|---|
| **B-1** tokens dos links | ✅ Corrigido | Ver detalhes abaixo da tabela |
| **B-2** "Cancela se" de EV-06/07/09 | ✅ Corrigido | Ver detalhes abaixo da tabela |
| **I-1** EV-08/09 e reviews antigas | ✅ Corrigido | `reviewStarted` exige `started_at > delivery.createdAt` (`notificationCaptureRelevanceReads.ts:24-27`); EV-08 usa a mesma leitura (`drizzleNotificationRelevanceDao.ts:57-59`) · `notification-relevance-review.test.ts`: um ciclo `stopped` anterior mantém EV-08 e EV-09; um ciclo posterior cancela |
| **I-2** testes faltantes | ✅ Corrigido | V-04: `notification-record-failure.test.ts` (`PlanRunCompleter` real com inserção que lança, run `completed` e log `notification_record_failed`) · B-03: `notification-dispatch-expiry.test.ts` (relógio 3 h à frente; uma linha `sent` e outra `expired`) · V-10a: `notification-dispatch-retry.test.ts:49` (429, 429, ok → `sent` na 3ª, sem aviso de falha) |
| **M-1** confirmação antiga na fila | ✅ Corrigido | `notificationConfirmationChecks.ts:7-12` descarta como `superseded` ou `expired` · `notification-confirmation-dispatch.test.ts`: A e B salvos antes do worker → um e-mail só, para B, com link válido |
| **M-2** vencimento de 24 h | ✅ Corrigido | `DELIVERY_EXPIRY_MS` medido a partir de `created_at` (`notificationDispatchChecks.ts:9, 13`) · `notification-dispatch-expiry.test.ts` testa 24 h ± 1 min contado da transição |
| **M-3** trava do `claimDue` | ✅ Corrigido | Lease de 5 min gravado em `next_attempt_at` na mesma transação do `for update skip locked` (`drizzleNotificationDeliveryDao.ts:13-21`) · `notification-delivery-claim.test.ts`: dois `claimDue` concorrentes sem linhas em comum, e a linha só volta depois do lease |

**B-1, tokens dos links:**
- **O que mudou no código:** foi registrada a DEC-07 (HMAC com `BETTER_AUTH_SECRET`), e `notificationTokens.ts` deriva os tokens. `notificationConfirmation.ts:13-17` guarda só `sha256(token)` e o `nonce`. `confirmAddress` (`:20-21`) e `unsubscribe` (`notificationSettingsService.ts:41`) aplicam o hash ao valor recebido antes de comparar. O dispatcher recalcula o token na hora do envio (`notificationDispatcher.ts:51-58`). Sem o segredo, o envio fica `not_configured` (`notificationComposition.ts:13`).
- **Testes:** `notification-token-storage.test.ts` usa o token capturado do e-mail, confere que nenhuma linha contém esse token e que o hash guardado é recusado. `notifications-unsubscribe.test.ts` usa o token bruto.

**B-2, "Cancela se" de EV-06, EV-07 e EV-09:**
- **O que mudou no código:**
  - A mensagem da operadora agora é buscada em `task_terminal_messages`, filtrada pela sessão do evento e posterior a ele.
  - EV-06 cancela com uma sessão `generate_tasks` aberta depois do evento, e EV-07 com um `task_session_plan_runs` criado depois dele.
  - Os três estão em `notificationCaptureRelevanceReads.ts:15-41`; não sobrou consulta a `task_messages` nem a `task_operations` nessas regras.
- **Testes** (`notification-relevance-capture.test.ts`):
  - mensagem em outra sessão e mensagem legada não cancelam; mensagem na mesma sessão cancela;
  - mensagem anterior ao evento não cancela;
  - sessão de tarefas e plan run cancelam só o evento correspondente.

**Regressões nos arquivos tocados:**
- O despacho de eventos continua coberto (`notification-dispatch.test.ts`, refatorado com `support/notificationDispatchSetup.ts`), e o worker segue verde (`notification-worker.test.ts`).
- Na V-14, o e2e passou com o e-mail de confirmação saindo pelo worker real, com token derivado e `BETTER_AUTH_SECRET` vindo de `e2eServerEnvironment`.
- Todos os arquivos tocados têm ≤ 100 linhas (`drizzleNotificationRelevanceDao.ts` caiu para 84), sem comentários e com constantes nomeadas.

## Conformidade com a spec

Os itens que estavam ✅ na review-001 seguem ✅: as suítes completas e o e2e passaram de novo. Os itens que mudaram de status:

| Item | Antes | Agora | Evidência |
|---|---|---|---|
| REQ-002, REQ-019 | 🔀 | ✅ | B-1 acima |
| REQ-009 | ❌ (EV-06/07/09) | ✅ | B-2 e I-1 acima |
| REQ-012 | 🟡 | ✅ | V-10a |
| REQ-015 | 🟡 | ✅ | M-2 |
| REQ-016 / NFR-01 | 🟡 | ✅ | V-04 com serviço real |
| B-03 | 🟡 | ✅ | `notification-dispatch-expiry.test.ts` |
| B-08 | 🟡 | ✅ | M-1 |
| NFR-04 | ❌ | ✅ | B-1 e DEC-07 |
| DEC-07 (nova) | — | ✅ | Implementada como descrita (`notificationTokens.ts`), inclusive o `not_configured` sem o segredo (§20) |
| §16 fluxo 2 (`skip locked`) | 🟡 | ✅ | M-3 |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| `.ts` ≤ 100 linhas (`code-standards.md`) | ✅ | Arquivos novos e alterados ≤ 100; `schema.ts` continua com 133 (132 na main) |
| Funções ≤ 30 linhas, ≤ 3 parâmetros | ✅ | Dependências passadas em objetos (`ConfirmationCheckInput`, `TokenInput`) |
| Sem comentários | ✅ | O scanner não achou nenhum |
| Constantes nomeadas | ✅ | `DELIVERY_EXPIRY_MS`, `CLAIM_LEASE_MS`, `NONCE_BYTES`, `GENERATE_TASKS_PURPOSE`, `USER_ROLE` |
| Segredos fora do código | ✅ | `BETTER_AUTH_SECRET` por env; nos testes, uma constante de fixture |
| Camadas, tRPC, estrutura do frontend, e2e | ✅ | Sem mudanças de fronteira desde a review-001 |
| Verificação proporcional (`AGENTS.md`) | ✅ | Reexecutada nesta revisão |

## Achados

### M-1 (Menor) — As correções não estão registradas nas tarefas nem no histórico da spec
- **Onde:**
  - `task_02.md`, `task_03.md` e `task_04.md` não têm entradas de "Registro de execução" depois da review-001.
  - `spec.md` "Histórico" só tem a entrada de 2026-11-29, embora a DEC-07 tenha sido acrescentada.
- **Contra:** `_tasks.md` "Como executar" (o implementador anota no Registro de execução os comandos e o resultado) e §24 Definição de pronto (spec atualizada com o que mudou na implementação).
- **Problema:** quem abrir as tarefas não vê que B-1, B-2, I-1, I-2 e M-1 a M-3 foram corrigidos, nem com que comandos. A DEC-07 mudou o contrato dos links sem data no histórico.
- **Correção esperada:**
  - Uma entrada "Correções da review-001 (2026-11-30)" no Registro de execução de task_02 (B-2, I-1, I-2/V-04), task_03 (M-1, M-2, M-3, I-2/B-03 e V-10a) e task_04 (B-1), cada uma com o arquivo de teste e o resultado.
  - Uma linha no Histórico da spec: "2026-11-30 — DEC-07 (tokens por HMAC) e regras 'Cancela se' de EV-06/07/09 corrigidas após a review-001".

## Atualizações de spec a discutir

Estes três itens vêm da review-001 e continuam abertos; não são defeitos de código.

1. **EV-13 e EV-16 juntos.** Quando a sessão de publicação não abre, saem dois e-mails pelo mesmo fato. Falta decidir entre EV-13 excluir sessões `publish` e o catálogo aceitar os dois.
2. **§15 desatualizada.** `WorkNotificationEvent` tem `content?: { pullRequestUrl }` e o recorder depende de `NotificationContentDao`, mas o bloco de contratos ainda mostra a forma antiga.
3. **EV-02 em pedidos de permissão.** A sessão vai para "perguntando" também em pedidos de permissão, e o e-mail diz "o agente fez uma pergunta". Falta confirmar se esses pedidos devem notificar e com que texto.

Uma observação sem achado: pessoas que confirmaram o endereço no banco de desenvolvimento antes da correção têm `unsubscribe_token_hash` aleatório, e o link "Desativar" dos e-mails delas não vai funcionar até salvarem o endereço de novo. A feature ainda não foi publicada, então só os dados de teste locais são afetados.

## Divergências entre o relatório do implementador e a evidência

Nenhuma afirmação contradiz a evidência; as correções simplesmente não foram registradas (M-1).

## Prompt de correção

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | docs | low | M-1 | task_02, task_03, task_04, spec | — |

### Lote 1 — Registrar as correções da review-001 · docs · low

> Leia `docs/specs/notificacoes-por-email/reviews/review-001.md` e `review-002.md` (M-1). Não altere código.
> 1. **M-1** — Em `task_02.md`, `task_03.md` e `task_04.md`, acrescente ao "Registro de execução" uma entrada "Correções da review-001 (2026-11-30)" listando os achados corrigidos naquela tarefa, os arquivos de teste novos e os resultados (use as contagens da tabela "Verificação executada" da review-002). Distribuição: task_02 → B-2, I-1, I-2 (V-04); task_03 → M-1, M-2, M-3, I-2 (B-03, V-10a); task_04 → B-1.
> 2. Em `spec.md`, acrescente ao "Histórico": `2026-11-30 — DEC-07 (tokens dos links por HMAC, guardados só como hash) e regras "Cancela se" de EV-06/07/09 corrigidas após a review-001.`
>
> Restrições: não marque nem desmarque mini-tarefas, não mude `status`, não edite os relatórios de revisão.
> Verificação: `python3 -I .claude/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/notificacoes-por-email` continua com "Validação: OK".
