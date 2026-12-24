---
schema_version: "compozy.tasks/v2"
workflow: troca-automatica-de-conta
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
      to: task_04
    - from: task_03
      to: task_04
    - from: task_04
      to: task_05
    - from: task_05
      to: task_06
---

# Tarefas: Troca automática de conta ao estourar o limite

> **Spec:** [spec.md](spec.md) · **Data:** 2026-12-17 · **Total:** 6 tarefas, 20 mini-tarefas

## Objetivo
Com a troca ligada no trabalho, uma sessão que esgota a conta continua sozinha numa sessão sucessora em outra conta do mesmo provedor, levando a conversa, com nota nas sessões e aviso no sino.

## Estado
| Tarefa | Tipo | Complexidade | Depende de | Mini-tarefas | Status |
|---|---|---|---|---|---|
| [01 — Interruptor da troca e migration 0071](task_01.md) | backend | medium | — | 3/3 | completed |
| [02 — Escolha da candidata e abertura que pula conta esgotada](task_02.md) | backend | medium | 01 | 3/3 | completed |
| [03 — Prompt de continuação com a conversa](task_03.md) | backend | medium | — | 2/2 | completed |
| [04 — Sucessão de sessão e serviço de troca](task_04.md) | backend | high | 02, 03 | 4/4 | completed |
| [05 — Troca na saída e na retomada, notas e aviso no sino](task_05.md) | backend | high | 04 | 4/4 | completed |
| [06 — Interruptor na tela, atalhos no histórico e jornada e2e](task_06.md) | frontend | medium | 05 | 4/4 | completed |

**Podem rodar em paralelo:** 01 e 03 (onda 1); 02 depois de 01. Ondas: {01, 03} → {02} → {04} → {05} → {06}. As mini-tarefas 06.1–06.3 só precisam da 01, mas o e2e (06.4) precisa da 05; por isso a tarefa inteira fica depois da 05.

## Como executar (controle)
Veja o progresso e a próxima mini-tarefa liberada: `python3 -I .claude/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/troca-automatica-de-conta`.

1. **Escolha** a próxima tarefa liberada: `pending`, e todas as de que ela depende estão `completed`.
2. **Implemente** numa sessão nova: "implemente a mini-tarefa 02.1 de `task_02.md`" (ou a tarefa inteira). O implementador muda o `status` para `in_progress`, marca `[x]` em cada mini-tarefa só depois de rodar o "Pronto quando" e anota comandos e resultados no "Registro de execução".
3. **Feche a tarefa** como `completed` quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso comprovados por comando.
4. **Revisão final, uma vez, depois de todas as tarefas:** "revise a feature contra a spec" com **spec-conformance**. O veredito vai para `reviews/` e para a seção abaixo.
5. **Se REPROVADO:** o prompt de correção vira uma rodada de correções; depois, nova revisão final.

Arquivos gerados sem a etapa de aprovação do plano, a pedido do usuário ("salve e pare para minha revisão").

## Revisão final
- 2026-12-18 · review-001 · REPROVADO (3 importantes, 2 menores) · high · 3 lotes · reviews/review-001.md
- 2026-12-18 · review-002 · APROVADO COM RESSALVAS (1 menor) · low · 1 lote · reviews/review-002.md
- 2026-12-18 · review-003 · APROVADO (0 achados) · low · 0 lotes · reviews/review-003.md

## Restrições globais
- `.agents/rules/code-standards.md`: arquivos `.ts` ≤ 100 linhas, funções ≤ 30 linhas, ≤ 3 parâmetros, sem comentários, sem linhas em branco dentro de funções, constantes para números e textos.
- Testes de integração em `packages/api/test/*.test.ts` com `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts <arquivo>`; unidade em `src/**/*.test.ts` com `pnpm --dir packages/api exec vitest run <arquivo>`. Não definir `TEST_DATABASE_URL`.
- Suítes completas (`test`, `test:integration`, `apps/web test`) uma vez ao fim da task 05/06, não a cada edição.
- Textos da interface e notas em pt-BR, exatamente como na spec (REQ-016, REQ-018, US-05).
- Notas de sessão nunca citam nome, e-mail ou caminho de conta (NFR-02, DEC-04).
- Migration 0071 com `_rollback.sql`; depois dela, `pnpm --dir apps/web e2e:prepare` antes do Playwright.
- Nenhum teste manual nas tarefas; o usuário faz o teste manual ao fim.

## Premissas e bloqueios
- **S-1:** resolvida na mini-tarefa 04.1; até lá vale o inventário da seção 14.
- **Contrato de `onLimit`:** a spec devolve `{ switched: false; note }`; as tarefas devolvem `reason` em 04 e montam a nota em 05 (mesmo efeito, responsabilidade separada).
- **Fora das tarefas (sem prova automática, §22):** texto real de limite dos CLIs e troca com assinaturas reais ficam para o teste manual do usuário.

## Matriz de cobertura
| ID da spec | Descrição curta | Tarefa · mini-tarefa |
|---|---|---|
| REQ-001 | Desligada por padrão | 01 · 01.2 (tela: 06.2) |
| REQ-002 | Só operadora altera | 01 · 01.2/01.3 (tela: 06.2) |
| REQ-003 | Estado novo vale para o que vem depois | 01 · 01.2 (B-04 em 04.4) |
| REQ-004–006 | Abertura pula esgotada | 02 · 02.3 |
| REQ-007 | Escolha do trabalho inalterada | 02 · 02.3 / 04 · 04.4 |
| REQ-008 | Sem leitura é candidata, depois das lidas | 02 · 02.2 |
| REQ-009 | Troca nos três gatilhos | 05 · 05.2/05.3 |
| REQ-010 | Sucessora copia finalidade/agente/modelo/item/checkout | 04 · 04.2 |
| REQ-011 | Cadeia não volta | 02 · 02.2 / 04 · 04.4 |
| REQ-012 | Religa donos | 04 · 04.3 / 05 · 05.4 |
| REQ-013–015 | Prompt de continuação e corte | 03 · 03.1/03.2 |
| REQ-014 | Pendente não reentregue | 05 · 05.3 |
| REQ-016 | Sem candidata: frase nova | 05 · 05.1/05.2 |
| REQ-017 | Pedido de parar → sem troca | 04 · 04.4 |
| REQ-018 | Notas e atalhos | 05 · 05.1 / 06 · 06.3 |
| REQ-019 | EV-25 só no sino | 05 · 05.1 |
| REQ-020 | Sem EV-20/EV-21 na troca | 05 · 05.2 |
| Seção 7 / B-01 / B-07 | Candidatas, esgotada, folga | 02 · 02.1/02.2 |
| B-02, B-03, B-08 | Deslogada, sucessora estoura, pendentes | 05 · 05.2 |
| B-04 | Desligar durante sucessora | 04 · 04.4 (V-04k) |
| B-05 | Anexos citados | 03 · 03.2 |
| B-06 | Uma conta só | 05 · 05.2 |
| §9 Não muda | Desligada igual a hoje; retomada manual | 02 · 02.3, 05 · 05.2–05.4 |
| NFR-01 | Sem CLI, ≤ 5 s | 04 · 04.4 |
| NFR-02 | Notas sem nome | 05 · 05.1 |
| NFR-03 | Log da troca | 05 · 05.2 |
| NFR-04 | Interruptor acessível | 06 · 06.2 |
| S-1 | Inventário | 04 · 04.1 |
| Migration 0071 | Tabela + coluna + rollback | 01 · 01.1 |
| V-01a–j | Seletor puro | 02 · 02.1/02.2 |
| V-02a–g | Interruptor | 01 · 01.1–01.3 |
| V-03a–e | Abertura | 02 · 02.3 |
| V-04a–o | Sucessão e serviço | 04 · 04.2–04.4 |
| V-05a–d | Workers reais | 05 · 05.4 |
| V-06a–g | Prompt de continuação | 03 · 03.1/03.2 |
| V-07a–g | Gatilhos | 05 · 05.2/05.3 |
| V-08a–d | Sem candidata | 05 · 05.1/05.2 |
| V-09a–e | Avisos e privacidade | 05 · 05.1/05.2 |
| V-10a–b | Não muda | 05 · 05.3/05.4 |
| V-11a–e | Tela | 06 · 06.1–06.3 |
| V-12a | Jornada e2e | 06 · 06.4 |

## Foco de revisão
1. Duas saídas com limite da mesma sessão ao mesmo tempo → uma sucessora só → V-04c em 04.2
2. Ciclo de revisão lê `ended` da antiga antes da religação → ciclo segue → V-05b em 05.4
3. Mensagem pendente na retomada → no prompt e não reentregue → V-07f em 05.3
4. Leitura 100% sem reinício com 6 h → não esgotada → V-01c em 02.1
5. Troca para o login padrão → sino cita "Login padrão", nota sem nome → V-09c em 05.1

- 2026-12-23 · código reconstruído a partir do histórico das sessões e levado para a main atual: EV-25 virou EV-28 (a Regressão ocupou EV-25 a EV-27) e a migration 0071 virou 0074 (aplicada depois da 0073). Os registros anteriores citam os números antigos.
