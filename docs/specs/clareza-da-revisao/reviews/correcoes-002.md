# Correções da review-002

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| M-1 | corrigido | não se aplica (refactor de teste): os 6 casos de achados (CA-02/CA-03) e as constantes `MIXED_FINDINGS` e `TASK_GROUPED_FINDINGS` foram movidos, sem mudar asserções, de `reviewReportSummary.test.ts` para `reviewReportFindings.test.ts` | `wc -l packages/api/src/application/services/review/reviewReport*.test.ts` → 73 e 39 linhas; `pnpm --dir packages/api exec vitest run src/application/services/review/reviewReport` → 2 arquivos, 11 passed; `pnpm --dir packages/api typecheck` → exit 0 |
