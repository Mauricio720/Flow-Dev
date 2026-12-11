---
schema_version: "compozy.tasks/v2"
workflow: alertas-e-formatacao-das-notificacoes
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
    - from: task_04
      to: task_05
    - from: task_04
      to: task_06
---

# Tarefas: Alertas no navegador e formatação das notificações

> **Spec:** [spec.md](spec.md) · **Data:** 2026-12-10 · **Total:** 6 tarefas, 19 mini-tarefas · Issue #43

## Objetivo
Um item novo no sino toca um som e, com a aba sem foco, destaca título e favicon e mostra a notificação nativa (uma vez entre abas), com dois interruptores por conta; Telegram e e-mail saem formatados, com o veredito em destaque e sem o frontmatter cru.

## Estado
| Tarefa | Tipo | Complexidade | Depende de | Mini-tarefas | Status |
|---|---|---|---|---|---|
| [01 — Conversor do texto do agente](task_01.md) | backend | medium | — | 3/3 | completed |
| [02 — Mensagens formatadas do Telegram e do e-mail](task_02.md) | backend | medium | 01 | 3/3 | completed |
| [03 — Envio em HTML com volta ao texto simples](task_03.md) | backend | high | 3/3 | completed |
| [04 — Preferências de alerta e contagem com o item mais novo](task_04.md) | backend | medium | — | 3/3 | completed |
| [05 — Alertas no navegador](task_05.md) | frontend | high | 04 | 4/4 | completed |
| [06 — Seção "Alertas no navegador" e jornada e2e](task_06.md) | frontend | medium | 04 | 3/3 | completed |

**Ondas:** 1 = 01 e 04 (em paralelo, pacotes e arquivos disjuntos) · 2 = 02, 05 e 06 (05 e 06 em paralelo; 02 em paralelo com ambas) · 3 = 03.

> Arquivos gerados sem a pausa de aprovação do plano, porque o pedido foi gerar e parar para revisão. Revise a divisão antes de executar.

## Como executar (controle)
Veja o progresso e a próxima mini-tarefa liberada a qualquer momento: `python3 -I .claude/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/alertas-e-formatacao-das-notificacoes`.

1. **Escolha** a próxima tarefa liberada: `pending`, e todas as de que ela depende estão `completed`.
2. **Implemente** numa sessão nova: "implemente a mini-tarefa 02.1 de `task_02.md`" (ou a tarefa inteira). O implementador:
   - muda o `status` para `in_progress`;
   - marca `[x]` em cada mini-tarefa só depois de rodar o "Pronto quando" dela;
   - anota no "Registro de execução" os comandos e o resultado.
3. **Feche a tarefa:** ela passa a `completed` quando todas as mini-tarefas estão marcadas e os critérios de sucesso foram comprovados por comando. Repita a partir do passo 1 até todas as tarefas estarem `completed`.
4. **Revisão final, uma vez, depois de todas as tarefas:** "revise a feature contra a spec" com **spec-conformance**. O veredito vai para `reviews/` e para a seção "Revisão final" abaixo.
5. **Se REPROVADO:** o prompt de correção do relatório vira uma rodada de correções; depois, nova revisão final.

## Revisão final
- 2026-12-10 · review-001 · REPROVADO (2 bloqueantes, 5 menores) · high · 2 lotes · reviews/review-001.md
- 2026-12-10 · review-002 · APROVADO COM RESSALVAS (2 menores) · low · 1 lote · reviews/review-002.md
- 2026-12-10 · review-003 · APROVADO · low · 0 lotes · reviews/review-003.md

## Restrições globais
- `.claude/rules/code-standards.md`: sem comentários, arquivos `.ts` até 100 linhas, funções até 30 linhas, até 3 parâmetros, sem linhas em branco dentro de funções, constantes nomeadas para números e textos.
- Skills: `layered-backend` + `trpc-nextjs` nas tarefas 03 e 04; `nextjs-folder-structure` nas 05 e 06; `e2e-environment` na 06.
- Textos da interface e das mensagens em pt-BR, exatamente como na spec (§5, REQ-004, REQ-013, REQ-014).
- O texto do agente continua guardado cru no registro da entrega (§9, DEC-06); o corte de 3.000 caracteres não muda.
- Mensagens de comando do bot (`/start`, `/parar`, recusas) continuam em texto simples (§4, §9).
- `usePolling` sem `whenHidden` mantém o comportamento atual (V-09b).
- Migration `0068_notification_alerts` (confirme o número livre ao implementar) com rollback, registrada em `drizzle/meta/_journal.json` e em `packages/api/test/databaseMigrations.ts`.
- Verificação proporcional (AGENTS.md): durante a tarefa, só os arquivos de teste afetados e o typecheck do pacote; suíte completa do pacote uma vez no fim; `test:integration` sem `TEST_DATABASE_URL`.

## Premissas e bloqueios
- Nenhum bloqueio: a spec não tem questões em aberto.
- Ficaram fora das tarefas, por serem verificação manual (§22 "Sem prova automática"): som audível e autoplay num navegador real, aparência da notificação nativa no sistema, atraso real das abas ocultas, renderização num cliente real do Telegram. Ficam para o seu teste manual.
- NFR-02 (200 ms p95 com 1.000 itens) é coberto ampliando o teste de carga existente (`notification-inbox-load.test.ts`).

## Matriz de cobertura
| ID da spec | Descrição curta | Tarefa · mini-tarefa |
|---|---|---|
| REQ-001 | Alerta de item mais novo que a marca | 05 · 05.3 |
| REQ-002 | Consulta a cada 15 s, visível ou oculta | 05 · 05.1 |
| REQ-003 | Som com "Tocar som" ligado | 05 · 05.2 / 05.3 |
| REQ-004 | Título pisca + favicon com selo | 05 · 05.2 / 05.3 |
| REQ-005 | Foco restaura título e favicon | 05 · 05.4 |
| REQ-006 | Notificação nativa com título e assunto | 05 · 05.3 |
| REQ-007 | Clique na nativa: foco, lido, abre | 05 · 05.4 |
| REQ-008 | Uma vez por item entre abas | 05 · 05.3 |
| REQ-009 | Primeira carga não alerta | 05 · 05.3 |
| REQ-010 | Vários itens → um alerta | 05 · 05.3 |
| REQ-011 | Seção com dois interruptores ligados | 06 · 06.1 (API em 04.2) |
| REQ-012 | Salvar na conta e aplicar às abas | 04 · 04.2 (UI em 06.2) |
| REQ-013 | Desabilitados com App desligado | 06 · 06.1 |
| REQ-014 | Estado da permissão | 06 · 06.1 |
| REQ-015 | Pedir a permissão | 06 · 06.2 |
| REQ-016 | Frontmatter fora, linha de veredito | 01 · 01.1 |
| REQ-017 | Ordem do aviso do Telegram | 02 · 02.1 |
| REQ-018 | Markdown → HTML do Telegram | 01 · 01.2 |
| REQ-019 | Pergunta formatada | 02 · 02.2 |
| REQ-020 | Limite de 4.096 visíveis | 02 · 02.1 (contagem em 01.2) |
| REQ-021 | Recusa → reenvio simples + log | 03 · 03.2 |
| REQ-022 | Resolução com `<`, `>`, `&` | 02 · 02.2 (envio em 03.3) |
| REQ-023 | E-mail com veredito e Markdown | 02 · 02.3 (conversor em 01.3) |
| NFR-01 | Atraso aceito com aba oculta | 05 · 05.1 (sem prova automática do atraso real) |
| NFR-02 | 200 ms p95 com 1.000 itens | 04 · 04.3 |
| NFR-03 | Sem texto do agente na nativa; preferências só da pessoa | 04 · 04.2 / 05 · 05.3 |
| NFR-04 | Rótulos, som ≤ 1 s, 1 Hz | 05 · 05.2 / 06 · 06.1 |
| NFR-05 | HTML do agente nunca interpretado | 01 · 01.2 / 01.3 |
| B-01 | Duas abas, mesmo item | 05 · 05.3 (V-08) |
| B-02 | Item lido antes da consulta | 05 · 05.3 |
| B-03 | Autoplay bloqueado | 05 · 05.3 |
| B-04 | Sem suporte a notificações | 06 · 06.1 |
| B-05 | Aba oculta > 5 min | aceito (NFR-01), sem teste |
| B-06 | Consulta falha | 05 · 05.3 |
| B-07 | Sem frontmatter / sem verdict | 01 · 01.1 |
| B-08 | Corte no meio de bloco ou negrito | 01 · 01.2 |
| B-09 | Sessão expira | 05 · 05.3 |
| B-10 | Desligar destaque ativo | 05 · 05.4 |
| §9 | Comportamentos que não mudam | 02 · 02.2 (botões), 03 · 03.3 (comandos), 05 · 05.1 (polling visível) |
| DEC-01 … DEC-06 | Decisões | 05/04, 05, 05, 04, 01, 03 |
| §14 Migration 0068 | Tabela `user_notification_alerts` | 04 · 04.1 |
| §24 Histórico multicanal | Linha de revogação parcial do §4 | 06 · 06.3 |
| V-01a–V-01j | Conversor e aviso | 01 (a–g, j) · 02 (h–i) |
| V-02a–V-02d | Pergunta e resolução | 02 · 02.2 |
| V-03a–V-03f | Envio e volta ao simples | 03 |
| V-04a–V-04c | E-mail | 01 (c) · 02 (a–b) |
| V-05a–V-05g | API de preferências e contagem | 04 |
| V-06a–V-06j | Hook e peças do alerta | 05 (i–j em 05.2) |
| V-07a–V-07d | Foco, clique, desligar, ligação | 05 · 05.4 |
| V-08a | Duas abas | 05 · 05.3 |
| V-09a–V-09b | `usePolling` | 05 · 05.1 |
| V-10a–V-10f | Seção e página | 06 · 06.1–06.2 |
| V-11a–V-11b | Jornada e2e | 06 · 06.3 |

## Foco de revisão
1. Corte de 3.000 caracteres no meio de ``` ou `**` → HTML com todas as tags fechadas, aceito pelo Telegram → V-01e/V-01f em 01.2.
2. Resposta de pergunta "<CSV>" editada após a resolução → aparece literal, sem quebrar o `parse_mode` → V-02d em 02.2.
3. 400 do Telegram que não é de formatação → falha como hoje, sem reenvio → V-03c em 03.2.
4. Testes de API existentes que comparam `unreadCount()` com `{ count: N }` → atualizados para o contrato ampliado, sem perder a asserção da contagem → 04.3.
5. Outros usos de `usePolling` (sem `whenHidden`) → continuam parados com a aba oculta → V-09b em 05.1.
