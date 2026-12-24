---
schema_version: "compozy.tasks/v2"
workflow: trabalho-por-maquina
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
    - id: task_08
      file: task_08.md
  edges:
    - from: task_01
      to: task_02
    - from: task_02
      to: task_03
    - from: task_03
      to: task_05
    - from: task_04
      to: task_05
    - from: task_03
      to: task_06
    - from: task_04
      to: task_06
    - from: task_06
      to: task_07
    - from: task_06
      to: task_08
---

# Tarefas: Um trabalho por máquina, com troca explícita

> **Spec:** [spec.md](spec.md) · **Data:** 2026-12-24 · **Total:** 8 tarefas, 29 mini-tarefas, 92 casos de teste

## Objetivo
Com duas instâncias no mesmo banco, só a máquina dona executa cada trabalho, e a pessoa pode trazê-lo para a outra a partir do que está no GitHub, mesmo com a anterior desligada.

## Estado
| Tarefa | Tipo | Complexidade | Depende de | Mini-tarefas | Status |
|---|---|---|---|---|---|
| [01 — Migration 0075 e pasta do projeto por máquina](task_01.md) | backend | high | — | 3/3 | completed |
| [02 — Posse do trabalho conferida em todo início de execução](task_02.md) | backend | critical | 01 | 4/4 | completed |
| [03 — Ações bloqueadas fora da dona](task_03.md) | backend | high | 02 | 5/5 | completed |
| [04 — Branch do GitHub: consultar, buscar e preparar a worktree](task_04.md) | backend | high | — | 3/3 | completed |
| [05 — Abertura comum de sessão parte da branch do GitHub](task_05.md) | backend | medium | 03, 04 | 2/2 | completed |
| [06 — Trazer o trabalho para esta máquina](task_06.md) | backend | critical | 03, 04 | 6/6 | completed |
| [07 — Contenção da máquina que perdeu a posse](task_07.md) | backend | high | 06 | 2/2 | completed |
| [08 — Aviso, diálogo de troca e jornada ponta a ponta](task_08.md) | frontend | high | 06 | 4/4 | completed |

**Podem rodar em paralelo:** 01 e 04; depois 05 e 06; depois 07 e 08. Ondas: {01, 04} → {02} → {03} → {05, 06} → {07, 08}. As tasks 05 e 06 tocam `machineErrorCatalog.ts` e `taskErrors.ts`: em paralelo, use worktrees separadas ou espere conflito pequeno nesses dois arquivos.

## Como executar (controle)
Veja o progresso e a próxima mini-tarefa liberada: `python3 -I .claude/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/trabalho-por-maquina`.

1. **Escolha** a próxima tarefa liberada: `pending`, e todas as de que ela depende estão `completed`.
2. **Implemente** numa sessão nova: "implemente a mini-tarefa 02.1 de `task_02.md`" (ou a tarefa inteira). O implementador:
   - muda o `status` para `in_progress`;
   - marca `[x]` em cada mini-tarefa só depois de rodar o "Pronto quando" dela;
   - anota no "Registro de execução" os comandos e o resultado.
3. **Feche a tarefa** como `completed` quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso comprovados por comando.
4. **Revisão final, uma vez, depois de todas as tarefas:** "revise a feature contra a spec" com **spec-conformance**. O veredito vai para `reviews/` e para a seção "Revisão final".
5. **Se REPROVADO:** o prompt de correção vira uma rodada de correções; depois, nova revisão final. A feature está pronta quando a revisão estiver APROVADO, ou APROVADO COM RESSALVAS aceito por você.

Arquivos gerados sem a etapa de aprovação do plano, a pedido do usuário ("salve e pare para minha revisão").

## Revisão final
<!-- spec-conformance acrescenta uma linha por revisão. -->
- 2026-12-24 · review-001 · REPROVADO (5 bloqueantes) · critical · 4 lotes · reviews/review-001.md
- 2026-12-24 · review-002 · REPROVADO (0 bloqueantes, 1 importante) · medium · 2 lotes · reviews/review-002.md
- 2026-12-24 · review-003 · APROVADO · low · 0 lotes · reviews/review-003.md

## Restrições globais
- Antes da Regressão: só os testes criados ou alterados, os que cobrem os arquivos alterados, o e2e dos fluxos mudados, e typecheck e lint dos pacotes alterados. Suíte completa e e2e completo ficam para a etapa de Regressão, inclusive os comandos "Na Regressão" da spec §24.
- Arquivos `.ts` e classes com no máximo 100 linhas, funções com no máximo 30, até 3 parâmetros, sem comentários e sem linhas em branco dentro de funções.
- Textos da interface em português do Brasil, com as frases exatas da spec.
- Testes de integração sem `TEST_DATABASE_URL`; nunca aumentar `testTimeout`.
- Git na máquina da pessoa: nunca `reset`, `--force` ou `stash`; nunca mexer no clone de destino.
- Nenhum log ou mensagem com a URL do remoto.
- Migration 0075 registrada no journal com `when` maior que o da 0074 e em `test/databaseMigrations.ts`. Não aplicar no banco dev durante as tarefas.
- `pnpm --dir apps/web e2e:prepare` antes do primeiro Playwright depois da migration.

## Premissas e bloqueios
Nenhum bloqueio.

Confirmado por você em 2026-12-24 e registrado na spec:
- O sinal da dona usa só o relógio do banco (DEC-05). (task 06)
- A troca só é forçada quando há algo em andamento e a dona está sem sinal (REQ-010). (tasks 06 e 08)
- Depois da troca, a publicação sugere a branch padrão do GitHub como base do PR (P-05). (task 04)

Premissas seguidas, para você conferir na revisão:
1. **Revisão da execução direta:** a spec não a cita na lista de processos. As sessões dela já bloqueiam a troca; na forçada, são encerradas, e a pessoa abre uma nova sessão na nova dona. (task 06)
2. **P-02 da spec:** planejamento, edição do plano e contas também ficam bloqueados fora da dona. (task 03)

## Matriz de cobertura

### Requisitos, histórias e casos de borda
| ID da spec | Descrição curta | Tarefa · mini-tarefa |
|---|---|---|
| REQ-001 | Primeira execução assume a posse | 02 · 02.2 |
| REQ-002 | Corrida tem uma vencedora | 02 · 02.2 |
| REQ-003 | Falha antes de executar libera a posse | 02 · 02.1, 02 · 02.4 |
| REQ-004 | Ações recusadas fora da dona | 03 · 03.1, 03 · 03.2, 03 · 03.3, 03 · 03.4 |
| REQ-005 | Leitura em qualquer máquina | 03 · 03.4 |
| REQ-006 | Aviso e botão de trazer | 08 · 08.1, 03 · 03.4 |
| REQ-007 | Interromper e encerrar de outra máquina | 03 · 03.1, 03 · 03.5 |
| REQ-008 | Resposta pelo Telegram | 03 · 03.1 |
| REQ-009 | Recusa com algo em andamento | 06 · 06.2, 06 · 06.5, 08 · 08.2 |
| REQ-010 | Troca forçada sem sinal | 06 · 06.1, 06 · 06.5, 08 · 08.2 |
| REQ-011 | Avisos antes de confirmar | 06 · 06.5, 08 · 08.2 |
| REQ-012 | Buscar a branch e preparar a worktree | 04 · 04.2, 04 · 04.3, 06 · 06.5 |
| REQ-013 | GitHub falha: recusar | 04 · 04.1, 06 · 06.5 |
| REQ-014 | Branch fora do GitHub | 04 · 04.2, 06 · 06.5, 08 · 08.2 |
| REQ-015 | Divergência recusada | 04 · 04.3, 06 · 06.5 |
| REQ-016 | Continuar etapas paradas | 06 · 06.6 |
| REQ-017 | Encerrar sessões com nota | 06 · 06.3 |
| REQ-018 | Processos param em estado retomável | 06 · 06.4 |
| REQ-019 | Máquina antiga se contém | 07 · 07.1, 07 · 07.2 |
| REQ-020 | Sem worktree vira worktree | 04 · 04.2, 06 · 06.3 |
| REQ-021 | Contas voltam ao login padrão | 06 · 06.3 |
| REQ-022 | Dona mudou durante a confirmação | 06 · 06.3, 08 · 08.3 |
| REQ-023 | Pasta por pessoa e máquina | 01 · 01.3 |
| REQ-024 | Sem pasta: recusar com atalho | 06 · 06.5, 08 · 08.3 |
| REQ-025 | Abertura parte da branch do GitHub | 05 · 05.1 |
| REQ-026 | Sem branch em nenhum lugar | 05 · 05.1 |
| REQ-027 | Consulta falhou na abertura | 05 · 05.1, 05 · 05.2 |
| REQ-028 | Dona dos trabalhos existentes | 01 · 01.1 |
| REQ-029 | Pastas já configuradas | 01 · 01.1, 01 · 01.3 |
| NFR-01 | Posse na mesma transação | 02 · 02.2, 02 · 02.3 |
| NFR-02 | Limites de 10 s e 60 s | 04 · 04.1 |
| NFR-03 | Sem URL em mensagens e logs | 04 · 04.1 |
| NFR-04 | Teclado e textos | 08 · 08.2 |
| US-01 | Só a dona executa | 02 · 02.2, 03 · 03.1, 08 · 08.1 |
| US-02 | Trazer para esta máquina | 06 · 06.5, 08 · 08.2 |
| US-03 | Trazer com a dona desligada | 06 · 06.5, 07 · 07.1, 08 · 08.2 |
| US-04 | Pasta por máquina | 01 · 01.3, 06 · 06.5 |
| US-05 | Começar da branch do GitHub | 05 · 05.1, 05 · 05.2 |
| B-01 | Repetição responde sucesso | 06 · 06.5 |
| B-02 | Duas trocas ao mesmo tempo | 06 · 06.3 |
| B-03 | Sessão abre entre as fases | 06 · 06.3 |
| B-04 | Trabalho encerrado | 03 · 03.4, 06 · 06.5, 08 · 08.1 |
| B-05 | Volta a uma máquina anterior | 04 · 04.3 |
| B-06 | Item do plano encerrado pela troca | 06 · 06.6 |
| B-07 | Regressão com código não enviado | 06 · 06.6 |
| B-08 | Documento só no banco | 08 · 08.2 |
| B-09 | Mesmo caminho nas duas máquinas | 01 · 01.2 |
| B-10 | Página antiga aberta | 03 · 03.4 |
| B-11 | Dona nunca deu sinal | 06 · 06.1 |
| B-12 | Encerrar com a dona sem sinal | 08 · 08.3 |
| §9 dona e sem dona | Fluxos iguais aos de hoje | 08 · 08.1, 03 · 03.3 |
| §9 sem rede | Branch local não consulta o GitHub | 05 · 05.1 |
| §9 reinício | Sessões interrompidas podem continuar (teste existente `session-recovery`) | 07 · 07.1 |
| §9 exclusão | Excluir issue em qualquer máquina | 03 · 03.4 |
| §19 logs | `claimed`, `refused`, `transferred`, `transfer_refused`, `fenced` | 02 · 02.2, 03 · 03.1, 06 · 06.5, 07 · 07.1 |
| §14 e §20 | Migration, rollback e `MIGRATION.md` | 01 · 01.1 |

### Casos de teste (cada um com um único dono)
| Casos | Tema | Tarefa · mini-tarefa |
|---|---|---|
| V-01c, V-01d | Assumir, corrida e liberação | 02 · 02.1 |
| V-01a, V-01b | Assumir, corrida e liberação | 02 · 02.2 |
| V-01e, V-01f, V-01g | Assumir, corrida e liberação | 02 · 02.4 |
| V-02f | Ações e inserções recusadas | 02 · 02.2 |
| V-02g | Ações e inserções recusadas | 02 · 02.3 |
| V-02a | Ações e inserções recusadas | 03 · 03.1 |
| V-02b, V-02c, V-02d | Ações e inserções recusadas | 03 · 03.2 |
| V-02e, V-02h | Ações e inserções recusadas | 03 · 03.3 |
| V-02i | Ações e inserções recusadas | 03 · 03.4 |
| V-03e | Leitura, controle e nomes | 02 · 02.1 |
| V-03b, V-03c | Leitura, controle e nomes | 03 · 03.1 |
| V-03a, V-03f, V-03g | Leitura, controle e nomes | 03 · 03.4 |
| V-03d | Leitura, controle e nomes | 03 · 03.5 |
| V-04g, V-04i, V-04j | Git da troca | 04 · 04.1 |
| V-04a, V-04h, V-04k | Git da troca | 04 · 04.2 |
| V-04b, V-04c, V-04d, V-04e, V-04f, V-04l | Git da troca | 04 · 04.3 |
| V-05b, V-05c, V-05d | Condições da troca | 06 · 06.1 |
| V-05a | Condições da troca | 06 · 06.2 |
| V-05e, V-05f, V-05g | Condições da troca | 06 · 06.3 |
| V-05h, V-05i, V-05j, V-05k, V-05l | Condições da troca | 06 · 06.5 |
| V-06e, V-06g, V-06j | Efeitos e continuação | 06 · 06.3 |
| V-06d | Efeitos e continuação | 06 · 06.4 |
| V-06a, V-06b, V-06c, V-06f, V-06h, V-06i | Efeitos e continuação | 06 · 06.6 |
| V-07a, V-07d | Contenção da antiga | 07 · 07.1 |
| V-07b, V-07c | Contenção da antiga | 07 · 07.2 |
| V-08c | Pasta por máquina | 01 · 01.2 |
| V-08a, V-08b | Pasta por máquina | 01 · 01.3 |
| V-08d | Pasta por máquina | 06 · 06.5 |
| V-09a, V-09b, V-09c, V-09d, V-09e, V-09f | Abertura comum | 05 · 05.1 |
| V-09g | Abertura comum | 05 · 05.2 |
| V-10a, V-10b, V-10c, V-10d, V-10e, V-10f, V-10g | Migration | 01 · 01.1 |
| V-10h | Migration | 01 · 01.3 |
| V-11a | Telas | 03 · 03.5 |
| V-11b, V-11c, V-11d | Telas | 08 · 08.1 |
| V-11e, V-11f, V-11g, V-11h, V-11k | Telas | 08 · 08.2 |
| V-11i, V-11j | Telas | 08 · 08.3 |
| V-12 | Jornada e2e | 08 · 08.4 |

## Foco de revisão
1. Relógio da dona adiantado e máquina desligada → conta como sem sinal → teste em 06.1
2. Sessão que abre na dona entre a preparação do git e a transação → troca recusada, sessão intacta → teste em 06.3
3. Reinício de plano pausado por outra máquina, que não é uma inserção → recusado no DAO → teste em 02.3
4. Remoto do projeto que não se chama `origin` → consulta no remoto certo → teste em 04.1
5. Agente antigo abandonado → a saída dele não reabre nem marca a sessão como interrompida → teste em 07.1
