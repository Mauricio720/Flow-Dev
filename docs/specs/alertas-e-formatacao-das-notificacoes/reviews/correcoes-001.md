# Correções da revisão de conformidade 001

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| B-2 | corrigido | `agentTextTelegram.test.ts` ("renders inline formatting inside list items…") e `agentTextEmail.test.ts` (mesmo caso no e-mail; "renders nested and loose lists without Markdown markers" no texto simples); falhavam antes da correção | `pnpm --dir packages/api exec vitest run src/application/services/notifications/{agentTextTelegram,agentTextEmail,telegramMessageNotice,notificationEmailEvent}.test.ts` → 4 arquivos, 24 testes passaram; `grep -c "token.tokens" packages/api/src/application/services/notifications/agentText{Telegram,Email,Plain}.ts` → 1 em cada |
| B-1 | corrigido | Casos de lista aninhada e itens soltos em `agentTextTelegram.test.ts` e `agentTextEmail.test.ts`; relatório com "Achados" aninhados em `telegramMessageNotice.test.ts` e `notificationEmailEvent.test.ts`; `test/notification-dispatch-unbuildable.test.ts` para o `tick`; falhavam antes da correção | `pnpm --dir packages/api exec vitest run src/application/services/notifications/{agentTextTelegram,agentTextEmail,telegramMessageNotice,notificationEmailEvent}.test.ts` → 4 arquivos, 24 testes passaram |
| M-1 | corrigido | `test/telegram-resolution-sync.test.ts` verifica um único log `telegram_format_fallback` com `{ code: "resolution" }`, sem a resposta; falhava antes da correção (log vazio) | `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-resolution-sync.test.ts` → 1 teste passou |
| M-2 | corrigido | `test/telegram-answer-text.test.ts` (V-08d e V-08j) exige a recusa sem `parse_mode`; com o cliente alterado de propósito para enviar HTML, os 2 casos falharam (alteração desfeita) | `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-answer-text.test.ts` → 5 testes passaram; `grep -n "parse_mode" packages/api/test/telegram-answer-text.test.ts` → linhas 24 e 33 |
| M-3 | corrigido | Não se aplica (refatoração); `bad_format` coberto por V-03c | `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-dispatch-telegram.test.ts` → passou; `grep -c "bad_format" packages/api/src/application/services/notifications/notificationDispatchRetry.ts` → 1 |
| M-4 | corrigido | Não se aplica (refatoração); mapeamento coberto por V-03e | `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-bot-client.test.ts` → passou; `pnpm --dir packages/api typecheck` → sem erros |
| M-5 | corrigido | Não se aplica (refatoração) | `wc -l packages/api/test/notification-dispatch-telegram*.test.ts` → 97 e 60; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-dispatch-telegram.test.ts test/notification-dispatch-telegram-format.test.ts` → 2 arquivos, 11 testes passaram |

## Verificações do lote 1

| Comando | Resultado |
|---|---|
| `pnpm --dir packages/api exec vitest run src/application/services/notifications` | 12 arquivos, 49 testes passaram |
| `pnpm --dir packages/api typecheck` | sem erros |
| `pnpm --dir packages/api test` | 1.249 testes passaram |
| `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-dispatch-unbuildable.test.ts test/notification-dispatch-telegram.test.ts test/notification-dispatch-channels.test.ts` | 3 arquivos, 16 testes passaram |
| `pnpm --dir packages/api test:integration` | 366 arquivos passaram, 2 pulados; 1.496 testes passaram, 5 pulados |
| Sonda temporária (apagada depois) com `buildTelegramNotice` e `buildEventEmail` sobre os `.md` de `docs/specs` e `docs/qa`, cortados em 3.000 caracteres | 392 documentos, 0 exceções, 0 itens de lista com `**` ou `](http` crus |

## Verificações do lote 2

| Comando | Resultado |
|---|---|
| `pnpm --dir packages/api typecheck` | sem erros |
| `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-resolution-sync.test.ts test/telegram-answer-text.test.ts test/telegram-bot-client.test.ts test/notification-dispatch-telegram.test.ts test/notification-dispatch-telegram-format.test.ts` | 5 arquivos, 28 testes passaram |
| `pnpm --dir packages/api test` | 203 arquivos, 1.249 testes passaram |
| `pnpm --dir packages/api test:integration` (após os dois lotes, sem `TEST_DATABASE_URL`), 1ª execução | 1.495 passaram, 1 falhou: `qa-cycle-handover.test.ts` V-05d (fora desta feature) |
| `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycle-handover.test.ts`, 3 vezes isolado | 2 testes passaram nas 3 |
| `pnpm --dir packages/api test:integration`, 2ª execução completa | 367 arquivos passaram, 2 pulados; 1.496 testes passaram, 5 pulados |
