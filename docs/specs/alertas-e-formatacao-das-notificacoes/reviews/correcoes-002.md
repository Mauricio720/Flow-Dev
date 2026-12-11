# Correções da revisão de conformidade 002

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| M-1 | corrigido | Não se aplica (refatoração); comportamento coberto por `test/notification-dispatch-unbuildable.test.ts` | `grep -n "EmailSendError" packages/api/src/application/services/notifications/notificationDispatcher.ts` → nenhuma saída; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-dispatch-unbuildable.test.ts test/notification-dispatch-channels.test.ts` (junto com os dois arquivos de dispatch do Telegram) → 4 arquivos, 16 testes passaram |
| M-2 | corrigido | Não se aplica (docs) | `grep -c "reeditada em texto simples" docs/specs/alertas-e-formatacao-das-notificacoes/spec.md` → 1; `grep -c "Reedição formatada" docs/specs/alertas-e-formatacao-das-notificacoes/spec.md` → 1 |

## Verificações do lote 1

| Comando | Resultado |
|---|---|
| `pnpm --dir packages/api typecheck` | sem erros |
| `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-dispatch-unbuildable.test.ts test/notification-dispatch-channels.test.ts test/notification-dispatch-telegram.test.ts test/notification-dispatch-telegram-format.test.ts` | 4 arquivos, 16 testes passaram |
| `pnpm --dir packages/api test` | 203 arquivos, 1.249 testes passaram |
| `pnpm lint` | exit 0 |
| `pnpm --dir packages/api test:integration` (sem `TEST_DATABASE_URL`) | exit 1: 366 arquivos passaram, 1 falhou, 2 pulados; 1.495 testes passaram, 1 falhou, 5 pulados. Falha: `session-latency.test.ts` (`inputP95Ms` 3.696 > 2.000), preexistente e fora desta feature |
| `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-latency.test.ts` | 1 teste passou isolado |
