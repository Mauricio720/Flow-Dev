---
title: "Revisão de conformidade 004: Etapa de QA (feature inteira, após a correção da review-003)"
type: test
complexity: low
verdict: APROVADO COM RESSALVAS
lotes: 0
---

# Revisão de conformidade 004: Etapa de QA (feature inteira, após a correção da review-003)

> **Data:** 2026-11-29 · **Escopo:** feature inteira, com foco na correção I-1 da review-003 e no que ela tocou (`apps/web/e2e/qa-cycle.spec.ts`, `apps/web/e2e/fixtures/qaCycleSeed.ts`, `task_07.md`) · **Intervalo:** mudanças não commitadas sobre `main` (`3e57ca4`)
> **Spec:** `docs/specs/etapa-de-qa/spec.md`, `_tasks.md`, `task_01.md` a `task_07.md`, `reviews/review-001.md` a `review-003.md` · **Regras lidas:** `AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`; skills `e2e-environment` e `software-testing`

## Veredito: APROVADO COM RESSALVAS

A correção da review-003 tirou da jornada V-11b a preparação que não é QA: o clone agora é ligado por seed. Todas as asserções da spec continuam lá, e nada foi feito para ganhar tempo por outro caminho (timeout, workers ou intervalo de leitura do produto). O V-11b passou em 3 de 3 execuções nesta sessão e em 3 de 3 no registro do implementador. Ficam duas ressalvas, sem correção pedida: a folga até o limite de 30 s ainda é curta sob carga (M-1) e a questão de spec S-2 continua aberta.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 0 | 0 | 1 | 1 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm lint` | exit 0 | ✅ |
| `pnpm typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web e2e:prepare` | exit 0 | ✅ |
| `test:e2e e2e/qa-cycle.spec.ts e2e/terminal-execution.spec.ts`, execução 1 (load average ≈ 5,0) | exit 0 · 4 passed · V-11b em 23,7 s | ✅ |
| mesma, execução 2 (load average ≈ 7,9) | exit 0 · 4 passed · V-11b em 24,7 s | ✅ |
| mesma, execução 3 (load average ≈ 7,0) | exit 0 · 4 passed · V-11b em 27,2 s | ✅ |

**Não reexecutados:** `pnpm --dir packages/api test`, `test:integration`, `pnpm --dir apps/web test` e `pnpm build`. Desde a review-003 nenhum arquivo de produção nem de teste unitário ou de integração mudou; só mudaram os dois arquivos de e2e e os documentos (conferido pela data de modificação contra `review-003.md`). Na review-003, nesta mesma árvore, essas suítes deram 1101, 1208 (+5 pulados) e 896 testes, e o build passou.

## Conferência do achado da review-003

| Achado | Status | Evidência |
|---|---|---|
| I-1 (tempo do V-11b) | ✅ | `qa-cycle.spec.ts:37-62`: `linkClone` pela tela foi trocado por `seedVerifiedClone` (`fixtures/qaCycleSeed.ts`), um insert em `project_local_checkouts` com `verified_at`. O repositório Git real continua sendo criado por `createGitRepository`. A UI de configurações segue coberta pelo E2E-010 (`terminal-execution.spec.ts:8`, verde nas três execuções). Continuam todas as asserções: fluxograma desenhado (`svg` e "Abrir a tela"), Reprovada, primeiro bug, captura carregada (`naturalWidth > 0`), "Rodada 1 · Executando com…", mensagem pelo terminal, "Aprovado na rodada 2", relatório do reteste e Aprovada. Sem `test.slow()`, sem timeout novo, sem mudança de workers. `task_07.md` ("Correção I-1 da review-003") registra a medição com trace antes e depois, os horários do worker e a limitação |

**Regressão:** o seed escreve na mesma tabela que a tela de configurações usa, e é dado de teste no banco e2e descartável, não em produção (`e2e-testing.md`, item 3). Os testes seguem independentes: cada execução cria operadora, projeto, clone e trabalho próprios.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| V-11 / §24 (spec do V-11 verde) | ✅ | 6 de 6 execuções verdes depois da correção (3 nesta sessão e 3 no registro), de 23,7 a 29,4 s |
| §24, demais gates | ✅ | Suítes e build da review-003 na mesma árvore de produção; lint e typecheck reexecutados aqui |
| Todos os REQ, NFR, US, B-xx, DEC e "não muda" | ✅ | Como na review-003 (a conferência item a item está em `review-001.md`, com as correções verificadas em `review-002.md` e `review-003.md`); nenhum arquivo de produção mudou desde então |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Não aumentar timeout nem reduzir workers; investigar a causa (`AGENTS.md:42`) | ✅ | Nada aumentado; medição com trace registrada na task_07 |
| E2E: locators acessíveis, sem produção, sem credenciais no código, testes independentes (`e2e-testing.md`) | ✅ | `getByRole` e `getByText`; seed no banco e2e; dados próprios por teste |
| Arquivos `.ts` ≤ 100 linhas, sem comentários (`code-standards.md`) | ✅ | `qa-cycle.spec.ts` 62 linhas; `qaCycleSeed.ts` 25 |

## Achados

### M-1 (Menor) — A jornada V-11b ainda tem pouca folga até o limite de 30 s
- **Onde:** `apps/web/e2e/qa-cycle.spec.ts:37`. Durações depois da correção: 29,4 s, 24,5 s e 25,3 s no registro; 23,7 s, 24,7 s e 27,2 s aqui.
- **Contra:** `software-testing` (risco de oscilação).
- **Problema:** nenhuma das seis execuções falhou, mas uma passou a 0,6 s do limite. Com load average acima de 10 (por exemplo, logo depois de `pnpm build`), a falha da review-003 pode voltar. O que sobra do tempo é a própria jornada: os turnos do worker e as leituras a cada 3 s até cada estado aparecer (REQ-035). Cortar mais exigiria mexer no produto ou tirar asserções.
- **Correção:** nenhuma pedida. É um risco aceito. Se o V-11b voltar a falhar, rode-o sem build ou suíte de integração em paralelo antes de concluir que há uma regressão.

## Atualizações de spec a discutir
- **S-2 (aberta desde a review-001):** (a) o texto "O relatório indicado em {documento} não é novo." também é usado para relatório fora de `docs/qa/reports/`, sem `.md` ou não gravado na vez; (b) depois de "Pedir correção", uma Execução substituta recebe o prompt inicial do papel, e não o de ressalvas como na Revisão. As duas seguem §7.4 e §7.5 ao pé da letra; falta a operadora confirmar ou ajustar a spec.

## Divergências entre o relatório do implementador e a evidência
- Nenhuma. As durações e os resultados registrados na task_07 batem com o que foi observado aqui, e a limitação da folga foi declarada pelo próprio implementador.

## Prompt de correção

Nenhuma correção.
