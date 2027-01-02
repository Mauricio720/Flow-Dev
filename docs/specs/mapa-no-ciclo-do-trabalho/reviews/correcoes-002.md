# Correções da revisão 002

## Lote 1

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| B-2 | corrigido | `packages/api/test/map-reconciliation-code-version.test.ts` (4 casos: decisão em uma só reconciliação, nos dois sentidos; código sem reconciliação; código ilegível; código A, B e de novo A, com decidir, ajustar, tentar de novo, concluir e `settled`). Os 4 falhavam antes da correção | `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-reconciliation-code-version.test.ts` → passa |

### O que mudou

- `mapDecisionWriter.ts`: a gravação filtra também pela reconciliação.
- `mapReconciliationService.ts`: leitura, decisão e conclusão usam a reconciliação do código recebido. A mais recente só aparece na leitura quando o código não pode ser lido.
- `mapReconciliationController.ts`: leitura e ações leem o código atual. Sem reconciliação para ele, as ações são recusadas.
- `mapReconciliationComposition.ts`: a tela usa o mesmo registro que o controller devolve.
- Testes ajustados, sem retirar casos: `map-reconciliation-router.test.ts` passou a informar o código atual; `mapReconciliationLog.test.ts` passou o registro do dublê de `readLatest` para `read`.

### Verificações do lote

| Comando | Resultado |
|---|---|
| `pnpm --dir packages/api typecheck` | exit 0 |
| `vitest run --config vitest.integration.config.ts` com os 10 arquivos do prompt do lote | 10 arquivos, 41 testes, passam |
| `vitest run src/application/services/map-reconciliation` | 8 arquivos, 37 testes, passam |
| `playwright test e2e/map-work-cycle.spec.ts e2e/map-work-cycle-automation.spec.ts` | 3 testes passam (V-14, V-15, V-16), já com a correção da aba abaixo |

## Fora do relatório: aba que saía de Publicação

Corrigido a pedido da operadora, depois do V-16 falhar em 3 de 4 execuções. Fica fora dos arquivos do lote 1.

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| V-16: a tela saía de Publicação quando a sessão de proposta terminava | corrigido | `apps/web/src/features/issues/assigned-work/components/OperatorStagesMapTab.test.tsx` (7 casos; 5 falhavam antes) | `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/OperatorStagesMapTab.test.tsx` → 7 passam; V-16 passa no e2e |

- **Causa:** a Publicação era a aba do fluxo só enquanto a sessão de proposta estava ativa. Quando ela terminava, a aba do fluxo virava Tarefas e `useFlowPick` descartava o clique feito pouco antes.
- **Correção:** com o mapa em preparo, pendente ou com falha, a Publicação é a aba do fluxo e continua sendo durante a visita, mesmo depois de concluir (`publicationModel.ts`, `usePublicationTab.tsx`, `OperatorStages.tsx`). Sessão ativa e ciclo aberto continuam tendo prioridade. Trabalho sem mapa pendente abre como antes.
- **Efeito visível:** um trabalho com o mapa por reconciliar agora abre direto em Publicação, em vez de Tarefas.
- **Verificações:** `vitest run src/features/issues/assigned-work` → 215 arquivos, 1355 testes, passam; `typecheck` do web → exit 0; `lint` do web → 0 erros, 1 aviso já existente em `useConversationScroll.ts`.

## Lote 2

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| B-1 | corrigido | `packages/api/test/map-proposal-volume.test.ts` (300 entidades, 600 conexões, issue com 20.000 caracteres, pelo lançador e preparo reais; e falha ao gravar o arquivo). Antes da correção, os 2 casos falhavam com `prompt_invalid` | `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-proposal-volume.test.ts` → 2 testes passam |

### O que mudou

- O pedido da proposta tem só a orientação, os limites e a linha `Relatório: `. O tamanho dele não depende do mapa nem da issue, e o corpo da issue não é mais cortado.
- Pedido de ajuste, issue, alvos, índice, decisões anteriores, esquema e exemplo vão em `mapa-proposta.md`, em `contexto/anexos` da pasta da sessão, fora do repositório (`mapProposalData.ts`).
- O preparo da sessão grava o arquivo e acrescenta o caminho ao pedido (`terminalOpenSteps.ts`, `sessionAttachmentDelivery.ts`). Se a gravação falhar, a abertura falha com "Não foi possível gravar os dados da proposta na pasta da sessão.".
- O corpo da issue vai citado com `> `, para não se passar por uma seção do arquivo, e linhas longas são quebradas.
- Testes ajustados, sem retirar casos: os 6 de `mapProposalPrompt.test.ts` passaram a ler os dados no arquivo; o caso do corpo longo agora confere que ele vai inteiro; `map-proposal-carry-over` e `map-proposal-removed-target` leem o arquivo em vez do pedido. Casos novos em `mapProposalData.test.ts`.
- Na troca de conta, a sessão sucessora recebe o pedido original com o caminho do arquivo da sessão anterior. A pasta dela é mantida por 7 dias, como já vale para o contexto do mapa.

### Verificações do lote

| Comando | Resultado |
|---|---|
| `pnpm --dir packages/api typecheck` | exit 0 |
| `vitest run src/application/services/map-reconciliation/mapProposalPrompt.test.ts` | 7 testes passam |
| `vitest run --config vitest.integration.config.ts` com os 8 arquivos do prompt do lote | 8 arquivos, 36 testes, passam |
| `vitest run src/application/services/map-reconciliation` | 9 arquivos, 42 testes, passam |
| Integração de abertura de sessão e do ciclo do mapa (`map-proposal-*`, `map-reconciliation-*`, `map-context*`, `terminal-open*`, `work-account-open` e correlatos) | 53 arquivos, 196 testes, passam |
| `playwright test e2e/map-work-cycle.spec.ts e2e/map-work-cycle-automation.spec.ts` | 3 testes passam (V-14, V-15, V-16), sem repetição |

### Pendente

- A API não tem script de lint.
- Nenhuma sessão com agente real leu o arquivo: os testes usam respostas prontas. Fica na verificação manual com Claude Code e Codex, já listada na revisão.
- Lote 4 (M-2): descrever `mapa-proposta.md` em §15 e §16 da spec.

## Lote 3

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| I-2 | corrigido | `proposalStateOperations.test.ts`, bloco "proposal result matching its operations": `unchanged` com troca de tecnologia, remoção ou evidência nova → "Alterado"; com valores iguais aos atuais → "Sem mudança", sem operações; planejada e não construída → sem operações, com observação; planejada construída continua aplicada. Antes da correção, 4 casos falhavam | `vitest run …/proposalScope.test.ts …/proposalStateOperations.test.ts` → 2 arquivos, 22 testes, passam |
| I-1 | corrigido | `decisionCarryOver.test.ts`, bloco "keepsDecision for new items": conexão nova recusada, com outro `ref` → mantida; outro destino, tipo, origem ou quantidade → reaberta; entidades novas citadas pela conexão continuam distinguidas; aceita ou "Sem mudança" não vale para proposta que remove item. Antes da correção, 3 casos falhavam | `vitest run …/decisionCarryOver.test.ts` → 7 testes passam |
| I-3 | corrigido | `test/map-proposal-carry-over.test.ts`: proposta em duas tentativas → `concluded` sem revisão nova; o mesmo com decisão tomada à mão → continua aberta até o clique. Antes da correção, o primeiro falhava. Casos vizinhos em `keptDecisions.test.ts` e `mapProposalReadStep.test.ts` | `vitest run --config vitest.integration.config.ts test/map-proposal-carry-over.test.ts` → 7 testes passam |

### O que mudou

- O resultado da proposta sai do que as operações fazem no mapa (`proposalResult.ts`, `proposalEffect.ts`). `unchanged` com mudança vira "Alterado", inclusive quando a mudança é uma remoção; sem mudança nenhuma, as operações são descartadas e o estado não é reescrito.
- Entidade planejada e não construída fica sem operações; o que o agente propôs vira a observação "continua planejada e não foi construída. Proposta não aplicada: …". Isso vale também para conexão citada por outro alvo e para "Alterado" sem operações.
- A expectativa do caso "keeps an unbuilt planned entity planned" mudou de uma operação `state: planned` para nenhuma operação, como o achado pede. Nenhum caso foi retirado.
- A comparação da recusa ignora o `ref` de conexão nova e troca o de entidade nova por tipo e nome.
- No mesmo arquivo, um caso vizinho: a remoção de entidade não contava como mudança, e um aceite ou "Sem mudança" antigo podia ser mantido sobre uma proposta que remove o alvo. Passou a reabrir.
- A conclusão automática olha todas as decisões ainda não gravadas da reconciliação, lidas depois de salvar a tentativa (`keptDecisions.ts`). "Removido do mapa" conta; decisão tomada à mão nesta versão espera o clique.
- Proteção junto com o I-3: tentativa que deixa um alvo de fora não conclui sozinha. Sem ela, um "Pedir ajuste" omitido pelo agente seria concluído com a decisão anterior.
- `map-proposal-carry-over.test.ts` cedeu o preparo para `map-proposal-carry-over-support.ts`, para ficar abaixo de 100 linhas.

### Verificações do lote

| Comando | Resultado |
|---|---|
| `pnpm --dir packages/api typecheck` | exit 0 |
| `vitest run src/application/services/map-reconciliation` | 11 arquivos, 57 testes, passam |
| `vitest run --config vitest.integration.config.ts` com os 5 arquivos do prompt do lote | 5 arquivos, 16 testes, passam |
| `vitest run --config vitest.integration.config.ts test/map-` | 49 arquivos, 193 testes, passam |
| `playwright test map-work-cycle` (os 2 specs do ciclo) | 3 testes passam, sem repetição |

### Pendente

- A API não tem script de lint.
- Sem mudança aqui: fora das entidades planejadas, um "Alterado" que chega sem nenhuma operação continua "Alterado". Ele não muda o mapa.
- Lote 4 (M-1 e M-2) não foi feito.

## Lote 4

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| M-1 | corrigido | Não se aplica (refatoração). As oito funções do achado recebem objeto de parâmetros; nenhum caso foi retirado. Em `trigger`, saíram `taskId` e `projectId`, que a função não usava. Os chamadores em `mapContextContent.test.ts` e `mapContextLimit.test.ts` acompanharam `entity`. | `grep -nE "function (entityInProject\|findGuide\|entity\|addGuide\|trigger\|adjustInput\|serviceFor\|input)\(" …` — as oito com até 3 parâmetros; `pnpm --dir packages/api typecheck` — exit 0. |
| M-2 | corrigido | Não se aplica. `item_references` e `settled_at` entraram em §14; `mapa-proposta.md` foi descrito em §15 e no passo 2 de "Propor", em §16. | `grep -cE "item_references\|settled_at" docs/specs/mapa-no-ciclo-do-trabalho/spec.md` — 2. |

### Verificações do lote

| Comando | Resultado |
|---|---|
| `pnpm --dir packages/api typecheck` | exit 0 |
| `vitest run src/application/services/map-context` | 2 arquivos, 12 testes, passam |
| `vitest run --config vitest.integration.config.ts` com os 6 arquivos do prompt do lote | 6 arquivos, 21 testes, passam |
| `tsc` com um tsconfig temporário nos 4 testes alterados de `test/`, que o typecheck do pacote não inclui | nenhum erro vindo deste lote; ver abaixo |
| `pnpm --dir apps/web e2e:prepare` e `playwright test e2e/map-work-cycle.spec.ts -g "V-14"` (liga uma rule pela tela, o fluxo do DAO alterado) | 1 teste passa |

Nenhum arquivo de `apps/web` mudou neste lote. A API não tem script de lint.

### Visto fora dos achados, sem alteração

- Passam de 3 parâmetros, em arquivos desta entrega e fora da lista de M-1: os construtores de `SessionMapContext` (4), `MapReconciliationService` (4), `MapReconciliationController` (6) e `AutomationSituationReader` (era 3 na base, agora 4), e o ajudante `link` de `decisionCarryOver.test.ts` (4, criado no lote 3). `TaskError` também tem 4, como já tinha na base.
- `map-proposal-trigger.test.ts`: o dublê de `reconciliations` não tem `decideRemovedTargets` nem `reopen`. Os testes passam e o typecheck do pacote não olha `test/`.
