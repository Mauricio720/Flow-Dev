---
title: "Revisão de conformidade 001: Consumo de tokens e limites das assinaturas"
type: refactor
complexity: low
verdict: APROVADO COM RESSALVAS
lotes: 2
---

# Revisão de conformidade 001: Consumo de tokens e limites das assinaturas

> **Data:** 2026-12-16 · **Escopo:** feature inteira (task_01 a task_06, todas `completed`, 18/18 mini-tarefas) · **Intervalo:** mudanças não commitadas sobre `HEAD` (`257aac3`), branch `flow/issue-48`
> **Spec:** `docs/specs/consumo-de-tokens/spec.md`, `_tasks.md`, `task_01.md` a `task_06.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`; skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment`, `software-testing` (núcleo)

## Veredito: APROVADO COM RESSALVAS

Todos os requisitos, cenários, casos de borda e itens de "não muda" estão implementados e cobertos por testes que falhariam sem o comportamento; as suítes, o typecheck, o lint e os dois specs Playwright passam. Restam 3 achados menores: um teste com 103 linhas, uma constante morta e três desvios já decididos que a spec ainda não registra.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 0 | 3 | 1 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api test` | exit 0 · 213 arquivos, 1320 testes passaram | ✅ |
| `pnpm --dir packages/api test:integration` (sem `TEST_DATABASE_URL`) | exit 1 · 381 arquivos passaram, 2 pulados; 1541 testes passaram, 5 pulados; 1 falha: `test/session-latency.test.ts` (`inputP95Ms` 2266 > 2000) | ⚠️ preexistente (ver abaixo) |
| `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-latency.test.ts` (isolado) | exit 0 · 1 passou | ✅ |
| `pnpm --dir apps/web test` | exit 0 · 227 arquivos, 1254 testes passaram | ✅ |
| `pnpm typecheck` (raiz) | exit 0 | ✅ |
| `pnpm lint` (raiz; só `apps/web` tem script) | exit 0 | ✅ |
| `pnpm --dir apps/web e2e:prepare` | exit 0 · banco `flow_dev_e2e` recriado e migrado | ✅ |
| `pnpm --dir apps/web test:e2e e2e/ai-accounts.spec.ts e2e/session-conversation.spec.ts` | exit 0 · 6 passed, 0 skipped, 0 fixme | ✅ |
| `scan_diff.py --worktree --max-lines 100` | 123 arquivos; 2 longos (`UsageLimitsPanel.test.tsx` 103 → M-1; `schema.ts` 140, já tinha 139); 2 "hollow-assertion" falsos (promessas que nunca resolvem, usadas de propósito em V-03e e no timeout); 3 asserções "removidas" em `session-conversation.spec.ts` só foram movidas para `e2e/fixtures/conversationSteps.ts` | — |
| Varredura própria nos `.ts/.tsx` alterados: comentários, linhas em branco dentro de função, funções > 30 linhas, > 3 parâmetros | nenhum comentário novo; linhas em branco só entre membros/casos; nenhuma função acima de 30 linhas | ✅ |

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| §14 / DEC-04 (migration 0069) | ✅ | `drizzle/0069_usage_limits.sql:1-28` (check, cascade, 2 índices parciais, 6 colunas `tokens_*` bigint/jsonb/timestamptz); `_rollback.sql`; `test/usage-limits-migration.test.ts` |
| REQ-001 / DEC-02 | ✅ | `usageLimitsRefresher.ts:7` (`120_000`), `usageLimitsStep.ts:13-16`, ligado em `sessionWorkerComposition.ts` ao lado do catálogo; V-03a, V-03g |
| REQ-002 / B-01 / B-11 | ✅ | `usageLimitsWrites.ts:12-15` (upsert, limpa falha); V-04a, V-04b, V-04d, V-04f |
| REQ-003 | ✅ | `usageLimitsWrites.ts:17-20` não toca `limits`/`read_at`; `usageLimitsRefresher.ts:41-45`; V-04c, V-03d |
| REQ-004 / DEC-01 | ✅ | `claudeUsageLimitsProbe.ts:21,38` (fila vazia, `persistSession: false`, `settingSources: []`, `tools: []`); V-06a. Desvio de texto em M-3 |
| REQ-005 | ✅ | `usageLimitsReads.ts:15,28` (removidas e não logadas fora); `usageLimitsService.ts:52-54,61-65` (`needs_login` sem números); V-03b, V-05c |
| REQ-006 / RN-01 / RN-02 / B-09 | ✅ | `usageWindowRules.ts:15-45`, `codexRateLimitsMapper.ts:31-39`; V-01a–V-01d, V-01f, V-01g. "1 dia" em M-3 |
| REQ-007 | ✅ | `claudeUsageMapper.ts:20`; `usageLimitsText.ts:29`; V-01e, V-10i |
| REQ-008 / RN-03 / B-04 | ✅ | `usageLimitsTime.ts:30-52`; V-10a, V-10b, V-10e |
| REQ-009 / REQ-010 | ✅ | `usageLimitsTime.ts:54-59`, `usageLimitsText.ts:28`; V-10e, V-10f |
| REQ-011 / B-10 | ✅ | `usageLimitsCopy.ts:24-41` (divide por 10^`decimals`, decisão registrada no Histórico); V-02a, V-02e, V-10g. Conferência real dos centavos em "O que depende de você" |
| REQ-012 | ✅ | `extraUsageMapper.ts:19-37`, `usageLimitsCopy.ts:48-59`; V-02c, V-02d, V-10g |
| REQ-013 | ✅ | `DefaultLoginLimitsCard.tsx:13-24`; V-10i, V-13b, V-13c |
| REQ-014 / US-04 | ✅ | `WorkAccountsSection.tsx:13-24`, `WorkAccountLimitsSummary.tsx`; V-11a, V-11b |
| REQ-015 | ✅ | `useUsageLimits.ts:16`, `useWorkAccountLimits.ts:25` (30 s); V-10j, V-11c |
| REQ-016 / RN-04 / B-12 | ✅ | `tokenTotals.ts:15-37` (soma de modelos no Claude; entrada − cache no Codex, negativo → 0 com log); colunas `bigint`; V-07a–V-07e, teste de 3.000.000.000 em `session-token-usage.test.ts:62` |
| REQ-017 | ✅ | `tokenUsageCopy.ts:12-18`; V-12a, V-12e |
| REQ-018 | ✅ | detalhe do trabalho lido a cada 3 s (desvio da DEC-05 registrado no Histórico); V-14b no Playwright passou |
| REQ-019 / B-06 / B-07 | ✅ | `SessionTokenUsage.tsx:7-9`; V-12b, V-12c, V-08f |
| REQ-020 / RN-05 | ✅ | `sessionTokenUsage.ts:18-39` (base decidida só na 1ª emissão da execução); V-08b, V-08c |
| REQ-021 / US-05 cen. 4 | ✅ | `SessionDialogPanel.tsx` renderiza a linha sem depender de `reader`; V-12d |
| RN-06 / §18 | ✅ | autorização no serviço: `usageLimitsService.ts:21-40` (dona, `hostId`, `requireOperate`); V-05a–V-05e |
| RN-07 | ✅ | `usageLimitsReads.ts:27-29`, `usageLimitsTargets.ts:11-17`; V-03b, V-03c |
| NFR-01 / §19 | ✅ | mapeadores descartam identidade/plano (V-02f); logs `usage-limits`/`usage-limits-cycle` com só id, provedor, resultado, duração (V-03f); motivo genérico para erro inesperado |
| NFR-02 / NFR-04 / B-02 / B-03 | ✅ | `probeTimeout.ts:3`, leitura sequencial, `running` em `usageLimitsRefresher.ts:19`; V-03a (`maxOpen` 1), V-03d, V-03e, V-06d |
| NFR-03 | ✅ | serviço sem probe; V-15b (p95 ≤ 300 ms com 20 contas) |
| NFR-05 | ✅ | `UsageLimitsPanel.tsx:13-15` (nome acessível completo, percentual em texto); V-10h |
| B-05 | ✅ | `claudeUsageLimitsProbe.ts:31`, `claudeUsageMapper.ts:22`; V-01h, V-06e |
| B-08 | ✅ | V-08e |
| Não muda: limite de uso | ✅ | `codexSessionEvents.ts` trata tokens antes, sem alterar `codexUsageLimitOf`; V-08e; suítes existentes verdes |
| Não muda: versão da conta | ✅ | tabela própria; V-16a |
| Não muda: catálogo a cada 10 min | ✅ | V-16b; `codex-catalog-*` verdes |
| Não muda: privacidade da conta (Q-03 #6) | ✅ | `sessionAccountView` intocado; limites só da dona |
| Não muda: falha de tokens não derruba sessão | ✅ | `sessionTokenUsage.ts:28-31`; V-08d |
| Não muda: login padrão sem escolha | ✅ | `forWork` cai no padrão; teste "uses the default login of both providers" |
| DEC-03 | ✅ | `agentSdkObserver.ts`, `codexSessionEvents.ts:23,30-33`; V-09a–V-09c |
| DEC-05 | 🔀 aceito | `tokens` no detalhe do trabalho, não na leitura de mensagens; registrado no Histórico da spec |
| V-13 / V-14 (e2e) | ✅ | 6 passed nesta sessão |
| Fora de escopo (custo, total por trabalho, aviso, botão atualizar, histórico) | ✅ | nada disso no diff |
| §24 PRODUCT.md e Histórico | ✅ | `apps/web/PRODUCT.md:35`; Histórico com 4 desvios; outros 3 em M-3 |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Arquivo ≤ 100 linhas (`code-standards.md`, "File Size") | ❌ | `UsageLimitsPanel.test.tsx` 103 → M-1. `schema.ts` 140 já passava antes (139) |
| Funções ≤ 30 linhas, ≤ 3 parâmetros, ≤ 3 `if` encadeados | ✅ | varredura própria |
| Sem comentários (`code-standards.md`, "Comments") | ✅ | nenhum comentário novo |
| Sem linha em branco dentro de função | ✅ | só entre membros e casos |
| Constantes para números e textos mágicos | ✅ | `USAGE_LIMITS_REFRESH_MS`, `USAGE_PROBE_TIMEOUT_MS`, rótulos e notas em constantes |
| Sem dados sensíveis | ✅ | nenhuma credencial; fixtures sintéticas sem e-mail real |
| `layered-backend`: procedure fina → controller → serviço → DAO; contratos em `application/` | ✅ | `routers/*` → `usageLimitsController.ts` → `usageLimitsService.ts` → `UsageLimitsDao` (porta em `application/usage-limits/`) |
| `trpc-nextjs`: autorização no servidor, erros mapeados | ✅ | `requireOperate` no serviço; `mapAgentAccountError` (FORBIDDEN em V-05d) |
| `nextjs-folder-structure`: sem import entre features irmãs | ✅ | formatação compartilhada em `src/lib/agentAccounts/` |
| `e2e-testing.md`: localizadores acessíveis, testes independentes, sem credencial no teste | ✅ | `getByRole`/`getByText`; cada teste semeia o próprio estado |
| Verificação proporcional (`AGENTS.md`) | ✅ | suítes completas uma vez; Playwright só dos specs afetados |
| Código limpo, sem sobras | ❌ | constante `PROVIDERS` sem uso → M-2 |

## Achados

### M-1 (Menor) — Teste do painel de limites com 103 linhas
- **Onde:**
  - `apps/web/src/features/agent-accounts/components/UsageLimitsPanel.test.tsx:1-103` — 103 linhas
- **Contra:** `.agents/rules/code-standards.md`, "File Size" (mesmo critério aplicado a arquivos de teste nas revisões anteriores)
- **Problema:** o arquivo passa do limite de 100 linhas.
- **Correção esperada:** mover os casos do uso adicional (V-10g: Claude ligado/desligado/sem moeda, Codex créditos e limite de gasto, ilimitado/sem créditos) para `UsageLimitsExtra.test.tsx` ao lado, reaproveitando `@/test/agentAccounts`. Os dois arquivos ficam com até 100 linhas, com os mesmos 12 testes no total e as mesmas asserções.
- **Teste de regressão:** não se aplica (refatoração de teste).
- **Conferência:** `wc -l apps/web/src/features/agent-accounts/components/UsageLimits*.test.tsx` → cada um ≤ 100; `pnpm --dir apps/web exec vitest run src/features/agent-accounts/components/UsageLimitsPanel.test.tsx src/features/agent-accounts/components/UsageLimitsExtra.test.tsx` → 12 testes passam.

### M-2 (Menor) — Constante morta no serviço de limites
- **Onde:**
  - `packages/api/src/application/services/usage-limits/usageLimitsService.ts:12` — `const PROVIDERS: UsageProvider[] = ["claude", "codex"];`
- **Contra:** `.agents/rules/code-standards.md`, "Variable Declaration" (variáveis declaradas onde são usadas; nada vivo sem uso)
- **Problema:** a constante não é usada em nenhum lugar do arquivo; é sobra da implementação.
- **Correção esperada:** remover a linha (e o import de `UsageProvider` só se ficar sem uso; hoje ele ainda é usado).
- **Teste de regressão:** não se aplica.
- **Conferência:** `grep -n "PROVIDERS" packages/api/src/application/services/usage-limits/usageLimitsService.ts` → nenhuma saída; `pnpm --dir packages/api typecheck` → sem erros.

### M-3 (Menor, docs) — Decisões já tomadas que a spec ainda não registra
- **Onde:**
  - `docs/specs/consumo-de-tokens/spec.md:379` (§18) — "A probe do Claude roda com `persistSession: false`, sem `settingSources` e sem ferramentas."
  - `docs/specs/consumo-de-tokens/spec.md:151` (RN-01, linha do Codex) — "múltiplo de 1.440 → \"<n> dias\""
  - `docs/specs/consumo-de-tokens/spec.md:455` (Questões em aberto, Q-01)
  - `docs/specs/consumo-de-tokens/spec.md:27` (Resumo, "Pendências")
  - `docs/specs/consumo-de-tokens/spec.md:475-479` (Histórico, bloco "Implementação")
- **Contra:** spec §24 ("A spec foi atualizada com o que mudou na implementação")
- **Problema:** o código segue decisões já registradas nos logs das tarefas, mas a spec diz outra coisa:
  1. `claudeUsageLimitsProbe.ts:38` passa `settingSources: []`, porque no SDK 0.3.330 omitir a opção carrega todas as fontes (task_02, 02.2).
  2. `usageWindowRules.ts:24-26` escreve "1 dia" para 1.440 min; uma janela do Claude com `utilization` nulo é omitida; a mesma janela por modelo vinda pela chave e por `model_scoped` aparece uma vez (task_02, 02.1).
  3. `usageLimitsService.ts:52-54,61-65`: conta com estado "Falha na verificação" e conta escolhida no trabalho que foi removida, deslogada ou é de outra pessoa viram `needs_login`; só o Codex pode ser `not_installed`, porque o host não publica a presença do Claude Code (task_03, 03.1).
  4. Q-01: em 2026-12-16 o usuário confirmou, nesta revisão, os rótulos implementados ("Semana · Opus", "Semana · Sonnet" e "Semana · <display_name>" quando `model_scoped` traz o nome), mas a spec ainda lista a Q-01 como aberta.
- **Correção esperada:** em §18, trocar "sem `settingSources`" por "com `settingSources: []` (nenhuma fonte; omitir a opção carrega todas no SDK 0.3.330)"; em RN-01, "múltiplo de 1.440 → \"<n> dias\" (\"1 dia\" para 1.440)"; acrescentar ao bloco "Implementação" do Histórico três itens com as decisões 1 a 3 acima; e fechar a Q-01 ("Respondida em 2026-12-16: mantidos 'Semana · Opus', 'Semana · Sonnet' e 'Semana · <display_name>'"), ajustando "Pendências" no Resumo para "nenhuma".
- **Teste de regressão:** não se aplica.
- **Conferência:** `grep -c 'settingSources: \[\]' docs/specs/consumo-de-tokens/spec.md` → ≥ 1; `grep -c '"1 dia"' docs/specs/consumo-de-tokens/spec.md` → ≥ 1; `grep -c 'check_failed\|Falha na verificação' docs/specs/consumo-de-tokens/spec.md` → ≥ 1; `grep -c 'Respondida em 2026-12-16' docs/specs/consumo-de-tokens/spec.md` → ≥ 1.

## O que depende de você
- **Verificação manual (teste manual do usuário):** ler os limites reais de uma conta do Claude e de uma do Codex e comparar com o site do provedor. Os mapeadores foram testados com fixtures sintéticas, escritas a partir dos tipos do SDK 0.3.330 e do `codex app-server` 0.159.3, e não com respostas gravadas como a §22 previa (registrado na task_02). Ponto de atenção: o uso adicional do Claude é dividido por 100 na tela, porque o comentário "minor units (cents for USD)" está no tipo `SDKUsageReport`; o tipo da resposta de `usage_EXPERIMENTAL…` (`SDKControlGetUsageResponse`) não traz esse comentário nem `decimal_places`. Se "Uso adicional" aparecer 100 vezes menor que no claude.ai, a divisão tem de sair.

## Falhas preexistentes
- `test/session-latency.test.ts` falhou na suíte de integração completa (`inputP95Ms` 2266 > 2000) e passou isolado nesta sessão. A falha sob carga paralela já aparece nas revisões anteriores (Issue #43) e o teste não foi tocado por esta feature.

## Divergências entre o relatório do implementador e a evidência
- Nenhuma. Os números declarados nas tarefas batem com esta sessão (API 1320; integração 1541 + a falha preexistente; web 1254; e2e 6 passed). Os desvios declarados nos registros (comando de 02.2 com `--config vitest.integration.config.ts`, V-04f sem nome na linha, DAO próprio de tokens, `tokens` no detalhe do trabalho) conferem com o código.

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | refactor | low | M-1, M-2 | task_05 · 05.1, task_03 · 03.1 | — |
| 2 | docs | low | M-3 | task_02 · 02.1/02.2, task_03 · 03.1 | — |

**Podem rodar em paralelo:** 1 e 2 (arquivos disjuntos).

### Lote 1 — Limite de linhas e sobra de código · refactor · low

> Corrija, nesta ordem, sem alterar comportamento nem nada fora do listado. Leia antes `docs/specs/consumo-de-tokens/reviews/review-001.md` (M-1 e M-2) e `.agents/rules/code-standards.md`.
> 1. **M-1** (task_05 · 05.1) — `apps/web/src/features/agent-accounts/components/UsageLimitsPanel.test.tsx` (103 linhas): mova os casos de uso adicional (V-10g: Claude ligado, desligado e sem moeda; Codex com créditos e limite de gasto; créditos ilimitados e sem créditos) para `apps/web/src/features/agent-accounts/components/UsageLimitsExtra.test.tsx`, com o mesmo `beforeAll`/`beforeEach` de fuso e relógio e os dados de `@/test/agentAccounts`. Mantenha as asserções e o total de 12 testes. Conferência: `wc -l apps/web/src/features/agent-accounts/components/UsageLimits*.test.tsx` → cada um ≤ 100.
> 2. **M-2** (task_03 · 03.1) — `packages/api/src/application/services/usage-limits/usageLimitsService.ts:12`: remova a constante `PROVIDERS`, que não é usada. Conferência: `grep -n "PROVIDERS" packages/api/src/application/services/usage-limits/usageLimitsService.ts` → nenhuma saída.
>
> Restrições: arquivos ≤ 100 linhas, sem comentários, sem linha em branco dentro de função, sem dependências novas.
> Ao terminar, rode e mostre a saída de: `pnpm --dir apps/web exec vitest run src/features/agent-accounts/components/UsageLimitsPanel.test.tsx src/features/agent-accounts/components/UsageLimitsExtra.test.tsx` (12 passam), `pnpm --dir apps/web lint`, `pnpm --dir apps/web typecheck` e `pnpm --dir packages/api typecheck`. Registre as correções em `docs/specs/consumo-de-tokens/reviews/correcoes-001.md`. Não marque como concluído sem essa saída.

### Lote 2 — Registrar na spec as decisões da implementação · docs · low

> Edite só `docs/specs/consumo-de-tokens/spec.md`. Leia antes o achado M-3 de `docs/specs/consumo-de-tokens/reviews/review-001.md`.
> 1. **M-3** — §18 (linha 379): troque "sem `settingSources`" por "com `settingSources: []` (nenhuma fonte; no SDK 0.3.330, omitir a opção carrega todas)".
> 2. **M-3** — RN-01, linha do Codex (linha 151): "múltiplo de 1.440 → \"<n> dias\" (\"1 dia\" para 1.440)".
> 3. **M-3** — Histórico, bloco "2026-12-16 — Implementação": acrescente três itens: (a) RN-01: janela do Claude com `utilization` nulo é omitida, e a mesma janela por modelo vinda pela chave (`seven_day_opus`/`seven_day_sonnet`) e por `model_scoped` aparece uma vez; (b) §15/§18: conta em "Falha na verificação" e conta escolhida no trabalho que foi removida, deslogada ou é de outra pessoa ficam `needs_login`, sem números; (c) §15: só o Codex pode ficar `not_installed`, porque o serviço de sessões não publica a presença do Claude Code.
> 4. **M-3** — Q-01 (linha 455): marque como "Respondida em 2026-12-16: mantidos 'Semana · Opus', 'Semana · Sonnet' e 'Semana · <display_name>'" e, no Resumo (linha 27), troque "Pendências" por "nenhuma".
>
> Restrições: não mude requisitos, IDs nem a matriz de verificação; texto em pt-BR, no estilo da spec.
> Ao terminar, rode e mostre: `grep -c 'settingSources: \[\]' docs/specs/consumo-de-tokens/spec.md` (≥ 1), `grep -c '"1 dia"' docs/specs/consumo-de-tokens/spec.md` (≥ 1) `grep -c 'Falha na verificação' docs/specs/consumo-de-tokens/spec.md` (≥ 1) e `grep -c 'Respondida em 2026-12-16' docs/specs/consumo-de-tokens/spec.md` (≥ 1). Registre a correção em `docs/specs/consumo-de-tokens/reviews/correcoes-001.md`.
