# Revisão da execução — Issue #72: leitura em etapas

veredito: aprovada

Rodada 2. Base: mudanças não commitadas da branch `flow/issue-72` (sem commits próprios), comparadas só com `criterios.md`. Resultado: 22 critérios cumpridos, 0 pendentes, 0 bloqueados. Desde a rodada 1 só mudou o reaproveitamento da leitura na API; as evidências dos outros critérios continuam valendo.

| Critério | Situação | Evidência ou motivo |
|---|---|---|
| CA-01 | cumprido | Sequências nos perfis (`packages/api/src/application/comprehension/profiles/`) e ordem imposta em `composition/checkSteps.ts`; `profiles.test.ts` e `checkSteps.test.ts` |
| CA-02 | cumprido | `apps/web/src/features/comprehension/components/steps/StepReading.tsx`, `StepTrail.tsx` e `StepNav.tsx`; `StepReading.test.tsx:15`; e2e `work-documents.spec.ts:30` |
| CA-03 | cumprido | `apps/web/src/features/comprehension/hooks/useStepChoice.ts` leva o foco ao título; `StepReading.test.tsx:31` usa o teclado; mesmo e2e |
| CA-04 | cumprido | Etapa guardada em `DocumentReading.tsx`, por experiência e só durante a visita; `DocumentReading.test.tsx:145`; mesmo e2e |
| CA-05 | cumprido | Frase `empty` de cada etapa em `profiles/` e `readingSteps.ts`; `StepReading.test.tsx:43` |
| CA-06 | cumprido | `components/steps/GoalAnswers.tsx` e `composition/checkGoal.ts`; `StepReading.test.tsx:50` e `checkSteps.test.ts:59`; mesmo e2e |
| CA-07 | cumprido | `profiles/specProfile.ts` e `comprehensionPrompts.test.ts`. A posição da prévia e a comparação são pedidas ao agente; a conferência não recusa uma prévia posta em outra etapa |
| CA-08 | cumprido | `composition/stepSection.ts` e `components/steps/StepModules.tsx`; `checkSteps.test.ts:53` e `StepReading.test.tsx:61` |
| CA-09 | cumprido | `ExperienceSections.tsx` e `limits/ReadingLimits.tsx` (fechado na leitura em etapas); `StepReading.test.tsx:74` |
| CA-10 | cumprido | Pendência da rodada 1 corrigida: `reusableReading.ts`, usado em `comprehensionTextWorker.ts:51`, só reaproveita em documento com etapas uma leitura feita com os assuntos atuais. `work-document-reread.test.ts` e `reusableReading.test.ts` cobrem o caso relatado e os vizinhos; recusa e segunda tentativa em `checkSteps.test.ts:36` e `:43` e `comprehensionPipeline.test.ts`. Ver observação sobre afirmação sem assunto |
| CA-11 | cumprido | `comprehensionPipeline.ts` encerra após a segunda recusa e `comprehensionStageSettlement.ts` só grava a leitura parcial se não houver experiência; `comprehensionPipeline.test.ts`, `work-document-retry.test.ts:19` e `work-document-reread.test.ts` |
| CA-12 | cumprido | `oldFormat.ts` e `DocumentState.tsx:13`; `work-document-reformat.test.ts:27`, `DocumentReading.test.tsx:165` e `ExperienceSections.test.tsx:97` |
| CA-13 | cumprido | `work-document-reformat.test.ts:34`: quem lê gera, quem não lê é recusado e dois pedidos simultâneos viram um |
| CA-14 | cumprido | `work-document-reformat.test.ts:44` e `:56`; `DocumentReading.test.tsx:165`, `:184` e `:195`. A falha só na composição, com a antiga mantida e o motivo, foi confirmada por teste temporário nesta rodada |
| CA-15 | cumprido | `automaticRequests.ts:16` devolve o pedido já pronto; `work-document-reformat.test.ts:44` e `DocumentReading.test.tsx:205` |
| CA-16 | cumprido | Perfis do menu sem etapas (`profiles.test.ts`), conferência livre (`verifyComposition.test.ts`) e página única (`ExperienceSections.test.tsx:97`); veredito e contagens em `ExecutionReviewReport.test.tsx:21` e `RegressionReport.test.tsx:77`; e2e `skill-human.spec.ts` |
| CA-17 | cumprido | e2e `work-documents.spec.ts:30`: sem rolagem horizontal em 390×844 nas etapas Objetivo e Regras e pelo menos 1.100 px em 1440×900 |
| CA-18 | cumprido | `workDocumentReader.ts` e `executionReviewReport.ts`; `work-document-direct.test.ts:65` e `:74`, `work-document-direct-access.test.ts:13` e `work-document-source.test.ts`. Título e perfil do relatório da execução foram confirmados só por teste temporário nesta revisão |
| CA-19 | cumprido | `workDocumentCapture.ts:29`, `executionReviewRoundRecord.ts:28` e `regressionStepTurn.ts:43`; `work-document-direct.test.ts:57`, `:65` e `:74`; `work-document-direct-access.test.ts:13`; e2e `work-documents.spec.ts:57` |
| CA-20 | cumprido | `sessionDocumentsModel.ts:33` e `:40`, `ExecutionReviewReport.tsx:33` e `RegressionReport.tsx:26`, com os testes de cada um; e2e `work-documents.spec.ts:57`. O cartão da revisão da execução só mostra a última rodada, sem seletor, como antes |
| CA-21 | cumprido | `CriteriaCard.test.tsx:58`; `work-document-direct.test.ts:82` e `:96`; e2e `direct-execution-review.spec.ts` |
| CA-22 | cumprido | `work-document-direct-access.test.ts:24` e `issue-deletion-comprehension.test.ts:30`; a consulta em `executionReviewReport.ts` filtra pelo trabalho, e o relatório pedido por outro trabalho voltou vazio em teste temporário |

## Correções da rodada anterior

| Pendência | Situação | Conferência |
|---|---|---|
| CA-10: leitura antiga reaproveitada sem os assuntos novos | corrigida | O documento é lido de novo ao tentar outra vez e também quando o pedido já estava na fila; a etapa vazia por engano é recusada. Leitura com os assuntos atuais e o menu Skill Human continuam reaproveitando |

## Observações

- **CA-10:** o assunto de cada afirmação é dado pelo agente na leitura. Se ele deixar uma pendência sem assunto, ou usar um fora da lista, a etapa declarada vazia é aceita (confirmado por teste temporário). O critério fala de afirmação lida "do assunto dela", então isso não o descumpre. A afirmação continua em "Tudo o que a fonte diz".
- **CA-07:** a prévia em "Como fica" é pedida ao agente, sem recusa se vier em outra etapa.
- **CA-18:** título e perfil do relatório da execução não têm teste permanente; foram confirmados por teste temporário na rodada 1.

## Verificação

- Rodados nesta rodada: `reusableReading.test.ts` (7 testes) e, na integração, `work-document-reread`, `work-document-retry`, `comprehension-stage-recovery` e um arquivo temporário já removido (16 testes). Todos passaram.
- Reaproveitados da correção, porque o código não mudou depois: typecheck da API, 191 testes unitários, 132 de integração e os e2e `work-documents.spec.ts` e `skill-human.spec.ts` (3 testes, de primeira).
- Reaproveitados da implementação, sem mudança nesses arquivos: typecheck e lint do web, 1.366 testes do web e os demais e2e. `packages/api` não tem script de lint.
- E2E instáveis, com a classificação da rodada 1 mantida: 14 falharam em lote por carga e passaram sozinhos. O de `skill-human.spec.ts` era um deles e agora passou em lote.
- Sem prova automática, como previsto nos critérios: clareza com um agente real, qualidade dos resumos e consumo da assinatura.
