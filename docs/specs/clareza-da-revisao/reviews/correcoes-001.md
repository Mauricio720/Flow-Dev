# Correções da review-001

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| I-1 | corrigido | `reviewReportSummary.test.ts`: "reads findings grouped by task with a task reference after the severity" (`## Achados por tarefa`, `· task_03 / 03.1 —`, faixa `05.1–05.2`, separador `:`) e "skips an earlier Achados section that has no findings" (evita regressão em `execucao-no-terminal/review-002.md`) | `pnpm --dir packages/api exec vitest run src/application/services/review/reviewReportSummary.test.ts` → 11 passed; o `tsx -e` do I-1 → 11, 5 e 8; `vitest run --config vitest.integration.config.ts test/review-content.test.ts test/qa-content.test.ts` → 12 passed; `pnpm --dir packages/api typecheck` → exit 0 |
| M-1 | corrigido | não se aplica (só texto); `criterios.md` CA-09 e o item de `review-content.test.ts` em "Testes previstos" agora descrevem `access_revoked` (FORBIDDEN) para quem não tem acesso ao projeto e `task_unavailable` para trabalho fora do projeto, ciclo que não é de Review e rodada inexistente | `grep -n "access_revoked" docs/specs/clareza-da-revisao/criterios.md` → linhas 21 (CA-09) e 35 |
