---
title: "Revisão de conformidade 002: Consumo de tokens e limites das assinaturas"
type: docs
complexity: low
verdict: APROVADO
lotes: 0
---

# Revisão de conformidade 002: Consumo de tokens e limites das assinaturas

> **Data:** 2026-12-16 · **Escopo:** feature inteira, rodada de correções da review-001 (lotes 1 e 2) e tudo o que elas tocaram · **Intervalo:** mudanças não commitadas sobre `HEAD` (`257aac3`), branch `flow/issue-48`
> **Spec:** `docs/specs/consumo-de-tokens/spec.md`, `_tasks.md`, `task_01.md` a `task_06.md` · **Registro lido:** `reviews/correcoes-001.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`; skills `nextjs-folder-structure`, `layered-backend`, `software-testing` (núcleo)

## Veredito: APROVADO

Os três achados menores da review-001 foram corrigidos e as Conferências passam nesta sessão. As correções não mudaram comportamento: só dividiram um arquivo de teste (mesmos 12 testes e asserções), removeram uma constante sem uso e registraram decisões na spec. A conformidade da review-001 continua válida para o resto da feature.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 0 | 0 | 1 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `wc -l apps/web/src/features/agent-accounts/components/UsageLimits*.test.tsx` | `UsageLimitsExtra.test.tsx` 47 · `UsageLimitsPanel.test.tsx` 77 | ✅ |
| `pnpm --dir apps/web exec vitest run …/UsageLimitsPanel.test.tsx …/UsageLimitsExtra.test.tsx` | exit 0 · 2 arquivos, 12 testes passaram | ✅ |
| `grep -n "PROVIDERS" packages/api/src/application/services/usage-limits/usageLimitsService.ts` | nenhuma saída | ✅ |
| `grep -c` na spec: `settingSources: \[\]` · `"1 dia"` · `check_failed\|Falha na verificação` · `Respondida em 2026-12-16` | 1 · 1 · 1 · 1 | ✅ |
| `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/usage-limits-router.test.ts test/usage-limits-work-router.test.ts test/usage-limits-read-performance.test.ts` (serviço tocado pelo M-2) | exit 0 · 3 arquivos, 10 testes passaram | ✅ |
| `pnpm --dir packages/api test` | exit 0 · 213 arquivos, 1320 testes passaram | ✅ |
| `pnpm --dir apps/web test` | exit 0 · 228 arquivos, 1254 testes passaram (1 arquivo a mais pela divisão, mesmo total de testes) | ✅ |
| `pnpm --dir packages/api typecheck` · `pnpm --dir apps/web typecheck` · `pnpm --dir apps/web lint` | exit 0 · exit 0 · exit 0 | ✅ |
| `scan_diff.py --worktree --max-lines 100` | 127 arquivos; único longo `schema.ts` (140, já tinha 139 antes da feature) | ✅ |

Não reexecutei a suíte de integração completa nem o Playwright: as correções não tocaram código de produção além da remoção de uma constante sem uso, nem rotas ou fluxos visíveis. Os resultados da review-001 (integração 1541 + 1 falha preexistente; 6 e2e verdes) seguem válidos; o registro do corretor mostra a mesma integração (1541 passaram, `session-latency` falhando só na suíte completa e passando isolado).

## Conferência das correções da review-001

| Achado | Registro (`correcoes-001.md`) | Evidência desta sessão | Situação |
|---|---|---|---|
| M-1 — teste com 103 linhas | corrigido | casos V-10g movidos para `UsageLimitsExtra.test.tsx:27-46`, com o mesmo fuso, relógio e dados de `@/test/agentAccounts`; `UsageLimitsPanel.test.tsx` mantém V-10b a V-10h; 8 + 4 = 12 testes, asserções iguais às de antes | ✅ fechado |
| M-2 — constante `PROVIDERS` morta | corrigido | `usageLimitsService.ts` sem `PROVIDERS`; `UsageProvider` ainda usado (linha 14); typecheck verde | ✅ fechado |
| M-3 — decisões fora da spec | corrigido | `spec.md:379` (§18 com `settingSources: []`); `spec.md:151` (RN-01 com "1 dia"); Histórico com os três itens (janela de `utilization` nulo, `needs_login`, `not_installed` só no Codex); `spec.md:455` Q-01 "Respondida em 2026-12-16"; `spec.md:27` "Pendências: nenhuma" | ✅ fechado |

## Conformidade com a spec

Sem mudança em relação à review-001: todos os REQ, RN, NFR, casos de borda, itens de "não muda" e testes V-01 a V-16 seguem ✅. A DEC-05 continua 🔀 aceita e registrada no Histórico. A Q-01 agora está fechada na spec, com a resposta dada pelo usuário em 2026-12-16.

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Arquivo ≤ 100 linhas (`code-standards.md`, "File Size") | ✅ | `UsageLimitsPanel.test.tsx` 77, `UsageLimitsExtra.test.tsx` 47; `schema.ts` já estava acima antes da feature |
| Sem comentários, sem linha em branco dentro de função | ✅ | arquivos novos/alterados nesta rodada sem comentários; linhas em branco só entre casos |
| Variáveis declaradas onde são usadas (`code-standards.md`, "Variable Declaration") | ✅ | constante morta removida |

## Achados

Nenhum.

## O que depende de você
- **Verificação manual (mantida da review-001):** ler os limites reais de uma conta do Claude e de uma do Codex e comparar com o site do provedor. Os mapeadores foram testados com fixtures sintéticas. Ponto de atenção: o uso adicional do Claude é dividido por 100 na tela, porque o comentário "minor units (cents for USD)" está no tipo `SDKUsageReport`, e não no tipo da resposta de `usage_EXPERIMENTAL…` (`SDKControlGetUsageResponse`). Se "Uso adicional" aparecer 100 vezes menor que no claude.ai, a divisão tem de sair.

## Falhas preexistentes
- `test/session-latency.test.ts` falha só na suíte de integração completa, sob carga (`inputP95Ms` 2151 a 2266 > 2000), e passa isolado. Não foi tocado por esta feature. Evidência: review-001 e `correcoes-001.md`.

## Divergências entre o relatório do implementador e a evidência
- Nenhuma. Contagens, linhas e saídas declaradas em `correcoes-001.md` batem com esta sessão.

## Prompt de correção

Nenhuma correção.
