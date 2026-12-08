---
title: "Revisão de conformidade 003: notificações multicanal (Issue #36)"
type: docs
complexity: low
verdict: APROVADO COM RESSALVAS
lotes: 0
---

# Revisão de conformidade 003: notificações multicanal (Issue #36)

> **Data:** 2026-12-08 · **Escopo:** feature inteira depois da rodada de correções da review-002 (lotes 1 e 2). Conferi as correções e o que elas tocaram: `sessionRequestBroker.ts`, `drizzleSessionStatusDao.ts`, `cli/notificationsWorker.ts`, os testes de pontos de registro da sessão e os Registros de execução de task_02 a task_06. · **Intervalo:** mudanças não commitadas sobre `HEAD` (`2bce117`) da branch `flow/issue-36`
> **Spec:** `docs/specs/notificacoes-multicanal/spec.md`, `_tasks.md`, `task_01.md` a `task_08.md`, `reviews/review-001.md`, `reviews/review-002.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `software-testing`, `e2e-environment`

## Veredito: APROVADO COM RESSALVAS

O bloqueante e os dois menores da review-002 foram corrigidos. A corrida do EV-02 agora tem um teste determinístico, que segura a transição com uma barreira em vez de depender do tempo do worker. Todas as verificações passaram: suítes completas, e2e, typecheck, lint e build. Não há achado novo no código. As ressalvas são três pontos de spec para a operadora decidir.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 0 | 0 | 0 | 3 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api test` | exit 0 · 189 arquivos, 1189 testes | ✅ |
| `pnpm --dir packages/api test:integration` | exit 0 · 350 arquivos, 1426 testes, 5 pulados (os mesmos de antes, fora da feature) | ✅ |
| `… vitest run --config vitest.integration.config.ts test/notification-points-session.test.ts test/notification-points-session-opening.test.ts` (5 vezes) | 5 × "7 passed" | ✅ |
| `pnpm --dir apps/web test` | exit 0 · 165 arquivos, 954 testes | ✅ |
| `pnpm typecheck` | exit 0 | ✅ |
| `pnpm lint` | exit 0 | ✅ |
| `pnpm --dir apps/web e2e:prepare` | exit 0 | ✅ |
| `pnpm --dir apps/web test:e2e e2e/notifications.spec.ts e2e/notification-bell.spec.ts e2e/telegram-link.spec.ts` | exit 0 · 3 passaram (37,8 s) na 1ª execução, nenhum pulado | ✅ |
| `pnpm build` | exit 0 | ✅ |
| `scan_diff.py --worktree --max-lines 100` | Arquivos longos: `icons.tsx` (`.tsx`, fora da regra de `.ts`), `NotificationsPage.test.tsx` (já tinha esse tamanho antes da feature) e `infra/database/schema.ts` (barril de reexportação, 134 → 136, já acima do limite) | — |

## Correções da review-002

| Achado | Status | Evidência |
|---|---|---|
| B-1 EV-02 perdido com a sessão já em "perguntando" | ✅ | `drizzleSessionStatusDao.ts:25-26`: `request_opened` com a sessão já em `asking` devolve `{ from: "asking", to: "asking" }` sem gravar. Isso funciona porque `applySessionSignal` devolve o próprio status quando o sinal não tem mapeamento (`sessionSignals.ts:24`). Com isso, `sessionRequestBroker.ts:46-48` registra o EV-02 de cada pedido. Sessão encerrada continua sem registro, porque `applySessionSignal` devolve `null`. O único consumidor do retorno de `request_opened` é o broker. A ordem de `answerDispatch.ts` não mudou (§9). |
| Testes do B-1 | ✅ | `notification-points-session.test.ts › V-06a`: `blockSettledTransition` segura `requests_settled` até o 2º pedido ser inserido, confere a sessão em `asking` e um EV-02 por pedido. Contraexemplo: com o código antigo, o 2º EV-02 não existe e o teste falha. "records each request opened while the session stays asking for all channels" confere item no sino e entregas `email` e `telegram` para os dois pedidos. `notification-points-session-opening.test.ts › "does not notify an opening request when the session is already ended"` cobre o lado negativo. `session-requests*.test.ts` seguem verdes (suíte completa). |
| M-1 parâmetros do worker | ✅ | `cli/notificationsWorker.ts`: `runTelegramUpdateWorker` e `runResolutionSyncWorker` recebem `PollingInput & {…}` |
| M-2 registro das correções | ✅ | `task_02.md:113-116`, `task_03.md:99-102`, `task_04.md:99-104`, `task_05.md:90-94` e `task_06.md:105-110` têm uma entrada por correção, com comandos e resultados. Os resultados batem com as minhas execuções. `status` e mini-tarefas não foram alterados. |

## Conformidade com a spec

A tabela da review-001, com as atualizações da review-002, continua válida. Mudança nesta rodada:

| Item | Status | Evidência |
|---|---|---|
| B-04 / REQ-004 / REQ-020 (duas perguntas seguidas) | ✅ | B-1 da review-002 corrigido e testado de forma determinística |
| §9 Não muda (transições e resposta pela tela) | ✅ | `answerDispatch` e as regras de transição de status não mudaram; só o valor devolvido em `asking → asking` |

Todos os itens REQ-001 a REQ-035, NFR-01 a NFR-06, B-01 a B-11, §9, §14 e §20 estão ✅. S-1 e S-2 continuam como pontos de spec.

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| `.ts` com até 100 linhas | ✅ | Arquivos alterados nesta rodada: broker 65, DAO de status 57, worker 76. O `schema.ts` (barril) já estava acima do limite antes da feature. |
| Até 3 parâmetros | ✅ | Últimos casos corrigidos (M-1) |
| Sem comentários, funções com até 30 linhas, sem linhas em branco internas | ✅ | |
| Camadas | ✅ | A regra "pedido aberto com a sessão em asking conta como asking" ficou no DAO de status. É uma escolha aceitável: o DAO já aplica a tabela de sinais dentro da transação com `for update`, e pôr a regra no broker exigiria uma leitura extra e abriria outra janela de corrida. |

## Achados

Nenhum.

## Atualizações de spec a discutir
- **S-1 — Onde aparece o sino (aberta desde a review-001).** REQ-007 diz "o cabeçalho"; a §13 e o código usam só o `ShellHeader` (telas de projeto). O catálogo de projetos, Notificações e Contas de IA usam `AppHeader` e ficam sem sino. Decida se o sino entra no `AppHeader` ou se REQ-007 passa a dizer "o cabeçalho das telas de projeto".
- **S-2 — `/start` sem código (aberta desde a review-001).** Num chat sem vínculo, a resposta é a de REQ-016 ("Este link expirou…"), não a instrução de REQ-019. Vale fixar na spec qual frase vale.
- **S-3 — Um e-mail por pedido também com a sessão já em "perguntando" (nova, consequência da correção).**
  - **Antes:** um 2º pedido aberto antes de a sessão sair de "perguntando" não gerava EV-02.
  - **Agora:** gera, e o e-mail também é enviado, porque a relevância do e-mail é "a sessão está perguntando". Se o agente abre dois pedidos em sequência rápida e ninguém responde em 2 min, chegam dois e-mails.
  - Isso combina com a chave por pedido e com o título de V-06a ("one per request"), mas a §9 fala em "mesmas regras". Registre na spec que o EV-02 é um por pedido em todos os canais, ou peça que o e-mail descarte o 2º aviso da mesma sessão.

## Divergências entre o relatório do implementador e a evidência
- Nenhuma. Os Registros de execução de task_02 a task_06 batem com o código e com os resultados que obtive.

## Prompt de correção

Nenhuma correção.

## Decisões da operadora (2026-12-08, depois da revisão)

- **S-1:** o sino entra em todo cabeçalho, inclusive no `AppHeader` (catálogo, Notificações, Contas de IA, criação de projeto). A REQ-007 fica como está.
- **S-2:** mantém "Este link expirou…" para `/start` sem código; a spec deve registrar que isso conta como código inválido (REQ-016).
- **S-3:** um EV-02 por pedido em todos os canais, inclusive o e-mail; a spec deve registrar isso no §7/§9.

Trabalho que sai dessas decisões (não muda o veredito desta revisão, mas deve ser feito antes de publicar):

> 1. **S-1** (task_07 · frontend · low): em `apps/web/src/components/shared/AppHeader.tsx`, renderize `NotificationBell` nas ações antes do "Sair", mantendo o `ShellHeader` como está. Siga `nextjs-folder-structure` (o componente compartilhado passa a depender de `features/notifications`: confira se a direção de dependência é aceita ou mova o sino para um ponto comum). Atualize os testes de `AppHeader`/páginas que contam botões e, no `apps/web/src/test/setup.ts`, mantenha os mocks de `notifications.inbox`. Rode `pnpm --dir apps/web test`, `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web test:e2e e2e/notifications.spec.ts e2e/notification-bell.spec.ts e2e/telegram-link.spec.ts`.
> 2. **S-2 e S-3** (docs · low): registre na `spec.md` (Histórico e REQ-016/§7) que `/start` sem código responde a frase de link expirado, e que o EV-02 é um por pedido em todos os canais, inclusive o e-mail, mesmo com a sessão já em "perguntando".
