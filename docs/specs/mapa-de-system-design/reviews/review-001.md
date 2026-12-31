---
title: "Revisão de conformidade 001: Mapa de System Design alterado por chat com IA"
type: backend
complexity: critical
verdict: REPROVADO
lotes: 6
---

# Revisão de conformidade 001: Mapa de System Design alterado por chat com IA

> **Data:** 2026-12-30 · **Escopo:** feature inteira, mudanças não commitadas · **Intervalo:** `a4cab7a...` árvore de trabalho
> **Spec:** `docs/specs/mapa-de-system-design/spec.md` e `task_01.md` a `task_09.md` · **Regras lidas:** `AGENTS.md`, `.claude/rules/code-standards.md`, `.claude/rules/e2e-testing.md`, restrições globais de `_tasks.md`, critérios de teste escritos nas tarefas

## Veredito: REPROVADO

Criar um mapa, remover uma entidade e trazê-la de volta funciona no navegador, mas **alterar** o que já existe não funciona com um agente que siga o esquema enviado. A resposta é recusada, mover uma entidade derruba o pedido e a IA não recebe o nome do que está fora do nível aberto. Dois pedidos simultâneos podem gravar um ciclo de pais, e um erro inesperado derruba a tela do mapa. Um teste unitário da feature falha, e 28 casos atribuídos não existem.

A tela (tarefas 07 e 08) está conforme, com uma ressalva pequena. Os problemas estão nas tarefas 02, 04, 05 e 06.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 8 | 6 | 5 | 4 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api exec vitest run src/application/application-map src/infra/application-map src/infra/agents/agentInstructions.test.ts src/application/services/projects src/cli/allWorkers.test.ts` | 95 passaram, **1 falhou** (V-01d) | ❌ |
| `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map test/agent-settings test/comprehension-migration.test.ts` | 23 arquivos, 57 passaram | ✅ |
| `pnpm --dir apps/web exec vitest run src/features/application-map src/lib/navigation/projectRoutes.test.ts src/features/projects/project-shell/ProjectShell.test.tsx src/features/projects/project-settings/AgentSettings.test.tsx` | 14 arquivos, 87 passaram | ✅ |
| `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` | sem erros | ✅ |
| `pnpm --dir apps/web lint` | 0 erros, 1 aviso antigo em `useConversationScroll.ts:10` | ✅ |
| `pnpm --dir apps/web e2e:prepare` e `test:e2e e2e/application-map.spec.ts e2e/application-map-navigation.spec.ts` | 3 passaram, 0 falharam, 0 pulados | ✅ |
| `scan_diff.py --worktree --max-lines 100` | 2 arquivos `.ts` passaram do limite neste trabalho | — |
| Sondas temporárias, criadas e apagadas nesta sessão | resultados citados nos achados como "sonda" | — |

- `packages/api` não tem script de lint.
- `pnpm build` não foi repetido. O registro da 09.2 diz que passou; isso não foi conferido aqui.
- A suíte completa fica para a Regressão, como pedido.
- A V-13a levou 25,8 s de um limite de 30 s. Passou, mas tem pouca folga.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001, REQ-007, REQ-010, REQ-013, REQ-017 | ✅ | `mapChatSubmission.ts`, `mapChatRequestActions.ts`; V-05a a V-05k (menos V-05j), V-04d, V-04e, V-08e, V-12b, V-12i |
| REQ-002 (criar, alterar, conectar, remover) | ❌ | Alterar e mover não funcionam: B-1 e B-2 |
| REQ-003, REQ-019 | 🟡 | Implementados; V-02a reduzido a uma entidade, V-02c a V-02e ausentes (B-8) |
| REQ-004 | 🟡 | Listas do servidor existem; rótulo de conexão recusada é um apelido (I-3) |
| REQ-005 | 🟡 | `mapOutputSchema.ts:11` e `mapChangeService.ts:19`; V-07a e V-07b ausentes |
| REQ-006 | ✅ | `planMapChanges.ts:89`; V-01h |
| REQ-008, REQ-009 | 🟡 | Lista e nova lista existem; lista falsa em um caso (I-4) e testes reduzidos |
| REQ-011 | 🟡 | Volta com o mesmo ID; falta o limite (I-1) |
| REQ-012 | ❌ | A filha volta com o pai ainda removido (I-1) |
| REQ-014 | ❌ | O índice entregue à IA não tem nomes (B-3) |
| REQ-015 | 🟡 | Código confere; V-06f e V-06g ausentes |
| REQ-016 | 🟡 | Motivos conhecidos funcionam; um erro inesperado derruba a tela (B-5) |
| REQ-018 | 🟡 | `mapChatRead.ts`; V-06j ausente no servidor |
| REQ-020 | ✅ | `drizzleMapDao.ts:80`; V-03a, com duas transações |
| REQ-021 | ❌ | Conexão para entidade removida é gravada (B-4) |
| REQ-022, REQ-024, REQ-025, REQ-027 a REQ-034 | ✅ | `features/application-map/`; V-09e, V-09g, V-10, V-11, V-12k, V-12l, V-14a, V-14b |
| REQ-023 | ❌ | Não fica perto das ligadas nem reposiciona ao voltar ou trocar de pai (B-7) |
| REQ-026 | 🟡 | Exemplos no chat; abaixo de `lg` o canvas vazio não orienta (M-4) |
| REQ-035, REQ-036, REQ-037, REQ-038 | 🟡 | O código confere acesso nos serviços; V-08b, V-08c, V-08d e V-03g não existem |
| BR-01 a BR-04, BR-06, BR-07, BR-09, BR-11 | ✅ | V-01b, V-01c, V-10, V-09e |
| BR-05 (sem ciclo) | ❌ | Ciclo gravado por dois pedidos simultâneos (B-4) |
| BR-08 | ❌ | Conexão alterada sem mudança gera revisão (I-2) |
| BR-10 | 🟡 | Vale ao criar; o retorno ignora o limite (I-1) |
| B-01, B-02, B-05 a B-11 | ✅ | V-11i, V-11j, V-11k, V-11o, V-12l, V-12p, V-05f, V-05g, V-06k |
| B-03, B-04, B-12 | 🟡 | V-07d, V-07e, V-07h; a referência a item removido escapa (B-4) |
| NFR-01, NFR-03, NFR-04 | 🟡 | Intervalos e prazo no código; V-06h e V-05j ausentes |
| NFR-02 | 🟡 | O worker não passa `context`; V-06f ausente |
| Não muda: Issue Author, Planejamento, Skill Human | ❌ | A configuração não mudou, mas uma falha do laço do mapa encerra os workers deles (B-6) |
| Não muda: demais telas, retorno do login, Issues só para administrador | ✅ | V-15d a V-15g |
| DEC-01, DEC-02, DEC-04, DEC-05, DEC-06 | ✅ | Operações aplicadas pelo servidor, fila por máquina, endereço por ID, React Flow só desenha |
| DEC-03 (decidir sob o bloqueio do mapa) | 🔀 | O plano é calculado antes da transação (B-4) |
| §14 e §21 (migration 0080 e rollback) | ✅ | `application-map-migration.test.ts`, 3 testes |
| §20 (log) | ❌ | Faltam as contagens e o texto pode vazar (B-5, I-5) |
| Fora de escopo | ✅ | Nada do §4 foi incluído; a única dependência nova é `@xyflow/react`, da DEC-05 |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Até 100 linhas por `.ts` (`code-standards.md`, File Size) | ❌ | `planMapChanges.ts` com 131; `test/agent-settings.test.ts` foi de 99 para 109 (I-6) |
| Funções com até 30 linhas (Function and Method Size) | ❌ | `planMapChanges` com 116; quatro na web entre 31 e 34 (I-6) |
| Até 3 parâmetros (Parameters, "avoid") | 🟡 | 15 funções novas com 4 ou 5 (I-6) |
| Sem comentários, segredos ou depuração | ✅ | Scanner sem ocorrências confirmadas |
| Skill `layered-backend` | ✅ | Router, controller, serviço e DAO separados; a autorização fica nos serviços |
| Skill `nextjs-folder-structure` | ✅ | Rotas finas e feature própria |
| Regras de e2e | ✅ | Localizadores por papel, dados próprios, banco dedicado |
| Testes com asserção específica (bloco crítico das tarefas) | ❌ | B-8 |

## Achados

### B-1 (Bloqueante) — O esquema enviado à IA e a leitura da resposta se contradizem (task_05 · 05.1)
- **Onde:**
  - `packages/api/src/infra/application-map/mapOutputSchema.ts:17` — `codeRefs: ["array","null"]` na criação
  - `packages/api/src/infra/application-map/mapOutputSchema.ts:19` — `parentId: nullable("string")`; `type` e `state` sem os valores aceitos
  - `packages/api/src/infra/application-map/mapOutputSchema.ts:20` — `type` e `direction` sem os valores aceitos
  - `packages/api/src/infra/application-map/mapOutputSchema.ts:23` — `clear: nullable("array")`, sem `items`
  - `packages/api/src/infra/application-map/mapOutputSchema.ts:25` — o mesmo `clear`
  - `packages/api/src/infra/application-map/mapOutputSchema.ts:29` — `oneOf`
  - `packages/api/src/infra/application-map/mapOperationSchema.ts:4` — criação não aceita `codeRefs` nulo
  - `packages/api/src/infra/application-map/mapOperationSchema.ts:6` — `type`, `name` e `codeRefs` não aceitam nulo
  - `packages/api/src/infra/application-map/mapOperationSchema.ts:7` — `type` e `direction` não aceitam nulo
  - `packages/api/src/application/application-map/planMapChanges.ts:103` — `parentId` nulo é lido como "nível principal"
  - `packages/api/resources/agents/system-design/SKILL.md` e `rules.md` — não explicam apelidos, nulo nem `clear`
- **Contra:** REQ-002; spec §15: "todo campo é obrigatório e aceita nulo, e nulo significa 'não mexer'; apagar um valor exige `clear`".
- **Problema:** o esquema obriga a mandar todos os campos, com nulo no que não muda, e a leitura recusa esse nulo. Sonda: `update_entity` só com o nome, `update_connection` só com o protocolo e `create_entity` com `codeRefs` nulo devolvem `null`, ou seja, `invalid_output`. Se a IA preencher os outros campos e deixar `parentId` nulo, a entidade sai do pai: na sonda, renomear uma filha a levou ao nível principal. Além disso, a documentação da OpenAI lista `anyOf`, e não `oneOf`, entre as palavras aceitas em saída estruturada. O esquema do Skill Human usa só `anyOf`.
- **Correção esperada:** toda saída válida no esquema enviado é aceita pela leitura; nulo mantém o valor em todos os campos, inclusive `parentId`; ir para o nível principal exige `clear: ["parentId"]`; `clear` declara os campos permitidos; `type`, `state` e `direction` declaram os valores; a união usa `anyOf`; as instruções explicam apelidos, nulo e `clear`. Registre `parentId` em `ClearableField` na spec §15.
- **Teste de regressão:** V-07g ampliado: um exemplo de cada operação, com nulo em todo campo opcional, passa pelo esquema enviado e pela leitura; todo `array` tem `items`; não há `oneOf`. V-01j ampliado: `parentId` nulo mantém o pai e `clear: ["parentId"]` leva ao nível principal.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/infra/application-map/mapOutputSchema.test.ts src/application/application-map` → passa, com esses casos listados; `grep -n "oneOf" packages/api/src/infra/application-map/mapOutputSchema.ts` → nenhuma saída.

### B-2 (Bloqueante) — Mover uma entidade para dentro de outra derruba o pedido (task_02 · 02.2)
- **Onde:**
  - `packages/api/src/application/application-map/planMapChanges.ts:103` — `operation.set.parentId` é usado sem `resolveTarget`
- **Contra:** REQ-002, BR-05; spec §15: "`parent` usa os apelidos".
- **Problema:** o apelido do novo pai, como `e2`, vai direto para a coluna `uuid`. Sonda: `Failed query: insert into "map_entities"…`, e o pedido inteiro se perde. O teste V-01e não pega isso porque usa o mesmo texto como apelido e como ID.
- **Correção esperada:** resolver o apelido ou o `ref`; pai desconhecido, removido ou que não seja entidade recusa só aquela mudança, com o motivo.
- **Teste de regressão:** V-01e e V-01f com apelidos diferentes dos IDs, e uma integração que move uma entidade pelo apelido e confere o pai gravado.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/application-map/planMapChanges.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-apply.test.ts` → passam, com esses casos listados.

### B-3 (Bloqueante) — A IA não recebe o nome das entidades de outros níveis (task_05 · 05.2)
- **Onde:**
  - `packages/api/src/infra/application-map/mapPrompt.ts:10` — `mapIndex: references`, só com apelido, tipo de item, ID e versão
  - `packages/api/src/infra/application-map/mapPromptIndex.ts:8` — `"entity" in item` é sempre falso
- **Contra:** REQ-014; spec §16, passo 3: "o índice de todas as entidades e conexões"; DEC-01.
- **Problema:** sonda com "Pagamentos" dentro de "Backend" e o nível principal aberto: o índice traz `e2` sem nome nem tipo, e "Pagamentos" só aparece porque está na mensagem. A IA não tem como achar, renomear ou perguntar sobre itens de outros níveis. Todo item removido aparece como conexão, mesmo sendo entidade.
- **Correção esperada:** o índice traz, por apelido, o nome, o tipo e o pai de cada entidade, e as pontas (por apelido) e o tipo de cada conexão. Os removidos recentes trazem apelido, nome e tipo de item correto. A ordem dos apelidos não muda, porque o e2e depende dela.
- **Teste de regressão:** V-07f ampliado: com o nível principal aberto, o índice traz nome, tipo e pai de uma entidade interna, sem os dados completos dela; uma entidade removida aparece como entidade, com o nome.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/infra/application-map/mapPrompt.test.ts` → passa, com esses casos listados.

### B-4 (Bloqueante) — As regras são decididas fora do bloqueio do mapa e aceitam itens removidos (task_04 · 04.2)
- **Onde:**
  - `packages/api/src/application/services/application-map/mapChangeService.ts:22` — lê o mapa antes da transação
  - `packages/api/src/application/services/application-map/mapChangeService.ts:24` — planeja sobre essa leitura
  - `packages/api/src/infra/database/dao/application-map/drizzleMapDao.ts:69` — sob o bloqueio, só confere a versão do próprio item
  - `packages/api/src/application/application-map/planMapChanges.ts:78` — pai removido é aceito
  - `packages/api/src/application/application-map/planMapChanges.ts:87` — origem removida é aceita
  - `packages/api/src/application/application-map/planMapChanges.ts:88` — destino removido é aceito
- **Contra:** DEC-03 e spec §16, passo 5 (bloquear, conferir o `fence`, validar e gravar); REQ-021; BR-05; "Foco de revisão" 2 de `_tasks.md`.
- **Problema:** sonda com dois pedidos simultâneos, "Alfa dentro de Beta" e "Beta dentro de Alfa": os dois entram e o ciclo fica gravado. As duas figuras somem de todos os níveis. Limites, pai e pontas também podem mudar entre a leitura e a gravação. Em outra sonda, uma conexão e uma filha foram gravadas apontando para uma entidade já removida, com `refused: []`.
- **Correção esperada:** ler o mapa, planejar e calcular a remoção pendente dentro da transação, depois de bloquear `project_maps` e conferir o `fence`. Pai e pontas precisam ser entidades ativas; senão, só aquela mudança é recusada.
- **Teste de regressão:** V-03d (ponta e pai removidos depois da leitura da IA; ponta de outro projeto) e V-03h (duas transações reais, um entra e o outro é recusado).
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-conflict.test.ts` → passa, com V-03d e V-03h listados.

### B-5 (Bloqueante) — Um erro inesperado derruba a tela do mapa e leva texto da conversa ao log (task_05 · 05.4)
- **Onde:**
  - `packages/api/src/controllers/mapChatWorker.ts:47` — `error.message` vira o motivo
  - `packages/api/src/controllers/mapChatWorker.ts:51` — o mesmo texto vai ao log
  - `apps/web/src/features/application-map/chat/failureCopy.ts:28` — `FAILURES[reason]` sem saída para motivo desconhecido
  - `packages/api/src/infra/application-map/mapOutputSchema.ts:6` — `message` sem limite, mas a tabela aceita de 1 a 4.000 caracteres
- **Contra:** REQ-016; `MapRequestFailure` (task_03); spec §20: "Nenhum texto da conversa ou do mapa vai ao log".
- **Problema:** sonda com uma resposta da IA de 4.800 caracteres: o pedido falha com o motivo `Failed query: insert into "map_chat_messages"…`, e o log leva o texto da resposta. Na web, esse motivo causa `FAILURES[...] is not a function` e a tela inteira some, inclusive ao recarregar, porque esse continua sendo o último pedido. O B-2 cai no mesmo caminho.
- **Correção esperada:** só valores de `MapRequestFailure` chegam ao banco e ao log; o resto vira `provider_failed`, e o log leva no máximo o nome do erro. A tela mostra o texto de `provider_failed` para motivo desconhecido. Mensagem vazia ou acima do limite não derruba uma gravação válida: a leitura a recusa como `invalid_output`, e o esquema e as instruções informam o limite.
- **Teste de regressão:** worker com erro inesperado que contém texto da conversa → motivo `provider_failed` e log sem o texto; mensagem de 4.001 caracteres e vazia → `invalid_output`; componente com motivo desconhecido → texto padrão, com o mapa visível.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-worker-failures.test.ts` e `pnpm --dir apps/web exec vitest run src/features/application-map/chat/RequestProgress.test.tsx` → passam, com esses casos listados.

### B-6 (Bloqueante) — Uma falha momentânea do banco no laço do mapa encerra os outros workers (task_05 · 05.3)
- **Onde:**
  - `packages/api/src/controllers/mapChatWorker.ts:22` — `await this.tick(signal)` sem tratamento
  - `packages/api/src/controllers/mapChatWorker.ts:30` — `void this.heartbeat(...)`: rejeição sem tratamento
  - `packages/api/src/cli/tasksWorker.ts:18` — o laço entra no mesmo `Promise.all` das tarefas e do Skill Human
- **Contra:** spec §9, Issue Author, Planejamento e Skill Human continuam como hoje; task_05: "Espelhe `comprehensionClaimRun.ts`, `comprehensionWorkerLease.ts`".
- **Problema:** sonda: uma única rejeição em `claim` faz `run` rejeitar. O `Promise.all` cai no `finally`, que encerra o executor de agentes e o endpoint de todos. O Skill Human trata os dois casos (`comprehensionWorkerPool.ts`, `comprehensionWorkerLease.ts`).
- **Correção esperada:** o laço registra a falha sem conteúdo, espera o intervalo e continua; uma rejeição do heartbeat interrompe só aquele pedido.
- **Teste de regressão:** `run` com `claim` que falha uma vez e depois entrega um pedido → o pedido é atendido; heartbeat que rejeita → a execução é interrompida, sem rejeição solta.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-worker-failures.test.ts` → passa, com esses casos listados e sem "Unhandled Errors".

### B-7 (Bloqueante) — A posição automática não segue o requisito (task_04 · 04.1 e 04.4)
- **Onde:**
  - `packages/api/src/infra/database/dao/application-map/mapPlacement.ts:12` — os vizinhos são procurados só entre as entidades que estão sendo posicionadas
  - `packages/api/src/infra/database/dao/application-map/mapPlacement.ts:13` — `occupied` mistura todos os níveis e itens removidos
  - `packages/api/src/infra/database/dao/application-map/mapPlacement.ts:14` — `onConflictDoNothing` mantém a posição antiga
  - `packages/api/src/infra/database/dao/application-map/drizzleMapDao.ts:71` — só `created` e `restored`; troca de pai fica de fora
- **Contra:** REQ-023; premissa PT-02 de `_tasks.md`: "uma figura trazida de volta ganha um lugar livre novo".
- **Problema:** sondas: uma entidade ligada a outra em (5000, 5000) foi parar em (320, -200); a que trocou de pai ficou em (0, 800), a posição do nível antigo; a recuperada voltou para (0, 0), em cima de outra figura.
- **Correção esperada:** considerar ocupadas só as figuras ativas do mesmo nível; usar como vizinhas as entidades ligadas a ela nesse nível, inclusive por conexões do mesmo pedido; reposicionar também na recuperação e na troca de pai; não mover as demais.
- **Teste de regressão:** V-09d (com uma entidade ligada distante e outra não ligada) e V-09f (recuperada e troca de pai).
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-apply.test.ts test/application-map-restore.test.ts` → passa, com V-09d e V-09f listados.

### B-8 (Bloqueante) — Um teste falha, 28 casos atribuídos não existem e outros não provam o que dizem (task_02 a task_06)
- **Onde, teste que falha:**
  - `packages/api/src/application/application-map/planMapChanges.test.ts:67` — espera o ID `"second"`; o código gera UUID
- **Onde, casos ausentes:**
  - `packages/api/test/application-map-apply.test.ts` — V-02c, V-02d, V-02e, V-09d
  - `packages/api/test/application-map-conflict.test.ts` — V-03b, V-03c, V-03d, V-03e, V-03h
  - `packages/api/test/application-map-apply-access.test.ts` — V-03g
  - `packages/api/test/application-map-removal.test.ts` — V-04h, V-04i
  - `packages/api/test/application-map-restore.test.ts` — V-04g, V-09f
  - `packages/api/test/application-map-worker.test.ts` — V-06f, V-06g, V-06h, V-06i, V-07a, V-07b, V-07i
  - `packages/api/test/application-map-worker-failures.test.ts` — V-05j, V-06e
  - `packages/api/test/application-map-chat-read.test.ts` — V-06j
  - `packages/api/test/application-map-permissions.test.ts` — V-08b, V-08c, V-08d
  - `packages/api/test/application-map-router.test.ts` — V-08g
- **Onde, casos reduzidos ou ocos:**
  - `packages/api/src/application/application-map/fieldRules.test.ts:9` — V-01b avalia `?? "planned"` dentro do próprio teste
  - `packages/api/test/application-map-apply.test.ts:12` — V-02a cria uma entidade, e não 3 entidades e 3 conexões
  - `packages/api/test/application-map-apply.test.ts:26` — V-02b não é o caso distribuído
  - `packages/api/test/application-map-apply-access.test.ts:9` — V-03f não chega ao pedido falho com `access_lost`; confere que ele ficou `running`
  - `packages/api/test/application-map-removal.test.ts:10` — V-04a tem uma entidade, sem filhas, conexões nem a fila
  - `packages/api/test/application-map-recovery.test.ts:46` — V-04c não confirma a nova lista
  - `packages/api/test/application-map-router.test.ts:13` — V-08a usa um controller falso: passa mesmo sem serviço e sem banco
  - `packages/api/test/application-map-router.test.ts:28` — o título cita V-08g, mas nenhuma entrada inválida é testada
  - `packages/api/test/application-map-view.test.ts:9` — V-08h não confere o mapa novo depois de uma mudança ou movimento
  - `packages/api/test/application-map-chat-read.test.ts:8` — V-08e não tenta cancelar, repetir, confirmar ou descartar o pedido de outra pessoa
  - `packages/api/test/application-map-worker.test.ts:13` — o título cita V-07a, mas a saída é `changes`; V-06a não testa a segunda máquina
- **Contra:** spec §25, "V-01 a V-15 implementados e passando"; critérios de sucesso das tarefas 02 a 06.
- **Problema:** as partes sem teste incluem permissão, acesso perdido, agente sem ferramentas e concorrência. Os casos ausentes ou com ID igual ao apelido deixaram passar B-1, B-2, B-4, B-5 e B-7.
- **Correção esperada:** cada caso acima existe com o cenário e o resultado descritos na tarefa, com serviço, router e PostgreSQL reais onde ela pede.
- **Teste de regressão:** os próprios casos listados.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/application-map src/infra/application-map` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map --reporter=verbose` → passam, e cada ID acima aparece na lista.

### I-1 (Importante) — O retorno ignora o limite e traz a filha sem o pai (task_02 · 02.3)
- **Onde:**
  - `packages/api/src/application/application-map/restorableItems.ts:10` — só verifica se o pai foi pedido, não se voltou
  - `packages/api/src/application/application-map/restorableItems.ts:14` — o mesmo para as pontas
  - `packages/api/src/application/application-map/restorableItems.ts:15` — o rótulo da conexão recusada é o ID
  - `packages/api/src/application/application-map/planMapChanges.ts:47` — recupera sem conferir 300 e 600
- **Contra:** REQ-012, BR-10.
- **Problema:** sonda: P e a filha C saíram juntas, e depois saiu GP, pai de P. Ao pedir P de volta, P é recusado e C volta, dentro de um pai removido, sem aparecer em nível nenhum. Em outra sonda, com 300 entidades ativas, a recuperada entrou como a 301ª.
- **Correção esperada:** a recusa se propaga às descendentes e às conexões; os limites valem no retorno; o rótulo da conexão é "Origem → Destino".
- **Teste de regressão:** V-01l e V-01g ampliados com esses dois casos, e V-04g.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/application-map/removalRules.test.ts src/application/application-map/planMapLimits.test.ts` → passa, com esses casos listados.

### I-2 (Importante) — Alterar uma conexão sem mudar nada gera revisão (task_02 · 02.2)
- **Onde:**
  - `packages/api/src/application/application-map/planMapChanges.ts:120` — só verifica se algum campo veio preenchido
- **Contra:** BR-08.
- **Problema:** sonda: repetir o protocolo atual criou uma revisão. A versão sobe e pode causar um conflito falso para outra pessoa.
- **Correção esperada:** comparar o antes e o depois, como já é feito para entidades.
- **Teste de regressão:** V-02d com entidade e com conexão.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-apply.test.ts` → passa, com V-02d listado.

### I-3 (Importante) — Conexões aparecem por apelido ou ID em vez do nome (task_02 · 02.2)
- **Onde:**
  - `packages/api/src/application/application-map/planMapChanges.ts:86`
  - `packages/api/src/application/application-map/planMapChanges.ts:89`
  - `packages/api/src/application/application-map/planMapChanges.ts:90`
  - `packages/api/src/application/application-map/planMapChanges.ts:91`
  - `packages/api/src/application/application-map/planMapChanges.ts:116`
  - `packages/api/src/application/application-map/planMapChanges.ts:118`
  - `packages/api/src/infra/database/dao/application-map/drizzleMapDao.ts:88`
  - `packages/api/src/infra/database/dao/application-map/mapRevisionWriter.ts:12`
- **Contra:** REQ-004; task_02: "`label` é o nome da entidade ou 'Origem → Destino' da conexão".
- **Problema:** em "Não gravado", a pessoa lê algo como "zz — A conexão depende de referência recusada ou desconhecida: c9.". A web só traduz IDs que existem no mapa; o apelido de uma conexão recusada não existe.
- **Correção esperada:** rótulo "Origem → Destino" com nomes, inclusive de entidades recusadas no mesmo pedido; o motivo cita o nome do item de que dependia. Só uma referência que não existe continua sem nome.
- **Teste de regressão:** V-01h e V-01d com o rótulo e o motivo por nome; V-02a com o rótulo das conexões em `applied`.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/application-map/planMapChanges.test.ts` → passa, com esses casos listados.

### I-4 (Importante) — A lista de remoção inclui uma conexão que já saiu (task_04 · 04.3)
- **Onde:**
  - `packages/api/src/application/services/application-map/mapChangeService.ts:26` — calcula a lista sobre `projectChanges`
  - `packages/api/src/application/application-map/planMapChanges.ts:35` — o `after` da conexão removida continua com `removedAt` nulo
- **Contra:** REQ-008, REQ-009.
- **Problema:** sonda: "remova a ligação e a Alfa" remove a conexão na hora, mas a lista pendente ainda a mostra. A primeira confirmação responde que a lista mudou, sem ninguém ter mexido.
- **Correção esperada:** a lista é calculada sobre o que de fato ficou gravado.
- **Teste de regressão:** V-04a ampliado: um pedido remove uma conexão e a entidade dela; a lista não traz a conexão, e a primeira confirmação funciona.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-removal.test.ts` → passa, com esse caso listado.

### I-5 (Importante) — O log não traz gravadas e recusadas por motivo (task_05 · 05.3)
- **Onde:**
  - `packages/api/src/controllers/mapChatWorkerEvents.ts:3`
  - `packages/api/src/controllers/mapChatWorker.ts:43`
- **Contra:** spec §20; V-06i.
- **Problema:** a linha traz só `received`. Não dá para ver quantas operações foram gravadas nem por que as outras foram recusadas. Na falha, faltam também provedor e modelo.
- **Correção esperada:** incluir a quantidade gravada e as recusas contadas por motivo, sem nomes do mapa, além de provedor, modelo e esforço nas falhas. Os motivos do log precisam ser códigos fixos, porque alguns textos de recusa citam nomes.
- **Teste de regressão:** V-06i, com uma recusa por motivo que cita um nome.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-worker.test.ts` → passa, com V-06i listado.

### I-6 (Importante) — Limites de tamanho e de parâmetros ultrapassados (task_01, task_02, task_04, task_06, task_07, task_08)
- **Onde, tamanho:**
  - `packages/api/src/application/application-map/planMapChanges.ts:16` — arquivo com 131 linhas, função com 116
  - `packages/api/test/agent-settings.test.ts` — 109 linhas; eram 99
  - `apps/web/src/features/application-map/chat/useChatActions.ts:9` — 31 linhas
  - `apps/web/src/features/application-map/chat/useChatReading.ts:12` — 33 linhas
  - `apps/web/src/features/application-map/components/MapCanvas.tsx:24` — 31 linhas
  - `apps/web/src/features/application-map/hooks/useFigureSaving.ts:11` — 34 linhas
- **Onde, mais de 3 parâmetros:**
  - `packages/api/src/application/application-map/planReferences.ts:13`
  - `packages/api/src/application/services/application-map/mapQueryService.ts:11`
  - `packages/api/src/infra/database/dao/application-map/drizzleMapDao.ts:80`
  - `packages/api/src/infra/database/dao/application-map/mapChangeWriter.ts:8`
  - `packages/api/src/infra/database/dao/application-map/mapChangeWriter.ts:12`
  - `packages/api/src/infra/database/dao/application-map/mapChangeWriter.ts:17`
  - `packages/api/src/infra/database/dao/application-map/mapChangeWriter.ts:23`
  - `packages/api/src/infra/database/dao/application-map/mapChatRead.ts:18`
  - `packages/api/src/infra/database/dao/application-map/mapChatRequestActions.ts:46`
  - `packages/api/src/infra/database/dao/application-map/mapChatRequestActions.ts:53`
  - `packages/api/src/infra/database/dao/application-map/mapChatSubmission.ts:27`
  - `packages/api/src/infra/database/dao/application-map/mapHistoryRead.ts:8`
  - `packages/api/src/infra/database/dao/application-map/mapRemovalWriter.ts:11`
  - `apps/web/src/test/applicationMap.ts:7`
  - `apps/web/src/test/applicationMapChat.ts:10`
- **Contra:** `.claude/rules/code-standards.md`, File Size, Function and Method Size e Parameters.
- **Problema:** `planMapChanges` guarda todo o estado em variáveis compartilhadas por nove funções internas, e é onde estão quatro dos defeitos acima.
- **Correção esperada:** dividir `planMapChanges` em módulos por operação, com o estado do plano passado como objeto; trazer os demais para os limites, sem mudar o comportamento.
- **Teste de regressão:** não se aplica; os testes existentes continuam passando.
- **Conferência:** `wc -l packages/api/src/application/application-map/*.ts packages/api/test/agent-settings.test.ts` → nenhum acima de 100; os testes dos arquivos tocados → passam.

### M-1 (Menor) — Confirmar em um projeto sem mapa devolve erro interno (task_04 · 04.3)
- **Onde:**
  - `packages/api/src/infra/database/dao/application-map/drizzleMapDao.ts:30` — `map?.id ?? ""` em coluna `uuid`
- **Contra:** spec §15, pedido inexistente → `NOT_FOUND`.
- **Problema:** sonda: `Failed query: select…`, em vez de `request_not_found`.
- **Correção esperada:** recusar com `request_not_found` antes da segunda consulta.
- **Teste de regressão:** confirmar em um projeto sem mapa → `request_not_found`.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-removal.test.ts` → passa, com esse caso listado.

### M-2 (Menor) — Uma queda do GitHub vira "acesso perdido" (task_04 · 04.2)
- **Onde:**
  - `packages/api/src/application/services/application-map/mapChangeService.ts:21`
- **Contra:** REQ-016 (dizer o motivo certo).
- **Problema:** qualquer erro de `requireWrite`, inclusive `RepositoryUnavailableError` e `RepositoryRateLimitedError`, vira `access_lost`, e a pessoa é mandada conferir uma permissão que não mudou.
- **Correção esperada:** indisponibilidade e limite do GitHub viram `provider_failed`, que já tem nova tentativa automática; os demais erros de acesso continuam `access_lost`. Nada é gravado em nenhum caso. O texto da tela para `provider_failed` não pode culpar só o agente.
- **Teste de regressão:** `requireWrite` com `RepositoryUnavailableError` → o pedido volta à fila na primeira tentativa, e o mapa fica igual.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-apply-access.test.ts` → passa, com esse caso listado.

### M-3 (Menor) — A consulta repetida lê o mapa inteiro mesmo sem mudança (task_06 · 06.1)
- **Onde:**
  - `packages/api/src/application/services/application-map/mapQueryService.ts:15`
- **Contra:** task_06: "`view` compara `known` com a revisão e o layout atuais e só carrega o mapa se algo mudou".
- **Problema:** cada tela aberta lê todas as entidades, conexões e posições a cada 2 s ou 10 s, em um banco remoto, para responder `changed: false`.
- **Correção esperada:** ler primeiro só a revisão e o layout.
- **Teste de regressão:** V-08h ampliado: com `known` atual, a leitura completa do DAO não é chamada.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-view.test.ts` → passa, com esse caso listado.

### M-4 (Menor) — Mapa e nível vazios não têm orientação no canvas (task_08 · 08.1)
- **Onde:**
  - `apps/web/src/features/application-map/mapCopy.ts:9` — `EMPTY_MAP` não é usado
  - `apps/web/src/features/application-map/mapCopy.ts:10` — `EMPTY_LEVEL` não é usado
  - `apps/web/src/features/application-map/components/MapCanvas.tsx:33`
- **Contra:** REQ-026, REQ-030.
- **Problema:** abaixo de `lg`, o chat com os exemplos fica em uma gaveta fechada, e a pessoa vê só a grade vazia. Um nível interno vazio também não diz nada, em qualquer largura.
- **Correção esperada:** mostrar os dois textos, já escritos, sobre o canvas vazio.
- **Teste de regressão:** abaixo de `lg` com o mapa vazio → o texto aparece com a gaveta fechada; nível interno vazio → o texto do nível.
- **Conferência:** `pnpm --dir apps/web exec vitest run src/features/application-map/components` → passa, com esses casos listados.

### M-5 (Menor) — Código sem uso (task_02 a task_06)
- **Onde, sem nenhum uso:**
  - `packages/api/src/application/application-map/planChangeFields.ts:3` — `applyClear`
  - `packages/api/src/application/application-map/mapChatWorkerRules.ts:12` — `mapRequestExpired`
  - `packages/api/src/application/application-map/planMapChanges.ts:39` — condição que nunca é alcançada
  - `packages/api/src/infra/applicationMapComposition.ts:35` — `MapApplyInput`
  - `packages/api/src/infra/database/dao/application-map/mapPlacement.ts:19` — `snapshotPositions`
  - `packages/api/src/infra/database/dao/application-map/drizzleMapDao.ts:19` — `removedItems`
- **Onde, usado só em testes:**
  - `packages/api/src/application/application-map/connectionRules.ts:16` — `normalizeConnectionFields`
  - `packages/api/src/infra/database/dao/application-map/drizzleMapDao.ts:21` — `removalList`
  - `packages/api/src/infra/database/dao/application-map/mapChatClaimGuard.ts:12` — `hasActiveMapClaim`
  - `packages/api/src/infra/database/dao/application-map/drizzleMapChatDao.ts:30` — `messages`
- **Onde, imports e parâmetros:**
  - `packages/api/src/application/application-map/planMapChanges.ts:6`
  - `packages/api/src/application/application-map/planReferences.ts:4`
  - `packages/api/src/controllers/mapChatWorker.ts:1`
  - `packages/api/src/infra/database/dao/application-map/drizzleMapDao.ts:3`
  - `packages/api/src/infra/database/dao/application-map/drizzleMapDao.ts:16`
  - `packages/api/src/infra/database/dao/application-map/mapChatClaim.ts:1`
  - `packages/api/src/infra/database/dao/application-map/mapSnapshot.ts:1`
  - `packages/api/src/infra/database/dao/application-map/mapSnapshot.ts:3`
  - `packages/api/src/infra/database/schema/applicationMap.ts:1`
- **Contra:** `code-standards.md` (clareza); `hasActiveMapClaim` faz V-05e provar uma guarda que a produção não usa.
- **Correção esperada:** remover o que não tem uso; a gravação e V-05e usam a mesma guarda.
- **Teste de regressão:** não se aplica.
- **Conferência:** `cd packages/api && npx tsc --noEmit --noUnusedLocals --noUnusedParameters | grep -iE "application-map|applicationMap|mapChat"` → nenhuma saída.

## O que depende de você
- **Decisão:** a tela mostra só as últimas 50 mensagens da conversa. A API já entrega as anteriores por página, mas a spec não diz como vê-las. Opções: botão "Ver mensagens anteriores" agora; deixar para outra entrega. Recomendação: o botão agora, porque a API está pronta e a conversa é única por projeto.
- **Decisão:** confirme as premissas que a spec e as tarefas marcaram "para conferir na revisão": P-01 a P-07 (spec §11) e PT-01 a PT-08 (`_tasks.md`). Recomendação: aceitar como estão; nenhuma conflita com um requisito.
- **Verificação manual, só depois das correções:** com Claude Code e com Codex reais, peça para renomear uma entidade interna, mover outra para dentro dela e alterar só o protocolo de uma conexão. São os pedidos que hoje falham, e a CLI falsa não prova que o esquema é aceito.
- **Verificação manual:** faça um pedido em cada uma de duas máquinas e confira que cada uma atende o seu.

## Falhas preexistentes
Nenhuma. O aviso de lint em `useConversationScroll.ts:10` já existia e não é erro.

## Divergências entre o relatório do implementador e a evidência
- 02.2 e 02.4: "passou" → `planMapChanges.test.ts` falha hoje em V-01d. A troca dos IDs por UUID na 04.1 quebrou o teste, e ele não foi repetido.
- 02.4: "`planMapChanges.ts` abaixo de 100 linhas" → tem 131.
- Tarefas 04, 05 e 06 `completed`, com "testes atribuídos passando" → 28 dos casos dessas tarefas não existem. O próprio registro cita só V-02a, V-03a, V-03f, V-04b e V-04f.
- 05.1: "esquema fechado" → ele contradiz a leitura da resposta (B-1).
- 09.3: V-14a e V-14b instáveis → passaram na primeira tentativa nesta sessão, junto com V-13a.

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | critical | I-6 (`planMapChanges`), B-4, B-2, I-1, I-2, I-3, I-4 | task_02, task_04 | — |
| 2 | backend | high | B-1, B-3 | task_02, task_05 | 1 |
| 3 | backend | high | B-6, B-5, I-5, M-2 | task_04, task_05, task_08 | 2 |
| 4 | backend | medium | B-7 | task_04 | 1 |
| 5 | test | high | B-8 | task_02 a task_06 | 1, 2, 3, 4 |
| 6 | refactor | low | M-1, M-3, M-4, M-5, I-6 (demais) | task_01 a task_08 | 5 |

**Podem rodar em paralelo:** 4 com 2 ou com 3.

### Lote 1 — Decidir e gravar as mudanças com segurança · backend · critical

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/mapa-de-system-design/reviews/review-001.md` (I-6, B-4, B-2, I-1, I-2, I-3, I-4), a spec §15 a §17 e as regras do projeto.
> 1. **I-6, só `planMapChanges.ts`** (task_02 · 02.2) — divida em módulos por operação, com o estado do plano em um objeto e sem mudar o comportamento. Em `planMapChanges.test.ts:67`, confira a referência `second` em vez do ID gerado. Conferência: `wc -l packages/api/src/application/application-map/*.ts` → nenhum acima de 100.
> 2. **B-4** (task_04 · 04.2) — `mapChangeService.ts`, `drizzleMapDao.ts`, regras do plano: ler, planejar e calcular a remoção dentro da transação, depois do bloqueio e do `fence`; pai e pontas precisam ser entidades ativas (DEC-03, REQ-021, BR-05). O teste atual de V-03a usa uma barreira em `snapshot`; refaça a sincronização sem espera fixa. Testes: V-03d e V-03h. Conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-conflict.test.ts` → passa, com os dois listados.
> 3. **B-2** (task_02 · 02.2) — resolver o apelido do novo pai (REQ-002). Testes: V-01e e V-01f com apelidos diferentes dos IDs, e uma integração em `application-map-apply.test.ts`. Conferência: os dois arquivos passam.
> 4. **I-1** (task_02 · 02.3) — propagar a recusa no retorno e aplicar os limites (REQ-012, BR-10). Testes: V-01l, V-01g e V-04g. Conferência: `pnpm --dir packages/api exec vitest run src/application/application-map/removalRules.test.ts src/application/application-map/planMapLimits.test.ts` → passa.
> 5. **I-2** (task_02 · 02.2) — alteração sem efeito em conexão não gera revisão (BR-08). Teste: V-02d. Conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-apply.test.ts` → passa.
> 6. **I-3** (task_02 · 02.2) — rótulos "Origem → Destino" e motivos com nomes (REQ-004). Testes: V-01h, V-01d e V-02a. Conferência: `pnpm --dir packages/api exec vitest run src/application/application-map/planMapChanges.test.ts` → passa.
> 7. **I-4** (task_04 · 04.3) — lista pendente calculada sobre o que foi gravado (REQ-008). Teste: V-04a ampliado. Conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-removal.test.ts` → passa.
>
> Restrições: `requireWrite` continua fora da transação, porque consulta o GitHub; a IA roda fora do bloqueio; arquivos com até 100 linhas, funções com até 30, sem comentários e sem dependências novas.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run src/application/application-map`, `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map` e `pnpm --dir packages/api typecheck`.

### Lote 2 — Contrato e contexto da IA · backend · high

> Depois do lote 1. Leia B-1 e B-3 no relatório `reviews/review-001.md`, a spec §15 e §16 e a documentação atual de saída estruturada da OpenAI.
> 1. **B-1** (task_05 · 05.1) — `mapOutputSchema.ts`, `mapOperationSchema.ts`, `mapOperations.ts`, a regra de `parentId` no plano, `resources/agents/system-design/` e a spec §15: esquema e leitura aceitam o mesmo conjunto; nulo mantém; `clear: ["parentId"]` leva ao nível principal; `anyOf`; `clear` com `items`. Testes: V-07g e V-01j ampliados. Conferência: `pnpm --dir packages/api exec vitest run src/infra/application-map/mapOutputSchema.test.ts src/application/application-map` → passa; `grep -n "oneOf" packages/api/src/infra/application-map/mapOutputSchema.ts` → nenhuma saída.
> 2. **B-3** (task_05 · 05.2) — `mapPrompt.ts`, `mapPromptIndex.ts`: índice com nome, tipo, pai e pontas; removidos com o tipo certo (REQ-014). Teste: V-07f ampliado. Conferência: `pnpm --dir packages/api exec vitest run src/infra/application-map/mapPrompt.test.ts` → passa.
>
> Restrições: esquema com até 10 níveis; não mude a ordem dos apelidos; não use os textos "Etapa: leitura" e "Etapa: composição"; o formato das operações de criação, remoção e retorno usadas em `apps/web/e2e/fixtures/mapChatScripts.ts` continua válido.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run src/application/application-map src/infra/application-map src/infra/agents/agentInstructions.test.ts`, `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-prompt.test.ts test/application-map-worker.test.ts` e `pnpm --dir packages/api typecheck`.

### Lote 3 — Falhas do worker e da tela · backend · high

> Depois do lote 2. Leia B-6, B-5, I-5 e M-2 no relatório `reviews/review-001.md`.
> 1. **B-6** (task_05 · 05.3) — `mapChatWorker.ts`: o laço sobrevive a uma falha do banco, e o heartbeat que rejeita interrompe só aquele pedido. Espelhe `comprehensionWorkerPool.ts` e `comprehensionWorkerLease.ts`. Teste e conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-worker-failures.test.ts` → passa, sem "Unhandled Errors".
> 2. **B-5** (task_05 · 05.4; task_08 · 08.3) — `mapChatWorker.ts`, `mapOutputSchema.ts`, `apps/web/src/features/application-map/chat/failureCopy.ts`: só motivos conhecidos no banco e no log; motivo desconhecido não derruba a tela; mensagem de 1 a 4.000 caracteres. Conferência: o comando do item 1 e `pnpm --dir apps/web exec vitest run src/features/application-map/chat/RequestProgress.test.tsx` → passam, com os casos novos.
> 3. **I-5** (task_05 · 05.3) — `mapChatWorkerEvents.ts`: gravadas e recusadas por código de motivo (spec §20). Teste: V-06i. Conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-worker.test.ts` → passa, com V-06i listado.
> 4. **M-2** (task_04 · 04.2) — `mapChangeService.ts`: GitHub indisponível não é acesso perdido. Conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-apply-access.test.ts` → passa, com o caso novo.
>
> Restrições: nenhum texto da conversa ou do mapa no log; sem espera fixa nos testes; arquivos com até 100 linhas e sem comentários.
> Ao terminar, rode e mostre a saída dos comandos acima, de `pnpm --dir packages/api exec vitest run src/cli/allWorkers.test.ts`, do typecheck dos dois pacotes e do lint da web.

### Lote 4 — Posição automática · backend · medium

> Depois do lote 1. Leia B-7 no relatório `reviews/review-001.md` e PT-02 em `_tasks.md`.
> 1. **B-7** (task_04 · 04.1 e 04.4) — `mapPlacement.ts`, `drizzleMapDao.ts`: ocupação por nível e só com figuras ativas; vizinhas pelas conexões; reposicionar na criação, na recuperação e na troca de pai (REQ-023). Testes: V-09d e V-09f. Conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-apply.test.ts test/application-map-restore.test.ts` → passa, com os dois listados.
>
> Restrições: não mover figuras que já estão no nível; mover não cria revisão; `findFreeSpot` continua uma função pura.
> Ao terminar, rode e mostre a saída desse comando e de `pnpm --dir packages/api typecheck`.

### Lote 5 — Casos de teste que faltam · test · high

> Depois dos lotes 1 a 4. Leia B-8 no relatório `reviews/review-001.md`, a seção "Testes atribuídos" de `task_02.md` a `task_06.md` e a skill `software-testing`.
> 1. **B-8** (task_02 a task_06) — escreva os casos ausentes que os lotes anteriores não criaram e refaça os reduzidos ou ocos, cada um com o ID no título. V-08a a V-08d passam pelo router com serviços e PostgreSQL reais, um procedimento por vez. V-06f usa a CLI falsa que grava os argumentos. V-05j e V-06h usam prazo e relógio controlados.
>
> Se um caso novo revelar um defeito, corrija a causa e registre; não ajuste o valor esperado ao código. Restrições: arquivos de teste com até 100 linhas, sem espera fixa e sem aumentar `testTimeout`.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run src/application/application-map src/infra/application-map`, `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map --reporter=verbose` e `pnpm --dir packages/api typecheck`. Cada ID de B-8 precisa aparecer.

### Lote 6 — Ajustes pequenos e limpeza · refactor · low

> Depois do lote 5. Leia M-1, M-3, M-4, M-5 e I-6 no relatório `reviews/review-001.md`.
> 1. **M-1** (task_04 · 04.3) — `drizzleMapDao.ts`: projeto sem mapa → `request_not_found`. Conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-removal.test.ts` → passa, com o caso novo.
> 2. **M-3** (task_06 · 06.1) — `mapQueryService.ts` e o DAO: comparar a versão antes de ler o mapa. Conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-view.test.ts` → passa, com V-08h ampliado.
> 3. **M-4** (task_08 · 08.1) — mostrar `EMPTY_MAP` e `EMPTY_LEVEL` no canvas. Conferência: `pnpm --dir apps/web exec vitest run src/features/application-map/components` → passa, com os casos novos.
> 4. **M-5** (task_02 a task_06) — remover o código sem uso que ainda existir. Conferência: `cd packages/api && npx tsc --noEmit --noUnusedLocals --noUnusedParameters | grep -iE "application-map|applicationMap|mapChat"` → nenhuma saída.
> 5. **I-6, demais itens** (task_01, task_04, task_06, task_07, task_08) — trazer arquivos, funções e parâmetros listados para os limites, sem mudar o comportamento. Conferência: `wc -l packages/api/test/agent-settings.test.ts` → até 100, e os testes dos arquivos tocados passam.
>
> Ao terminar, rode o typecheck dos dois pacotes, o lint da web e os testes dos arquivos tocados. Por último, com nada mais rodando, `pnpm --dir apps/web test:e2e e2e/application-map.spec.ts e2e/application-map-navigation.spec.ts` → 3 passam.
