---
schema_version: "compozy.tasks/v2"
workflow: etapa-de-regressao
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
    - from: task_02
      to: task_04
    - from: task_03
      to: task_04
    - from: task_02
      to: task_05
    - from: task_03
      to: task_05
    - from: task_02
      to: task_06
    - from: task_03
      to: task_06
    - from: task_05
      to: task_07
    - from: task_06
      to: task_07
    - from: task_01
      to: task_08
    - from: task_04
      to: task_08
    - from: task_07
      to: task_08
---

# Tarefas: Regressão como etapa própria

> **Spec:** [spec.md](spec.md) · **Data:** 2026-12-23 · **Total:** 8 tarefas, 34 mini-tarefas, 90 casos de teste

## Objetivo

A suíte completa do projeto roda só na etapa de Regressão. Antes dela, as sessões testam apenas a feature; sem uma Regressão válida para o código atual, não há publicação.

## Estado

| Tarefa | Tipo | Complexidade | Depende de | Mini-tarefas | Status |
|---|---|---|---|---|---|
| [01 — Regra de testes da feature nos pedidos às sessões](task_01.md) | backend | medium | — | 5 | completed |
| [02 — Impressão digital do código do trabalho](task_02.md) | backend | high | — | 2 | completed |
| [03 — Tipo Regressão no motor: banco, relatório, regras e pedidos](task_03.md) | backend | high | — | 5 | completed |
| [04 — Condução automática da Regressão no worker](task_04.md) | backend | critical | 02, 03 | 6 | completed |
| [05 — API da Regressão: início, leitura, ações e conteúdo](task_05.md) | backend | high | 02, 03 | 4 | completed |
| [06 — Publicação travada sem Regressão válida](task_06.md) | backend | high | 02, 03 | 4 | completed |
| [07 — Aba Regressão](task_07.md) | frontend | high | 05, 06 | 5 | completed |
| [08 — Jornada ponta a ponta, skills e verificação final](task_08.md) | test | high | 01, 04, 07 | 3 | completed |

| Onda | Tarefas | O que fica pronto |
|---|---|---|
| 1 | 01, 02, 03 | Pedidos com a regra nova; impressão digital do código; perfil e banco da Regressão |
| 2 | 04, 05, 06 | Worker e avisos; API; trava da publicação |
| 3 | 07 | Aba Regressão |
| 4 | 08 | Jornada completa, skills e verificação final |

Podem rodar em paralelo: 01, 02 e 03; depois 04, 05 e 06. Todas usam a mesma pasta de trabalho: em paralelo, use um worktree por tarefa. Na onda 2, a 04 e a 05 podem tocar `drizzleReviewCycleView.ts`; quem chegar depois confere antes de mudar.

## Como executar (controle)

1. **Escolha** a próxima tarefa `pending` com todas as dependências em `completed`.
2. **Implemente em uma sessão nova**, com este pedido: "Leia `docs/specs/etapa-de-regressao/task_NN.md` e a spec. Execute a mini-tarefa NN.M e pare." Para a tarefa inteira, peça todas as mini-tarefas, na ordem.
3. **Feche a tarefa:** todas as caixas marcadas, comandos e resultados no registro, `status: completed` no arquivo e na tabela acima.
4. **Depois das 8 tarefas**, rode **spec-conformance** uma vez sobre a feature inteira.
5. **Se reprovar**, aplique o pedido de correção do relatório e revise de novo.

Para ver o andamento e a próxima mini-tarefa: `python3 -I .claude/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/etapa-de-regressao`

## Revisão final
<!-- Uma linha por revisão: data · relatório · veredito. -->
- 2026-12-23 · review-001 · REPROVADO (3 bloqueantes) · high · 5 lotes · reviews/review-001.md
- 2026-12-23 · review-002 · REPROVADO (1 bloqueante) · medium · 3 lotes · reviews/review-002.md
- 2026-12-23 · review-003 · APROVADO · low · 0 lotes · reviews/review-003.md

## Restrições globais

- `code-standards.md`: sem comentários; arquivos `.ts` até 100 linhas; funções até 30 linhas, 3 parâmetros e sem linhas em branco; constantes nomeadas.
- Textos de tela, pedidos e avisos em português do Brasil.
- Durante a implementação valem as regras de verificação atuais do `AGENTS.md`: só os testes afetados em cada mini-tarefa e a suíte completa do pacote alterado uma vez, ao fim da tarefa. A etapa de Regressão ainda não existe para esta feature (§24).
- `test:integration` sem `TEST_DATABASE_URL`. Não aumente `testTimeout` nem reduza workers. Spec de e2e pulado não conta como verificado.
- Next.js deste repositório tem mudanças incompatíveis: leia o guia em `node_modules/next/dist/docs/` antes de mexer no web.
- Sem commit, push ou PR durante as tarefas. A branch só sobe inteira (§20).

## Premissas e bloqueios

Nenhum bloqueio: a spec não tem pergunta aberta. Premissas assumidas aqui, para você conferir:

- **Código ilegível:** se o git não puder ser lido, a referência fica nula, a rodada segue e a publicação mostra "Não foi possível conferir se o código mudou". A aba mantém "Rodar de novo", que a tabela do §7 não prevê (tasks 04, 06 e 07).
- **Tentar de novo a suíte** regrava a referência do código (task 04).
- **`endedBy`** no contrato é o nome da pessoa (task 05).
- **Sessões abertas ao iniciar** reaproveitam o erro `qa_sessions_open`, com texto próprio na tela; a spec não define um erro novo (task 05).
- **Migration 0073**; a 0071 continua reservada para a Issue #52 (task 03).
- **`AGENTS.md` e skills** mudam só na task 08.
- A divisão foi gerada sem aprovação prévia do plano, porque o pedido foi salvar os arquivos e parar para revisão.

## Matriz de cobertura

| ID | Descrição | Tarefa · mini-tarefa |
|---|---|---|
| US-01 | Testar só a feature antes da Regressão | 01 |
| US-02 | QA restrito à feature | 01 · 01.4 |
| US-03 | Rodar a Regressão e ver o resultado | 03, 04, 05, 07, 08 · 08.1 |
| US-04 | Corrigir ou aceitar | 04, 05, 07, 08 · 08.1 |
| US-05 | Publicar só com Regressão válida | 02, 06, 07, 08 · 08.1 |
| REQ-001, REQ-002, BR-01 | Regra em todos os pedidos, com precedência | 01 · 01.1 a 01.5 |
| REQ-003 | Um teste por bug corrigido no QA | 01 · 01.4 |
| REQ-004 | Quebra em tarefas sem a suíte completa | 01 · 01.1 |
| REQ-005, REQ-006 | Escopo do planejamento e do reteste | 01 · 01.4 |
| REQ-007, REQ-008 | Iniciar e recusar | 05 · 05.1; tela 07 · 07.3 |
| REQ-009, BR-02 | Pedido da Regressão e classificação | 03 · 03.5 |
| REQ-010, REQ-011 | Aprovar ou esperar a decisão | regra 03 · 03.3 e 03.4; condução 04 · 04.1 e 04.2 |
| REQ-012 | Resultado, contagem e relatório | dados 05 · 05.3; tela 07 · 07.5 |
| REQ-013 | Relatório inválido vira falha | 03 · 03.3 |
| REQ-014 | Motivo do bloqueio | leitura 03 · 03.3; condução 04 · 04.3; tela 07 · 07.5 |
| REQ-015 a REQ-017 | Correção a pedido e nova rodada | pedido 03 · 03.5; condução 04 · 04.2 |
| REQ-018 | Aceite com confirmação e autoria | registro 04 · 04.4; dados 05 · 05.2; tela 07 · 07.4 |
| REQ-019 | Publicação bloqueada sem Regressão | 06 · 06.1 e 06.2 |
| REQ-020 | Código mudado | bloqueio 06 · 06.2; ações 07 · 07.1 |
| REQ-021 | Conferir de novo ao publicar | 06 · 06.3 |
| REQ-022 | Avisos | 04 · 04.5 |
| BR-03 | O que é mudança de código | 02 · 02.1 |
| BR-04 | A que código a decisão se refere | 04 · 04.4 |
| BR-05 | Permissões | 05 · 05.4; tela 07 · 07.5 |
| B-01, B-09 | Projeto sem suíte; relatório grande | 03 · 03.3; 04 · 04.3 |
| B-02, B-03, B-06 | Situação do código | 05 · 05.2; 06 · 06.2 |
| B-04, B-05 | Dois cliques; tela antiga | 05 · 05.1 e 05.3 |
| B-07 | Perda do trabalho | 04 · 04.3 |
| B-08 | Publicar de novo | 06 · 06.3 |
| NFR-01, NFR-02 | Até 500 ms; git intacto | 02 · 02.1 |
| NFR-03 | Teclado, foco e estado em texto | 07 · 07.1 e 07.4 |
| DEC-01, DEC-04 | Terceiro tipo de ciclo; servidor confere o veredito | 03, 04 |
| DEC-02 | Impressão digital pela árvore | 02 |
| DEC-03 | Regra no pedido; exceção nas skills | 01; 08 · 08.2 |
| §9 | Revisão, QA e teste manual sem mudança | 03 · 03.2; 04 · 04.6; 08 · 08.2 |
| §14 e V-13 | Migration 0073 e rollback | 03 · 03.1 |
| §19 | Log do aceite | 04 · 04.4 |
| §20 e §24 | Entrega única e definição de pronto | 08 · 08.3 |

Os casos de teste (V-01a a V-13d) têm dono único em "Testes atribuídos" de cada tarefa.

## Foco de revisão

1. **Desvio esquecido no motor:** toda comparação com `kind` ou papel precisa tratar `regression` (tasks 03 e 04).
2. **Git intacto:** a impressão digital não pode tocar no índice real, inclusive em worktree (task 02).
3. **Código certo na hora certa:** referência gravada antes da rodada e no aceite, nunca ao fim (task 04).
4. **Trava sem atalho:** a publicação confere de novo no clique e em "Publicar de novo" (task 06).
5. **Pedidos sem contradição:** nenhum pedido anterior à Regressão ainda manda rodar a suíte completa (task 01).
