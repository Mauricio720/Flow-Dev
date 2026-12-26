---
schema_version: "compozy.tasks/v2"
workflow: automacao-do-fluxo-ate-a-pr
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
    - from: task_02
      to: task_05
    - from: task_02
      to: task_06
    - from: task_03
      to: task_06
    - from: task_04
      to: task_06
    - from: task_05
      to: task_06
    - from: task_05
      to: task_07
    - from: task_03
      to: task_08
    - from: task_07
      to: task_08
    - from: task_06
      to: task_09
    - from: task_08
      to: task_09
---

# Tarefas: Automação do fluxo até a publicação da PR

> **Spec:** [spec.md](spec.md) · **Data:** 2026-12-26 · **Total:** 9 tarefas, 38 mini-tarefas, 113 casos de teste

## Objetivo

A operadora configura uma vez as etapas e liga a automação. O Flow Dev conduz o trabalho da Execução até a PR aberta, nas duas rotas, e para com o motivo quando algo impede.

## Estado

| Tarefa | Tipo | Complexidade | Depende de | Mini-tarefas | Status |
|---|---|---|---|---|---|
| [01 — Base da automação — banco, contratos e DAO](task_01.md) | backend | medium | — | 3 | completed |
| [02 — Situação do trabalho e regra de decisão](task_02.md) | backend | high | 01 | 5 | completed |
| [03 — Limite de rodadas nos motores das etapas](task_03.md) | backend | high | 01 | 4 | completed |
| [04 — Avisos, worktree e troca de máquina](task_04.md) | backend | high | 01 | 4 | completed |
| [05 — API da automação — ligar, controlar e recusar](task_05.md) | backend | high | 02 | 6 | completed |
| [06 — Passo da automação no serviço de sessões](task_06.md) | backend | critical | 02, 03, 04, 05 | 6 | completed |
| [07 — Tela — formulário e faixa da automação](task_07.md) | frontend | high | 05 | 4 | completed |
| [08 — Tela — cartões da Execução direta e ações manuais](task_08.md) | frontend | medium | 03, 07 | 3 | completed |
| [09 — Documentos e jornadas ponta a ponta](task_09.md) | test | high | 06, 08 | 3 | completed |

| Onda | Tarefas | O que fica pronto |
|---|---|---|
| 1 | 01 | Tabelas, contratos e DAO |
| 2 | 02, 03, 04 | Regra de decisão e leitor; limite nos motores; avisos, worktree e troca de máquina |
| 3 | 05 | API completa, ainda sem ninguém conduzindo |
| 4 | 06, 07 | Condução automática no serviço de sessões; formulário e faixa |
| 5 | 08 | Cartões da Execução direta e ações manuais escondidas |
| 6 | 09 | Documentos e jornadas no navegador |

Podem rodar em paralelo: 02, 03 e 04; depois 06 e 07. Em paralelo, use um worktree por tarefa. Na onda 2, a mini-tarefa 04.3 também altera os arquivos do DAO criados na 01; a 02 e a 03 só os consomem.

A automação só funciona de verdade depois da 06. Não publique antes de terminar as nove.

## Como executar (controle)

1. **Escolha** a próxima tarefa `pending` com todas as dependências em `completed`.
2. **Implemente em uma sessão nova**, com este pedido: "Leia `docs/specs/automacao-do-fluxo-ate-a-pr/task_NN.md` e a spec. Execute a mini-tarefa NN.M e pare." Para a tarefa inteira, peça todas as mini-tarefas, na ordem.
3. **Feche a tarefa:** todas as caixas marcadas, comandos e resultados no registro, `status: completed` no arquivo e na tabela acima.
4. **Depois das 9 tarefas**, rode **spec-conformance** uma vez sobre a feature inteira.
5. **Se reprovar**, aplique o pedido de correção do relatório e revise de novo.

Para ver o andamento e a próxima mini-tarefa: `python3 -I .claude/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/automacao-do-fluxo-ate-a-pr`

## Revisão final
<!-- Uma linha por revisão: data · relatório · veredito. -->
- 2026-12-26 · review-001 · REPROVADO (12 bloqueantes) · critical · 4 lotes · reviews/review-001.md
- 2026-12-26 · review-002 · REPROVADO (4 bloqueantes) · critical · 3 lotes · reviews/review-002.md
- 2026-12-26 · review-003 · APROVADO (0 achados) · low · 0 lotes · reviews/review-003.md

## Restrições globais

- `code-standards.md`: sem comentários; arquivos `.ts` até 100 linhas; funções até 30 linhas, 3 parâmetros e sem linhas em branco; constantes nomeadas.
- Textos de tela, avisos e motivos em português do Brasil, iguais aos da spec.
- **Testes:** rode só os que a tarefa criou ou alterou e os que cobrem os arquivos alterados, mais o typecheck dos pacotes alterados e o lint de `apps/web`. A suíte completa fica para a etapa de Regressão.
- **E2e:** só na mini-tarefa 09.3, em um só comando, depois de todo o resto passar. O e2e completo não roda neste fluxo.
- `test:integration` sem `TEST_DATABASE_URL`. Não aumente `testTimeout` nem reduza workers. Spec de e2e pulado não conta como verificado.
- O Next.js deste repositório tem mudanças incompatíveis: leia o guia em `node_modules/next/dist/docs/` antes de mexer no web.
- Este worktree ainda não tem `node_modules`: rode `pnpm install` antes da 01.1.
- Sem commit, push ou PR durante as tarefas.

## Premissas e bloqueios

Nenhum bloqueio: a spec não tem pergunta aberta. As tarefas seguem as cinco escolhas do §11 da spec (PR-01 a PR-05), que ainda esperam sua confirmação. Além delas, a quebra assumiu:

- **Início manual recusado (REQ-027):** com a automação em andamento, são recusados iniciar ou retomar o plano; iniciar, aceitar, corrigir e tentar de novo em Revisão, QA e Regressão; e publicar. Parar a etapa, pausar o plano e decidir no cartão da revisão da execução continuam permitidos (05.6).
- **Erro novo:** essa recusa usa `automation_running`, que não está na lista do §15 (01.2).
- **Troca forçada de máquina** com a automação em andamento: ela pausa por P-9. A spec só trata a troca comum (04.4).
- **Só "Retomar" destrava** as pausas P-1 e P-9; as outras voltam sozinhas quando a causa é resolvida (02.3).
- **PR aberta à mão** conclui a automação pausada, qualquer que seja a causa (02.3).
- **Limite com a automação pausada:** continua valendo; "Tentar de novo" dá mais uma rodada. "Corrigir" nas ressalvas, pedido pela operadora, não consulta o limite (03).
- **Botão "Automatizar até a PR":** some quando o trabalho não pode ser automatizado; aparece com o motivo quando a operadora pode resolver ali, como uma tarefa fora do plano (07.4).
- **Mudança não salva no plano** é conferida só na tela, porque o servidor não a conhece (07.4).
- **Migration 0078** está livre hoje; confira de novo na `main` antes da 01.1.
- A quebra foi gerada sem aprovação prévia do plano, porque o pedido foi salvar os arquivos e parar para revisão.

## Matriz de cobertura

| ID | Descrição | Tarefa · mini-tarefa |
|---|---|---|
| US-01 | Configurar e ligar | 05 · 05.2; tela 07 · 07.3; jornada 09 · 09.3 |
| US-02 | Chegar à PR sem cliques | 06 · 06.2; jornada 09 · 09.3 |
| US-03 | Ser chamada só quando preciso | 02, 03, 06 · 06.3 e 06.4; tela 07 · 07.2; jornada 09 · 09.3 |
| US-04 | Pausar, alterar, retomar e cancelar | 05 · 05.3; 06 · 06.3; tela 07 |
| US-05 | Execução direta | 03 · 03.4; 05 · 05.5; 06 · 06.6; tela 08; jornada 09 · 09.3 |
| US-06 | Ligar com o trabalho em andamento | 02 · 02.1; 05 · 05.2; tela 07 · 07.4 |
| US-07 | Testar depois da PR | 04 · 04.3 |
| REQ-001, REQ-003 | Botão em qualquer aba; modelos do plano | 07 · 07.3 e 07.4 |
| REQ-002 | Valores iniciais do formulário | dados 05 · 05.1; tela 07 · 07.3 |
| REQ-004 a REQ-006, BR-01 | Validar, registrar e criar uma só | 05 · 05.2; erros na tela 07 · 07.3 |
| BR-02 | Configuração e limites | 01 · 01.2; 05 · 05.2 |
| REQ-007, REQ-008 | Aprovar e automatizar | 05 · 05.5; tela 08 · 08.1 |
| REQ-009, REQ-010, REQ-012, REQ-013 | Próxima etapa, aceite, publicação e conclusão | regra 02 · 02.1 e 02.2; condução 06 · 06.1 e 06.2 |
| REQ-011 | Correção de quebra da Regressão | regra 02 · 02.2; condução 06 · 06.2 |
| REQ-014 | Aceitar ressalvas | regra 02 · 02.2; condução 06 · 06.3 |
| REQ-015 | Registro do que a automação fez | dados 01 · 01.3; gravação 06 · 06.2; tela 07 · 07.2 |
| REQ-016 | Limite de rodadas | 03 · 03.1 a 03.4; tela 08 · 08.2 |
| REQ-017 | Uma nova tentativa | regra 02 · 02.2; condução 06 · 06.4 |
| REQ-018, BR-04 | Pausas com motivo | regra 02 · 02.2 e 02.3; condução 06 · 06.3 e 06.4 |
| REQ-019 | Aguardando resposta | 06 · 06.4; tela 07 · 07.2 |
| REQ-020 | Volta sozinha | regra 02 · 02.3; condução 06 · 06.3 |
| REQ-021 | Pausa ao fim da etapa | plano 05 · 05.3; condução 06 · 06.3 |
| REQ-022 a REQ-026 | Retomar, alterar, cancelar e tela antiga | 05 · 05.3; efeito 06 · 06.3; tela 07 |
| REQ-027 | Início manual recusado | 05 · 05.6; tela 08 · 08.3 |
| REQ-028 | Faixa | dados 05 · 05.4; tela 07 · 07.1 e 07.2 |
| REQ-029 | Aviso de pausa | catálogo 04 · 04.1 e 04.2; envio 06 · 06.3 |
| REQ-030 | Retenção dos outros avisos | 04 · 04.1; percurso 06 · 06.2 |
| REQ-031 | Worktree mantida | 04 · 04.3 |
| REQ-032 | Permissão | 05 · 05.4 |
| BR-03 | Ordem e etapa cumprida | 02 · 02.1 |
| BR-05 | Estados | 01 · 01.3; 02 · 02.3; 05 · 05.3 |
| B-01, NFR-01 | Queda sem repetir etapa nem PR | 06 · 06.5 |
| B-02 | Espera das instruções de teste manual | 02 · 02.5; 06 · 06.2 |
| B-03 | Código mudado depois da Regressão | 02 · 02.2; 06 · 06.4 |
| B-04 | Perda da posse | 06 · 06.1 |
| B-05, B-10 | Troca de máquina; exclusão da Issue | 04 · 04.4 |
| B-06 | Troca automática de conta | 02 · 02.1 |
| B-07, B-08 | Limite 1; ciclo assumido acima do limite | 03 · 03.1 e 03.2 |
| B-09 | Desligar o QA já aberto | 05 · 05.3 |
| NFR-02 | Resposta em 2 s; faixa em 5 s | 05 · 05.4; 07 · 07.1 |
| NFR-03, §19 | Registros e logs sem conteúdo sensível | 06 · 06.2 |
| NFR-04 | Teclado, foco e estado em texto | 07 · 07.2 e 07.4 |
| DEC-01 | Passo que aciona os serviços | 05 · 05.1; 06 |
| DEC-02 | Limite no motor | 03 |
| DEC-03, DEC-05 | Configuração em jsonb; eventos em tabela | 01 |
| DEC-04 | Retenção no gravador | 04 · 04.1 |
| §9 | Fluxos manuais sem mudança | 03 · 03.1 e 03.4; 04 · 04.1 e 04.3; 05 · 05.6; 08 · 08.3; e2e atuais 09 · 09.3 |
| §14, §20 | Migration 0078 e rollback | 01 · 01.1 |
| §13 e §24 | Documentos e definição de pronto | 09 |

Os casos de teste (V-01a a V-15) têm dono único em "Testes atribuídos" de cada tarefa.

## Foco de revisão

1. **Queda entre publicar e gravar `publication_id`:** não pode abrir segunda PR nem apagar a worktree (04.3 e 06.5; V-10b e V-07b).
2. **"Tentar de novo" depois do limite:** precisa manter os lotes de correção por tipo (03.3; V-04f).
3. **Instruções de teste manual logo após a Execução:** há uma volta em que a geração ainda não entrou na fila (06.2; V-03d).
4. **Fluxo manual intacto:** sem automação ativa, limite nulo e as mesmas ações, avisos e limpeza de hoje (V-04c, V-06h, V-09b, V-10d, V-12r).
5. **Aviso nunca perdido:** se a consulta da automação falhar, o aviso é gravado como hoje (04.1; V-09c).
