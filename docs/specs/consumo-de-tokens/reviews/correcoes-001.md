# Correções da revisão 001

## Lote 1 (2026-12-16)

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| M-1 | corrigido | não se aplica (refatoração de teste) | `wc -l apps/web/src/features/agent-accounts/components/UsageLimits*.test.tsx` → `UsageLimitsExtra.test.tsx` 47, `UsageLimitsPanel.test.tsx` 77; `pnpm --dir apps/web exec vitest run src/features/agent-accounts/components/UsageLimitsPanel.test.tsx src/features/agent-accounts/components/UsageLimitsExtra.test.tsx` → exit 0, 2 arquivos, 12 testes passaram |
| M-2 | corrigido | não se aplica | `grep -n "PROVIDERS" packages/api/src/application/services/usage-limits/usageLimitsService.ts` → nenhuma saída; `pnpm --dir packages/api typecheck` → exit 0 |

### Verificações do lote

| Comando | Resultado |
|---|---|
| `pnpm --dir apps/web lint` | exit 0 |
| `pnpm --dir apps/web typecheck` | exit 0 |
| `pnpm --dir packages/api typecheck` | exit 0 |
| `pnpm --dir apps/web test` | exit 0 · 228 arquivos, 1254 testes passaram |
| `pnpm --dir packages/api test` | exit 0 · 213 arquivos, 1320 testes passaram |
| `pnpm --dir packages/api test:integration` (sem `TEST_DATABASE_URL`) | exit 1 · 1541 testes passaram, 5 pulados, 1 falha preexistente: `test/session-latency.test.ts` (`inputP95Ms` 2151 > 2000) |
| `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-latency.test.ts` (isolado) | exit 0 · 1 passou |

## Lote 2 (2026-12-16)

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| M-3 | corrigido | não se aplica (documentação) | `grep -c 'settingSources: \[\]' docs/specs/consumo-de-tokens/spec.md` → 1; `grep -c '"1 dia"' docs/specs/consumo-de-tokens/spec.md` → 1; `grep -c 'check_failed\|Falha na verificação' docs/specs/consumo-de-tokens/spec.md` → 1; `grep -c 'Falha na verificação' docs/specs/consumo-de-tokens/spec.md` → 1; `grep -c 'Respondida em 2026-12-16' docs/specs/consumo-de-tokens/spec.md` → 1 |
