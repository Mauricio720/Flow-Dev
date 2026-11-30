---
schema_version: "compozy.tasks/v2"
workflow: correcoes-por-tipo-na-revisao
graph:
  nodes:
    - id: task_01
      file: task_01.md
    - id: task_02
      file: task_02.md
    - id: task_03
      file: task_03.md
    - id: task_04
      file: task_04.md
    - id: task_05
      file: task_05.md
    - id: task_06
      file: task_06.md
    - id: task_07
      file: task_07.md
  edges:
    - from: task_01
      to: task_03
    - from: task_02
      to: task_03
    - from: task_03
      to: task_04
    - from: task_03
      to: task_05
    - from: task_05
      to: task_06
    - from: task_04
      to: task_07
    - from: task_06
      to: task_07
---

# Tarefas: Modelo por tipo de lote nas correções da revisão

> **Spec:** [spec.md](spec.md) · **Data:** 2026-11-28 · **Total:** 7 tarefas, 22 mini-tarefas

## Objetivo
A operadora escolhe um Padrão e modelos por tipo ao iniciar a revisão, e cada lote do relatório reprovado é corrigido, um por vez, na sessão do seu tipo, com os lotes visíveis na tela.

## Estado
| Tarefa | Tipo | Complexidade | Depende de | Mini-tarefas | Status |
|---|---|---|---|---|---|
| [01 — Tabelas de labels e lotes com os DAOs](task_01.md) | backend | high | — | 3/3 | completed |
| [02 — Regras puras de lotes, escolhas, instruções e etapa](task_02.md) | backend | medium | — | 4/4 | completed |
| [03 — Início do ciclo com Padrão e escolhas por tipo](task_03.md) | backend | medium | 01, 02 | 3/3 | completed |
| [04 — Correção lote a lote no motor do ciclo](task_04.md) | backend | critical | 03 | 5/5 | completed |
| [05 — Leituras de lotes, lote da vez e Em andamento](task_05.md) | backend | medium | 03 | 2/2 | completed |
| [06 — Tela de Correções, lotes e títulos](task_06.md) | frontend | medium | 05 | 3/3 | completed |
| [07 — Jornada e2e com dois tipos até Aprovada](task_07.md) | test | medium | 04, 06 | 2/2 | completed |

**Podem rodar em paralelo:** 01 e 02 (onda 1); depois de 03, a 04 roda em paralelo com a sequência 05 → 06 (arquivos disjuntos, salvo `reviewCycleView.ts`, tocado só pela 05). A 07 fecha.

> Migration da task 01: `0063_review_fix_batches` (rollback incluído).

## Como executar (controle)
Veja o progresso e a próxima mini-tarefa liberada a qualquer momento: `python3 -I .claude/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/correcoes-por-tipo-na-revisao`.

1. **Escolha** a próxima tarefa liberada: `pending`, e todas as de que ela depende estão `completed`.
2. **Implemente** numa sessão nova: "implemente a mini-tarefa 02.1 de `task_02.md`" (ou a tarefa inteira). O implementador:
   - muda o `status` para `in_progress`;
   - marca `[x]` em cada mini-tarefa só depois de rodar o "Pronto quando" dela;
   - anota no "Registro de execução" os comandos e o resultado.
3. **Feche a tarefa:** ela passa a `completed` quando todas as mini-tarefas estão marcadas e os critérios de sucesso foram comprovados por comando. Repita a partir do passo 1 até todas as tarefas estarem `completed`.
4. **Revisão final, uma vez, depois de todas as tarefas:** "revise a feature contra a spec" com **spec-conformance**. O veredito vai para `reviews/` e para a seção "Revisão final" abaixo.
5. **Se REPROVADO:** o prompt de correção do relatório vira uma rodada de correções; depois, nova revisão final. A feature está pronta quando a revisão final estiver APROVADO (ou APROVADO COM RESSALVAS aceito por você).

## Revisão final
- 2026-11-29 · review-001 · REPROVADO (1 bloqueante, 2 importantes, 5 menores) · high · 4 lotes · reviews/review-001.md
- 2026-11-29 · review-002 · REPROVADO (1 bloqueante, 1 importante, 4 menores) · medium · 3 lotes · reviews/review-002.md
- 2026-11-29 · review-003 · APROVADO COM RESSALVAS (1 menor) · high · 1 lote · reviews/review-003.md

## Restrições globais
- `.claude/rules/code-standards.md`: sem comentários (salvo regex/regra incomum), `.ts` ≤ 100 linhas, funções ≤ 30 linhas, ≤ 3 parâmetros, sem linhas em branco dentro de funções, constantes no lugar de números/strings mágicos.
- Skills: `layered-backend` e `trpc-nextjs` (01–05), `nextjs-folder-structure` (06), `e2e-environment` (07), `software-testing` (todas).
- Integração da API: `pnpm --dir packages/api test:integration` sem `TEST_DATABASE_URL`; durante a tarefa, só os arquivos afetados.
- Migration: próxima livre após 0060, pulando 0061 e 0062 (reservadas pelas specs #16 e #25), com rollback e journal.
- Texto do relatório (tipo, achados) é não confiável: só texto na tela, nunca na instrução, caminho ou comando (NFR-02).
- UI em pt-BR; não mudar oráculos das suítes `review-cycle-*` e `review-direct-*` além da troca `executor` → `fixes`.
- Sem testes manuais nas tarefas: P-02 (modelos reais respeitam "só o lote N") fica para o teste manual da operadora, depois de todas as etapas.

## Premissas e bloqueios
- Nenhum bloqueio: a spec não tem questões em aberto.
- Gerado sem a etapa de confirmação do plano, a pedido da operadora ("salve os arquivos e pare para minha revisão"); esta revisão dos arquivos substitui a confirmação.
- REQ-026 (correção em andamento na implantação) é coberta pelo caminho legado da task 04 (V-09a).

## Matriz de cobertura
| ID da spec | Descrição curta | Tarefa · mini-tarefa |
|---|---|---|
| REQ-001 | campo Correções no lugar de Execução | 06 · 06.1 |
| REQ-002 | Escolher por tipo com os 8 tipos | 06 · 06.1 |
| REQ-003 | preenchimento pela RN-03 | 03 · 03.3 (dados), 06 · 06.1 (tela) |
| REQ-004 | gravar Padrão + escolhas | 03 · 03.2 |
| REQ-005 | indisponível com o tipo | 03 · 03.2 |
| REQ-006 | tipo inválido/repetido/executor → inválido | 03 · 03.1 |
| REQ-007 | ler lotes da versão capturada | 02 · 02.1 (parser), 04 · 04.1 |
| REQ-008 | ordem e dependências | 02 · 02.1 |
| REQ-009–REQ-011 | escolha, sessão nova ou mensagem | 04 · 04.2 |
| REQ-012 | instrução por lote | 02 · 02.3 |
| REQ-013, REQ-014 | conclusão e próxima revisão | 04 · 04.2 |
| REQ-015 | Relatório inteiro | 02 · 02.1/02.3, 04 · 04.1 |
| REQ-016 | sessão encerrada → nova | 04 · 04.3 |
| REQ-017 | lotes por rodada | 05 · 05.1, 06 · 06.2 |
| REQ-018 | título com lote | 06 · 06.3 |
| REQ-019 | Em andamento com agente do lote | 05 · 05.2 |
| REQ-020 | Correções no resumo | 06 · 06.2 |
| REQ-021 | sessão por tipo e terminal | 06 · 06.3 |
| REQ-022, REQ-023 | falha e retry do lote | 04 · 04.3 |
| REQ-024 | ressalvas com lotes | 04 · 04.4 |
| REQ-025 | encerrar sessões no fim | 04 · 04.4 |
| REQ-026 | ciclos antigos | 04 · 04.5 |
| RN-01–RN-03 | tipos, resolução, padrões | 02 · 02.2 |
| RN-04 | lotes legíveis | 02 · 02.1 |
| RN-05, RN-06 | escolhas fixas, permissões | 06 · 06.1, 05 · 05.1 |
| RN-07 | estados do lote | 05 · 05.1, 06 · 06.2 |
| B-01 | backend, refactor, backend | 04 · 04.2 (V-05d) |
| B-02, B-03, B-04 | maiúsculas, dep para frente, dep inválida | 02 · 02.1 |
| B-05 | pergunta pausa | 04 · 04.5 (V-09b) |
| B-06 | versão capturada | 04 · 04.1 (V-06c) |
| B-07 | reinício do worker | 04 · 04.3 (V-07e) |
| B-08 | ressalvas "Nenhuma correção." | 04 · 04.4 (V-08b) |
| B-09 | `lote` errado | 02 · 02.4, 04 · 04.3 |
| B-10 | sessão encerrada entre rodadas | 04 · 04.3 (V-07f) |
| NFR-01, NFR-04 | mesmo passo; uma sessão por vez | 04 · 04.2 (V-05b), 01 · 01.1 (V-05f) |
| NFR-02 | texto não confiável | 02 · 02.1 (V-01i), 06 · 06.2 (V-12d) |
| NFR-03 | acessibilidade do disclosure | 06 · 06.1 (V-11b) |
| §9 não muda | regressão #9/#22, conta, requestKey, exclusão | 04 · 04.5 (V-09c), 01 · 01.3 (V-10a) |
| §14 | tabelas e migration | 01 · 01.1 |
| §19 | eventos de log | 04 · 04.1/04.3 |
| V-01a–i | parser | 02 · 02.1 |
| V-02a–e | escolhas | 02 · 02.2 |
| V-03a–e | instruções e motivo | 02 · 02.3 |
| V-03f–h | leitor de etapa | 02 · 02.4 |
| V-04a–b | start no serviço | 03 · 03.2 |
| V-04c–e | contrato | 03 · 03.1 |
| V-04f | padrões na leitura | 03 · 03.3 |
| V-05a–d | fluxo de lotes | 04 · 04.2 |
| V-05f | índice parcial | 01 · 01.1 |
| V-06a, V-06c | plano / captura | 04 · 04.1 |
| V-06b | tipo fora da lista | 04 · 04.2 |
| V-07a–f | falha e retry | 04 · 04.3 |
| V-08a–c | ressalvas e parada | 04 · 04.4 |
| V-09a–c | legado e regressão | 04 · 04.5 |
| V-10b | migration/rollback | 01 · 01.1 |
| V-10c–e | DAO | 01 · 01.2 |
| V-10a, V-10f, V-10g | cascata, troca, skip | 01 · 01.3 |
| V-11a–e | formulário | 06 · 06.1 |
| V-12a–b | view do ciclo | 05 · 05.1 |
| V-12c | Em andamento | 05 · 05.2 |
| V-12d–e | lotes e resumo | 06 · 06.2 |
| V-12f–h | títulos e sessão | 06 · 06.3 |
| V-13a–b | jornada e2e | 07 · 07.2 |

## Foco de revisão
1. Sessão grava `lote: 3` na vez do lote 2 → falha do lote 2, nada avança → V-07b em 04.3
2. "Parar" chega entre o fim de um lote e o `advanceBatch` → revisão desatualizada, nada avança → V-10f em 01.3 e V-08c em 04.4
3. Relatório regravado no checkout depois da captura → lotes da versão capturada → V-06c em 04.1
4. Achados com HTML ou `$(...)` → texto literal, fora da instrução → V-01i em 02.1, V-12d em 06.2
5. Padrões do próximo ciclo lendo label `chosen = false` (`database`) → ignorado → V-02e em 02.2
