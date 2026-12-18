---
schema_version: "compozy.tasks/v2"
workflow: revisao-simples-na-execucao-direta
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
      to: task_03
    - from: task_01
      to: task_04
    - from: task_02
      to: task_04
    - from: task_01
      to: task_05
    - from: task_02
      to: task_05
    - from: task_01
      to: task_06
    - from: task_03
      to: task_07
    - from: task_05
      to: task_07
    - from: task_06
      to: task_07
    - from: task_04
      to: task_08
    - from: task_07
      to: task_08
---

# Tarefas: Revisão simples na execução direta e QA opcional

> **Spec:** [spec.md](spec.md) · **Data:** 2026-12-16 · **Total:** 8 tarefas, 25 mini-tarefas

## Objetivo
A rota Execução direta termina com uma revisão automática contra o `criterios.md` aprovado, corrige pendências sozinha, só chama a operadora em bloqueio e publica sem a etapa Revisão completa, com a QA opcional.

## Estado
| Tarefa | Tipo | Complexidade | Depende de | Mini-tarefas | Status |
|---|---|---|---|---|---|
| [01 — Banco e DAO da revisão da execução](task_01.md) | backend | high | — | 3/3 | completed |
| [02 — Regras puras da revisão da execução](task_02.md) | backend | medium | — | 3/3 | completed |
| [03 — Escolha do revisor na abertura e na troca de rota](task_03.md) | backend | medium | 01 | 3/3 | completed |
| [04 — Laço da revisão no worker de sessões](task_04.md) | backend | critical | 01, 02 | 6/6 | completed |
| [05 — Ações da dona e router da revisão da execução](task_05.md) | backend | high | 01, 02 | 2/2 | completed |
| [06 — Publicação, QA, Revisão completa e teste manual no fluxo novo](task_06.md) | backend | high | 01 | 3/3 | completed |
| [07 — Tela da revisão da execução](task_07.md) | frontend | high | 03, 05, 06 | 3/3 | completed |
| [08 — Jornada e2e da revisão da execução](task_08.md) | test | high | 04, 07 | 2/2 | completed |

**Podem rodar em paralelo:** 01 e 02 (onda 1); 03, 04, 05 e 06 depois delas (onda 2; 04 mexe no catálogo de avisos e 06 nas regras de etapa, arquivos disjuntos); 07 (onda 3); 08 (onda 4).

> Arquivos gerados sem a pausa de aprovação do plano, porque a operadora pediu para salvar e parar para revisão. Ajustes no plano entram direto nestes arquivos.

## Como executar (controle)
Veja o progresso e a próxima mini-tarefa liberada a qualquer momento: `python3 -I .claude/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/revisao-simples-na-execucao-direta`.

1. **Escolha** a próxima tarefa liberada: `pending`, e todas as de que ela depende estão `completed`.
2. **Implemente** numa sessão nova: "implemente a mini-tarefa 04.2 de `task_04.md`" (ou a tarefa inteira). O implementador:
   - muda o `status` para `in_progress`;
   - marca `[x]` em cada mini-tarefa só depois de rodar o "Pronto quando" dela;
   - anota no "Registro de execução" os comandos e o resultado.
3. **Feche a tarefa:** ela passa a `completed` quando todas as mini-tarefas estão marcadas e os critérios de sucesso foram comprovados por comando. Repita a partir do passo 1 até todas as tarefas estarem `completed`.
4. **Revisão final, uma vez, depois de todas as tarefas:** "revise a feature contra a spec" com **spec-conformance**. O veredito vai para `reviews/` e para a seção "Revisão final" abaixo.
5. **Se REPROVADO:** o prompt de correção do relatório vira uma rodada de correções; depois, nova revisão final.

## Revisão final
- 2026-12-17 · review-001 · REPROVADO (2 importantes, 2 menores) · medium · 3 lotes · reviews/review-001.md
- 2026-12-17 · review-002 · REPROVADO (1 importante, 1 menor) · medium · 2 lotes · reviews/review-002.md
- 2026-12-17 · review-003 · APROVADO (0 achados) · low · 0 lotes · reviews/review-003.md

## Restrições globais
- Código segue `.agents/rules/code-standards.md`: sem comentários, arquivos `.ts` ≤ 100 linhas, funções ≤ 30 linhas, ≤ 3 parâmetros, sem linhas em branco dentro de funções, constantes nomeadas para textos e números.
- Backend em camadas (`layered-backend`): contratos em `application/`, Drizzle em `infra/`; tRPC pela skill `trpc-nextjs`; web pela `nextjs-folder-structure`.
- Textos da tela e das mensagens às sessões em pt-BR, exatamente como na spec.
- Rotas PRD e Tech Spec, e trabalhos diretos cuja última sessão de execução não tem registro, NÃO mudam (§9, REQ-026).
- Migration 0070 (`execution_reviews`) com rollback; registre no journal e em `packages/api/test/databaseMigrations.ts` se for o caso.
- Testes de integração: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/<arquivo>.test.ts`, sem `TEST_DATABASE_URL`. Unitários: `pnpm --dir <pacote> exec vitest run <arquivo>`.
- Suítes completas, `pnpm build` e Playwright só na task 08. Antes do Playwright, `pnpm --dir apps/web e2e:prepare`.
- Nenhum teste manual nas tarefas; a operadora testa à mão depois de tudo.

## Premissas e bloqueios
- Nenhum bloqueio: a spec não tem questões em aberto.
- P-01 a P-04 da spec valem como estão. 0070 confirmada livre em 2026-12-16.
- Layout exato das linhas da tabela do relatório não está fixo na spec; a task 02 define (premissa registrada lá).
- A spec deixa sem prova automática se um agente real segue o formato e não altera código (§22); fica para o teste manual da operadora.

## Matriz de cobertura
| ID da spec | Descrição curta | Tarefa · mini-tarefa |
|---|---|---|
| REQ-001 | campo no diálogo de abertura | 07 · 07.1 |
| REQ-002 | campo no cartão de troca | 07 · 07.1 |
| REQ-003 | grava a escolha na mesma transação | 03 · 03.2/03.3 |
| REQ-004 | recusa fora do catálogo | 03 · 03.1–03.3 |
| REQ-005 | inicia rodada na sessão elegível | 01 · 01.3 (dados), 04 · 04.2 |
| REQ-006 | modo same na própria sessão | 04 · 04.2 |
| REQ-007 | modo other em sessão própria | 04 · 04.5 |
| REQ-008 | captura e registra rodada | 04 · 04.3 (cartão: 07 · 07.2) |
| REQ-009 | recusa de relatório | 02 · 02.2, 04 · 04.3 |
| REQ-010 | aprovada encerra sessões | 04 · 04.4 |
| REQ-011 | pendente corrige sem limite | 04 · 04.4 |
| REQ-012 | bloqueada com motivos e ações | 04 · 04.4, 07 · 07.2 |
| REQ-013 | aceitar pendências | 05 · 05.1 |
| REQ-014 | orientar correção | 05 · 05.1 |
| REQ-015 | já decidida / idempotência | 05 · 05.1 |
| REQ-016 | só a dona decide | 05 · 05.1 |
| REQ-017 | "Aguardando você" na execução | 07 · 07.3 |
| REQ-018 | sem aba Revisão / início recusado | 06 · 06.2, 07 · 07.3 |
| REQ-019 | Publicação pela revisão da execução | 06 · 06.1 |
| REQ-020 | QA só após aprovada/aceita | 06 · 06.3, 07 · 07.3 |
| REQ-021 | QA sem "Aguardando você" | 07 · 07.3 |
| REQ-022 | teste manual uma vez | 06 · 06.3 |
| REQ-023 | EV-23 | 04 · 04.6 |
| REQ-024 | EV-24 uma vez por rodada | 04 · 04.6 |
| REQ-025 | sem EV-09 no fluxo novo | 04 · 04.6 |
| REQ-026 | fluxo antigo intacto | 04 · 04.1, 06 · 06.1–06.3 |
| NFR-01 | um tick de latência | 04 · 04.2/04.4 |
| NFR-02 | same não abre sessão | 04 · 04.2 |
| NFR-03 | autorização no servidor | 05 · 05.1 |
| B-01 | falha do revisor | 04 · 04.5 |
| B-02 | execução encerrada pela operadora | 04 · 04.2 |
| B-03 | mensagem durante "revisando" | 01 · 01.3 |
| B-04 | sessão de revisão encerrada | 04 · 04.5 |
| B-05 | pergunta em vez de revisão | 04 · 04.3 |
| B-06 | ciclo antigo + sessão nova | 06 · 06.2 |
| B-07 | dois cliques em aceitar | 05 · 05.1 |
| B-08 | orientação vazia/longa | 05 · 05.2, 07 · 07.2 |
| §14 / P-04 | migration 0070 | 01 · 01.1 |
| §19 | logs do laço e das decisões | 04, 05 |
| V-01a–d | transições e veredito | 02 · 02.1 |
| V-01e–f | migration e DAO | 01 · 01.1/01.2 |
| V-02a, b, e | bloco e relatório puros | 02 · 02.2 |
| V-02c, d | arquivo inexistente / versão repetida | 04 · 04.3 |
| V-03a–e | mensagens | 02 · 02.3 |
| V-04a–c | escolha na abertura | 03 · 03.2 |
| V-04d–e | escolha na troca | 03 · 03.3 |
| V-04f | schema e catálogo | 03 · 03.1 |
| V-05a–f | elegibilidade e fluxo do trabalho | 01 · 01.3 |
| V-06a, d | rodada same / execução encerrada | 04 · 04.2 |
| V-06e | pergunta sem bloco | 04 · 04.3 |
| V-06b, c | pendente → correção → aprovada/bloqueada | 04 · 04.4 |
| V-07a–d | modo other | 04 · 04.5 |
| V-08a–e | decisões | 05 · 05.1 |
| V-08f–g | router e view | 05 · 05.2 |
| V-09a–b, V-10b | Publicação | 06 · 06.1 |
| V-09c, V-10c | início de review recusado | 06 · 06.2 |
| V-09d–e, V-10d | QA e teste manual | 06 · 06.3 |
| V-10a | encerramento antigo | 04 · 04.1 |
| V-11a–c | avisos | 04 · 04.6 |
| V-12 | jornada e2e | 08 · 08.1 |
| V-13a–b | campo do revisor | 07 · 07.1 |
| V-13c–d | cartão e ações | 07 · 07.2 |
| V-13e–f | abas | 07 · 07.3 |
| §24 | definição de pronto | 08 · 08.2 |

## Foco de revisão
1. Relatório com `veredito: aprovada` mas uma linha pendente → veredito `pending`, nunca aprovação → teste em 02.1 (V-01d)
2. Mensagem da operadora durante "revisando" termina o turno → nenhuma rodada nova → teste em 01.3 (V-05d)
3. Orientação gravada mas mensagem não enfileirada (falha no meio) → estado desfeito, mesma transação → teste em 05.1 (V-08b)
4. Trabalho com ciclo de review antigo e sessão de execução nova → a sessão nova manda na Publicação e no início de review → teste em 06.2 (V-10c)
5. EV-24 repetido a cada tick da mesma rodada bloqueada → um único aviso → teste em 04.6 (V-11b)
