---
title: "Revisão de conformidade 003: Automação do fluxo até a publicação da PR"
type: backend
complexity: low
verdict: APROVADO
lotes: 0
---

# Revisão de conformidade 003: Automação do fluxo até a publicação da PR

> **Data:** 2026-12-26 · **Escopo:** feature inteira depois das correções da review-002 (mudanças não commitadas) · **Intervalo:** `e7a9295...árvore de trabalho`
> **Spec:** `docs/specs/automacao-do-fluxo-ate-a-pr/spec.md` · **Registro conferido:** `reviews/correcoes-002.md` · **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `code-standards.md`, `e2e-testing.md`, skills `layered-backend` e `software-testing`

## Veredito: APROVADO

Os seis achados da review-002 estão corrigidos, e as correções não trouxeram defeito novo. Encerrar a sessão de uma etapa agora pausa a automação, a etapa seguinte espera as instruções de teste manual, e os dois testes de integração que falhavam passam.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 0 | 0 | 7 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| Integração da API: arquivos novos ou alterados e os que cobrem os arquivos alterados, incluindo sessão e guia de teste manual | exit 0 · 95 arquivos, 437 testes, nenhuma falha esperada | ✅ |
| Unitários da API: `automation`, `review`, `execution-review`, `plan-run`, `publication`, `notifications`, `terminal`, `manual-test`, esquema e exclusão | exit 0 · 100 arquivos, 635 testes | ✅ |
| Componentes da web: arquivos alterados e as barras e cartões afetados | exit 0 · 22 arquivos, 191 testes | ✅ |
| `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` | exit 0 nos dois | ✅ |
| `pnpm --dir apps/web lint` | exit 0 · 1 aviso em arquivo não alterado (`useConversationScroll.ts:10`) | ✅ |
| `git diff --check` | exit 0 | ✅ |
| `scan_diff.py --worktree --max-lines 100` | nenhum arquivo `.ts` novo acima do limite | ✅ |
| `e2e:prepare` e 5 arquivos e2e, num só comando | exit 1 · 7 testes passaram; V-14 estourou os 30 s | ⚠️ |
| `e2e/automation.spec.ts`, repetido sozinho | exit 0 · 1 passou em 26,1 s | ✅ instável em lote |

**E2e**
- Rodaram: `automation`, `automation-direct`, `session-conversation`, `direct-execution-review` e `switched-direct-execution-review`, os fluxos que as correções mudaram.
- V-14 continua instável em lote, como nas duas revisões anteriores.
- Não repetidos: `review-fix-batches`, `qa-cycle`, `regression-cycle`, `publication`, `work-transfer`, `plan-run` e `work-stage-layout`. Passaram nas rodadas da review-001 ou da review-002, alguns só sozinhos, e as correções não mudaram o comportamento desses fluxos sem automação.
- Nenhum spec foi pulado.

`packages/api` não tem script de lint. A suíte completa não rodou: ela é da etapa de Regressão.

## Conferência dos achados da review-002

| Achado | Situação | Evidência desta rodada |
|---|---|---|
| B-1 (sessão encerrada) | corrigido | `automationSessionHalt.ts` reconhece quem encerrou; `automationCycleDecision.ts` e `automationPublicationDecision.ts` pausam com `stage_stopped`. `automation-session-stop-journey.test.ts` cobre Revisão, QA, Regressão, as duas correções e a Publicação, com "Retomar" |
| B-2 (instruções de teste manual) | corrigido | `automationGuideGate.ts` segura o início por uma volta do gatilho. `automation-guide-journey.test.ts` cobre fim da Execução e correções da Revisão e do QA; `automation-guide-gate-journey.test.ts` cobre rota direta, trabalho sem guia e reinício |
| B-3 (rollback da 0059) | corrigido | `task-publications-migration.test.ts` desfaz a 0078 antes da 0059 e reaplica as duas |
| B-4 (`roundLimit`) | corrigido | `execution-review-router.test.ts:56`, com comparação exata |
| I-1 (botão com critérios pendentes) | corrigido | `requiresCriteriaApproval` em `tasks.automation.get`, registrado no §15; `OperatorStagesAutomation.test.tsx` e `CriteriaCardAutomation.test.tsx` |
| M-1 (arquivo longo) | corrigido | `awk 'FNR==101{print FILENAME}' packages/api/test/automation-*.ts` sem saída; os 21 casos continuam, em dois arquivos |

`grep -rn "it.fails" packages/api/test/automation-*` não devolve nada.

**O que mais foi conferido nas correções**
- A sessão de correção termina de encerrar dentro da mesma volta (`sessionControls.ts`), então uma volta de espera basta para o guia entrar na fila.
- Limite de uso e limite de rodadas são avaliados antes do encerramento pela operadora e mantêm os motivos próprios.
- Uma sessão encerrada pelo sistema não conta como parada pela operadora: só a sessão do passo que falhou é olhada.
- A espera das instruções fica em memória. Depois de um reinício, ela espera mais uma volta e segue, sem travar.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001, REQ-007 | ✅ | I-1 corrigido |
| REQ-002 a REQ-006, REQ-008, BR-01, BR-02 | ✅ | `automation-start`, `automation-start-refusals`, `automation-eligibility`, `automation-criteria-start` |
| REQ-009, B-02 | ✅ | B-2 corrigido |
| REQ-010 a REQ-016, B-07, B-08 | ✅ | `automation-plan-journey`, `automation-direct-journey`, `automation-pauses-journey` |
| REQ-017, REQ-018, BR-04 | ✅ | `automation-retry-journey`, `automation-session-stop-journey`. Ver a exceção de P-7 na Execução direta em "O que depende de você" |
| REQ-019 a REQ-032 | ✅ | `automation-controls-journey`, `automation-manual-start`, `automation-router`, `automation-worktree`, `automation-notification-hold`, componentes da faixa |
| BR-03, BR-05, DEC-01 a DEC-05 | ✅ | `automationProgress.ts`, `automation-crash`, `automations-migration` |
| B-01, B-03 a B-06, B-09, B-10, NFR-01 a NFR-04, §19 | ✅ | `automation-crash`, `automation-retry-publication`, `automation-transfer`, `automation-journey-records` |
| §9, não muda | ✅ | testes das etapas sem automação e e2e dos fluxos manuais |
| Fora de escopo | ✅ | nada excluído foi encontrado |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máximo de 100 linhas por `.ts` (`code-standards.md`, File Size) | ✅ | `drizzleReviewCycleWorkerDao.ts` e `schema.ts` já passavam do limite antes da feature |
| Sem comentários; sem segredos | ✅ | scanner e leitura |
| Camadas (`layered-backend`) | ✅ | composição em `infra`, regras em `services/automation` |
| Testes que distinguem implementação defeituosa (`software-testing`) | ✅ | percursos com worker, serviços e Postgres reais |

## Achados

Nenhum.

## O que depende de você
- **Decisão:** as cinco escolhas do §11 (PR-01 a PR-05) ainda esperam confirmação. Opções: confirmar todas ou mudar alguma. Recomendação: confirmar, porque o código e as tarefas já as seguem.
- **Decisão:** na troca forçada de máquina com a automação em andamento, a automação pausa por P-9. Opções: manter ou cancelar a automação. Recomendação: manter.
- **Decisão:** na Execução direta, depois de você encerrar a sessão, "Retomar" pausa de novo até existir uma sessão nova; P-7 diz que "Retomar inicia a etapa de novo". Opções: manter e registrar a exceção na spec; ou fazer a automação abrir a sessão. Recomendação: manter, porque uma sessão nova exige outra aprovação de critérios.
- **Decisão:** se o modelo de uma etapa sai do catálogo quando ela chega, a saída é cancelar e ligar de novo. Opções: manter ou permitir trocar o modelo de uma etapa que não chegou a abrir. Recomendação: manter agora, por ser raro.
- **Decisão:** a correção de B-1 acrescentou "Você encerrou a sessão." à conversa de toda sessão encerrada por você, também nos trabalhos sem automação. A spec não prevê esse texto. Opções: manter e registrar na spec, ou trocar o texto. Recomendação: manter, porque segue o padrão de "Interrompido por você".
- **Decisão:** o e2e V-14 leva 26 s sozinho, de um limite de 30 s, e falha em lote. Opções: usar `test.slow()`, como `review-fix-batches.spec.ts:48`; dividir a jornada; ou aceitar a instabilidade. Recomendação: `test.slow()`, porque o tempo vem de três etapas em sequência. O projeto pede cuidado ao aumentar tempo limite, por isso a escolha é sua.
- **Verificação manual:** push e PR num repositório real, limite de uso real e troca entre duas máquinas reais (§22, "Sem prova automática").

## Falhas preexistentes
Nenhuma.

## Divergências entre o relatório do implementador e a evidência
Nenhuma. As Conferências do registro foram repetidas e passaram.

## Prompt de correção

Nenhuma correção.
