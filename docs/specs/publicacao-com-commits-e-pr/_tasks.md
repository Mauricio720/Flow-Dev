---
schema_version: "compozy.tasks/v2"
workflow: publicacao-com-commits-e-pr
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
      to: task_04
    - from: task_02
      to: task_04
    - from: task_03
      to: task_04
    - from: task_01
      to: task_05
    - from: task_02
      to: task_05
    - from: task_01
      to: task_06
    - from: task_03
      to: task_06
    - from: task_04
      to: task_06
    - from: task_04
      to: task_07
    - from: task_06
      to: task_07
    - from: task_05
      to: task_08
    - from: task_06
      to: task_08
    - from: task_07
      to: task_08
---

# Tarefas: Publicar o trabalho com commits e PR depois da Revisão

> **Spec:** [spec.md](spec.md) · **Data:** 2026-11-28 · **Total:** 8 tarefas, 24 mini-tarefas

## Objetivo
A operadora publica pela etapa **Publicação** o trabalho com revisão aprovada (em qualquer rota): uma sessão `publish` roda a skill `flow-pull-request`, a tela mostra o PR ou o motivo do bloqueio, e depois de Publicado o worktree pode ser removido, o que encerra o trabalho local.

## Estado
| Tarefa | Tipo | Complexidade | Depende de | Mini-tarefas | Status |
|---|---|---|---|---|---|
| [01 — Banco e finalidade publish da publicação](task_01.md) | backend | high | — | 3/3 | completed |
| [02 — Regras, relatório e prompt da publicação](task_02.md) | backend | medium | — | 4/4 | completed |
| [03 — Git da publicação: origem, branch sem worktree e remoção](task_03.md) | backend | high | — | 3/3 | completed |
| [04 — Início da publicação pela API](task_04.md) | backend | high | 01, 02, 03 | 3/3 | completed |
| [05 — Resultado da publicação no serviço de sessões](task_05.md) | backend | high | 01, 02 | 3/3 | completed |
| [06 — Remoção do worktree e encerramento do trabalho local](task_06.md) | backend | high | 01, 03, 04 | 2/2 | completed |
| [07 — Etapa Publicação na tela do trabalho](task_07.md) | frontend | medium | 04, 06 | 4/4 | completed |
| [08 — Jornada e2e e documentação do produto](task_08.md) | test | medium | 05, 06, 07 | 2/2 | completed |

**Ondas e paralelismo:**
1. **Onda 1:** 01, 02 e 03 em paralelo (banco/DAO, serviços puros e git em arquivos disjuntos).
2. **Onda 2:** 04 e 05 em paralelo (controller/serviço de início × passo do serviço de sessões).
3. **Onda 3:** 06.
4. **Onda 4:** 07.
5. **Onda 5:** 08.

## Como executar (controle)
Veja o progresso e a próxima mini-tarefa liberada a qualquer momento: `python3 -I .claude/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/publicacao-com-commits-e-pr`.

1. **Escolha** a próxima tarefa liberada: `pending`, e todas as de que ela depende estão `completed`.
2. **Implemente** numa sessão nova: "implemente a mini-tarefa 02.1 de `task_02.md`" (ou a tarefa inteira). O implementador:
   - muda o `status` para `in_progress`;
   - marca `[x]` em cada mini-tarefa só depois de rodar o "Pronto quando" dela;
   - anota no "Registro de execução" os comandos e o resultado.
3. **Feche a tarefa:** ela passa a `completed` quando todas as mini-tarefas estão marcadas e os critérios de sucesso foram comprovados por comando. Repita a partir do passo 1 até todas as tarefas estarem `completed`.
4. **Revisão final, uma vez, depois de todas as tarefas:** "revise a feature contra a spec" com **spec-conformance**. O veredito vai para `reviews/` e para a seção "Revisão final" abaixo.
5. **Se REPROVADO:** o prompt de correção do relatório vira uma rodada de correções; depois, nova revisão final. A feature está pronta quando a revisão final estiver APROVADO (ou APROVADO COM RESSALVAS aceito por você).

> Gerado sem a etapa de aprovação do plano: a operadora pediu para salvar os arquivos e parar para revisão. Revise a quebra antes de iniciar a onda 1.

## Revisão final
- 2026-11-28 · review-001 · REPROVADO (1 bloqueante, 2 importantes, 4 menores) · high · 3 lotes · reviews/review-001.md
- 2026-11-28 · review-002 · APROVADO COM RESSALVAS (2 menores, 4 de spec) · low · 1 lote · reviews/review-002.md
- 2026-11-28 · review-003 · APROVADO COM RESSALVAS (1 menor, 4 de spec) · low · 1 lote · reviews/review-003.md

## Restrições globais
- Siga `.agents/rules/code-standards.md`: sem comentários, arquivos `.ts` com no máximo 100 linhas, funções com no máximo 30 linhas, no máximo 3 parâmetros, sem linhas em branco dentro de funções, constantes nomeadas para strings e números.
- Skills obrigatórias: `layered-backend` (API), `trpc-nextjs` (routers/consumo), `nextjs-folder-structure` (web), `software-testing` (todos os testes), `e2e-environment` (task 08).
- Textos de tela e motivos em pt-BR, exatamente como na spec (§5, §7.3).
- Migration **0059** (`0059_task_publications.sql` + `_rollback.sql`), registrada em `drizzle/meta/_journal.json` e em `test/databaseMigrations.ts`. A 0058 já está no main (Issue #11); a 0060 está reservada pela Issue #22. Confira de novo no merge.
- Testes em `packages/api/test` rodam com `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/<arquivo>`; a configuração padrão só inclui `src/**/*.test.ts`. Não defina `TEST_DATABASE_URL`.
- Git nos testes: sempre em repositórios temporários reais, com um bare como `origin`. O `gh` nunca roda nos testes; o agente é o runtime roteirizado.
- Nunca usar `--force` nem `git branch -D` (NFR-02). Nem o relatório nem a saída do git vão para os logs (NFR-01).
- Durante a tarefa, rode só os testes afetados e o typecheck do pacote; a suíte completa do pacote roda uma vez no fim de cada tarefa. Não aumente `testTimeout` nem reduza workers.
- Nomes já usados no repositório: `TaskPublicationController`, `TaskPublicationDao`, `taskPublicationEligibility` e `task_publication_attempts` são da publicação de **Issues** (outra feature). Não reaproveite nem altere esses arquivos; os nomes desta feature são os da spec §13 (`PublicationController`, `PublicationDao`, `task_publications`…).

## Premissas e bloqueios
- **Versão da spec:** as tarefas seguem a spec com a D-02 da Issue #22 (copiada do worktree `issue-22` em 2026-11-28, por decisão da operadora): a rota direta também exige o último ciclo Aprovada ou Ressalvas aceitas; não existe `direct_not_run`.
- **Dono do V-13:** a mini-tarefa 02.1 é a dona dos casos V-13a–d. A task 06.2 da spec `revisao-na-execucao-direta` deve apenas referenciar esta evidência, sem testes duplicados.
- **Dependência da Issue #22:** sem a #22 no main, um trabalho direto nunca tem ciclo de revisão e por isso nunca fica publicável. Isso é o comportamento correto da regra, não um bloqueio para estas tarefas.
- **`no_issue`:** a spec lista o motivo no contrato, mas não na ordem do REQ-004. Premissa: ele vem primeiro, porque sem Issue não existe `flow/issue-<N>` (task 02).
- **Aviso do REQ-026:** o contrato `PublicationStage` não tem campo para a branch que não pôde ser apagada. Premissa: `worktree.remove` devolve `PublicationStage & { branchWarning: string | null }`, e a tela mostra o aviso a partir dessa resposta (tasks 06 e 07).
- **Estado da aba (§7.2):** calculado na web a partir de `PublicationStage` (task 07), já que o contrato não o traz.
- **Fora das tarefas (sem prova automática, §22):** a skill real com Claude e Codex fazendo commits, push e `gh pr create`, e o comportamento do sandbox e das permissões no push. Ficam para o teste manual da operadora depois de todas as tarefas.

## Matriz de cobertura
| ID da spec | Descrição curta | Tarefa · mini-tarefa |
|---|---|---|
| REQ-001, REQ-002, REQ-003, REQ-004 | elegibilidade e prioridade do motivo | 02 · 02.1 |
| REQ-005, REQ-008 | defaults da tela e referência | 02 · 02.2 |
| REQ-006 | base preenchida pela origem | 03 · 03.1 |
| REQ-007 | validação da base | 02 · 02.2 (forma) e 03 · 03.1 (git) |
| REQ-009, REQ-010, REQ-019 | início, idempotência, Tentar de novo | 04 · 04.2 |
| REQ-011, REQ-012 | branch sem worktree | 03 · 03.2 (git) e 04 · 04.2 (sessão ativa) |
| REQ-013 | `flowbase` no worktree novo | 03 · 03.1 |
| REQ-014 a REQ-018 | leitura do relatório e motivos | 02 · 02.3 (parser) e 05 · 05.2/05.3 (passo) |
| REQ-020 | Publicar de novo | 02 · 02.1 (regra) e 07 · 07.3 (tela) |
| REQ-021 | polling de 3 s | 07 · 07.2 |
| REQ-022 | condições de Remover worktree | 06 · 06.2 |
| REQ-023, REQ-024, REQ-026 | checagens e remoção no git | 03 · 03.3 |
| REQ-025 | trabalho encerrado recusa aberturas | 06 · 06.1 |
| REQ-027 | posse | 04 · 04.3 e 06 · 06.2 |
| NFR-01 | sem token nem relatório nos logs | 05 · 05.2 |
| NFR-02 | remoção sem força | 03 · 03.3 |
| NFR-03 | início em até 2 s, resultado em até 3 s | 04 · 04.2 (lançamento sem esperar o agente) e 07 · 07.2 (polling) |
| NFR-04 | aria-live e motivo visível | 07 · 07.3 |
| §7.1, §7.2 | estados e aba | 07 · 07.2/07.3/07.4 |
| §7.3 | motivos escritos pelo Flow Dev | 02 · 02.3, 04 · 04.2, 05 · 05.2/05.3 |
| §7.4 | limites (base, 16 KB, 500) | 02 · 02.2 e 02.3 |
| §9 (não muda) | prompts sem commit, abas antigas | 02 · 02.4 (V-11a) e 07 · 07.4 (V-11b) |
| DEC-01 | sessão `publish` | 01 · 01.3 e 04 · 04.2 |
| DEC-02 | tabela nova | 01 · 01.1 |
| DEC-03 | relatório por ID, apagado | 05 · 05.2 |
| DEC-04 | `flowbase` | 03 · 03.1/03.2 |
| DEC-05 | encerramento na escolha de worktree | 06 · 06.1 |
| §12 skill | mover `flow-pull-request`, `FLOW_DEV_SKILLS` | 05 · 05.1 |
| §19 logs | `publication_started`, `publication_finished`, `worktree_removed` | 04 · 04.3, 05 · 05.2, 06 · 06.2 |
| §20 migration | 0059 + rollback | 01 · 01.1 |
| B-01 | worktree sumiu antes de publicar | 04 · 04.2 (V-03a usa `SessionFolderService.resolve`) |
| B-02 | HEAD destacado | 03 · 03.1 (V-02b) e 03.2 (V-04f) |
| B-03 | já em `flow/issue-<N>` | 03 · 03.2 (V-04b) |
| B-04 | relatório de outro ID | 05 · 05.2 (V-05c) |
| B-05 | pergunta pendente | 05 · 05.3 (V-06f) |
| B-06 | perda de posse durante Publicando | 04 · 04.3 (V-03f) |
| B-07 | reinício do serviço | 05 · 05.3 (V-06g) |
| B-08 | branch remota apagada | 03 · 03.3 (V-07d) |
| B-09 | PR que já existia | 05 · 05.2 (V-05d) |
| V-01a–h | elegibilidade | 02 · 02.1 |
| V-13a–d | gate da rota direta (dono compartilhado com #22) | 02 · 02.1 |
| V-02a, V-02c, V-02d | defaults, referência, base | 02 · 02.2 |
| V-02b, V-02e, V-04e | `flowbase`, check-ref-format, worktree novo | 03 · 03.1 |
| V-03a, V-03c, V-04d, V-06e, V-06h | início, chave, sessão ativa, falha ao abrir, Tentar de novo | 04 · 04.2 |
| V-03b | índice parcial | 01 · 01.2 |
| V-03d, V-11a | prompt da publicação e prompts antigos | 02 · 02.4 |
| V-03e, V-03f | posse no start e no get | 04 · 04.3 |
| V-04a, V-04b, V-04c, V-04f | branch sem worktree | 03 · 03.2 |
| V-05a, V-05f, V-06a | parser do relatório | 02 · 02.3 |
| V-05b–e, V-06b, V-06c | passo com relatório | 05 · 05.2 |
| V-06d, V-06f, V-06g, V-06i | passo sem relatório, pergunta, reinício, falha ao abrir | 05 · 05.3 |
| V-07a–e | git da remoção | 03 · 03.3 |
| V-07f–h | serviço de remoção | 06 · 06.2 |
| V-08a–d | trabalho encerrado | 06 · 06.1 |
| V-09a, V-09f | formulário e leitor | 07 · 07.3 |
| V-09b | Publicando e polling | 07 · 07.2 |
| V-09c, V-09d, V-09e, V-09h, V-09i | estados de resultado e remoção | 07 · 07.4 |
| V-09g, V-11b | aba e ordem das abas | 07 · 07.4 |
| V-10a, V-10b | skill no contexto da sessão | 05 · 05.1 |
| V-12 | jornada ponta a ponta | 08 · 08.1 |
| DP-01 | migration registrada + teste de migration | 01 · 01.1 |
| DP-02 | espelho da skill e `resources/pull-request` removida | 05 · 05.1 |
| DP-03 | `PRODUCT.md` atualizado | 08 · 08.2 |
| DP-04 | suítes completas, typecheck e lint do monorepo | 08 · 08.2 |

## Foco de revisão
1. Duas abas chamando `publication.start` ao mesmo tempo com chaves diferentes → só uma publicação e uma sessão → V-03b (01.2) e V-03c (04.2).
2. Relatório antigo de outra publicação na pasta → ignorado, publicação vira "sem relatório", arquivo alheio intacto → V-05c (05.2).
3. Troca de branch sem worktree com mudanças pendentes e com sessão de outro trabalho na pasta → mudanças preservadas / recusa sem trocar → V-04a (03.2) e V-04d (04.2).
4. `git branch -d` recusa depois de a pasta ter sido apagada → remoção registrada com aviso, nada forçado → V-07e (03.3) e V-09i (07.4).
5. Uma porta de abertura de sessão esquecida depois do encerramento → todas passam por `SessionFolderService.resolve` e recusam `work_closed` → V-08a–d (06.1).
