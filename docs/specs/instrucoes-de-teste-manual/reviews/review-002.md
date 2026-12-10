---
title: "Revisão de conformidade 002: Aba Teste manual (Issue #41)"
type: chore
complexity: low
verdict: APROVADO COM RESSALVAS
lotes: 1
---

# Revisão de conformidade 002: Aba Teste manual (Issue #41)

> **Data:** 2026-12-10 · **Escopo:** feature inteira, depois da rodada de correções da review-001 (mudanças não commitadas) · **Intervalo:** `HEAD` (da6a5a8) + working tree
> **Spec:** `docs/specs/instrucoes-de-teste-manual/spec.md`, `_tasks.md`, `task_01.md`–`task_07.md`, `reviews/review-001.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `.claude/rules/code-standards.md`, `.claude/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment`, `software-testing`

## Veredito: APROVADO COM RESSALVAS

Todos os 2 bloqueantes, os 2 importantes e 3 dos 4 menores da review-001 foram corrigidos, com testes que falham pelo motivo certo. O e2e da V-13 agora registra **uma** geração. O que sobra são 4 menores (higiene de código, de teste e de registro) e 4 atualizações de spec. Nenhum deles muda o comportamento.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 0 | 0 | 4 | 4 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `scan_diff.py --worktree --max-lines 100` | longos: `ManualTestOpenAction.test.tsx` (104), `schema.ts` (138, já passava antes) | — |
| `pnpm --dir packages/api test` | exit 0 · 196 arquivos, 1208 testes | ✅ |
| `pnpm --dir packages/api test:integration` (1ª) | exit 1 · 1 falha: `codex-service-plan-flow.test.ts › V-54a` (`latestVersion` 1 em vez de 2) | ❌ intermitente |
| `vitest run … test/codex-service-plan-flow.test.ts` × 3 | 1/1 passou nas 3 | ✅ |
| `pnpm --dir packages/api test:integration` (confirmação) | exit 0 · 359 arquivos, 2 pulados, 1460 testes passaram, 5 pulados | ✅ |
| `pnpm --dir apps/web test` | exit 1 · 1120/1122; 2 falhas em `ReviewRetryField.test.tsx` | ❌ pré-existente (igual à review-001) |
| `pnpm typecheck` / `pnpm lint` (raiz) | exit 0 / exit 0 | ✅ |
| `pnpm --dir apps/web e2e:prepare` | exit 0 (aplica a 0067) | ✅ |
| `pnpm --dir apps/web test:e2e e2e/manual-test.spec.ts` | exit 0 · 1 passed (55,9 s); log do worker com **um** `manual_test.requested`, um `started`, um `finished state=ready` | ✅ |

A falha da V-54a não toca nenhum arquivo da feature e passou isolada 3 vezes e na suíte completa seguinte. Ela não entra como achado; fica o registro de intermitência sob carga. As 2 falhas de `ReviewRetryField.test.tsx` já existiam antes da feature, como mostrou a review-001 (S-3).

## Conferência das correções da review-001

| Achado | Status | Evidência |
|---|---|---|
| B-1 geração dupla | ✅ corrigido | `drizzleManualTestTriggerDao.ts:14-16`: `settledAt = least(ended_at, primeiro evento waiting)`. Teste `manual-test-trigger-step.test.ts:59-64` (waiting → gera → ended com `ended_at` posterior → continua 1); falharia com o `coalesce` antigo. e2e: 1 `manual_test.requested` |
| B-2 geração retroativa | ✅ corrigido | `0067_manual_test_trigger_cutoff.sql` (linha única, `cutoff_at = now()` na aplicação), filtro em `drizzleManualTestTriggerDao.ts:28-30`. Teste `:66-70` (sessão assentada em 2020, conjunto completo → nada); rollback `0067_…_rollback.sql`; journal ordenado e sem `when` repetido |
| I-1 execução direta ampla | ✅ corrigido | `directExecutionApprovalCondition.ts`, usado pelo gatilho (`drizzleManualTestTriggerDao.ts:22`) e pelo `DrizzleDirectExecutionFinishDao` (mesma regra, um só lugar). Teste `:54-58` e caminho feliz com critérios aprovados `:47-51` |
| I-2 botão fora da barra | ✅ corrigido | `useManualTestTab.tsx:20-27`: `ManualTestOpenButton` como `primary` da barra, `ManualTestBarMessage` com pasta ausente/erro, estado único por `useManualTestOpen`. A leitora não vê o botão (`canOpen`). Testes `ManualTestOpenAction.test.tsx` (V-10a–e, botão na barra também em "Produção", mensagem do servidor) e e2e com `stageBar(page)` |
| M-1 sem display | ✅ corrigido | `gnomeDesktopTestLauncher.ts:32,71-73`; testes "rejects without either display variable…" e "accepts Wayland…" |
| M-2 espera da URL | ✅ corrigido | `manualTestUrlWait.ts` (prazo total por relógio injetável, `AbortSignal.timeout` por tentativa); teste "does not open a late URL response after the total deadline" |
| M-3 geração sem sessão | ✅ corrigido | `manualTestGuideStep.ts:34-37,52-57` (5 min → `failed` + `launchNext`); teste `manual-test-guide-step.test.ts:62` |
| M-4 teste da origem / strings soltas | 🟡 parcial | strings extraídas (`drizzleManualTestTriggerDao.ts:12-21`, `manualTestController.ts`). Mas o teste `manual-test-trigger-step.test.ts:21` ainda confere `agent: "claude", model: "opus", effort: "high"`, que são os valores que o dublê do serviço grava (`:76`), e não os da sessão de origem (agora `codex/gpt-5.1-codex/medium`) → m-3 |

## Conformidade com a spec (itens tocados pelas correções)

| Item | Status | Evidência |
|---|---|---|
| REQ-001 / B-01 / B-02 | ✅ | sem mudança de regra; testes `:16-35` continuam verdes |
| REQ-002 / US-01 cen. 3 | ✅ | I-1 corrigido |
| REQ-004 / B-10 / B-11 | ✅ | `settledCycles` passou a usar o mesmo `settledAt` (primeiro assentamento da sessão de correção); `manual-test-trigger-cycles.test.ts` verde |
| REQ-009 | ✅ (com S-4) | B-1 corrigido; nova sessão de tarefa assentada depois da última geração continua gerando (`:37-41`) |
| §20 rollout | ✅ | B-2 corrigido; a forma do corte (tabela 0067) não está na spec → S-2 |
| §9 "não muda": encerramento da execução direta | ✅ | `DrizzleDirectExecutionFinishDao` só trocou a condição inline pela extraída, idêntica; suítes de execução direta verdes |
| DEC-06 / §7.2 | ✅ | I-2 corrigido |
| B-05 / REQ-024 | ✅ | M-1 e M-2 corrigidos |
| REQ-028 / B-03 | ✅ | trava por ref mantida; botão desabilitado durante o pedido (`ManualTestOpenButton.tsx:11`); teste V-10d |
| Demais itens (REQ-003, 005–008, 010–015, 020–027, §7.1, §14, §18, §19, V-12, V-13) | ✅ | sem mudança desde a review-001; testes e e2e verdes |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| `.ts` até 100 linhas (`code-standards.md`) | ✅ (ver m-2) | maior `.ts` novo: `manual-test-trigger-step.test.ts`, 95 linhas. `ManualTestOpenAction.test.tsx` tem 104, mas é `.tsx`, que a regra não cita |
| Funções ≤ 30 linhas, ≤ 3 parâmetros, sem comentários, sem linhas em branco | ✅ | leitura dos arquivos alterados; o scanner não acusou comentários |
| Strings/números mágicos | ✅ | constantes nomeadas em `drizzleManualTestTriggerDao.ts`, `manualTestGuideStep.ts:9-10`, `manualTestUrlWait.ts:1-3` |
| Migration aditiva com rollback; `e2e:prepare` após migration nova | ✅ | 0067 + rollback; `e2e:prepare` rodado nesta revisão |
| Camadas (`layered-backend`) | ✅ | condição SQL compartilhada em `infra/database/dao/terminal/`; regra do passo em `application/` |
| Registro da execução nas tarefas (`_tasks.md`, passo 2) | ❌ | nenhuma entrada de 2026-12-10 nos "Registro de execução" das task_03–task_06 → m-4 |

## Achados

### m-1 (Menor): import sem uso
- **Onde:** `packages/api/src/infra/manual-test/gnomeDesktopTestLauncher.ts:4`, `import { homedir } from "node:os";`
- **Contra:** clareza (`code-standards.md`); o lint não acusa
- **Correção esperada:** remover o import.

### m-2 (Menor): arquivo de teste acima de 100 linhas
- **Onde:** `apps/web/src/features/issues/assigned-work/components/ManualTestOpenAction.test.tsx` (104 linhas)
- **Contra:** espírito do limite de 100 linhas (`code-standards.md`, "File Size"); a regra só cita `.ts`
- **Correção esperada:** levar os 2 testes da barra (`"keeps the button in the bar on the Produção sub-tab"` e `"shows the server message in the bar…"`) para um arquivo próprio, como `ManualTestOpenBar.test.tsx`.

### m-3 (Menor): o teste da V-02 ainda confere a escolha gravada pelo dublê
- **Onde:** `packages/api/test/manual-test-trigger-step.test.ts:21`: `toMatchObject({ …, agent: "claude", model: "opus", effort: "high" })`; o dublê grava esses valores fixos em `:76`, e a sessão de origem agora é `codex/gpt-5.1-codex/medium` (`:74`)
- **Problema:** a asserção prova o dublê, não a regra. Ela passaria mesmo se o gatilho mandasse outra origem. `sourceSessionId` já está conferido, e a escolha da origem é coberta de verdade pela V-05 (`manual-test-guide-service.test.ts:22-47`).
- **Correção esperada:** tirar `agent/model/effort` dessa asserção e deixar só `trigger` e `sourceSessionId`.

### m-4 (Menor): correções sem registro nas tarefas
- **Onde:** `task_03.md`–`task_06.md`, "Registro de execução" (a última entrada é de 2026-12-09)
- **Contra:** `_tasks.md`, "Como executar", passo 2 ("anota no Registro de execução os comandos e o resultado")
- **Correção esperada:** uma entrada por tarefa tocada (03: M-3; 04: B-1, B-2, I-1, M-4, migration 0067; 05: M-1, M-2; 06/07: I-2), com o comando e o resultado.

## Atualizações de spec a discutir
- **S-1 (REQ-009):** escrever que "assentou" é o **primeiro** assentamento da sessão (o mínimo entre o primeiro turno concluído e o encerramento), como o código faz agora.
- **S-2 (§14 / §20):** registrar a tabela `task_manual_test_trigger_cutoff` (migration 0067, linha única com `cutoff_at` gravado na aplicação) como o mecanismo do corte do rollout, com o rollback.
- **S-3 (§24):** `ReviewRetryField.test.tsx` continua falhando sem relação com a feature. Decidir se a Definição de pronto aceita essa falha conhecida ou se a correção vai separada antes do PR.
- **S-4 (REQ-009, caso de borda):** com o primeiro assentamento, uma sessão de tarefa que **continua** depois da geração (mais turnos na mesma sessão, refazendo trabalho) não pede uma nova geração. Só uma sessão nova pede. Confirmar se é o comportamento desejado. Pelo mesmo motivo, uma sessão de rota direta cujo primeiro turno (do planejamento) foi antes da 0067 não gera instruções no rollout.

## Divergências entre o relatório do implementador e a evidência
- As tarefas não registram a rodada de correções (m-4). As afirmações implícitas (testes novos, e2e com uma geração) foram conferidas acima e se confirmam.

## Prompt de correção

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | chore | low | m-1, m-2, m-3, m-4 | task_04, task_05, task_06 | — |

### Lote 1: higiene final · chore · low

> Corrija, nesta ordem, sem alterar comportamento. Antes, leia `docs/specs/instrucoes-de-teste-manual/reviews/review-002.md` (m-1 a m-4) e `.claude/rules/code-standards.md`.
> 1. **m-1** (task_05): em `packages/api/src/infra/manual-test/gnomeDesktopTestLauncher.ts`, remova o import `homedir`, que não é usado.
> 2. **m-2** (task_06): divida `apps/web/src/features/issues/assigned-work/components/ManualTestOpenAction.test.tsx` para ficar com até 100 linhas, levando os testes da barra para `ManualTestOpenBar.test.tsx` com os mesmos casos.
> 3. **m-3** (task_04): em `packages/api/test/manual-test-trigger-step.test.ts:21`, confira só `trigger` e `sourceSessionId`.
> 4. **m-4**: registre em `task_03.md` a `task_07.md` a rodada de correções da review-001 (data, achado, arquivos, comando e resultado), sem mudar status nem checkboxes.
>
> Restrições: sem comentários; sem mudar regra de negócio.
> Ao terminar, rode e mostre: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/manual-test-trigger-step.test.ts`, `pnpm --dir packages/api exec vitest run src/infra/manual-test/`, `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/`, `pnpm typecheck` e `pnpm lint`.
