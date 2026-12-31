---
title: "Revisão de conformidade 003: Mapa de System Design alterado por chat com IA"
type: test
complexity: low
verdict: APROVADO COM RESSALVAS
lotes: 1
---

# Revisão de conformidade 003: Mapa de System Design alterado por chat com IA

> **Data:** 2026-12-31 · **Escopo:** correções da review-002 e tudo o que elas tocaram, mudanças não commitadas · **Intervalo:** `a4cab7a...` árvore de trabalho
> **Spec:** `docs/specs/mapa-de-system-design/spec.md` e `task_01.md` a `task_09.md` · **Regras lidas:** `AGENTS.md`, `.claude/rules/code-standards.md`, `.claude/rules/e2e-testing.md`, restrições globais de `_tasks.md` · **Registro conferido:** `reviews/correcoes-002.md`

## Veredito: APROVADO COM RESSALVAS

Os quatro achados da review-002 foram corrigidos e conferidos. Todos os testes passaram, inclusive a jornada V-13a, que tinha falhado na revisão anterior.

Resta um achado Menor: quatro casos atribuídos ainda não provam tudo o que a tarefa descreve. Uma sonda mostrou que o código acerta nos quatro.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 0 | 1 | 5 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api exec vitest run src/application/application-map src/infra/application-map src/infra/agents/agentInstructions.test.ts src/application/services/projects src/cli/allWorkers.test.ts` | 122 passaram | ✅ |
| `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map test/agent-settings test/comprehension-migration.test.ts --reporter=verbose` | saída 0, nenhuma falha | ✅ |
| `pnpm --dir packages/api typecheck` | sem erros | ✅ |
| `tsc --noUnusedLocals --noUnusedParameters`, nos arquivos do mapa | nenhuma saída | ✅ |
| `scan_diff.py --worktree --max-lines 100` e medição por AST na API | nenhum `.ts`, função ou lista de parâmetros passou do limite por causa deste trabalho | ✅ |
| `pnpm --dir apps/web e2e:prepare` e `test:e2e e2e/application-map.spec.ts` | V-13a passou em 28,3 s | ✅ |
| Sonda temporária, criada e apagada nesta sessão | citada em M-1 | — |

- **Reaproveitado da review-002, porque nenhum arquivo de `apps/web/src` ou `apps/web/e2e` mudou depois dela:** 96 testes da web, typecheck e lint da web, e os e2e V-14a e V-14b.
- A API não tem script de lint.
- A suíte completa e o build não foram rodados. A suíte fica para a Regressão, como pedido.

## Correções da review-002 conferidas

| Achado | Situação | Evidência |
|---|---|---|
| I-1 casos ausentes e reduzidos | ✅ corrigido | Os 15 ausentes e os 7 reduzidos aparecem na lista e passam. Router, serviços, `RepositoryAccessService` e banco são reais; só o GitHub e a CLI são falsos |
| M-1 nomes nas recusas | ✅ corrigido | `planLabels.ts:11`; V-01h com item removido, item do tipo errado e referência desconhecida |
| M-2 remoção repetida | ✅ corrigido | `planRemovalOperations.ts:16`; V-01k e um caso com PostgreSQL |
| M-3 índice com todos os removidos | ✅ corrigido | `mapPromptIndex.ts` e `mapPrompt.ts` usam a mesma lista de até 50; V-07f com 0, 49, 50, 51 e 55 |

O lote 2 alterou código de produção de propósito, para ver os testes falharem, e o restaurou. Reli esses arquivos: os rastreados pelo git estão sem diferença, e os do mapa estão como na revisão anterior, fora as correções acima.

## Conformidade com a spec

Os itens ✅ das revisões anteriores cujo código não mudou continuam valendo.

| Item | Status | Evidência |
|---|---|---|
| REQ-003, REQ-019, REQ-020 | ✅ | V-02a, V-02b, V-02c, V-02e, V-03a, V-03b, V-03c |
| REQ-004 | ✅ | V-01h, V-03b, V-07i |
| REQ-008, REQ-009 | ✅ | V-04a, V-04b, V-04c, V-04h, V-04i, com duas confirmações simultâneas |
| REQ-014 | ✅ | V-07f |
| REQ-015, NFR-02 | ✅ | V-06f confere os argumentos de Claude e de Codex; V-06g |
| REQ-016 | ✅ | V-06b, V-06c, V-06d, V-06e e V-05j pela CLI falsa |
| REQ-018 | ✅ | V-06j com 1 min 59 s, 2 min, mais de 2 min e máquina ocupada |
| REQ-021 | ✅ | V-03d no serviço e V-03e no banco |
| REQ-035, REQ-036, REQ-037 | ✅ | V-08a a V-08e, um procedimento por caso |
| NFR-01, NFR-04 | ✅ | V-06h e V-05j |
| V-07c, V-08f, V-09e, V-09g | 🟡 | O código confere; o teste é parcial (M-1) |
| V-13a, V-14a, V-14b | ✅ | Passaram; a V-13a com pouca folga |
| DEC-01 a DEC-06, "não muda", fora de escopo | ✅ | Sem mudança desde a review-002 |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Limites de arquivo, função e parâmetros (`code-standards.md`) | ✅ | Medição desta sessão |
| Sem comentários, segredos ou depuração | ✅ | Scanner sem ocorrências confirmadas |
| Skill `layered-backend` | ✅ | O nome do item saiu para `planLabels.ts`, sem mudar as camadas |
| Testes sem espera fixa e sem aumento de prazo | ✅ | V-06h usa relógio falso; V-05j encurta o prazo do agente, não o do teste |

## Achados

### M-1 (Menor) — Quatro casos atribuídos não provam o cenário inteiro (task_04 · 04.5, task_05 · 05.3, task_06 · 06.2)
O registro apontou V-07c e V-08f. V-09e e V-09g deveriam ter sido apontados já na review-001.
- **Onde:**
  - `packages/api/test/application-map-worker-output-cases.ts:13` — só a saída `question` é conferida; falta V-07c, a resposta na conversa sem revisão
  - `packages/api/test/application-map-history.test.ts:21` — o item de outro projeto só é testado no DAO; falta V-08f, o `NOT_FOUND` sem dados
  - `packages/api/test/application-map-positions.test.ts:8` — V-09e tem um movimento só, e não Ana e Bruno movendo a mesma figura
  - `packages/api/test/application-map-positions.test.ts:20` — V-09g não testa entidade removida nem um envio que mistura figura válida e inválida
- **Contra:** "Testes atribuídos" de `task_04.md`, `task_05.md` e `task_06.md`; spec §25.
- **Problema:** se o último movimento deixasse de valer, ou se um envio misto gravasse só uma parte, nenhum teste acusaria. Sonda pelo router, com serviços e banco reais: `answer` entra na conversa sem revisão; o histórico alheio dá `NOT_FOUND`; o segundo movimento vale, com `layout` 2; e o envio misto é recusado sem mudar a posição.
- **Correção esperada:** os quatro casos existem com o cenário da tarefa e o ID no título.
- **Teste de regressão:** os próprios casos.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-worker.test.ts test/application-map-history.test.ts test/application-map-positions.test.ts --reporter=verbose` → passa, com V-07c, V-08f, V-09e e V-09g listados.

## O que depende de você
- **Decisão, V-13a:** passou hoje em 28,3 s, e o registro do lote 2 marca 28,9 s, com limite de 30 s. Na review-002 ela falhou duas vezes, por lentidão que não consegui explicar pela mudança. Opções: aceitar como instável; ou dividir a jornada em duas, criar o mapa e remover e trazer de volta. Recomendação: dividir, porque com essa folga ela tende a falhar em máquina carregada.
- **Decisão, em aberto desde a review-001:** a tela mostra só as últimas 50 mensagens da conversa. Recomendação: incluir agora um botão "Ver mensagens anteriores", porque a API já está pronta.
- **Decisão, em aberto desde a review-001:** confirme as premissas P-01 a P-07 (spec §11) e PT-01 a PT-08 (`_tasks.md`). Recomendação: aceitar como estão.
- **Verificação manual:** com Claude Code e com Codex reais, peça para renomear uma entidade interna, mover outra para dentro dela e alterar só o protocolo de uma conexão. Os testes automáticos não provam que as CLIs aceitam o esquema.
- **Verificação manual:** faça um pedido em cada uma de duas máquinas e confira que cada uma atende o seu.

## Falhas preexistentes
Nenhuma. O aviso de lint em `useConversationScroll.ts:10` já existia e não é erro.

## Divergências entre o relatório do implementador e a evidência
- O registro diz que V-08k não tem teste do mapa com o ID no título. É verdade, mas o cenário está coberto em `readAccessGate.test.ts`, por "checks the repository once…" e "returns and caches the archived state". Não é achado.
- V-15a, V-15b e V-15c também não trazem o ID, e estão cobertos pelos três casos de `application-map-migration.test.ts`.
- O restante do registro confere.

## Prompt de correção

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | test | low | M-1 | task_04, task_05, task_06 | — |

**Podem rodar em paralelo:** nenhum; há um lote só.

### Lote 1 — Quatro casos de teste parciais · test · low

> Leia M-1 em `docs/specs/mapa-de-system-design/reviews/review-003.md`, "Testes atribuídos" de `task_04.md`, `task_05.md` e `task_06.md` e a skill `software-testing`.
> 1. **V-07c** (task_05 · 05.3) — em `application-map-worker-output-cases.ts`: saída `answer` pelo worker → a mensagem entra na conversa, sem revisão e sem mudar o mapa.
> 2. **V-08f** (task_06 · 06.2) — em `application-map-history.test.ts`, pelo `realCaller` de `application-map-router-support.ts`: histórico de um item de outro projeto → `NOT_FOUND`, sem o nome do item no erro.
> 3. **V-09e** (task_04 · 04.5) — em `application-map-positions.test.ts`: Ana e depois Bruno movem a mesma figura → vale a última posição, `layout` vai a 2 e não há revisão.
> 4. **V-09g** (task_04 · 04.5) — no mesmo arquivo: envio com uma figura válida e uma removida, e outro com uma válida e uma de outro projeto → recusados, e a posição da válida não muda.
>
> Conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-worker.test.ts test/application-map-history.test.ts test/application-map-positions.test.ts --reporter=verbose` → passa, com os quatro IDs listados.
> Restrições: não altere código de produção. Se um caso revelar um defeito, corrija a causa e registre. Arquivos com até 100 linhas, sem comentários e sem espera fixa. Não precisa de e2e.
> Ao terminar, rode também `pnpm --dir packages/api typecheck` e registre em `reviews/correcoes-003.md`.
