---
schema_version: "compozy.tasks/v2"
workflow: clareza-do-qa-e-bugs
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
  edges:
    - from: task_01
      to: task_02
    - from: task_02
      to: task_03
    - from: task_03
      to: task_04
    - from: task_04
      to: task_05
    - from: task_04
      to: task_06
    - from: task_05
      to: task_06
---

# Tarefas: Clareza do relatório de QA e dos bugs

> **Spec:** [spec.md](spec.md) · **Data:** 2026-12-09 · **Total:** 6 tarefas, 14 mini-tarefas
> Arquivos gerados sem aprovação prévia do plano, a pedido da operadora ("salve os arquivos e pare para minha revisão").

## Objetivo
Cada rodada do QA abre com veredito, contagens de bugs e resumo, com o relatório recolhido, e a nova sub-aba Bugs mostra os bugs do ciclo com detalhes e capturas ampliáveis.

## Estado
| Tarefa | Tipo | Complexidade | Depende de | Mini-tarefas | Status |
|---|---|---|---|---|---|
| [01 — Leitores de relatório e de bug e regras do prompt](task_01.md) | backend | medium | — | 3/3 | completed |
| [02 — Captura das imagens dos bugs no registro da rodada](task_02.md) | backend | high | 01 | 2/2 | completed |
| [03 — Resumo e bugs na leitura do QA](task_03.md) | backend | high | 02 | 3/3 | completed |
| [04 — Resumo da rodada e relatório recolhido](task_04.md) | frontend | medium | 03 | 2/2 | completed |
| [05 — Sub-aba Bugs com cartões e capturas](task_05.md) | frontend | medium | 04 | 2/2 | completed |
| [06 — Jornadas ponta a ponta do QA](task_06.md) | test | medium | 04, 05 | 2/2 | completed |

**Podem rodar em paralelo:** nenhuma de forma segura. 02 e 03 mexem no mesmo DAO (`bugVersionsAt` nasce na 02 e é usado na 03); 04 e 05 dividem `qaContract.ts`, `qaCopy.ts` e `qaBugModel.ts`. A 01.3 (prompt) é independente do resto e pode ser feita a qualquer momento depois de 01.1.

## Como executar (controle)
Veja o progresso e a próxima mini-tarefa liberada a qualquer momento: `python3 -I .claude/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/clareza-do-qa-e-bugs`.

1. **Escolha** a próxima tarefa liberada: `pending`, e todas as de que ela depende estão `completed`.
2. **Implemente** numa sessão nova: "implemente a mini-tarefa 02.1 de `task_02.md`" (ou a tarefa inteira). O implementador muda o `status` para `in_progress`, marca `[x]` em cada mini-tarefa só depois de rodar o "Pronto quando" e anota no "Registro de execução" os comandos e o resultado.
3. **Feche a tarefa:** `completed` quando todas as mini-tarefas estão marcadas e os critérios de sucesso foram comprovados por comando.
4. **Revisão final, uma vez, depois de todas as tarefas:** "revise a feature contra a spec" com **spec-conformance**. O veredito vai para `reviews/` e para "Revisão final".
5. **Se REPROVADO:** o prompt de correção vira uma rodada de correções; depois, nova revisão final.

## Revisão final

- 2026-12-09 · review-001 · APROVADO COM RESSALVAS (0 bloqueantes, 0 importantes, 3 menores, 4 de spec) · medium · 2 lotes · reviews/review-001.md

## Restrições globais
- Sem migration (spec §14, §20).
- `.claude/rules/code-standards.md`: sem comentários, arquivos `.ts` ≤ 100 linhas, funções ≤ 30 linhas, ≤ 3 parâmetros, sem linhas em branco dentro de funções, constantes no lugar de strings/números mágicos.
- Textos da tela em português do Brasil, exatamente como na spec (REQ-004, REQ-011, REQ-012, REQ-013, REQ-018, NFR-01).
- Skills: `layered-backend` + `trpc-nextjs` no backend; `nextjs-folder-structure` no frontend; `e2e-environment` no Playwright; `software-testing` em todos os testes.
- Verificação proporcional (AGENTS.md): por mini-tarefa só os arquivos de teste afetados e o typecheck do pacote; suítes completas, `pnpm typecheck` e `pnpm lint` uma vez ao final; Playwright só na task_06, depois de `pnpm --dir apps/web e2e:prepare`.
- Integração de `packages/api`: não definir `TEST_DATABASE_URL`; comando por arquivo `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/<arquivo>`.
- Não alterar a sub-aba Plano de QA, as rodadas da Revisão nem o pedido de correção à Execução (spec §4, §9).

## Premissas e bloqueios
Nenhum. A spec não tem questões em aberto. Ficou de fora das tarefas, de propósito, a verificação "se um modelo real segue as regras novas do prompt" (spec §22, "Sem prova automática"): é teste manual, que a operadora faz no fim.

## Matriz de cobertura
| ID da spec | Descrição curta | Tarefa · mini-tarefa |
|---|---|---|
| Regra "bug citado", B-01 | regex e deduplicação de IDs | 01 · 01.1 |
| REQ-002, REQ-003, B-04 (servidor) | extração das seções | 01 · 01.1 |
| REQ-009/REQ-014 (servidor), B-02, B-03 | leitor do documento de bug | 01 · 01.2 |
| REQ-019, REQ-020 | regras do prompt | 01 · 01.3 |
| REQ-021, B-05, B-07, regra do limite, §19 | captura das imagens dos bugs | 02 · 02.1–02.2 |
| Regra "versão de um bug numa rodada" | versão até `reviewed_at` | 02 · 02.2 / 03 · 03.1 |
| REQ-001/004/006 (dados) | `content.summary` e `content.bugs` | 03 · 03.1 |
| REQ-008, REQ-010, REQ-012, B-08 | bugs do ciclo e ordem | 03 · 03.2 |
| §18 | permissões de `qa.bugs` | 03 · 03.3 |
| REQ-001–REQ-006 (tela), rótulos §7 | resumo e relatório recolhido | 04 · 04.1–04.2 |
| §9 (não muda) | sub-aba padrão, Plano de QA | 04 · 04.2 (V-12a) / 05 · 05.1 (V-10a) |
| REQ-007, REQ-009, REQ-011, REQ-012, REQ-013 (tela) | sub-aba Bugs e lista | 05 · 05.1 |
| REQ-014–REQ-018, NFR-01, NFR-03, B-06 | cartão, galeria, diálogo | 05 · 05.2 |
| NFR-02 | uma leitura por ciclo, lazy | 03 · 03.2 / 05 · 05.1–05.2 |
| US-01–US-03 ponta a ponta | ciclo semeado | 06 · 06.1 |
| §9 + REQ-019 no ciclo real | e2e roteirizado da Issue #16 ajustado | 06 · 06.2 |
| V-01a–c, V-02a–d | | 01 · 01.1 |
| V-03a–d | | 01 · 01.2 |
| V-04a–b | | 01 · 01.3 |
| V-05d–e | | 02 · 02.1 |
| V-05a–c, V-05f | | 02 · 02.2 |
| V-06a–d | | 03 · 03.1 |
| V-07a–e | | 03 · 03.2 |
| V-08a–b | | 03 · 03.3 |
| V-09e | | 04 · 04.1 |
| V-09a–d, V-12a | | 04 · 04.2 |
| V-10a–e | | 05 · 05.1 |
| V-11a–e | | 05 · 05.2 |
| V-13a–c | | 06 · 06.1 |
| V-14a | | 06 · 06.2 |

## Foco de revisão
1. Versão de bug capturada depois do `reviewed_at` → ignorada no registro e na leitura → V-05f (02.2) e V-06b (03.1).
2. Rodada sem veredito citando um bug → não define `lastRound` → V-07d (03.2).
3. Imagem citada pelo relatório e por um bug → uma linha só e conta uma vez no limite → V-05c (02.2).
4. Valores de impacto/situação com maiúsculas e espaços → reconhecidos; desconhecidos mantidos e no fim → V-07c (03.2), V-09e (04.1).
5. Texto de bug com HTML → escapado → V-11e (05.2).
