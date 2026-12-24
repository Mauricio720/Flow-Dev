# Revisão da execução — Issue #57

veredito: aprovada

Base: critérios versão 1. Mudanças revisadas: só as não commitadas, porque a branch não tem commits próprios. Data: 2026-12-23. Rodada 2: confere as correções de CA-11 e CA-12 pedidas na rodada 1.

| Critério | Situação | Evidência ou motivo |
| --- | --- | --- |
| CA-01 | cumprido | `AccountLimitsStrip.tsx` dentro da área fixa de `StageTabs.tsx`; `AccountLimitsStrip.test.tsx`, `WorkDetailLimits.test.tsx` e e2e `work-accounts.spec.ts` |
| CA-02 | cumprido | `LimitDetails.tsx` e `useAccountLimitsBanner.tsx`; abertura por teclado e foco na escolha da conta em `WorkDetailLimits.test.tsx` e no e2e `work-accounts.spec.ts` |
| CA-03 | cumprido | `usageLimitsParts.ts` usa os textos existentes; um caso por estado e um de falha com números anteriores em `AccountLimitsStrip.test.tsx` |
| CA-04 | cumprido | `useWorkAccountLimits.ts` busca de novo quando a escolha muda e a cada 30 s; `WorkDetailLimits.test.tsx` e `AccountLimitsStrip.test.tsx` |
| CA-05 | cumprido | `usageLimitsService.ts:35` (`forSession`) usa a conta gravada na sessão; `usage-limits-session-router.test.ts`, `SessionConsumption.test.tsx` e e2e `session-conversation.spec.ts` |
| CA-06 | cumprido | `usageLimitsService.ts:36` e `:40`: recusa leitor e administrador e omite conta de outra pessoa; `usage-limits-session-router.test.ts`, `usage-limits-work-router.test.ts` e `SessionConsumption.test.tsx` |
| CA-07 | cumprido | `SessionTokenUsage.tsx` e `SessionDialogPanel.tsx`, com o bloco fora da rolagem; `SessionTokenUsage.test.tsx` e e2e da conversa longa |
| CA-08 | cumprido | Textos mantidos em `tokenUsageCopy.ts`; `SessionTokenUsage.test.tsx` e `SessionConsumption.test.tsx` em modo leitura |
| CA-09 | cumprido | `workTimeStages.ts:4` (ordem) e `:31` (só o que rodou); `ExecutionTime.test.tsx`, `work-time-router.test.ts` e e2e `publication.spec.ts` |
| CA-10 | cumprido | `workTimeStages.ts:12` e `:26`; `workTimeStages.test.ts` cobre todas as finalidades e a troca de rota |
| CA-11 | cumprido | Sessões: `sessionWorkTime.ts` e `sessionWorkTime.test.ts`. Planejamento, corrigido: `workTimeService.ts:27` conta até agora só com a análise ativa; senão, usa a última atividade (`drizzleWorkTimeDao.ts:47`). O caso de 30 s de atividade e 8 h de serviço parado devolve 30 s em `work-time-planning.test.ts` |
| CA-12 | cumprido | Corrigido: `planningWorkedTime.ts:11` leva o tempo das tentativas anteriores para a próxima, e a espera entre elas não zera nem aumenta o total. Tentativas de 120 s e 60 s devolvem 180 s em `work-time-planning.test.ts`. Simultâneas e novas análises em `work-time-router.test.ts` |
| CA-13 | cumprido | `workTimeService.ts:21` e nova busca a cada 30 s em `useExecutionTime.ts`; `ExecutionTime.test.tsx` e `work-time-router.test.ts` |
| CA-14 | cumprido | `durationText` em `executionTimeCopy.ts`; `executionTimeCopy.test.ts` |
| CA-15 | cumprido | Nenhuma migration; `drizzleWorkTimeDao.ts` lê horários já gravados, inclusive de análises sem início registrado (`work-time-planning.test.ts`); "Tempo não registrado" em `ExecutionTime.test.tsx` |
| CA-16 | cumprido | `workTimeController.ts:9` exige só leitura; `work-time-router.test.ts` (leitor recebe, sem acesso é recusado) e `ExecutionTime.test.tsx` |
| CA-17 | cumprido | Testes dos arquivos alterados passam; falhas de consulta não derrubam a tela em `ExecutionTime.test.tsx`, `SessionConsumption.test.tsx` e `AccountLimitsStrip.test.tsx`. O V-30a estoura 30 s em paralelo também sem a mudança |
| CA-18 | cumprido | `LimitWindowsText.tsx` e `LimitDetails.tsx` têm texto completo para leitor de tela; `aria-expanded` no botão da faixa; estados sempre em texto |

## Correções da rodada 1

1. **CA-11, corrigido:** o tempo do Planejamento para na última atividade com o serviço parado, quando outra tentativa assume e quando a análise é encerrada por prazo.
2. **CA-12, corrigido:** todas as tentativas da mesma análise somam.
3. **Testes, criados:** `work-time-planning.test.ts` tem cinco casos com banco real.

Além desses, um teste temporário desta revisão, já removido, confirmou: três tentativas com queda, espera e sucesso (90 s esperados e devolvidos); análise caída sem "até agora" depois do PR; e sessão interrompida, com a nota gravada 8 h depois, parando na última atividade.

## Observações que não mudam o veredito

- Análises de rota repetidas antes desta entrega mostram só a última tentativa, porque o início das anteriores não foi gravado.
- Logo após uma queda, o tempo do Planejamento pode crescer por até 1 minuto, até a análise deixar de ser considerada ativa. Depois volta para a última atividade.
- Uma sessão marcada como em execução continua contando enquanto a interrupção não for gravada, por exemplo com o serviço desligado. Quando a interrupção é gravada, o tempo volta para a última atividade. Pausa sem registro está em "Fora do escopo".

## Verificação executada

- Typecheck de `apps/web` e `packages/api`: passou. Lint de `apps/web`: 0 erros e 1 aviso em arquivo não alterado. `packages/api` não tem lint.
- Testes web de `assigned-work`, `agent-accounts` e `lib/agentAccounts`: 1.104 passaram.
- Testes da API: 46 de integração e 43 de unidade passaram.
- E2e: `publication`, `work-accounts` e `work-stage-layout` passaram.
- E2e `session-conversation.spec.ts`: com quatro testes em paralelo, dois passaram e o V-30a e o V-30b falharam; sozinhos, os dois passaram. Na rodada 1, a versão sem a mudança falhou nos mesmos dois testes em paralelo. É um ponto de atenção para a Regressão.
- Não rodados: suíte completa e e2e completo, reservados para a Regressão.
