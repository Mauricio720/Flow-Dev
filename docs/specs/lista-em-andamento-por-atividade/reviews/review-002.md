# Revisão de conformidade 002: Lista "Em andamento" por atividade (Issue #19)

> **Data:** 2026-11-27 · **Escopo:** feature inteira, reconferindo as correções da review-001 e tudo o que elas tocaram · **Intervalo:** mudanças não commitadas sobre `HEAD` (`e1c4b9c`), só os arquivos desta feature
> **Spec:** `docs/specs/lista-em-andamento-por-atividade/spec.md`, `_tasks.md`, `task_01.md`…`task_05.md`, `reviews/review-001.md`
> **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, as skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment` e `software-testing`

## Veredito: APROVADO COM RESSALVAS

As seis correções pedidas na review-001 (I-1 e M-1 a M-5) estão no código, e as suítes completas, o typecheck, o lint e o e2e V-10a passam. O único achado importante (cursor que virava erro 500) foi resolvido e tem teste. Sobraram dois achados menores e as duas questões de spec da review-001, que dependem de decisão da pessoa usuária.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 0 | 0 | 2 | 2 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `scan_diff.py --repo . --worktree --max-lines 100` | nenhum arquivo da feature acima de 100 linhas; as "asserções removidas" de `AssignedWork.test.tsx` são as que foram para `AssignedWorkActive.test.tsx` sem mudança (conferido linha a linha); `terminal-open.test.ts` (102) é de outra atividade, alterado às 11:46, antes desta feature | — |
| `vitest run --config vitest.integration.config.ts` nos 7 arquivos tocados (`assigned-work-paging`, `-task-progress`, `-activity`, `-order`, `-progress`, `-queries`, `review-cycle-shell-writes`) | exit 0 · 21 passed | ✅ |
| `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work` | exit 0 · 82 arquivos, 467 testes | ✅ |
| `pnpm --dir packages/api test:integration` (sozinha, uma vez) | exit 0 · 223 arquivos (2 pulados), 968 testes (5 pulados) | ✅ |
| `pnpm --dir packages/api test` | exit 0 · 147 arquivos, 934 testes | ✅ |
| `pnpm --dir apps/web test` | exit 0 · 131 arquivos, 710 testes | ✅ |
| `pnpm typecheck` | exit 0 | ✅ |
| `pnpm lint` | exit 0 | ✅ |
| `pnpm --dir apps/web e2e:prepare` + `test:e2e e2e/active-work.spec.ts` | exit 0 · 1 passed, 0 skipped, sem `fixme` | ✅ |
| `pnpm build` | não rodado: as correções não tocam rotas nem configuração de build | — |

A integração passou na primeira rodada. Rodei-a sem nada em paralelo, como a review-001 recomendou. Com a reversão da M-5, o teste intermitente original de `review-cycle-shell-writes.test.ts` voltou ao estado de `HEAD`, e passou nas duas execuções desta revisão.

## Conferência das correções da review-001

| Achado | Status | Evidência |
|---|---|---|
| I-1: cursor malformado → 500 | ✅ corrigido | `assignedWorkReader.ts:17-18,55-67`: `activeKey` exige `id` UUID e `activityAt` no formato de texto `timestamptz` (até 6 casas e fuso), com data e hora reais (`validActivityAt` faz a ida e volta pelo `Date`). Também cobre a posição ausente (`!key`), que antes também quebrava. Os microssegundos são preservados (V-02c passa). `assigned-work-paging.test.ts` passou a recusar `"2026"` e `id: "x"` com `BAD_REQUEST`/`invalid_cursor`. Revertendo a validação, os dois casos voltam a dar 500, então o teste falha pelo motivo certo |
| M-1: `AssignedWork.test.tsx` com 116 linhas | ✅ corrigido | dividido em `AssignedWork.test.tsx` (72, fila) e `AssignedWorkActive.test.tsx` (61, lista); UT-028, UT-078, troca de filtro e V-05h iguais aos de antes |
| M-2: auxiliares com mais de 3 parâmetros | ✅ corrigido | `assigned-activity-support.ts:20,51` recebem objeto; os 13 chamadores foram ajustados |
| M-3: `manifestInvalid` a cada polling | ✅ corrigido | `taskSetProgressReads.ts:15,49-54`: `Set` com a chave `taskId:artifactId:version`, como o `TaskSetLoader.reportInvalid` |
| M-4: alerta antigo depois da recuperação | ✅ corrigido | `activeState.ts` `applyRefreshed` limpa `failure` só com `busy: false`. Testes: V-09b com os dois casos (`activeState.test.ts`) e "clears the initial failure when polling recovers the list" (`ActiveWorkPolling.test.tsx:54`), pelo DOM. V-08g continua provando que a falha de uma ação explícita aparece |
| M-5: laço de tentativas em teste da Issue #9 | ✅ revertido | `review-cycle-shell-writes.test.ts` idêntico a `HEAD` (`git status` limpo); a causa ficou registrada como pendência da Issue #9 no log da task_01 |

## Conformidade com a spec

Nada mudou nos itens que a review-001 marcou ✅: rodei de novo os testes de cada um (REQ-001 a REQ-013, RN-01 a RN-04, B-01 a B-07, NFR-01 a NFR-04, DEC-01 a DEC-03, as US e os itens de §9), e todos passam. Mudaram estes:

| Item | Status | Evidência |
|---|---|---|
| §15 "cursor que não decodifica → `invalid_cursor`" | ✅ (antes 🟡) | ver I-1 acima |
| REQ-012 (falha periódica silenciosa; erro só em ação explícita) | ✅ | o comportamento continua igual e agora o alerta também some quando a lista se recupera (M-4) |
| §19 Observabilidade | ✅ | um registro por versão do manifesto ilegível (M-3) |
| §24 Definição de pronto | 🟡 | todos os gates passam; a spec continua sem as atualizações da execução (S-2) |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Sem comentários (`code-standards.md:5`) | ✅ | |
| Máx. 100 linhas por arquivo (`code-standards.md:39`; `_tasks.md`) | ✅ | maior arquivo da feature: `useActiveWork.test.tsx`, com 100 |
| Funções ≤ 30 linhas, ≤ 3 `if` encadeados | ✅ | |
| Até 3 parâmetros (`code-standards.md:154`) | ✅ | |
| Números e textos mágicos em constantes (`code-standards.md`, "Magic Numbers") | 🟡 | `assignedWorkReader.ts:64` (M-6) |
| Camadas, tRPC e placement | ✅ | a validação do cursor continua no serviço; a entrada do procedimento não mudou |
| Não aumentar timeouts nem afrouxar testes (`AGENTS.md`) | ✅ | o laço da M-5 foi removido |
| Sem dependências novas | ✅ | |

## Achados

### task_01 · 01.2 (correção I-1)

#### M-6 (Menor) — Limites do validador de data sem nome
- **Onde:** `packages/api/src/application/services/assigned-issues/assignedWorkReader.ts:64`: "`match[1]!.startsWith("0000") || Number(match[4]) > 15 || Number(match[5] ?? 0) > 59`".
- **Contra:** `code-standards.md`, seção "Magic Numbers and Strings".
- **Problema:** `15` (maior hora de fuso que o Postgres aceita), `59` e `"0000"` aparecem soltos, e o leitor precisa deduzir o que cada um quer dizer. O comportamento está certo.
- **Correção esperada:** constantes nomeadas (`MAX_OFFSET_HOURS`, `MAX_OFFSET_MINUTES`, `YEAR_ZERO`) ou um auxiliar `validOffset(match)`. Opcional: mover `validActivityAt` e as duas regex para um arquivo próprio (`activeCursorKey.ts`), o que deixa o serviço só com a orquestração.

### Registro das tarefas

#### M-7 (Menor) — As correções I-1 e M-1 a M-4 não foram registradas nos logs das tarefas
- **Onde:** `task_01.md` só tem as entradas "Correção M-5" e "Verificação E2E da correção". `task_01.md` (I-1, M-2), `task_02.md` (M-3), `task_03.md` (M-1) e `task_04.md` (M-4) não têm nenhuma entrada depois da review-001.
- **Contra:** o passo 2 de "Como executar" no `_tasks.md`: registrar comandos, resultados e desvios no Registro de execução.
- **Problema:** o código está correto, mas o histórico das tarefas não conta o que mudou depois da review nem quais comandos provaram cada correção.
- **Correção esperada:** uma linha por correção no log da tarefa dona, com o arquivo, o teste novo e o comando executado.

## Atualizações de spec a discutir

Continuam abertas desde a review-001, porque `spec.md` não foi alterada (última modificação 10:44, ainda "Em revisão" e com uma única entrada no Histórico):

- **S-1 — RN-02 não traz as condições de existência das abas da página.** Na página, a aba Revisão só existe com o conjunto de tarefas legível, e as abas Tarefas e Spec só com o planejamento aprovado (`OperatorStages.tsx:41-42`). `workStageRule` segue a RN-02 como está escrita. Por isso, depois de um replanejamento com spec ou tarefas já capturadas, a lista mostra "Tarefas · Em andamento" enquanto a página mostra o Planejamento aguardando a pessoa. A decisão é entre incluir essas condições na RN-02 (e no `workStageRule`) ou aceitar a diferença.
- **S-2 — Premissas da execução fora da spec.** Faltam na spec: o vocabulário por identidade em "Do projeto" (P-03), a frase de revisão com falha sem o motivo (P-04), a recarga com `min(n, 50)` itens e 20 com a lista vazia (P-01/P-02), `ActiveCounts` sem depender do filtro e, agora, o formato aceito no cursor (texto `timestamptz` + UUID).

## Divergências entre o relatório do implementador e a evidência

- Os logs das tarefas não registram as correções I-1 e M-1 a M-4 (M-7). Todas foram conferidas no código e nos testes desta sessão.
- Nenhuma outra: as mini-tarefas `[x]` têm os "Pronto quando" passando e a verificação E2E registrada na task_01 se reproduziu.

## Prompt de correção

> Ressalvas opcionais; nenhuma bloqueia a entrega. Se forem aplicadas, nesta ordem:
> 1. **M-6** — `packages/api/src/application/services/assigned-issues/assignedWorkReader.ts:64`: troque `15`, `59` e `"0000"` por constantes nomeadas (ou extraia `validActivityAt` com as regex para `activeCursorKey.ts`), sem mudar o comportamento.
> 2. **M-7** — registre no Registro de execução de `task_01.md` (I-1, M-2), `task_02.md` (M-3), `task_03.md` (M-1) e `task_04.md` (M-4) o que mudou, o teste novo e o comando que passou.
> 3. **S-1/S-2** — só com decisão da pessoa usuária: atualizar `spec.md` (RN-02, §15 e Histórico).
>
> Restrições: `.agents/rules/code-standards.md`; não altere oráculos de teste.
> Ao terminar, rode e mostre: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/assigned-work-paging.test.ts` e `pnpm --dir packages/api typecheck`.
