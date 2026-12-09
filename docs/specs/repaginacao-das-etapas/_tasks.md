---
schema_version: "compozy.tasks/v2"
workflow: repaginacao-das-etapas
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
      to: task_02
    - from: task_02
      to: task_03
    - from: task_01
      to: task_04
    - from: task_01
      to: task_05
    - from: task_05
      to: task_06
    - from: task_03
      to: task_07
    - from: task_04
      to: task_07
    - from: task_06
      to: task_07
---

# Tarefas: Repaginação das etapas do trabalho atribuído

> **Spec:** [spec.md](spec.md) · **Data:** 2026-12-09 · **Total:** 7 tarefas, 23 mini-tarefas
> Gerado sem a rodada de aprovação do plano, porque a pessoa operadora pediu para salvar os arquivos e parar para a revisão dela.

## Objetivo
Toda etapa do trabalho abre com uma barra fixa (estado + ações), sub-abas onde o conteúdo é longo, formulários de início em dialog e um cabeçalho compacto com "Detalhes" como última aba, provado por testes de componente e e2e de viewport em 1280×720 e 390×844.

## Estado
| Tarefa | Tipo | Complexidade | Depende de | Mini-tarefas | Status |
|---|---|---|---|---|---|
| [01 — Base: barra da etapa, sub-abas e dialog de início](task_01.md) | frontend | high | — | 4/4 | completed |
| [02 — Cabeçalho compacto e aba Detalhes](task_02.md) | frontend | medium | 01 | 3/3 | completed |
| [03 — Planejamento com barra e sub-abas](task_03.md) | frontend | high | 02 | 3/3 | completed |
| [04 — Spec, Tarefas e plano de execução na barra](task_04.md) | frontend | high | 01 | 4/4 | completed |
| [05 — Revisão com barra, sub-abas e início em dialog](task_05.md) | frontend | high | 01 | 3/3 | completed |
| [06 — QA e Publicação com barra e dialogs](task_06.md) | frontend | high | 05 | 3/3 | completed |
| [07 — Leitora, layout e2e e DESIGN.md](task_07.md) | test | medium | 03, 04, 06 | 3/3 | completed |

**Podem rodar em paralelo:** depois de 01, as trilhas 02→03, 04 e 05→06 tocam arquivos de etapa disjuntos. Todas mexem em `OperatorStages.tsx` só para montar a aba (uma linha cada); quem chegar depois resolve o conflito mantendo as duas mudanças. 06 depende de 05 porque reusa o encaixe de `StartFormDialog` com formulário e confirmação interna que 05 estabelece.

## Como executar (controle)
Veja o progresso e a próxima mini-tarefa liberada a qualquer momento: `python3 -I .claude/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/repaginacao-das-etapas`.

1. **Escolha** a próxima tarefa liberada: `pending`, e todas as de que ela depende estão `completed`.
2. **Implemente** numa sessão nova: "implemente a mini-tarefa 02.1 de `task_02.md`" (ou a tarefa inteira). O implementador:
   - muda o `status` para `in_progress`;
   - marca `[x]` em cada mini-tarefa só depois de rodar o "Pronto quando" dela;
   - anota no "Registro de execução" os comandos e o resultado.
3. **Feche a tarefa:** ela passa a `completed` quando todas as mini-tarefas estão marcadas e os critérios de sucesso foram comprovados por comando. Repita a partir do passo 1 até todas as tarefas estarem `completed`.
4. **Revisão final, uma vez, depois de todas as tarefas:** "revise a feature contra a spec" com **spec-conformance**. O veredito vai para `reviews/` e para a seção "Revisão final" abaixo.
5. **Se REPROVADO:** o prompt de correção do relatório vira uma rodada de correções; depois, nova revisão final.

## Revisão final
<!-- spec-conformance appends one line per final review -->
- 2026-12-09 · review-001 · REPROVADO (0 bloqueantes, 2 importantes) · medium · 2 lotes · reviews/review-001.md
- 2026-12-09 · review-002 · APROVADO COM RESSALVAS (2 menores) · high · 2 lotes · reviews/review-002.md

## Restrições globais
- Só frontend (`apps/web`): nenhuma procedure tRPC, tabela, migration ou estado de domínio novo (spec §4, §14).
- Rótulos visíveis e nomes acessíveis atuais mantidos (REQ-040); novos só os nomes de sub-aba, "Detalhes", "Estado e ações da etapa" e as frases marcadas "(nova)" em RN-01/RN-03/RN-04.
- Textos novos em arquivos `*Copy.ts`; nenhum texto solto em componente.
- `.agents/rules/code-standards.md`: até 100 linhas por arquivo `.ts`/`.tsx`, 30 por função, 3 parâmetros, sem comentários, sem linhas em branco dentro de funções, sem números/strings mágicos.
- Nenhuma animação nova; as existentes respeitam `prefers-reduced-motion` (NFR-03).
- Verificação durante a tarefa: `pnpm --dir apps/web exec vitest run <arquivos>` + `pnpm --dir apps/web typecheck` uma vez por mini-tarefa. E2E só nos specs afetados, depois de `pnpm --dir apps/web e2e:prepare` (skill `e2e-environment`); spec pulado não conta. Sem `test.skip`/`fixme` novos.
- Sem testes manuais nos passos: a pessoa operadora faz o teste visual dela depois de todas as tarefas (spec §22, "Sem prova automática").

## Premissas e bloqueios
Nenhum bloqueio: a spec não tem `[PRECISA ESCLARECER]` e as decisões de produto estão tomadas. S-1 e S-2 ficam fora. Premissas de tarefa estão em cada arquivo.

## Matriz de cobertura
| ID da spec | Descrição curta | Tarefa · mini-tarefa |
|---|---|---|
| REQ-001 | faixa do cabeçalho | 02 · 02.1 |
| REQ-002 | aba Detalhes por último | 02 · 02.2 |
| REQ-003 | Detalhes nunca inicial | 02 · 02.2 |
| REQ-004 | aviso de fonte alterada numa linha | 02 · 02.3 |
| REQ-005 | "não iniciado" na barra do Planejamento | 03 · 03.2 |
| REQ-010 | barra com frase, detalhe, ações | 01 · 01.1 |
| REQ-011 | lista + barra fixas | 01 · 01.1 |
| REQ-012 | mensagem e recuperação na barra | 03 · 03.2 |
| REQ-013 | sessão aguardando → Ver terminal principal | 03 · 03.1 |
| REQ-014 | confirmações mantidas | 05 · 05.2 |
| REQ-015 | ação bloqueada desabilitada + motivo | 01 · 01.1 |
| REQ-020 | formulários de início em dialog | 05 · 05.3 |
| REQ-021 | aceite fecha form e abre terminal | 05 · 05.3 |
| REQ-022 | recusa mantém dialog e valores | 05 · 05.3 |
| REQ-023 | foco volta ao gatilho | 01 · 01.4 |
| REQ-030 | sub-abas do Planejamento | 03 · 03.3 |
| REQ-031 | sub-abas de Tarefas | 04 · 04.3 |
| REQ-032 | sub-abas da Revisão | 05 · 05.2 |
| REQ-033 | sub-abas do QA | 06 · 06.2 |
| REQ-034 | sub-aba inicial por RN-02 | 01 · 01.3 |
| REQ-035 | escolha manual até o fluxo mudar | 01 · 01.2 |
| REQ-036 | tablist com setas | 01 · 01.2 |
| REQ-037 | sub-aba vazia sem erro | 04 · 04.3 |
| REQ-040 | rótulos mantidos | 07 · 07.3 |
| REQ-041 | salvar/recarregar na barra | 04 · 04.2 |
| REQ-042 | ações da sessão no cartão | 04 · 04.3 |
| REQ-043 | leitora só com ações de leitura | 07 · 07.1 |
| RN-01 | conteúdo da barra (Planejamento) | 03 · 03.1 |
| RN-02 | sub-aba inicial | 01 · 01.3 |
| RN-03 | estados vazios | 05 · 05.2 |
| RN-04 | ordem das abas + legenda Detalhes | 02 · 02.2 |
| RN-05 | selo da reivindicação | 02 · 02.1 |
| B-01 | só Planejamento → lista com Detalhes | 02 · 02.2 |
| B-02 | nova rodada devolve a Andamento | 05 · 05.2 |
| B-03 | dialog aberto durante polling | 05 · 05.3 |
| B-04 | rascunho sobrevive à troca de sub-aba | 04 · 04.2 |
| B-05 | ações quebram linha no celular | 07 · 07.2 |
| B-06 | worktree removido → barras em leitura | 06 · 06.3 |
| B-07 | falha de acesso sem abas | 02 · 02.3 |
| NFR-01 | faixa ≤ 35% e ação na viewport | 07 · 07.2 |
| NFR-02 | região da barra, aria-live, foco | 01 · 01.1 |
| NFR-03 | sem animação nova | 07 · 07.3 |
| DEC-01 | barra única via `StageTab.bar` | 01 · 01.1 |
| DEC-02 | `StartFormDialog` | 01 · 01.4 |
| DEC-03 | sub-abas com `useFlowPick` | 01 · 01.2 |
| DEC-04 | Detalhes como aba | 02 · 02.2 |
| DEC-05 | estado do plano em `useTasksTab` | 04 · 04.2 |
| DEC-06 | aceite por e2e na viewport | 07 · 07.2 |
| P-4 | DESIGN.md atualizado | 07 · 07.3 |
| §9 não muda | etapa inicial, âmbar, terminal ao iniciar, contas, arrastar | 07 · 07.3 (V-13) |
| V-01a–V-01h | barra do Planejamento | 03 · 03.1, 03.2 |
| V-02a–V-02i | barra de Tarefas e plano | 04 · 04.1–04.3 |
| V-03a–V-03g | barra da Revisão | 05 · 05.1, 05.2 |
| V-04a–V-04e | barra do QA | 06 · 06.1, 06.2 |
| V-05a | barra da Spec | 04 · 04.4 |
| V-05b–V-05g | barra da Publicação | 06 · 06.1, 06.3 |
| V-06a | foco/Esc do dialog genérico | 01 · 01.4 |
| V-06b–V-06e | dialog de início da revisão | 05 · 05.3 |
| V-06f–V-06h | dialogs de QA e publicação | 06 · 06.2, 06.3 |
| V-15a–V-15c | região da barra, ação bloqueada com motivo, frase de sessão aguardando | 01 · 01.1 |
| V-14 | sem animação nova e rótulos mantidos | 07 · 07.3 |
| V-07a–V-07d | tabela RN-02 | 01 · 01.3 |
| V-07e–V-07f | `useFlowPick` | 01 · 01.2 |
| V-07g | Plano desabilitado sem conjunto | 04 · 04.3 |
| V-07h | Rodadas vazia (Revisão) + B-02 | 05 · 05.2 |
| V-07i | Rodadas vazia (QA) | 06 · 06.2 |
| V-08a | setas trocam sub-aba | 01 · 01.2 |
| V-08b | conteúdo das sub-abas do Planejamento | 03 · 03.3 |
| V-08c | conteúdo das sub-abas de Tarefas | 04 · 04.3 |
| V-08d | conteúdo das sub-abas da Revisão | 05 · 05.2 |
| V-08e | conteúdo das sub-abas do QA | 06 · 06.2 |
| V-09a–V-09g | cabeçalho e Detalhes | 02 · 02.1–02.3 |
| V-10a–V-10f | leitora por etapa | 07 · 07.1 |
| V-11a–V-11c | `work-stage-layout.spec.ts` | 07 · 07.2 |
| V-12a | `work-accounts` | 02 · 02.3 |
| V-12b | `worktree-choice`, `route-switch` | 03 · 03.3 |
| V-12c | `task-plan`, `plan-run` | 04 · 04.3 |
| V-12d | `direct-execution-review`, `review-fix-batches` | 05 · 05.3 |
| V-12e | `qa-cycle`, `publication` | 06 · 06.3 |
| V-13 | suíte atual verde | 07 · 07.3 |

Fora das tarefas (por regra do projeto): a verificação "ficou claro" (spec §22) é o teste manual da pessoa operadora depois de todas as tarefas.

## Foco de revisão
1. Rascunho do plano sujo + troca de sub-aba ou de etapa → "Alterações não salvas" continua na barra (B-04) → teste em 04.2.
2. Início de revisão recusado pelo servidor com o dialog aberto → dialog fica aberto com valores e erro, não fecha sozinho (B-03, REQ-022) → teste em 05.3.
3. Operadora em "Rodadas" e uma nova rodada começa → sub-aba volta para "Andamento" (B-02) → teste em 05.2.
4. Trabalho com só Planejamento → lista com Planejamento + Detalhes, e Detalhes nunca inicial (B-01, REQ-003) → teste em 02.2.
5. Celular 390×844 com 3 ações e frase longa → sem rolagem horizontal e faixa ≤ 35% (B-05, NFR-01) → teste em 07.2.
