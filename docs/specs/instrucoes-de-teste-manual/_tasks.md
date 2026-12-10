---
schema_version: "compozy.tasks/v2"
workflow: instrucoes-de-teste-manual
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
    - from: task_01
      to: task_05
    - from: task_05
      to: task_06
    - from: task_04
      to: task_07
    - from: task_06
      to: task_07
---

# Tarefas: Aba "Teste manual" com instruções geradas e botão para abrir o projeto pronto

> **Spec:** [spec.md](spec.md) · **Data:** 2026-12-09 · **Total:** 7 tarefas, 26 mini-tarefas

## Objetivo
Ao fim da execução (e depois de correções), o Flow Dev gera sozinho as instruções de teste manual, mostra a aba "Teste manual" entre QA e Publicação e abre o projeto pronto com "Abrir para testar".

## Estado
| Tarefa | Tipo | Complexidade | Depende de | Mini-tarefas | Status |
|---|---|---|---|---|---|
| [01 — Dados das gerações (migration 0066 e DAO)](task_01.md) | backend | high | — | 3/3 | completed |
| [02 — Relatório de teste manual e skill manual-test-guide](task_02.md) | backend | medium | — | 4/4 | completed |
| [03 — Geração por sessão e conclusão no worker](task_03.md) | backend | high | 01, 02 | 4/4 | completed |
| [04 — Gatilhos da geração no worker](task_04.md) | backend | high | 4/4 | completed |
| [05 — Router manualTest e lançador do desktop](task_05.md) | backend | high | 4/4 | completed |
| [06 — Aba Teste manual na tela do trabalho](task_06.md) | frontend | medium | 05 | 4/4 | completed |
| [07 — Jornada e2e do teste manual](task_07.md) | test | medium | 04, 06 | 3/3 | completed |

**Ondas:** 1) 01 e 02 em paralelo · 2) 03 e 05 em paralelo · 3) 04 e 06 em paralelo · 4) 07.

## Como executar (controle)
Veja o progresso e a próxima mini-tarefa liberada a qualquer momento: `python3 -I .claude/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/instrucoes-de-teste-manual`.

1. **Escolha** a próxima tarefa liberada: `pending`, e todas as de que ela depende estão `completed`.
2. **Implemente** numa sessão nova: "implemente a mini-tarefa 02.1 de `task_02.md`" (ou a tarefa inteira). O implementador:
   - muda o `status` para `in_progress`;
   - marca `[x]` em cada mini-tarefa só depois de rodar o "Pronto quando" dela;
   - anota no "Registro de execução" os comandos e o resultado.
3. **Feche a tarefa:** ela passa a `completed` quando todas as mini-tarefas estão marcadas e os critérios de sucesso foram comprovados por comando. Repita a partir do passo 1 até todas as tarefas estarem `completed`.
4. **Revisão final, uma vez, depois de todas as tarefas:** "revise a feature contra a spec" com **spec-conformance**. O veredito vai para `reviews/` e para a seção "Revisão final" abaixo.
5. **Se REPROVADO:** o prompt de correção do relatório vira uma rodada de correções; depois, nova revisão final.

## Revisão final
<!-- spec-conformance appends one line per final review. -->
- 2026-12-10 · review-001 · REPROVADO (2 bloqueantes, 2 importantes, 4 menores) · high · 3 lotes · reviews/review-001.md
- 2026-12-10 · review-002 · APROVADO COM RESSALVAS (4 menores, 4 de spec) · low · 1 lote · reviews/review-002.md

## Restrições globais
- Regras de `.claude/rules/code-standards.md`: sem comentários, `.ts` até 100 linhas, funções até 30 linhas, até 3 parâmetros, sem linhas em branco dentro de funções, sem números/strings mágicos.
- Skills: `layered-backend` (backend), `trpc-nextjs` (router e consumo), `nextjs-folder-structure` (web), `e2e-environment` + `.claude/rules/e2e-testing.md` (e2e), `software-testing` (todos os testes), `skill-creator` (skill nova).
- Textos da UI e motivos em pt-BR, exatamente como na spec.
- Migration 0066 aditiva, com rollback; rodar `pnpm --dir apps/web e2e:prepare` antes do primeiro Playwright depois dela.
- Nenhum comando vindo do navegador é executado; `spawn` sem `shell: true`; sem `LD_PRELOAD` (NFR-01).
- `.claude/skills/manual-test-guide/` idêntica a `.agents/skills/manual-test-guide/`.
- Verificação proporcional (AGENTS.md): durante a tarefa, só o arquivo de teste afetado e o typecheck do pacote; suítes completas uma vez, na 07.3. Não definir `TEST_DATABASE_URL`.
- Não muda (§9): abas e aba inicial sem geração, gatilhos de Revisão/QA/Publicação/plano, `.flow-spec/` fora de commits, cópia de `.env` e `worktree:cleanup`.

## Premissas e bloqueios
- Spec sem questões em aberto (Q-01 respondida → REQ-009).
- Nome da variável do lançador dublê (`FLOW_DEV_E2E_DESKTOP_LAUNCHER_LOG`) definido aqui; a spec só diz "variável do `.env.e2e`" (task_05).
- "Sem prova automática" (§22) e qualquer verificação manual ficam fora das tarefas: a operadora faz o teste manual depois de tudo.
- Plano gerado sem etapa de aprovação prévia, a pedido da operadora ("salve e pare para minha revisão").

## Matriz de cobertura
| ID da spec | Descrição curta | Tarefa · mini-tarefa |
|---|---|---|
| REQ-001 | gatilho tarefas concluídas | 04 · 04.1 |
| REQ-002 | gatilho execução direta | 04 · 04.2 |
| REQ-003 | escolha da origem / da primeira | 03 · 03.2 |
| REQ-004 | gatilho por correção | 04 · 04.3 |
| REQ-005 | fila de no máximo um | 03 · 03.2 (dados em 01 · 01.3) |
| REQ-006 | contexto do prompt + skill | 03 · 03.1 (skill em 02 · 02.4) |
| REQ-007 | concluir pronta | 03 · 03.3 |
| REQ-008 | concluir com falha | 03 · 03.3 |
| REQ-009 | execução refeita gera de novo | 04 · 04.2 |
| REQ-010 | aba só com geração, posição | 06 · 06.4 |
| REQ-011 | sub-abas | 06 · 06.2 |
| REQ-012 | barra e Ver terminal | 06 · 06.1 |
| REQ-013 | aviso de regeneração | 06 · 06.2 |
| REQ-014 | aviso de falha com versão | 06 · 06.2 |
| REQ-015 | textos sem versão | 06 · 06.1–06.2 |
| REQ-020 | lista de passos + botão | 06 · 06.3 |
| REQ-021 | terminal com passos | 05 · 05.1–05.2 |
| REQ-022 | parada no erro | 05 · 05.1 |
| REQ-023 | VS Code | 05 · 05.2 |
| REQ-024 | espera da URL e navegador | 05 · 05.2 |
| REQ-025 | só a versão gravada | 05 · 05.3 |
| REQ-026 | pasta ausente | 05 · 05.3 / 06 · 06.3 |
| REQ-027 | preparo nulo | 02 · 02.1 / 06 · 06.3 |
| REQ-028 | botão desabilitado no pedido | 06 · 06.3 |
| §7.1 / §18 | permissões e recusa | 05 · 05.3 |
| §7.3 | conteúdo e validação | 02 · 02.1–02.2 |
| §14 / §20 | tabela, índices, constraint, rollback | 01 · 01.1 |
| §19 | logs | 03 · 03.2 e 05 · 05.3 |
| B-01, B-02 | avulsas; conjunto ilegível | 04 · 04.1 |
| B-03, B-04 | clique duplo; versão mudou | 06 · 06.3 (servidor em 05 · 05.3) |
| B-05, B-06 | sem terminal; sem code/navegador | 05 · 05.2 |
| B-07 | interrupção por limite | 03 · 03.3 |
| B-08 | modo clone | 05 · 05.3 |
| B-09 | publicação com geração em curso | 03 · 03.2 (sessão ativa, sem mudança na Publicação) |
| B-10, B-11 | ressalvas repetidas; sem geração | 04 · 04.3 |
| §9 | não muda | 06 · 06.4 (V-11), 04 |
| NFR-01 | segurança do lançador | 05 · 05.1–05.2 |
| NFR-02 | sem .env no prompt | 03 · 03.1, skill em 02 · 02.4 |
| NFR-03 | resposta em até 2 s | 05 · 05.2 (V-07c) |
| NFR-04 | acessibilidade | 06 · 06.2–06.3 |
| V-01a–g | parser | 02 · 02.1–02.2 |
| RF-01, SK-01, SK-02 | arquivos e skill | 02 · 02.3–02.4 |
| V-02a–g | gatilho PRD | 04 · 04.1–04.2 |
| V-03a–b | gatilho direta | 04 · 04.2 |
| V-04a–f | gatilho correção | 04 · 04.3 |
| V-05a–c, SV-01 | serviço e prompt | 03 · 03.1–03.2 |
| V-06a–e | step de conclusão | 03 · 03.3–03.4 |
| V-07a–g | lançador | 05 · 05.1–05.2 |
| V-08a–e, RT-01 | controller | 05 · 05.3 |
| RL-01 | lançador dublê | 05 · 05.4 |
| V-09a–g | estados da aba | 06 · 06.1–06.4 |
| V-10a–e | botão | 06 · 06.3 |
| V-11a–b | posição e aba inicial | 06 · 06.4 |
| V-12a–c | migration | 01 · 01.1 |
| DAO-01–05 | DAO | 01 · 01.2–01.3 |
| V-13 | jornada e2e | 07 · 07.2 |

## Foco de revisão
1. Passo com `$(...)` ou aspas no preparo → aparece literal no script, sem interpolação → V-07g em 05.1
2. Leitor recebe arquivo de outro id na pasta `.flow-spec/teste-manual/` → ignora → V-06b em 03.3 e RF-01 em 02.3
3. Ciclo que para duas vezes em "com ressalvas" sem nova correção → só um pedido → V-04f em 04.3
4. Tarefas concluídas por sessões avulsas, sem execução do plano → gera → V-02g em 04.1
5. Versão pronta trocada entre carregar e clicar → executa a do servidor e mostra os passos devolvidos → V-08a em 05.3 e V-10e em 06.3
