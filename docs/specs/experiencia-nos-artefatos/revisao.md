# Revisão da execução — Issue #66 (rodada 2)

veredito: aprovada

Base: critérios versão 1. A branch não tem commits próprios; foram revisadas as mudanças não commitadas.

Caminhos abreviados: `api/` = `packages/api/src/`, `testes-api/` = `packages/api/test/`, `etapas/` = `apps/web/src/features/issues/assigned-work/`, `motor-web/` = `apps/web/src/features/comprehension/`.

| Critério | Situação | Evidência ou motivo |
| --- | --- | --- |
| CA-01 | cumprido | Os cinco documentos entram como fonte do mesmo motor, cada um com seu perfil: `api/application/services/work-documents/workDocumentReader.ts`; `testes-api/work-document-source.test.ts:15,22,32` e `work-document-retry.test.ts:33`. Menu Skill Human: `ComprehensionPanel.test.tsx`, `comprehension-requests.test.ts` e `comprehension-view.test.ts` passam |
| CA-02 | cumprido | O texto vem da versão guardada no banco, com limite de 200 KB: `api/application/services/work-documents/workDocumentReader.ts:8,42,50`; `testes-api/work-document-source.test.ts:38,48`; motivo e texto na tela em `etapas/components/DocumentReading.test.tsx` (CA-02); evidência abre o trecho em `apps/web/e2e/work-documents.spec.ts:34` |
| CA-03 | cumprido | Nada mudou na escrita dos documentos nem na leitura de tarefas, vereditos, achados e bugs; o texto continua nos mesmos componentes: `etapas/components/ReviewRounds.tsx:21`, `QaReport.tsx:16`; `ReviewRounds.test.tsx`, `ReviewFullReport.test.tsx`, `QaDocuments.test.tsx` |
| CA-04 | cumprido | Pedido depois de cada captura e descarte do que está na fila: `api/application/services/terminal/artifactCaptureService.ts:28`, `api/infra/database/dao/comprehension/comprehensionMissingText.ts` (`cancelSuperseded`); `testes-api/work-document-capture.test.ts:39,49` |
| CA-05 | cumprido | Só versões da skill `spec-to-tasks` pedem ou mudam a fonte: `api/application/services/work-documents/workDocumentCapture.ts` (`isPlannedVersion`); `testes-api/work-document-capture.test.ts:57,70` e `work-document-source.test.ts:54`; aviso em `etapas/documentReadingCopy.ts` (`PLAN_NOTICE`) e `TasksStage.test.tsx:100`. Com o conjunto ilegível não há lista de tarefas, e o aviso aponta para o Texto (`UNREADABLE_PLAN_NOTICE`) |
| CA-06 | cumprido | `api/application/services/review/reviewStepTurn.ts:94` e `cycleTurnProfile.ts:37`; `testes-api/work-document-rounds.test.ts:53,62` |
| CA-07 | cumprido | Pedido único ao abrir: `motor-web/hooks/useAutomaticComprehension.ts:7,17`; `testes-api/work-document-opening.test.ts:9,18,27`. A tarefa aberta em um conjunto ilegível, pendente na rodada 1, agora também gera: `etapas/taskDocumentModel.ts:10`, `etapas/components/OpenTaskDocument.tsx:16`; `TasksStage.test.tsx:139` e `work-document-opening.test.ts:35` |
| CA-08 | cumprido | O erro do pedido é registrado e não é repassado: `api/application/services/work-documents/workDocumentRequester.ts`; `testes-api/work-document-capture.test.ts:76` e `work-document-rounds.test.ts:69` |
| CA-09 | cumprido | Uma repetição para fontes automáticas: `api/application/comprehension/comprehensionWorkerRules.ts` (`canRetry`); só "Tentar de novo" em `etapas/components/DocumentState.tsx:33`; `testes-api/work-document-retry.test.ts:19`, `DocumentReading.test.tsx` (CA-09), `IllustrationModule.test.tsx` (CA-09) |
| CA-10 | cumprido | Mesma permissão de leitura dos artefatos, mais a conferência de que o trabalho é do projeto: `api/application/services/work-documents/workDocumentSource.ts:30`; `testes-api/work-document-access.test.ts:29,41,52,75` |
| CA-11 | cumprido | `api/application/services/comprehension/comprehensionRequests.ts:20`, `api/infra/database/dao/issue-deletion/deletionDocumentPurge.ts`; `testes-api/work-document-retry.test.ts:43` e `issue-deletion-comprehension.test.ts:30` |
| CA-12 | cumprido | Modo de abertura, teclado e permanência no modo: `etapas/hooks/useDocumentMode.ts:10`, `DocumentReading.test.tsx`, `apps/web/e2e/work-documents.spec.ts`. A alternância que faltava na tarefa de um conjunto ilegível está em `etapas/components/OpenTaskDocument.tsx:19`; `TasksStage.test.tsx:139,151`, e o modo escolhido continua quando o conjunto volta a ser legível (`:172`) |
| CA-13 | cumprido | A experiência anterior vem por documento, não por pessoa: `api/application/services/comprehension/comprehensionView.ts:29,37`; `testes-api/work-document-view.test.ts:31,38,44`; `DocumentReading.test.tsx` (CA-13) |
| CA-14 | cumprido | A referência é a versão do relatório da rodada escolhida, e o resumo fica fora da alternância: `etapas/components/ReviewRounds.tsx:21,24`, `QaReport.tsx:16,18`; `ReviewRounds.test.tsx` e `QaDocuments.test.tsx` (CA-14) |
| CA-15 | cumprido | `etapas/components/WorkDetail.tsx:20,21`; larguras e ausência de rolagem horizontal medidas na spec em `apps/web/e2e/work-documents.spec.ts:51,55,59,60`. Tarefas, Revisão e QA usam o mesmo componente, sem medição própria |
| CA-16 | cumprido | Nenhum arquivo de barra ou ação das etapas consulta a experiência (busca em `etapas/`); `OperatorStages.test.tsx` (CA-16) mantém "Gerar tarefas" disponível em geração e na falha. As demais ações foram conferidas só pelo código |

## Correções da rodada 1

| Pendência | Situação | Conferência |
| --- | --- | --- |
| CA-07 e CA-12: `task_NN.md` aberto em um conjunto ilegível mostrava só o texto e não gerava | corrigida | `TaskSetBody.tsx:28` usa o mesmo `OpenTaskDocument` nos dois estados. Testes de tela e de API cobrem a geração, a experiência pronta, nomes parecidos e a volta do conjunto a legível |

Leitura adotada: em Tarefas, os documentos da etapa são o conjunto e cada tarefa, como nos testes previstos ("a alternância do documento certo"). Em um conjunto ilegível, `_tasks.md`, `spec.md` e relatórios abertos pela lista de arquivos ficam só em texto: o conjunto não pode gerar (CA-05), e a spec e os relatórios têm a alternância nas próprias abas.

## Verificação

- Nesta revisão: integração de `work-document-*`, `issue-deletion-comprehension`, `comprehension-requests` e `comprehension-view`, 42 de 42; testes web previstos, mais `TaskViewer` e `IllustrationModule`, 75 de 75.
- Já rodados nesta sessão, sem mudança de código depois: typecheck da web sem erros e lint da web com um aviso em `useConversationScroll.ts`, arquivo fora desta mudança. O código de `packages/api/src` não mudou desde o typecheck da execução; o pacote não tem script de lint.
- E2E, não repetidos nesta revisão: `work-documents` passou na execução, e o fluxo da spec não mudou depois. `work-stage-layout` passou após a correção. `plan-run`, `skill-human` e `qa-cycle` estouraram 30 s uma vez e passaram sozinhos (instáveis). `task-plan` já estava desativado e não conta como verificado.
- Nenhum e2e abre uma tarefa em conjunto ilegível; o caso está coberto pelos testes de tela e de API.

## Observações sem efeito no veredito

- O texto de um tipo de exemplo em `/dev/comprehension` foi trocado porque a frase antiga ficou falsa; nenhum critério pedia isso.
- Se duas capturas da mesma spec ocorrerem quase juntas, o pedido da mais antiga pode entrar por último e descartar o da mais nova. Isso vem da leitura do código, não foi reproduzido; ao abrir a spec, a geração da versão atual é pedida.
- Sem prova automática, como os critérios já dizem: se a experiência explica melhor que o Markdown e quanto consome da assinatura.
