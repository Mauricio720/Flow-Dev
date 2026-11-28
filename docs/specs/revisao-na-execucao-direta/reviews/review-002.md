---
title: "Revisão de conformidade 002: Critérios aprovados, revisão e escolha de modelo na execução direta (parcial)"
type: backend
complexity: medium
verdict: REPROVADO
lotes: 1
---

# Revisão de conformidade 002: Critérios aprovados, revisão e escolha de modelo na execução direta (parcial)

> **Data:** 2026-11-27 · **Escopo:** feature inteira depois das correções da review-001, **revisão parcial**: a task_06 continua `in_progress` e a 06.2 (gate V-13) segue bloqueada pela Issue #20. · **Intervalo:** mudanças não commitadas sobre `f7aa529` (branch `flow/issue-22`)
> **Spec:** `docs/specs/revisao-na-execucao-direta/spec.md`, `_tasks.md`, `task_01.md`–`task_07.md` · **Regras lidas:** `CLAUDE.md`, `AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `software-testing`, `e2e-environment`

## Veredito: REPROVADO

As correções da review-001 estão certas em I-1, M-2, M-3 e M-4, e todas as verificações passaram, inclusive o e2e num shell sem credenciais. O veredito vem da correção da M-1. Quando o runtime recusa a troca de modelo, a sessão agora é encerrada, mas o handle sai do registro sem ser fechado e os pedidos pendentes não são cancelados. O processo do agente continua vivo, solto de uma sessão marcada como encerrada (I-1). REQ-021/V-13 continuam fora do julgamento (bloqueio pela #20).

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 0 | 1 | 1 | 4 |

## Verificação executada

Todos os comandos rodaram num shell sem `TEST_DATABASE_URL` e sem `GITHUB_REPOSITORY_CLIENT_ID/SECRET`, um de cada vez.

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api test` | exit 0 · 150 arquivos, 978 passaram | ✅ |
| `pnpm --dir packages/api test:integration` | exit 0 · 238 arquivos passaram, 2 pulados · 1037 testes passaram, 5 pulados (os de sempre) | ✅ |
| `pnpm --dir apps/web test` | exit 0 · 137 arquivos, 750 passaram | ✅ |
| `pnpm typecheck` | exit 0 | ✅ |
| `pnpm lint` | exit 0 | ✅ |
| `pnpm --dir apps/web e2e:prepare` | exit 0 | ✅ |
| `pnpm --dir apps/web test:e2e e2e/direct-execution-review.spec.ts` | exit 0 · 1 passou (49,0 s), 0 falhas, 0 pulados | ✅ |
| `tasks_status.py docs/specs/revisao-na-execucao-direta` | Validação: OK · 23/24 (falta só a 06.2) | ✅ |
| `scan_diff.py --worktree --max-lines 100` | novo arquivo longo: `test/session-delivery.test.ts` (102); "secret-like" em `serverEnvironment.ts:8` é valor falso de teste; `schema.ts` (130) já passava do limite antes | — |

## Conferência das correções da review-001

| Achado | Status | Evidência |
|---|---|---|
| I-1 "Revisa contra" em Issue externa | ✅ corrigido | `ReviewStage.tsx`: `detail.planning.source?.issueNumber ?? detail.publication?.issueNumber ?? null`, a mesma ordem da API (`taskWorkspaceDtoMapper.ts:27`); teste `ReviewStageDirect.test.tsx:46` com `publication: null` e `source.issueNumber = 42` |
| M-1 recusa da troca invisível | 🟡 corrigido com regressão | nota de sistema e encerramento existem (`messageDelivery.ts:47-52`); o handle não é fechado e os pedidos não são cancelados (ver I-1 abaixo). A ligação de `sessions`/`status` no worker de produção (`sessionWorkerComposition.ts:31`) agora existe, então a aplicação da escolha também vale fora dos testes |
| M-2 caixa da 02.6 | ✅ corrigido | `task_02.md:76` `[x]`; checker OK |
| M-3 e2e dependente do shell | ✅ corrigido | `serverEnvironment.ts` fornece client id/secret falsos; e2e passou sem as variáveis; skill `e2e-environment` atualizada, `.agents` e `.claude` iguais |
| M-4 base pelos critérios do ciclo | ✅ corrigido | `ReviewCycleView.criteriaPath` lido por `criteria_id` (`drizzleReviewCycleView.ts`); `reviewModel.ts:60` usa o caminho do ciclo quando há ciclo; testes `review-direct-rounds.test.ts:38` e `ReviewStageDirect.test.tsx:46` |

## Conformidade com a spec

Fica tudo como na review-001, menos as linhas abaixo, que as correções tocaram. Rechequei o que as correções afetam: a aba Revisão (US-03/US-04, RN-06), a entrega de mensagens e a escolha da troca (REQ-013, DEC-04, V-07c/V-08), `ReviewCycleView` (V-09e/f, V-11a) e o harness e2e (V-14).

| Item | Status | Evidência |
|---|---|---|
| US-03 cen. 1 / US-04 / §7.4 aba Revisão | ✅ | ver I-1 da review-001 corrigido |
| RN-06 (base fixa no ciclo) | ✅ | a frase usa `cycle.criteriaPath` |
| REQ-013 (aplicar a escolha a partir do turno da confirmação) | ✅ | `sessionWorkerComposition.ts:31` passa `sessions`; V-08 "applies the stored choice before pushing" verde |
| DEC-04 (falha de entrega pelo caminho que já existe) | 🟡 | encerra e anota, mas não fecha o runtime nem cancela pedidos como `SessionControls.end`/`SessionResume.fail` (I-1) |
| V-11a (rotas com tarefas) | ✅ | `basis`/`criteriaPath` só acrescentados à view; suítes `review-cycle-*` verdes |
| V-14 | ✅ | passa num shell limpo depois do `e2e:prepare` |
| REQ-021 / RN-08 / V-13 | ⏸ fora do escopo | task_06.2 bloqueada pela #20 |
| Demais itens (REQ-001…REQ-020, RN, B-01…B-09, NFR, DEC-01…03, "não muda") | ✅ | sem mudança desde a review-001; suítes verdes nesta sessão |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máx. 100 linhas por `.ts` (`code-standards.md`, "File Size") | ❌ menor | `packages/api/test/session-delivery.test.ts` passou para 102 linhas com a V-08d ampliada (M-1) |
| Funções ≤ 30 linhas, ≤ 3 parâmetros, sem comentários, sem números/strings mágicos | ✅ | `messageDelivery.ts` (53 linhas) com `CHOICE_REJECTED_REASON`; e2e com constantes nomeadas |
| Sem dados sensíveis no código (`code-standards.md`, "Sensitive Data") | ✅ | `e2e-github-client-secret` é valor falso, só do harness e2e, e nunca é usado para trocar token |
| Espelhos de skills iguais (`AGENTS.md`, "Skills") | ✅ | `diff` de `e2e-environment/SKILL.md` sem diferença |
| Camadas e tRPC | ✅ | `criteriaPath` vem do DAO de infra pela view de aplicação; tipos inferidos na web |

## Achados

### I-1 (Importante) — Encerrar após a recusa deixa o runtime vivo e os pedidos abertos · task_03 · 03.4
- **Onde:** `packages/api/src/application/services/terminal/messageDelivery.ts:41-52`: `this.deps.registry.delete(sessionId); await this.endAfterChoiceRejection(sessionId, error);`, sem `handle.close()` e sem `cancellation.cancelAll(sessionId)`.
- **Contra:** DEC-04 ("a sessão segue o caminho de falha de entrega que já existe"). O caminho que já existe para encerrar uma sessão viva é `SessionControls.end` (`sessionControls.ts:51-58`: `cancelAll` → `handle.close()` → `flush` → `markEnded`), e `SessionResume.fail` também chama `cancelAll`.
- **Problema:** o handle sai do registro sem ser fechado, então o processo do Claude Code (só o adaptador Claude lança em `applyChoice`) continua rodando, sem dono e fora do `abandonAll` do desligamento. A sessão fica `ended` no banco enquanto o runtime ainda pode emitir eventos. Perguntas e permissões pendentes ficam abertas numa sessão encerrada. A V-08d não pega isso: o dublê tem `close`, mas o teste nunca confere que foi chamado. Esse achado vem da leitura do código; o teste não tem asserção que o exponha.
- **Correção esperada:** na recusa, cancelar os pedidos pendentes, fechar o handle (com o mesmo cuidado de `flush`/captura do encerramento normal) e só então marcar a sessão como encerrada e gravar a nota. A V-08d confere `close` chamado uma vez e pedidos cancelados.

### M-1 (Menor) — `session-delivery.test.ts` passou de 100 linhas · task_03 · 03.4
- **Onde:** `packages/api/test/session-delivery.test.ts` (102 linhas).
- **Contra:** `.agents/rules/code-standards.md`, "File Size". O próprio projeto dividiu outros testes por essa regra (`criteria-decide-support.ts`, `ReviewStageDirect.test.tsx`).
- **Correção esperada:** mover os casos de escolha (V-08d e "applies the stored choice…") para um arquivo irmão, como `test/session-delivery-choice.test.ts`, sem mudar os oráculos.

## Atualizações de spec a discutir
Continuam abertas as da review-001, que a correção não tocou:
- discriminante `type` na timeline em vez de `kind` (§15);
- `CriteriaView.proposedAt`, `criteria_not_found` e `switchChoice` no DTO da sessão fora da §15;
- CHECK do caminho e FK `artifact_id` na 0060 além da §14;
- §16 item 1 ("grava sem o bloco"), quando a implementação esconde o bloco na leitura.

Novo: registrar em DEC-04 o desfecho escolhido (sessão encerrada com o motivo `route_switch_choice_rejected` e nota "A troca de modelo foi recusada pelo runtime: … A sessão foi encerrada.").

## Divergências entre o relatório do implementador e a evidência
- Nenhuma nas contagens: as suítes e o e2e passaram como registrado. A correção da M-1 é apresentada como "segue o caminho de falha" sem fechar o runtime (I-1).

## Prompt de correção

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | medium | I-1, M-1 | task_03 | — |

### Lote 1 — Encerrar de verdade a sessão após a recusa da troca · backend · medium

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/revisao-na-execucao-direta/reviews/review-002.md` (I-1, M-1), DEC-04 da spec, `.agents/rules/code-standards.md` e as skills `layered-backend` e `software-testing`.
>
> 1. **I-1:** em `packages/api/src/application/services/terminal/messageDelivery.ts`, quando `handle.applyChoice` lançar: cancele os pedidos pendentes (`RequestCancellation.cancelAll`), feche o handle (`await handle.close()`, tratando a falha do `close` sem impedir o encerramento) e só então marque a sessão como encerrada (`route_switch_choice_rejected`), grave a nota de sistema e marque as mensagens como não entregues. Espelhe `SessionControls.end` (`sessionControls.ts:51-58`). Injete `cancellation` em `DeliveryDeps` e ligue-o em `infra/sessionWorkerComposition.ts`.
> 2. **M-1:** mova os testes de escolha de `packages/api/test/session-delivery.test.ts` para `packages/api/test/session-delivery-choice.test.ts` (ou nome equivalente), deixando os dois arquivos com no máximo 100 linhas.
> 3. **Teste:** na V-08d, o dublê registra as chamadas de `close`; confira `close` chamado uma vez, um pedido pendente semeado que termina cancelado, a sessão `ended` com `route_switch_choice_rejected`, a nota de sistema e nenhum `push`.
>
> Restrições: não mudar a aplicação bem-sucedida (V-08a, V-08c, V-07c) nem os adaptadores Claude/Codex; não aumentar timeouts.
> Verificação: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-delivery.test.ts test/session-delivery-choice.test.ts test/route-switch-choice-resume.test.ts`, `pnpm --dir packages/api typecheck`, e no fim `pnpm --dir packages/api test:integration` uma vez.
