---
title: "Revisão de conformidade 002: Mapa de System Design alterado por chat com IA"
type: test
complexity: medium
verdict: REPROVADO
lotes: 2
---

# Revisão de conformidade 002: Mapa de System Design alterado por chat com IA

> **Data:** 2026-12-31 · **Escopo:** correções da review-001 e tudo o que elas tocaram, mudanças não commitadas · **Intervalo:** `a4cab7a...` árvore de trabalho
> **Spec:** `docs/specs/mapa-de-system-design/spec.md` e `task_01.md` a `task_09.md` · **Regras lidas:** `AGENTS.md`, `.claude/rules/code-standards.md`, `.claude/rules/e2e-testing.md`, restrições globais de `_tasks.md` · **Registro conferido:** `reviews/correcoes-001.md`

## Veredito: REPROVADO

Os defeitos de comportamento da review-001 foram corrigidos, com um resíduo pequeno no I-3. O que reprova é a B-8, que o próprio registro declara incompleta: 15 casos atribuídos continuam sem teste e 7 estão reduzidos. Sondas desta sessão mostraram que o código acerta na maioria desses cenários, então falta quase só escrever os testes.

A jornada V-13a falhou duas vezes no navegador, por lentidão após recarregar a página. Nada na mudança explica a falha, e por isso ela está em "O que depende de você".

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 1 | 3 | 5 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api exec vitest run src/application/application-map src/infra/application-map src/infra/agents/agentInstructions.test.ts src/application/services/projects src/cli/allWorkers.test.ts` | 19 arquivos, 111 passaram | ✅ |
| `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map test/agent-settings test/comprehension-migration.test.ts --reporter=verbose` | 24 arquivos, 96 passaram | ✅ |
| `pnpm --dir apps/web exec vitest run src/features/application-map src/lib/navigation/projectRoutes.test.ts src/features/projects/project-shell/ProjectShell.test.tsx src/features/projects/project-settings/AgentSettings.test.tsx` | 96 passaram | ✅ |
| `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` | sem erros | ✅ |
| `pnpm --dir apps/web lint` | 0 erros, 1 aviso antigo em `useConversationScroll.ts:10` | ✅ |
| `cd packages/api && npx tsc --noEmit --noUnusedLocals --noUnusedParameters`, filtrado pelos arquivos do mapa | nenhuma saída | ✅ |
| `scan_diff.py --worktree --max-lines 100` | nenhum `.ts` passou do limite por causa deste trabalho; sem testes pulados | ✅ |
| `pnpm --dir apps/web e2e:prepare` e `test:e2e e2e/application-map.spec.ts e2e/application-map-navigation.spec.ts` | V-14a e V-14b passaram; **V-13a falhou** | ❌ |
| `pnpm --dir apps/web test:e2e e2e/application-map.spec.ts` (repetição, sozinha) | **V-13a falhou** em outro passo | ❌ |
| Sondas temporárias, criadas e apagadas nesta sessão | citadas como "sonda" | — |

- A API não tem script de lint.
- A suíte completa e o build não foram rodados. A suíte fica para a Regressão, como pedido.

## Correções da review-001 conferidas

| Achado | Situação | Evidência |
|---|---|---|
| B-1 contrato da IA | ✅ corrigido | V-07g e V-01j ampliados passam; `anyOf`, `clear` com valores, nulo mantém o pai. A documentação da OpenAI aceita `minLength` e `maxLength`, que foram acrescentados |
| B-2 mover entidade | ✅ corrigido | V-01e, V-01f e a integração com apelido diferente do ID |
| B-3 nomes no índice | ✅ corrigido | `mapPromptIndex.ts:11`; V-07f. Resíduo de tamanho em M-3 |
| B-4 decisão sob o bloqueio | ✅ corrigido | `drizzleMapDao.ts` lê e planeja depois do `for update`; V-03d e V-03h com transações reais |
| B-5 erro inesperado | ✅ corrigido | `mapErrors.ts:4`, `failureCopy.ts:28`; testes de log, tamanho e tela |
| B-6 laço do worker | ✅ corrigido | `mapChatWorker.ts:24` e `:32`; testes de `claim` e de heartbeat |
| B-7 posição automática | ✅ corrigido | `mapPlacement.ts`; 11 casos V-09d e V-09f |
| B-8 testes | ❌ aberto | Vira I-1 |
| I-1 retorno, I-2 conexão igual, I-4 lista falsa, I-5 log | ✅ corrigidos | V-01g, V-01l, V-04g, V-02d, V-04a, V-06i |
| I-3 nomes nas recusas | 🟡 parcial | Vira M-1 |
| I-6 tamanho e parâmetros | ✅ corrigido | Medição por AST: nenhuma função nova acima de 30 linhas ou de 3 parâmetros |
| M-1, M-2, M-3, M-4, M-5 | ✅ corrigidos | Testes de `request_not_found`, GitHub indisponível, V-08h, `MapEmpty.test.tsx`; busca por código sem uso vazia |

## Conformidade com a spec

Os itens ✅ da review-001 cujo código não mudou continuam valendo.

| Item | Status | Evidência |
|---|---|---|
| REQ-002, REQ-006, REQ-012, REQ-021, REQ-023, BR-05, BR-08, BR-10 | ✅ | Testes acima |
| REQ-003, REQ-019 | 🟡 | Sonda confere numeração, autoria e pedido; V-02a reduzido, V-02c e V-02e ausentes; revisão repetida em M-2 |
| REQ-004 | 🟡 | V-07i passa; resta o apelido em três recusas (M-1) |
| REQ-005, REQ-016 | ✅ | V-07a, V-07b, V-06b, V-06d; testes da B-5 |
| REQ-008, REQ-009 | 🟡 | V-04b e V-04c passam; V-04a reduzido, V-04h e V-04i ausentes |
| REQ-014 | 🟡 | V-07f passa; o índice não limita os removidos (M-3) |
| REQ-015, NFR-02 | 🟡 | O código não passa ferramentas; V-06f e V-06g ausentes |
| REQ-018 | 🟡 | Sonda: aviso só depois de 2 min; V-06j ausente e máquina ocupada não testada |
| REQ-020, REQ-038 | ✅ | V-03a, V-03f, V-03g |
| REQ-026, REQ-030 | ✅ | `CanvasNotices.tsx`; `MapEmpty.test.tsx` |
| REQ-035, REQ-036, REQ-037 | 🟡 | Sonda no router com acesso real confere; V-08b, V-08c e V-08d ausentes |
| NFR-01, NFR-04 | 🟡 | Prazo e intervalos no código; V-06h e V-05j ausentes |
| DEC-01 a DEC-06 | ✅ | DEC-03 agora é cumprida |
| Não muda: Issue Author, Planejamento, Skill Human | ✅ | Uma falha do mapa não encerra mais os outros workers |
| V-13a (jornada do chat) | 🟡 | Passou na review-001 e no registro do lote 6; falhou duas vezes hoje |
| Fora de escopo | ✅ | Nada foi acrescentado |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Até 100 linhas por `.ts`, funções até 30, até 3 parâmetros (`code-standards.md`) | ✅ | `agent-settings.test.ts` com 83 linhas; medição por AST. `projectFixture`, com 4 parâmetros, já existia |
| Sem comentários, segredos ou depuração | ✅ | Scanner sem ocorrências confirmadas |
| Skills `layered-backend` e `nextjs-folder-structure` | ✅ | Camadas preservadas |
| Testes com asserção específica (tarefas) | ❌ | I-1 |

## Achados

### I-1 (Importante) — 15 casos atribuídos não existem e 7 estão reduzidos (task_04, task_05, task_06)
Continuação da B-8. Baixou de Bloqueante porque o teste que falhava foi corrigido e as sondas não acharam defeito nos cenários que cobriram.
- **Onde, casos ausentes:**
  - `packages/api/test/application-map-apply.test.ts` — V-02c, V-02e
  - `packages/api/test/application-map-conflict.test.ts` — V-03b, V-03c, V-03e
  - `packages/api/test/application-map-removal.test.ts` — V-04h, V-04i
  - `packages/api/test/application-map-worker.test.ts` — V-06f, V-06g, V-06h
  - `packages/api/test/application-map-worker-failures.test.ts` — V-05j
  - `packages/api/test/application-map-chat-read.test.ts` — V-06j
  - `packages/api/test/application-map-permissions.test.ts` — V-08b, V-08c, V-08d
- **Onde, casos reduzidos ou ocos:**
  - `packages/api/test/application-map-apply.test.ts:13` — V-02a cria uma entidade, e não 3 entidades e 3 conexões
  - `packages/api/test/application-map-apply.test.ts:26` — V-02b tem 2 entidades, e não o sistema distribuído com 7
  - `packages/api/test/application-map-removal.test.ts:12` — V-04a não tem filhas, conexões nem a fila criada no mesmo pedido
  - `packages/api/test/application-map-worker-failures.test.ts:10` — V-06b e V-06d usam um gateway falso: nenhum teste leva `AgentRunError` por `mapAgentFailure.ts`
  - `packages/api/test/application-map-worker-failures.test.ts` — V-06e não cobre o modelo recusado pela CLI
  - `packages/api/test/application-map-router.test.ts:13` — V-08a usa um controller falso: passa mesmo sem serviço e sem banco
  - `packages/api/test/application-map-chat-read.test.ts:8` — V-08e não tenta cancelar, repetir, confirmar ou descartar o pedido de outra pessoa
- **Contra:** spec §25, "V-01 a V-15 implementados e passando"; "Testes atribuídos" de `task_04.md`, `task_05.md` e `task_06.md`.
- **Problema:** permissão por papel, repositório arquivado, agente sem ferramentas, prazo e mapa de outro projeto podem quebrar sem nenhum teste acusar. Sondas desta sessão deram o resultado esperado para V-02a, V-02c, V-02e, V-03e, V-04h, V-04i, V-08a a V-08e e o limite de tempo de V-06j. Os outros não foram exercitados.
- **Correção esperada:** cada caso existe com o cenário e o resultado da tarefa, com o ID no título.
- **Teste de regressão:** os próprios casos listados.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map --reporter=verbose` → passa, e cada ID acima aparece na lista.

### M-1 (Menor) — Três recusas ainda mostram apelido ou ID em vez do nome (task_02 · 02.2)
Resíduo da I-3. É Menor porque só aparece quando o pedido usa um item já removido.
- **Onde:**
  - `packages/api/src/application/application-map/planEntityOperations.ts:16` — motivo cita `operation.parent`
  - `packages/api/src/application/application-map/planEntityOperations.ts:26` — rótulo é `operation.target`
  - `packages/api/src/application/application-map/planEntityOperations.ts:32` — motivo cita o apelido do pai
  - `packages/api/src/application/application-map/planConnectionOperations.ts:25` — rótulo é `operation.target`
  - `packages/api/src/application/application-map/planRemovalOperations.ts:37` — rótulo é o ID
- **Contra:** REQ-004; task_02: "`label` é o nome da entidade ou 'Origem → Destino' da conexão".
- **Problema:** se outra pessoa remover "Pedidos" durante o pedido, a tela diz algo como "Nova — A entidade de referência e3 não foi encontrada.". Sonda: os quatro pontos de entidade; o de conexão foi confirmado pela leitura do código.
- **Correção esperada:** usar o nome sempre que o item existir no mapa, mesmo removido. Só uma referência desconhecida continua como veio.
- **Teste de regressão:** V-01h ampliado: alterar, usar como pai e remover uma entidade já removida, e alterar uma conexão já removida → rótulo e motivo com nomes.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/application-map/planMapChanges.test.ts` → passa, com esse caso listado.

### M-2 (Menor) — Remover a mesma conexão duas vezes no pedido grava duas revisões (task_02 · 02.3)
- **Onde:**
  - `packages/api/src/application/application-map/planRemovalOperations.ts:16` — percorre os alvos sem tirar os repetidos
- **Contra:** REQ-019; BR-08 (sem mudança, sem revisão).
- **Problema:** sonda com `remove` repetido para a mesma conexão: revisões 9 e 10 para uma só remoção, e o item aparece duas vezes em "Gravado".
- **Correção esperada:** cada conexão sai uma vez por pedido.
- **Teste de regressão:** dois `remove` do mesmo alvo → uma mudança.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/application-map/removalRules.test.ts` → passa, com esse caso listado.

### M-3 (Menor) — O índice enviado à IA inclui todos os itens removidos (task_05 · 05.2)
- **Onde:**
  - `packages/api/src/infra/application-map/mapPromptIndex.ts:7` — `removed` sem limite
- **Contra:** spec §16, passo 3: "até 50 itens removidos".
- **Problema:** sonda com 80 removidos: a lista de removidos traz 50, mas o índice traz os 80, agora com nome e tipo. Como nada sai do mapa de vez, o pedido cresce sem limite.
- **Correção esperada:** o índice traz os 50 removidos mais recentes, os mesmos da outra lista.
- **Teste de regressão:** V-07f ampliado: 55 removidos → 50 no índice, os mais recentes.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/infra/application-map/mapPrompt.test.ts` → passa, com esse caso listado.

## O que depende de você
- **Decisão, V-13a:** a jornada do chat falhou nas duas execuções de hoje, sempre depois de recarregar a página no fim.
  - **Evidência:** os três pedidos terminaram certos, com 13 itens gravados, a remoção e 4 itens de volta. Na primeira falha, depois do recarregamento, o `get-session` levou 6,9 s, e a consulta conjunta que inclui a conversa, 6,7 s. As mesmas consultas tinham levado menos de 1 s no início. Na segunda, as figuras apareceram e a conversa não chegou em 5 s. A carga da máquina estava entre 10 e 13, em 8 núcleos, com outro `pnpm dev` aberto.
  - **Classificação:** não achei causa na mudança, porque a demora também atingiu o login, que não foi alterado. A causa da pausa não foi identificada. O teste já usava de 26 a 27 s de um limite de 30 s quando passava.
  - **Opções:** repetir com a máquina livre, ao fim das correções; ou dividir a jornada em duas. Recomendação: repetir primeiro e dividir se falhar de novo. Aumentar o tempo limite contraria o `AGENTS.md`.
- **Decisão, em aberto desde a review-001:** a tela mostra só as últimas 50 mensagens da conversa. Recomendação: incluir agora um botão "Ver mensagens anteriores", porque a API já está pronta.
- **Decisão, em aberto desde a review-001:** confirme as premissas P-01 a P-07 (spec §11) e PT-01 a PT-08 (`_tasks.md`). Recomendação: aceitar como estão.
- **Verificação manual:** com Claude Code e com Codex reais, peça para renomear uma entidade interna, mover outra para dentro dela e alterar só o protocolo de uma conexão. Os testes automáticos não provam que as CLIs aceitam o esquema.
- **Verificação manual:** faça um pedido em cada uma de duas máquinas e confira que cada uma atende o seu.

## Falhas preexistentes
Nenhuma. O aviso de lint em `useConversationScroll.ts:10` já existia e não é erro.

## Divergências entre o relatório do implementador e a evidência
- I-3 "corrigido" → restam cinco pontos com apelido ou ID (M-1).
- B-8 "bloqueado: cobertura exigida ainda incompleta" → confirmado. O registro não diz o que impediu a conclusão, e o lote 6 rodou mesmo dependendo dela.
- Lote 6, "3 passaram" nos e2e, com V-13a em 27,4 s → hoje a V-13a falhou duas vezes.
- Tarefas 04, 05 e 06 seguem `completed`, com casos atribuídos ausentes.

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | low | M-1, M-2, M-3 | task_02, task_05 | — |
| 2 | test | medium | I-1 | task_04, task_05, task_06 | 1 |

**Podem rodar em paralelo:** nenhum.

### Lote 1 — Nomes nas recusas, remoção repetida e tamanho do índice · backend · low

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/mapa-de-system-design/reviews/review-002.md` (M-1, M-2, M-3) e as regras do projeto.
> 1. **M-1** (task_02 · 02.2) — `planEntityOperations.ts`, `planConnectionOperations.ts`, `planRemovalOperations.ts`: usar o nome do item quando ele existir no mapa, mesmo removido (REQ-004). Teste: V-01h ampliado. Conferência: `pnpm --dir packages/api exec vitest run src/application/application-map/planMapChanges.test.ts` → passa.
> 2. **M-2** (task_02 · 02.3) — `planRemovalOperations.ts`: cada conexão sai uma vez por pedido (REQ-019). Conferência: `pnpm --dir packages/api exec vitest run src/application/application-map/removalRules.test.ts` → passa, com o caso novo.
> 3. **M-3** (task_05 · 05.2) — `mapPromptIndex.ts`: até 50 removidos no índice, os mais recentes (spec §16). Teste: V-07f ampliado. Conferência: `pnpm --dir packages/api exec vitest run src/infra/application-map/mapPrompt.test.ts` → passa.
>
> Restrições: não mude o começo dos textos de recusa, porque `mapRefusalCounts.ts` os reconhece por ele; não mude a ordem dos apelidos, porque o e2e depende dela; arquivos com até 100 linhas, funções com até 30 e sem comentários.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run src/application/application-map src/infra/application-map`, `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map` e `pnpm --dir packages/api typecheck`. Registre em `reviews/correcoes-002.md`.

### Lote 2 — Casos de teste que faltam · test · medium

> Depois do lote 1. Leia I-1 em `docs/specs/mapa-de-system-design/reviews/review-002.md`, "Testes atribuídos" de `task_04.md`, `task_05.md` e `task_06.md` e a skill `software-testing`.
> 1. **task_04** — V-02a, V-02b, V-02c, V-02e, V-03b, V-03c, V-03e, V-04a, V-04h e V-04i, com PostgreSQL real.
> 2. **task_05** — V-05j e V-06h com prazo e relógio controlados; V-06b, V-06d, V-06e, V-06f e V-06g com a CLI falsa, passando por `LocalMapAgentGateway` e `mapAgentFailure`; em V-06f, confira os argumentos gravados de Claude e de Codex.
> 3. **task_06** — V-06j com 1 min 59 s, mais de 2 min e máquina ocupada. V-08a a V-08e pelo router com `ApplicationMapController`, os três serviços e o banco reais, um procedimento por vez. Use `RepositoryAccessService` com `dao`, `permissions`, `authorization` e `github` de `test/fixture.ts`; para arquivado, troque a resposta de `fetcher`.
>
> Conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map --reporter=verbose` → passa, e cada ID de I-1 aparece.
> Se um caso novo revelar um defeito, corrija a causa e registre; não ajuste o valor esperado ao código. Se algo impedir um caso, registre qual e por quê. Restrições: arquivos com até 100 linhas, sem espera fixa e sem aumentar `testTimeout`.
> Ao terminar, rode também `pnpm --dir packages/api typecheck`. Por último, com nada mais rodando, `pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web test:e2e e2e/application-map.spec.ts e2e/application-map-navigation.spec.ts` → 3 passam. Se a V-13a falhar, repita só ela uma vez e registre os tempos. Registre tudo em `reviews/correcoes-002.md`.
