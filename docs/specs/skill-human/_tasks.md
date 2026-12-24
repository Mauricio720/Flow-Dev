---
schema_version: "compozy.tasks/v2"
workflow: skill-human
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
      to: task_02
    - from: task_01
      to: task_03
    - from: task_01
      to: task_04
    - from: task_01
      to: task_07
    - from: task_02
      to: task_05
    - from: task_03
      to: task_05
    - from: task_04
      to: task_05
    - from: task_05
      to: task_06
    - from: task_05
      to: task_08
    - from: task_07
      to: task_08
    - from: task_06
      to: task_09
    - from: task_08
      to: task_09
---

# Tarefas: Skill Human

> **Spec:** [spec.md](spec.md) · **Data:** 2026-12-24 · **Total:** 9 tarefas, 40 mini-tarefas, 143 casos de teste

## Objetivo
O projeto tem o menu Skill Human, que lista skills, rules e instruções da pasta local e transforma cada uma em uma experiência conferida contra a fonte, com um núcleo que as próximas fases reaproveitam.

## Estado
| Tarefa | Tipo | Complexidade | Depende de | Mini-tarefas | Status |
|---|---|---|---|---|---|
| [01 — Contratos do núcleo e conferência de fidelidade](task_01.md) | backend | high | — | 5/5 | completed |
| [02 — Banco da compreensão — migration 0076 e acesso aos dados](task_02.md) | backend | high | 01 | 4/4 | completed |
| [03 — Fonte do Skill Human — leitura da pasta local](task_03.md) | backend | high | 01 | 5/5 | completed |
| [04 — Agente Skill Human — escolha, execução do texto e da ilustração](task_04.md) | backend | high | 01 | 4/4 | completed |
| [05 — Serviço e API — abrir, gerar, cancelar e ver imagens](task_05.md) | backend | high | 02, 03, 04 | 5/5 | completed |
| [06 — Worker — gerar textos e ilustrações na máquina de quem pediu](task_06.md) | backend | critical | 05 | 5/5 | completed |
| [07 — Visualizador — blocos interativos da experiência](task_07.md) | frontend | high | 01 | 4/4 | completed |
| [08 — Painel da experiência e menu Skill Human](task_08.md) | frontend | high | 05, 07 | 5/5 | completed |
| [09 — Documentação e jornada ponta a ponta](task_09.md) | test | medium | 06, 08 | 3/3 | completed |

| Onda | Tarefas | O que fica pronto |
|---|---|---|
| 1 | 01 | Contrato e conferência que todas usam |
| 2 | 02, 03, 04, 07 | Banco; leitura da pasta; agente; blocos da tela |
| 3 | 05 | API completa: a lista e os estados já respondem |
| 4 | 06, 08 | Geração de verdade; menu e página do item |
| 5 | 09 | Documentos e a rodada única de e2e |

**Podem rodar em paralelo:** 02, 03, 04 e 07; depois 06 e 08. Os arquivos são disjuntos, mas a pasta de trabalho é a mesma: para rodar em paralelo de verdade, use um worktree por tarefa.

## Como executar (controle)
Veja o progresso e a próxima mini-tarefa liberada: `python3 -I .claude/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/skill-human`.

1. **Escolha** a próxima tarefa liberada: `pending`, e todas as de que ela depende estão `completed`.
2. **Implemente** numa sessão nova: "implemente a mini-tarefa 02.1 de `docs/specs/skill-human/task_02.md`" (ou a tarefa inteira). O implementador:
   - muda o `status` para `in_progress`, no arquivo e na tabela acima;
   - marca `[x]` em cada mini-tarefa só depois de rodar o "Pronto quando" dela;
   - anota no "Registro de execução" os comandos e o resultado.
3. **Feche a tarefa** como `completed` quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso comprovados por comando.
4. **Revisão final, uma vez, depois de todas as tarefas:** "revise a feature contra a spec" com **spec-conformance**. O veredito vai para `reviews/` e para a seção "Revisão final".
5. **Se REPROVADO:** o prompt de correção vira uma rodada de correções; depois, nova revisão final. A feature está pronta quando a revisão estiver APROVADO, ou APROVADO COM RESSALVAS aceito por você.

Arquivos gerados sem a etapa de aprovação do plano, a pedido ("salve e pare para minha revisão").

## Revisão final
<!-- Uma linha por revisão: data · relatório · veredito. -->
- 2026-12-24 · review-001 · REPROVADO (1 bloqueante) · critical · 4 lotes · reviews/review-001.md
- 2026-12-24 · review-002 · REPROVADO (1 bloqueante) · critical · 2 lotes · reviews/review-002.md
- 2026-12-24 · review-003 · REPROVADO (0 bloqueantes, 2 importantes) · high · 1 lote · reviews/review-003.md
- 2026-12-24 · review-004 · REPROVADO (1 bloqueante) · critical · 1 lote · reviews/review-004.md
- 2026-12-24 · review-005 · APROVADO (0 achados) · low · 0 lotes · reviews/review-005.md

## Restrições globais
- **Código:** `.agents/rules/code-standards.md`: sem comentários; arquivos `.ts` até 100 linhas; funções até 30 linhas, 3 parâmetros e sem linhas em branco; constantes nomeadas.
- **Textos** de tela, erros e avisos em português do Brasil, com as frases exatas da spec.
- **Direção das dependências:** `comprehension` não conhece `skill-human`, nem na API nem no web (DEC-01).
- **Comandos de teste, sempre por arquivo:**
  - unitário: `pnpm --dir packages/api exec vitest run <arquivo>`;
  - integração: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts <arquivo>`, sem `TEST_DATABASE_URL`;
  - web: `pnpm --dir apps/web exec vitest run <arquivo>`.
- **Sem suíte completa:** nenhuma tarefa roda a suíte inteira de um pacote nem o e2e completo. A etapa de Regressão roda os testes unitários e de integração.
- **E2E só na 09.3**, em um comando, com o resto já verde. Não aumente `testTimeout` nem reduza workers.
- **Antes do primeiro comando** nesta worktree: `pnpm install --offline --frozen-lockfile`. As dependências não estão instaladas.
- **Não rode `db:migrate`:** o `.env.local` pode apontar para o banco em uso. Os testes aplicam a 0076 no Postgres descartável; aplicar no banco real é do rollout (§20).
- **Nenhum teste chama uma CLI real:** a assinatura não é gasta.
- **Next.js deste repositório tem mudanças incompatíveis:** leia o guia em `node_modules/next/dist/docs/` antes de mexer no web.
- **Sem dependência nova** (DEC-08). Sem commit, push ou PR durante as tarefas.

## Premissas e bloqueios
Nenhum bloqueio: a spec não tem pergunta aberta. Estas são as decisões que a spec não fecha e que as tarefas assumem. Confira antes de liberar a implementação:

1. **Fonte mostrada como texto, sem renderizar o Markdown**, porque o destaque é do trecho literal. A §18 previa Markdown com DOMPurify (task 08).
2. **Nome da instrução é o caminho**, como `apps/web/AGENTS.md`. Sem isso, o `AGENTS.md` da raiz e o de uma subpasta receberiam o aviso "Existe outra versão" (task 03).
3. **Quando duas cópias iguais passam a divergir**, o histórico fica com a de `.agents/`, e a de `.claude/` começa como "Sem experiência" (task 03).
4. **Ilustração usa o primeiro modelo do Codex no catálogo, com esforço Baixo**, qualquer que seja o agente do texto (task 04).
5. **Pedido que nunca começou, em máquina desligada, fica na fila**, com o aviso de REQ-015 e o Cancelar. A spec só encerra pedidos que já tinham começado (task 02).
6. **Tempo esgotado não tem segunda tentativa automática** (task 06).
7. **Acréscimos ao contrato da §15:** `blocked` na fonte e as posições dos trechos no relatório (task 01).
8. **Acesso às imagens sem consultar o GitHub:** vale o acesso ao projeto mais a abertura registrada (task 05).

## Matriz de cobertura
| ID | Descrição | Tarefa · mini-tarefa |
|---|---|---|
| US-01 | Ver o que orienta os agentes | 03, 05 · 05.4, 08 · 08.4 e 08.5, 09 |
| US-02 | Entender explorando | 04, 06, 07, 08 · 08.1, 09 |
| US-03 | Conferir na fonte | 01, 08 · 08.2 e 08.3, 09 |
| US-04 | Saber que a fonte mudou | 05 · 05.1, 08 · 08.1 e 08.2 |
| US-05 | Ver ilustrações | 04 · 04.4, 06 · 06.3, 07 · 07.4, 08 · 08.3, 09 |
| US-06 | Usar em outra etapa | 01 · 01.1, 05 · 05.1, 06 · 06.5, 08 · 08.3 |
| REQ-001 | Menu para todo membro | 08 · 08.4 |
| REQ-002 | Ler a pasta e listar | 03 · 03.1 |
| REQ-003 | Dados e estado do item | dados 05 · 05.4; tela 08 · 08.5 |
| REQ-004, REQ-005 | Cópias iguais e diferentes | 03 · 03.3; tela 08 · 08.5 |
| REQ-006 | Sem pasta válida | dados 05 · 05.4; tela 08 · 08.5 |
| REQ-007 | Item sem experiência | 08 · 08.1 |
| REQ-010, REQ-012, REQ-014 | Pedir, não duplicar, cancelar | banco 02 · 02.2; serviço 05 · 05.2; tela 08 · 08.1 |
| REQ-011 | Agente das Configurações | escolha 04 · 04.1; uso 06 · 06.1 |
| REQ-013 | Motivo e Tentar de novo | motivo 04 · 04.3 e 06 · 06.1; tela 08 · 08.1 |
| REQ-015 | Serviço parado | dados 05 · 05.2; tela 08 · 08.1 |
| REQ-016 | Troca só quando pronta | 06 · 06.1; tela 08 · 08.1 |
| REQ-020 | Elementos do perfil | 03 · 03.5; uso 06 · 06.1 |
| REQ-021 | Não encontrado na fonte | 01 · 01.5; tela 08 · 08.3 |
| REQ-022 | Visão rápida primeiro | 07 · 07.1 |
| REQ-023 | Passo do fluxo | 07 · 07.3 |
| REQ-024, REQ-027 | Simulação e aviso | 07 · 07.2 |
| REQ-025 | Comparação anotada | 07 · 07.4 |
| REQ-026 | Relações | 03 · 03.4; tela 08 · 08.3 |
| REQ-030 | Natureza das afirmações | formato 01 · 01.2; tela 07 · 07.1 |
| REQ-031 | Ver na fonte | 08 · 08.2 |
| REQ-032, REQ-034 | Descarte e 20% | 01 · 01.3 e 01.4 |
| REQ-033, REQ-035, REQ-036 | Descartadas, não coberto, não lidas | 01 · 01.3 e 01.5; 03 · 03.2; tela 08 · 08.3 |
| REQ-040, REQ-041 | Fonte mudou e texto antigo | 05 · 05.1; 06 · 06.5; tela 08 · 08.1 e 08.2 |
| REQ-042, REQ-043 | Reaproveitar e negar | 05 · 05.1 e 05.5 |
| REQ-050, REQ-051 | Ilustrações sozinhas, sem travar o texto | 02 · 02.4; 06 · 06.3; tela 08 · 08.3 |
| REQ-052 | Legenda e texto alternativo | 07 · 07.4 |
| REQ-053, REQ-054 | Falha e Gerar outra | 02 · 02.4; 05 · 05.2; 06 · 06.3; tela 07 · 07.4 e 08 · 08.3 |
| REQ-060 | Tipo novo só com registro | 01 · 01.1; prova 06 · 06.5 |
| REQ-061 | Acesso pela fonte | 05 · 05.1 |
| REQ-062 | Painel em qualquer tela | 08 · 08.3 |
| §7.1 | O que é listado e lido; segredos | 03 · 03.1 e 03.2 |
| §7.2 | Perfis | 03 · 03.5 |
| §7.3 | Naturezas e força | 01 · 01.2; 04 · 04.3; 07 · 07.1 |
| §7.4 | Estados | 02 · 02.2; 05 · 05.4; 08 · 08.5 |
| §7.5 | Permissões | 04 · 04.1; 05 · 05.3 |
| B-01, B-02 | Grupo vazio; arquivo sem uso | 03 · 03.3; 08 · 08.5 |
| B-03, B-05 | Cabeçalho inválido; link para fora | 03 · 03.1 e 03.3 |
| B-04 | Arquivo apagado | 05 · 05.2; tela 08 · 08.5 |
| B-06 | Trecho repetido | 01 · 01.3; tela 08 · 08.2 |
| B-07 | Queda do serviço | 02 · 02.3; 06 · 06.2 |
| B-08 | Ordens e marcação na fonte | 04 · 04.3; 07 · 07.1; 08 · 08.2 |
| B-09 | Formato antigo | 05 · 05.1; tela 08 · 08.1 |
| B-10 | Texto regerado no meio | 02 · 02.4; 06 · 06.3 |
| §9 | O que não muda | 02 · 02.1; 04 · 04.1, 04.2; 06 · 06.4 |
| NFR-01 | 100 itens em 2 s | 05 · 05.4 |
| NFR-02 | Tempo máximo | 04 · 04.3 e 04.4; 06 · 06.2 |
| NFR-03 | Um de cada por máquina | 02 · 02.3; 06 · 06.4 |
| NFR-04 | Pedido de imagem sem a fonte | 04 · 04.4 |
| NFR-05 | Acessibilidade | 07; 08 · 08.2 e 08.3 |
| DEC-01 a DEC-08 | Decisões técnicas | 01 (01, 02, 03); 02 (04, 05); 03 (07); 04 (06); 06 (05); 07 (08) |
| §14 e V-12 | Migration 0076 e rollback | 02 · 02.1 |
| §18 | Segurança e acesso | 03; 05 |
| §19 | Log | 06 · 06.4 |
| §13 e §24 | Documentos, build e e2e | 09 |
| V-01 a V-14 | Casos concretos | dono único em "Testes atribuídos" de cada tarefa |

**Conferido sem teste automático**, como na §22: se a experiência explica melhor que o arquivo, se as interpretações estão certas, se as ilustrações ajudam e quanto consome da assinatura. Isso fica para o seu teste, depois de todas as etapas.

## Foco de revisão
1. **Texto sem push não vaza:** toda leitura passa por `resolve` ou por abertura registrada, inclusive imagem e "Gerar outra" → 05.1, 05.2 e 05.5.
2. **Schema recusado só na CLI real:** `oneOf`, tupla ou campo opcional passam nos testes com CLI falsa e quebram no Codex → 01.2.
3. **Dois processos na mesma máquina:** o limite de um por vez vale no banco, não no laço → 02.3.
4. **Resultado atrasado:** nenhuma gravação final sem conferir o fence → 02.4 e 06.3.
5. **Segredo antes da máscara:** hash, relações, `unread` e descrição usam só o texto já mascarado → 03.2.
