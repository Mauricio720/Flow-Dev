---
title: "Revisão de conformidade 003: etapa de Regressão"
type: backend
complexity: low
verdict: APROVADO
lotes: 0
---

# Revisão de conformidade 003: etapa de Regressão

> **Data:** 2026-12-23 · **Escopo:** feature inteira, com foco nas correções da review-002 e no que elas tocaram · **Intervalo:** `06b3c4e` + mudanças não commitadas
> **Spec:** `docs/specs/etapa-de-regressao/spec.md`, `_tasks.md`, `task_01.md` a `task_08.md` · **Registro conferido:** `reviews/correcoes-002.md` · **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `e2e-environment` e `software-testing`

## Veredito: APROVADO

Os quatro achados da review-002 estão resolvidos, e os testes novos falham quando a correção correspondente é retirada. Não encontrei defeito novo no que as correções tocaram. Dois testes falharam uma vez por tempo esgotado e passaram em todas as repetições; estão descritos abaixo.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 0 | 0 | 2 |

## Situação dos achados da review-002

| Achado | Situação | Evidência desta revisão |
|---|---|---|
| B-1, impressão digital com pastas ignoradas | ✅ Resolvido | `docs/` e `.flow-spec/`, no `.gitignore` e em `.git/info/exclude`, inclusive com arquivo versionado: valor válido, muda com o código e não muda com os excluídos. Com o `git add` antigo, os testes novos falham |
| I-1, texto depois da tabela | ✅ Resolvido | "Nenhuma falha encontrada." depois de linha em branco é aceito; linha com `\|` depois da tabela é recusada. Sem essa recusa, o teste novo falha |
| I-2, teste da reabertura | ✅ Resolvido | O teste confere que não havia sessão de correção e que uma nova foi aberta. Sem o desvio em `openMissing`, ele falha |
| M-1, sobras | ✅ Resolvido | Os dois `grep` do achado não encontram nada |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm typecheck` | exit 0 | ✅ |
| `pnpm lint` | exit 0 · 1 aviso fora desta mudança | ✅ |
| API, unidade: review, terminal, publication, notifications, execution-review | exit 0 · 77 arquivos, 494 testes | ✅ |
| API, integração: Regressão, QA, impressão digital, publicação e código do trabalho | exit 0 · 51 arquivos, 230 testes | ✅ |
| API, integração: revisão, notificações, revisão da execução e teste manual | exit 1 · 349 passaram, 1 falhou (`notification-worker`, tempo esgotado) | ⚠️ |
| `test/notification-worker`, 4 repetições, e o grupo `test/notification-` com `review-cycle-shell-writes` | exit 0 · 3 testes por repetição; 127 no grupo | ✅ |
| `e2e:prepare` e e2e `regression-cycle` | exit 1 · passou dos 30 s | ⚠️ |
| e2e `regression-cycle`, 5 repetições | exit 0 nas 5 · 15,8 a 18,7 s | ✅ |
| e2e `publication` | exit 0 · 1 teste | ✅ |
| Mutações das três correções com comportamento | os testes novos falham em todas | ✅ |
| Impressão digital neste repositório | 46 a 52 ms | ✅ |
| Arquivos `.ts` acima de 100 linhas | só `drizzleReviewCycleWorkerDao.ts` (118), que já passava antes | ✅ |
| `tasks_status.py` | 8/8 tarefas, validação OK | ✅ |

**Falhas por tempo, não contadas como achado:**
- **e2e `regression-cycle`:** a sessão levou 10,8 s para abrir, contra cerca de 0,2 s nas repetições, e o teste passou dos 30 s. Rodou logo depois das suítes de integração. A causa exata da demora não foi provada.
- **`notification-worker`, "starts the production worker…":** passou de 15 s com três grupos de verificação em paralelo. O arquivo é igual ao de `06b3c4e`.
- **`review-cycle-shell-writes`,** que falhou uma vez na review-002, passou nas duas execuções desta revisão.

**Não executado:** suíte completa e e2e completo, que o `AGENTS.md` reserva para a Regressão; `pnpm build`, porque nenhuma rota nem configuração de build mudou; testes de tela e e2e de QA, que passaram na review-002 e cujos arquivos não mudaram desde então.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 a REQ-008, BR-05 (testes da feature, QA e início) | ✅ | Sem mudança desde a review-002 |
| REQ-010 a REQ-014, BR-02, DEC-04, §15 (rodada, relatório e veredito) | ✅ | `regressionReport.ts`, `regressionStageValidation.ts` e seus testes |
| REQ-015 a REQ-018 (corrigir, rodar de novo, aceitar) | ✅ | V-06d a V-06k; reabertura em `regression-cycle-step.test.ts` |
| REQ-019 a REQ-021, BR-03 (código aprovado e trava) | ✅ | `gitCodeFingerprint.ts`; V-07, V-09 e `git-code-fingerprint-ignored.test.ts` |
| BR-04, NFR-01, NFR-02 (git intacto e tempo) | ✅ | `git-code-fingerprint.test.ts`; 46 a 52 ms |
| REQ-022 (EV-25 a EV-27) | ✅ | `notification-points-regression.test.ts` |
| NFR-03 (tela) | ✅ | V-11j, na review-002; e2e V-12a |
| B-01 a B-09 | ✅ | Testes V-05, V-06, V-09 e V-11 |
| §9 (Revisão, QA e teste manual sem mudança) | ✅ | V-08; regra do reteste em `qaPrompts.ts:59` |
| §14 (migration 0073 e rollback) | ✅ | `regression-cycles-migration.test.ts` |
| §19 (log) | ✅ | `regressionStepTurn.ts` |
| DEC-01, DEC-02, DEC-03 | ✅ | Sem mudança desde a review-001 |
| §24 (definição de pronto) | ✅ | Suíte completa registrada pelo implementador na task_08, sem repetição aqui |
| Fora de escopo | ✅ | Nada além do pedido |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Tamanho de arquivo, de função e parâmetros (`code-standards.md`) | ✅ | Arquivos corrigidos com até 100 linhas |
| Sem comentários (`code-standards.md`) | ✅ | Nenhum novo nas correções |
| Sem timeouts maiores nem testes desligados (`AGENTS.md`) | ✅ | |
| Camadas (`layered-backend`) | ✅ | O git continua em `infra` |
| Skills espelhadas | ✅ | `diff -rq`: só `direct-executor`, como antes |

## Achados

Nenhum.

## O que depende de você
- **Verificação manual** (continua da review-001): rodar uma Regressão com um agente real em um projeto com suíte e conferir se ele não roda a suíte completa antes da etapa, se classifica bem as falhas e se restringe o QA ao que mudou.
- **Decisão:** `apps/web/.env.local` deste worktree tem, na linha 27, um `DATABASE_URL` de banco descartável (`flow_run_…`) que já existia antes desta revisão. Por ser a última definição, tende a valer sobre a da linha 1. Opções: apagar a linha ou mantê-la. Recomendação: apagar, porque esse banco não existe mais.

## Falhas preexistentes
- `packages/api/test/notification-worker.test.ts` escreve no `.env.local` real e só o restaura se terminar; quando o tempo se esgota, deixa um `DATABASE_URL` de teste no arquivo. O teste é igual em `06b3c4e`. A sobra da execução desta revisão foi removida, e o arquivo voltou ao estado anterior.

## Divergências entre o relatório do implementador e a evidência
- Nenhuma. As conferências de `correcoes-002.md` se confirmaram.

## Prompt de correção

Nenhuma correção.
