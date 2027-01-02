# Correções da revisão 003

## Lote 1

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| I-1 | corrigido | `proposalStateOperations.test.ts`: as quatro linhas da tabela do achado, com a expectativa da antiga linha 55 trocada para `removed`. `proposalResult.test.ts`: alvo que é conexão e conexão entre dois alvos. `test/map-proposal-settlement.test.ts`: `removed` sem remoção em entidade Identificada → tentativa com falha e motivo, alvo sem proposta, "Sem mudança" disponível e mapa igual. `test/map-reconciliation-removal.test.ts`: conexão removida com resultado "Alterado", aceita e concluída. Antes da correção, os casos novos de unidade e o de `map-proposal-settlement` falhavam; o da conexão foi escrito depois | `vitest run …/proposalStateOperations.test.ts …/proposalScope.test.ts` → 2 arquivos, 25 testes, passam; `vitest run --config vitest.integration.config.ts test/map-proposal-settlement.test.ts test/map-reconciliation-removal.test.ts` → 2 arquivos, 10 testes, passam |

### O que mudou

- `proposalResult.ts` tira o resultado do efeito das operações: remover o próprio alvo é "Removido", qualquer que seja o resultado informado; "Alterado" ou "Criado" sem efeito no mapa é "Sem mudança", sem operações.
- `removed` sem a remoção do alvo não é proposta válida. O alvo fica sem proposta, a tentativa falha com "A proposta informou remoção sem remover o alvo." e uma observação nomeia o item. Se houver também alvo omitido, o motivo exibido é o do omitido.
- `mapProposalReportGuide.ts` diz ao agente que `removed` exige a operação `remove` no alvo. O arquivo não está listado no achado; a operadora autorizou.

### Escolhas na aplicação da correção esperada

- "Criado" sem efeito fora de entidade planejada (identificada ou conexão) também é "Sem mudança". O achado só excetua a entidade planejada.
- `removed` sem remoção é recusado também em entidade planejada; antes, sem operações, virava "Sem mudança".
- Entidade planejada e não construída com `unchanged` continua sem operações, com observação, mesmo que a operação proposta seja uma remoção.

### Verificações do lote

| Comando | Resultado |
|---|---|
| `pnpm --dir packages/api typecheck` | exit 0 |
| `vitest run src/application/services/map-reconciliation` | 12 arquivos, 64 testes, passam |
| `vitest run --config vitest.integration.config.ts` com os 6 arquivos do prompt do lote | 6 arquivos, 27 testes, passam |
| `vitest run --config vitest.integration.config.ts test/map-` | 49 arquivos, 195 testes, passam |
| `pnpm --dir apps/web e2e:prepare` e `playwright test` com `map-work-cycle` e `map-work-cycle-automation` | 3 testes passam (V-14, V-15, V-16), sem repetição |

### Pendente

- A API não tem script de lint.
- A confirmação de remoção de uma conexão mostra a lista vazia, porque a lista só enumera entidades. Já era assim com o resultado `removed`; agora vale também para a conexão que chegava como "Alterado". O aceite e a conclusão funcionam.
- Pela leitura do código: uma recusa cujos valores já estão no mapa, por edição feita fora da reconciliação, volta como "Sem mudança" sem decisão.
- Nenhuma sessão com agente real leu a instrução nova.
- Lote 2 (M-1 e M-2) não foi feito.

## Lote 2

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| M-1 | corrigido | Não se aplica (documentação). Texto acrescentado ao item "Reconciliação antes de publicar" de `apps/web/PRODUCT.md` e à linha "Trabalho" da tabela de componentes de `spec.md` §13. Conferido no código: `initialTabId` em `OperatorStages.tsx` (Regressão, QA e Revisão abertas, depois sessão ativa, depois Publicação) e `mapHeld` em `usePublicationTab.tsx` (continua na aba depois da conclusão) | `grep -c "abre na aba Publicação" apps/web/PRODUCT.md docs/specs/mapa-no-ciclo-do-trabalho/spec.md` → `1` e `1` |
| M-2 | corrigido | Não se aplica (refatoração). `decisionCarryOver.test.ts`: `link` com 3 parâmetros, `type` e `source` num objeto opcional. Os 3 usos com `type` ou `source` foram trocados; os 7 casos existentes foram mantidos e passam | `grep -n "const link = (" packages/api/src/application/services/map-reconciliation/decisionCarryOver.test.ts` → linha 27, com 3 parâmetros; `pnpm --dir packages/api exec vitest run src/application/services/map-reconciliation/decisionCarryOver.test.ts` → 1 arquivo, 7 testes, exit 0 |

### Verificações do lote

| Comando | Resultado |
|---|---|
| `pnpm --dir packages/api typecheck` | exit 0 |
| `pnpm --dir packages/api exec vitest run src/application/services/map-reconciliation/decisionCarryOver.test.ts` | 1 arquivo, 7 testes, exit 0 |
| `pnpm --dir packages/api lint` | não existe: o pacote não tem script de lint |
| `grep` das conferências de M-1 e M-2 | como na tabela acima |

- `apps/web` não recebeu mudança de código neste lote (só `PRODUCT.md`, um documento), então o typecheck dele não entrou.
- Nenhum e2e roda para este lote: a mudança não toca fluxo de tela nem comportamento.
