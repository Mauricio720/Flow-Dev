---
schema_version: "compozy.tasks/v2"
workflow: mapa-de-system-design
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
    - id: task_09
      file: task_09.md
  edges:
    - from: task_01
      to: task_03
    - from: task_02
      to: task_03
    - from: task_03
      to: task_04
    - from: task_04
      to: task_05
    - from: task_04
      to: task_06
    - from: task_06
      to: task_07
    - from: task_07
      to: task_08
    - from: task_05
      to: task_09
    - from: task_08
      to: task_09
---

# Tarefas: Mapa de System Design alterado por chat com IA

> **Spec:** [spec.md](spec.md) · **Data:** 2026-12-30 · **Total:** 9 tarefas, 35 mini-tarefas, 136 casos de teste

## Objetivo
A pessoa abre o menu Mapa, pede mudanças no chat e vê a arquitetura gravada em níveis, com histórico por item, confirmação de remoção e atualização para os outros membros.

## Estado
<!-- Mantenha esta tabela igual ao `status` do frontmatter de cada tarefa. -->
| Tarefa | Tipo | Complexidade | Depende de | Mini-tarefas | Status |
|---|---|---|---|---|---|
| [01 — Migration 0080 e agente System Design](task_01.md) | backend | high | — | 2/2 | completed |
| [02 — Regras puras do mapa](task_02.md) | backend | high | — | 4/4 | completed |
| [03 — Fila de pedidos e conversa do mapa](task_03.md) | backend | high | 01, 02 | 3/3 | completed |
| [04 — Gravação do mapa, remoção, retorno e posições](task_04.md) | backend | critical | 5/5 | completed |
| [05 — Agente do mapa e worker por máquina](task_05.md) | backend | high | 4/4 | completed |
| [06 — Leituras, permissões e router applicationMap](task_06.md) | backend | medium | 3/3 | completed |
| [07 — Tela do mapa com canvas, níveis e inspetor](task_07.md) | frontend | high | 06 | 6/6 | completed |
| [08 — Chat do mapa](task_08.md) | frontend | high | 07 | 5/5 | completed |
| [09 — Jornadas no navegador, build e documentação](task_09.md) | test | medium | 05, 08 | 3/3 | completed |

**Ondas:** {01, 02} → {03} → {04} → {05, 06} → {07} → {08} → {09}. A 07 depende só da 06 e pode começar com a 05 em andamento.

**Podem rodar em paralelo:** 01 e 02 (banco e regras puras, arquivos disjuntos); 05 e 06, depois de 04 (a 05 mexe no worker e no agente; a 06, no router e nas leituras). A 05 também pode andar junto com a 07 e a 08.

> Gerado sem parar para aprovar o plano, porque o pedido foi salvar os arquivos e parar para revisão. A revisão da divisão acontece agora, sobre estes arquivos.

## Como executar (controle)
Veja o progresso e a próxima mini-tarefa liberada a qualquer momento: `python3 -I .claude/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/mapa-de-system-design`.

1. **Escolha** a próxima tarefa liberada: `pending`, e todas as de que ela depende estão `completed`.
2. **Implemente** em uma sessão nova: "implemente a mini-tarefa 02.1 de `task_02.md`" (ou a tarefa inteira). O implementador:
   - muda o `status` para `in_progress`;
   - marca `[x]` em cada mini-tarefa só depois de rodar o "Pronto quando" dela;
   - anota no "Registro de execução" os comandos e o resultado.
3. **Feche a tarefa:** ela passa a `completed` quando todas as mini-tarefas estão marcadas e os critérios de sucesso foram comprovados por comando. Repita até todas estarem `completed`.
4. **Revisão final, uma vez, depois de todas as tarefas:** "revise a feature contra a spec" com **spec-conformance**. O veredito vai para `reviews/` e para a seção "Revisão final" abaixo.
5. **Se REPROVADO:** o prompt de correção do relatório vira uma rodada de correções; depois, nova revisão final. A feature está pronta com APROVADO, ou com APROVADO COM RESSALVAS aceito por você.

## Revisão final
<!-- spec-conformance acrescenta uma linha por revisão final. -->
- 2026-12-30 · review-001 · REPROVADO (8 bloqueantes, 6 importantes, 5 menores) · critical · 6 lotes · reviews/review-001.md
- 2026-12-31 · review-002 · REPROVADO (0 bloqueantes, 1 importante, 3 menores) · medium · 2 lotes · reviews/review-002.md
- 2026-12-31 · review-003 · APROVADO COM RESSALVAS (0 bloqueantes, 0 importantes, 1 menor) · low · 1 lote · reviews/review-003.md

## Restrições globais
- `.agents/rules/code-standards.md`: sem comentários, arquivo `.ts` com até 100 linhas, função com até 30, até 3 parâmetros, sem linha em branco dentro de função, constantes nomeadas para números e textos.
- Skills: `layered-backend` (01 a 06), `trpc-nextjs` (06, e consumo em 07 e 08), `nextjs-folder-structure` (07 e 08), `software-testing` (todas), `e2e-environment` (09).
- Textos de tela, motivos de recusa e mensagens em pt-BR.
- **Valores gravados e trocados**, iguais no banco, na API e na saída da IA:
  - tipo de entidade: `frontend`, `backend`, `database`, `worker`, `queue`, `external_service`;
  - estado: `planned`, `identified`, `inferred`, `divergent`;
  - tipo de conexão: `calls`, `reads`, `writes`, `publishes`, `consumes`, `depends_on`;
  - direção: `forward`, `both`;
  - ação da revisão: `created`, `updated`, `removed`, `restored`;
  - estado do pedido: `queued`, `running`, `done`, `failed`, `cancelled`;
  - remoção: `pending`, `confirmed`, `discarded`.
- Migration **0080**, só aditiva, com `_rollback.sql`, registrada no `_journal.json` e em `packages/api/test/databaseMigrations.ts`.
- Relógio injetado em código e testes novos que dependem de prazo.
- Só o `MapChangeService` muda o mapa. A IA nunca grava, e a tela nunca edita a estrutura.
- Nenhum texto da conversa ou do mapa vai ao log.
- **Verificação:** só os testes citados em cada mini-tarefa, o typecheck e o lint dos pacotes alterados. Integração sem `TEST_DATABASE_URL`. A suíte completa fica para a etapa de Regressão. Os e2e rodam uma vez, na 09.3, em um só comando.
- Sem commit, push ou PR sem pedido.

## Premissas e bloqueios
Nenhum bloqueio: a spec não tem questões em aberto. As premissas P-01 a P-07 (spec §11) valem como escritas.

Escolhas feitas nesta divisão, para conferir na revisão:
- **PT-01 (04):** "mesma remoção" é o grupo de itens que saíram na mesma transação.
- **PT-02 (04):** uma figura trazida de volta ganha um lugar livre novo, e não a posição antiga.
- **PT-03 (03):** cancelar um pedido e descartar uma remoção continuam possíveis com o repositório arquivado, porque não mudam o mapa.
- **PT-04 (03):** "Tentar de novo" roda na máquina em que a pessoa clicou e não repete a mensagem na conversa.
- **PT-05 (07):** só as conexões vindas de níveis internos são agrupadas; as diretas aparecem uma a uma.
- **PT-06 (07):** o menu Mapa fica entre Issues e Skill Human.
- **PT-07 (05):** se a IA fizer uma pergunta e também mandar mudanças, as mudanças são descartadas.
- **PT-08 (09):** os e2e já existentes de Configurações, menus e Skill Human não entram na rodada final.

**Fica sem prova automática (spec §23):** a interpretação por Claude Code e Codex reais, a aceitação do esquema pelas duas CLIs e o uso em duas máquinas reais.

## Matriz de cobertura
| ID da spec | Descrição curta | Tarefa · mini-tarefa |
|---|---|---|
| REQ-001 | pedido com mensagem, nível e seleção | 03 · 03.1 |
| REQ-002 | criar, alterar, conectar e remover pelo chat | 02 · 02.2 |
| REQ-003 | gravar as válidas sem aprovação | 04 · 04.1 |
| REQ-004 | gravado e recusado, vindos do servidor | 04 · 04.2 (tela: 08.2) |
| REQ-005 | pergunta na ambiguidade | 05 · 05.3 (tela: 08.2) |
| REQ-006 | dependente de recusada | 02 · 02.2 |
| REQ-007 | um pedido ativo, com o texto mantido | 03 · 03.1 (tela: 08.1) |
| REQ-008 | lista e confirmação da remoção | 04 · 04.3 (tela: 08.4) |
| REQ-009 | lista mudou antes de confirmar | 04 · 04.3 (tela: 08.4) |
| REQ-010 | cancelar ou nova mensagem descarta | 03 · 03.3 |
| REQ-011 | retorno com o mesmo ID e o grupo | 04 · 04.4 |
| REQ-012 | retorno recusado com pai ou ponta fora | 02 · 02.3 (gravação: 04.4) |
| REQ-013 | conversa por pessoa e projeto | 06 · 06.2 |
| REQ-014 | contexto entregue à IA | 05 · 05.2 |
| REQ-015 | máquina e escolha do agente | 05 · 05.3 (escolha: 01.2) |
| REQ-016 | falha do agente com motivo e saída | 05 · 05.4 (tela: 08.3) |
| REQ-017 | estado e cancelamento | 03 · 03.3 (tela: 08.3) |
| REQ-018 | máquina que não responde | 06 · 06.2 (tela: 08.3) |
| REQ-019 | revisão numerada com antes e depois | 04 · 04.1 |
| REQ-020 | conflito por item | 04 · 04.2 |
| REQ-021 | ponta inexistente ou de outro projeto | 04 · 04.2 |
| REQ-022 | figuras e conexões | 07 · 07.3 |
| REQ-023 | lugar livre | 02 · 02.4 (gravação: 04.1, 04.4) |
| REQ-024 | mover e salvar para todos | 04 · 04.5 (tela: 07.4) |
| REQ-025 | zoom, mover e enquadrar | 07 · 07.3 |
| REQ-026 | mapa vazio com exemplos | 08 · 08.1 |
| REQ-027 | mudanças de outros sem recarregar | 07 · 07.5 |
| REQ-028 | sem edição no canvas e no inspetor | 07 · 07.3 |
| REQ-029 | selecionar e abrir distintos | 07 · 07.3 |
| REQ-030 | nível interno, mesmo vazio | 07 · 07.3 |
| REQ-031 | caminho | 07 · 07.2 |
| REQ-032 | endereço por nível | 07 · 07.2 (e2e: 09.3) |
| REQ-033 | conexão entre níveis | 07 · 07.1 |
| REQ-034 | inspetor e histórico | 07 · 07.6 (dados: 06.2) |
| REQ-035 | menu e alteração para todo membro | 06 · 06.3 (menu: 07.2) |
| REQ-036 | sem acesso, sem conteúdo | 06 · 06.3 |
| REQ-037 | arquivado só para leitura | 06 · 06.3 (tela: 07.4, 08.5) |
| REQ-038 | acesso perdido durante o pedido | 04 · 04.2 |
| BR-01 a BR-04 | campos, estado, referências e conexões | 02 · 02.1 |
| BR-05, BR-10 (300 e 600) | hierarquia e limites do mapa | 02 · 02.2 |
| BR-06 a BR-08 | ID, remoção e revisão | 04 · 04.1, 04.3 |
| BR-09 | regra da conexão entre níveis | 07 · 07.1 |
| BR-10 (60 e 4.000) | mudanças por pedido e tamanho da mensagem | 05 · 05.1; 06 · 06.3 |
| BR-11 | posição única por entidade | 04 · 04.5 |
| B-01, B-02 | nível que não existe mais | 07 · 07.2; 08 · 08.5 |
| B-03, B-04 | saída inválida, referência desconhecida e limites | 05 · 05.1; 02 · 02.2 |
| B-05, B-06 | envio repetido e página fechada | 03 · 03.1; 08 · 08.1 |
| B-07 | máquina desligada durante a execução | 03 · 03.2 |
| B-08 | conversa em outra máquina | 06 · 06.2 (tela: 08.3) |
| B-09, B-10 | falha ao mover e leitura durante o arraste | 07 · 07.4 |
| B-11 | falha na leitura | 07 · 07.5 |
| B-12 | texto que tenta dar instruções | 05 · 05.2 |
| NFR-01 | início em 3 s; consulta de 2 s e 10 s | 05 · 05.3; 07 · 07.5 |
| NFR-02 | agente sem ferramentas; acesso ao pedir e ao gravar | 05 · 05.3; 04 · 04.2 |
| NFR-03 | teclado, foco, cor e anúncio | 07 · 07.3, 07.4; 08 · 08.3 |
| NFR-04 | prazo de 5 min | 05 · 05.4 |
| §9 | configurações, telas e retorno do login atuais | 01 · 01.2; 07 · 07.2 |
| §14, §21 | migration 0080 e rollback | 01 · 01.1 |
| §20 | log sem conteúdo | 05 · 05.3 |
| §25 | DESIGN.md, PRODUCT.md e build | 07 · 07.3; 09 · 09.2 |

| Casos | Assunto | Tarefa · mini-tarefa |
|---|---|---|
| V-01b, V-01c, V-01d, V-01j | regras puras | 02 · 02.1 |
| V-01a, V-01e, V-01f, V-01g, V-01h, V-01i | regras puras | 02 · 02.2 |
| V-01k, V-01l | regras puras | 02 · 02.3 |
| V-02a, V-02b, V-02c, V-02d, V-02e | gravação e revisões | 04 · 04.1 |
| V-03a, V-03b, V-03c, V-03d, V-03e, V-03f, V-03g, V-03h | conflito, pontas e acesso ao gravar | 04 · 04.2 |
| V-04d, V-04e | remoção e retorno | 03 · 03.3 |
| V-04a, V-04b, V-04c, V-04h, V-04i | remoção e retorno | 04 · 04.3 |
| V-04f, V-04g | remoção e retorno | 04 · 04.4 |
| V-05a, V-05b, V-05c | ciclo do pedido | 03 · 03.1 |
| V-05f, V-05g, V-05h, V-05i | ciclo do pedido | 03 · 03.2 |
| V-05d, V-05e, V-05k | ciclo do pedido | 03 · 03.3 |
| V-05j | ciclo do pedido | 05 · 05.4 |
| V-06a, V-06f, V-06g, V-06h, V-06i | máquina e agente | 05 · 05.3 |
| V-06b, V-06c, V-06d, V-06e | máquina e agente | 05 · 05.4 |
| V-06j, V-06k | máquina e agente | 06 · 06.2 |
| V-07d, V-07e, V-07g | contexto, saída e esquema | 05 · 05.1 |
| V-07f, V-07h | contexto, saída e esquema | 05 · 05.2 |
| V-07a, V-07b, V-07c, V-07i | contexto, saída e esquema | 05 · 05.3 |
| V-08h, V-08j, V-08k | permissões e leituras | 06 · 06.1 |
| V-08e, V-08f, V-08i | permissões e leituras | 06 · 06.2 |
| V-08a, V-08b, V-08c, V-08d, V-08g, V-08l | permissões e leituras | 06 · 06.3 |
| V-09a, V-09b, V-09c | posições | 02 · 02.4 |
| V-09d | posições | 04 · 04.1 |
| V-09f | posições | 04 · 04.4 |
| V-09e, V-09g | posições | 04 · 04.5 |
| V-10a, V-10b, V-10c, V-10d, V-10e, V-10f, V-10g | projeção do nível | 07 · 07.1 |
| V-11d, V-11i, V-11p | canvas, navegação e inspetor | 07 · 07.2 |
| V-11a, V-11b, V-11c, V-11l, V-11n, V-11q | canvas, navegação e inspetor | 07 · 07.3 |
| V-11j, V-11k, V-11m, V-11r | canvas, navegação e inspetor | 07 · 07.4 |
| V-11e, V-11f, V-11g, V-11h | canvas, navegação e inspetor | 07 · 07.6 |
| V-11o | canvas, navegação e inspetor | 08 · 08.5 |
| V-12k, V-12l | chat e consultas | 07 · 07.5 |
| V-12a, V-12i, V-12m, V-12p | chat e consultas | 08 · 08.1 |
| V-12c, V-12d, V-12n | chat e consultas | 08 · 08.2 |
| V-12b, V-12g, V-12h, V-12o | chat e consultas | 08 · 08.3 |
| V-12e, V-12f | chat e consultas | 08 · 08.4 |
| V-12j, V-12q | chat e consultas | 08 · 08.5 |
| V-13a | jornada do chat | 09 · 09.3 |
| V-14a, V-14b | jornada de navegação | 09 · 09.3 |
| V-15a, V-15b, V-15c | migration, agentes, menu e rotas | 01 · 01.1 |
| V-15d | migration, agentes, menu e rotas | 01 · 01.2 |
| V-15e, V-15f, V-15g | migration, agentes, menu e rotas | 07 · 07.2 |

## Foco de revisão
1. Duas operações do mesmo pedido que só juntas formam um ciclo de pais → a segunda é recusada → teste em 02.2 (V-01f).
2. Dois pedidos simultâneos que, juntos, formariam um ciclo → um entra e o outro é recusado → teste em 04.2 (V-03h).
3. A IA faz uma pergunta e também manda mudanças → nada é gravado → teste em 05.3 (V-07b).
4. Mover com as setas não passa pelo evento de fim de arraste do React Flow → a posição é salva mesmo assim → teste em 07.4 (V-11m).
5. O pedido volta à fila e a execução antiga ainda responde → ela não grava → teste em 03.2 (V-05h).
