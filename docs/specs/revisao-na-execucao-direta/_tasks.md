---
schema_version: "compozy.tasks/v2"
workflow: revisao-na-execucao-direta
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
      to: task_02
    - from: task_02
      to: task_03
    - from: task_02
      to: task_04
    - from: task_03
      to: task_05
    - from: task_04
      to: task_05
    - from: task_04
      to: task_06
    - from: task_05
      to: task_07
---

# Tarefas: Critérios aprovados, revisão e escolha de modelo na execução direta

> **Spec:** [spec.md](spec.md) · **Data:** 2026-11-27 · **Total:** 7 tarefas, 24 mini-tarefas, 79 casos de teste concretos, 5 ondas internas.

## Objetivo

A rota direta começa com critérios aprovados e versionados, permite modelo/esforço na troca da mesma sessão e usa o ciclo atual de revisão; a publicação passa a depender de aprovação quando a #20 disponibilizar sua implementação.

## Estado

<!-- Manter sincronizado com status de cada arquivo; bloqueios externos são explícitos abaixo. -->
| Tarefa | Tipo | Complexidade | Depende de | Mini-tarefas | Status |
|---|---|---|---|---|---|
| [01 — Persistir critérios, escolhas da troca e base da revisão](task_01.md) | backend | high | — | 2/2 | completed |
| [02 — Propor e decidir critérios capturados na execução direta](task_02.md) | backend | high | 01 | 6/6 | completed |
| [03 — Aplicar modelo e esforço na sessão que troca de rota](task_03.md) | backend | high | 02 | 4/4 | completed |
| [04 — Reutilizar o ciclo de revisão com base critérios ou Issue](task_04.md) | backend | high | 02 | 4/4 | completed |
| [05 — Mostrar critérios, escolha da troca e revisão na interface](task_05.md) | frontend | medium | 03, 04 | 5/5 | completed |
| [06 — Alinhar e aplicar o gate de publicação dependente da Issue 20](task_06.md) | backend | medium | 04 + #20 para 06.2 | 2/2 | completed |
| [07 — Provar a jornada direta pela interface com runtime roteirizado](task_07.md) | test | medium | 05 | 1/1 | completed |

## Grafo e ondas

```mermaid
flowchart LR
  T01[01 Persistência] --> T02[02 Critérios]
  T02 --> T03[03 Escolha e runtime]
  T02 --> T04[04 Revisão por base]
  T03 --> T05[05 Interface]
  T04 --> T05
  T04 --> T06[06 Publicação]
  P20[Issue 20 na main] -. liberou 06.2 .-> T06
  T05 --> T07[07 Jornada E2E]
```

| Onda | Tarefas | Condição |
|---|---|---|
| 1 | 01 | Sem dependência interna |
| 2 | 02 | 01 completed |
| 3 | 03 e 04 | 02 completed |
| 4 | 05 e 06 | 03/04 completed para 05; 04 completed para 06; #20 agora implementada na main |
| 5 | 07 | 05 completed; não depende da publicação |

**Podem rodar em paralelo:** 03 e 04 (runtime/troca versus revisão); depois, 05 e 06. A evidência de 06.2 veio da implementação da #20 na main. 06 pode continuar em paralelo à 07 se atrasar por dependência externa.

02 e 03 são sequenciais porque compartilham schemas/session.ts e composição. Não paralelizar mini-tarefas de uma mesma tarefa nem gates de integração sobre o mesmo ambiente. As ondas indicam disponibilidade, não autorização para implementar.

## Como executar (controle)

Veja progresso, bloqueios internos e próxima mini-tarefa: `rtk python3 -I /home/mauricio/.local/state/flow-dev/terminal-sessions/06dd068c-e4c3-4310-84ba-df691b4036d5/contexto/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/revisao-na-execucao-direta`.

1. Esta entrega é somente a proposta salva para revisão, conforme pedido explícito da operadora. A confirmação intermediária da skill foi dispensada por esse pedido; nenhuma implementação foi autorizada ou iniciada. A spec continua com seu status original Em revisão.
2. Depois da revisão e autorização, escolha uma tarefa pending com dependências completed. Confira também o bloqueio externo da task 06: o checker não o calcula.
3. Implemente uma mini-tarefa por vez em sessão nova, com seu arquivo, a spec e o repo. Mude status para in_progress aqui e no arquivo; testes acompanham a mudança. Marque [x] apenas após passar o Pronto quando e registre comandos/resultados/desvios.
4. Ao fechar cada tarefa com código, rode uma vez a suíte completa de cada pacote alterado (API: test e test:integration; web: test). Durante a implementação, use somente testes afetados e agrupe edições antes do typecheck do pacote. Repita apenas falhas até corrigir e então confirme a suíte completa.
5. Para fluxo visível coberto por spec existente, rode só o Playwright afetado: após 02/03, route-switch.spec.ts se alterado pelo novo comportamento; após 05, route-switch.spec.ts; em 07, direct-execution-review.spec.ts. Antes do primeiro Playwright da sessão e após migration, execute e2e:prepare. Não executar spec novo antes de sua tarefa existir.
6. completed exige todas as provas e critérios de sucesso. Depois de todas completed, execute spec-conformance uma vez na feature inteira e salve relatório em reviews/ e registro na seção Revisão final.
7. Se REPROVADO, aplicar o prompt de correção e revisar de novo. Pronta somente com APROVADO ou ressalvas explicitamente aceitas. Não declarar a feature completa enquanto V-13 depender da #20 sem evidência.

## Revisão final

<!-- Vazio: spec-conformance registrará aqui o relatório/veredito depois de todas as tarefas. -->
- 2026-11-27 · review-001 (parcial: task_06.2 bloqueada pela #20) · REPROVADO (0 bloqueantes, 1 importante, 4 menores) · medium · 3 lotes · reviews/review-001.md
- 2026-11-27 · review-002 (parcial: task_06.2 bloqueada pela #20) · REPROVADO (0 bloqueantes, 1 importante, 1 menor) · medium · 1 lote · reviews/review-002.md
- 2026-11-28 · review-003 (parcial: task_06.2 bloqueada pela #20) · APROVADO COM RESSALVAS (1 menor, 5 atualizações de spec) · low · 1 lote · reviews/review-003.md
- 2026-11-28 · review-004 (parcial: task_06.2 bloqueada pela #20) · APROVADO COM RESSALVAS (0 achados de código, 5 atualizações de spec) · low · 0 lotes · reviews/review-004.md
- 2026-11-28 · review-005 (final: task_06.2 comprovada pela #20 na main) · APROVADO COM RESSALVAS (0 achados, 5 atualizações de spec) · low · 0 lotes · reviews/review-005.md
- 2026-11-28 · review-006 (final, contra origin/main 8f86de9) · REPROVADO (1 importante: integração com a main pendente, 12 conflitos) · high · 1 lote · reviews/review-006.md
- 2026-11-28 · review-007 (final, tree integrado com origin/main 8f86de9) · APROVADO COM RESSALVAS (2 menores, 5 atualizações de spec) · low · 1 lote · reviews/review-007.md
- 2026-11-28 · review-008 (final, tree integrado com origin/main 8f86de9) · APROVADO COM RESSALVAS (0 achados, 5 atualizações de spec) · low · 0 lotes · reviews/review-008.md

## Restrições globais

- Não implementar durante esta decomposição. Todos os status e checkboxes começam pendentes; spec.md não é alterada.
- Contratos da aplicação em application/, implementações em infra/, controller em classe e router fino; usar layered-backend e trpc-nextjs. Frontend no owner assigned-work, com tipos inferidos, conforme nextjs-folder-structure.
- Ler AGENTS.md/CLAUDE.md, regras de código e skills obrigatórias indicadas em cada tarefa. No frontend, ler também apps/web/AGENTS.md, PRODUCT.md, DESIGN.md e guia pertinente em apps/web/node_modules/next/dist/docs/ antes de codar.
- Arquivos novos/alterados respeitam code-standards.md (limite de 100 linhas de código por arquivo, decompor por responsabilidade). Não alterar regras espelhadas sem manter .agents e .claude iguais.
- RN-01: somente docs/specs/<segmento [a-z0-9-]{1,60}>/criterios.md; conteúdo não é validado semanticamente pelo Flow Dev. Validar checkout antes da captura.
- Aprovação sempre da dona autorizada, contra artifact_id/artifact_version. Replan invalida por decisão vigente, sem apagar histórico. Ajuste tem 1..2000 caracteres, conteúdo do cartão usa limite de artefato atual.
- Não trocar agente, criar outro ciclo, _tasks.md sintético, mudar skills/spec-conformance, vereditos ou estados. Não lembrar escolha da troca como última escolha da rota nem criar reaprovação sem replan.
- Preservar PRD/Tech Spec, recusa da troca, diálogo de abertura com última escolha, perguntas/permissões e ações/limites/textos existentes do ciclo. Os prompts diretos mudam apenas conforme §7.5.
- Postgres, captura de arquivo, serviços, DAOs e fila devem ser reais onde indicados. Runtimes externos são dublês. Relógio e requestKey controlados; integração sem TEST_DATABASE_URL, timeout maior ou workers reduzidos.
- Prefixar comandos shell com rtk. Testes API em test/ exigem --config vitest.integration.config.ts; padrão cobre apenas src/**/*.test.ts.
- Definição de pronto final (§24): `rtk pnpm --dir packages/api test`, `rtk pnpm --dir packages/api test:integration`, `rtk pnpm --dir apps/web test`, `rtk pnpm typecheck`, `rtk pnpm lint`. Reaproveitar evidência atual de fechamento de tarefas, sem repetir suítes verdes sem mudança posterior.
- Como há fluxo visível coberto por spec, executar `rtk pnpm build` ao fechar a fatia de interface (05), e registrar resultado. Não repetir build em tarefa só documental/E2E sem mudança que o justifique.
- E2E: `rtk pnpm --dir apps/web e2e:prepare` seguido de `rtk pnpm --dir apps/web test:e2e e2e/direct-execution-review.spec.ts`. Ler e2e-environment e e2e-testing. Skip/fixme não é evidência; não executar suíte E2E inteira.

## Premissas e bloqueios

- A spec declara nenhuma questão em aberto; P-01/P-02 são aceitas para planejamento. Agentes reais pararem, escreverem critérios úteis e aplicarem troca real de modelo (P-03) permanecem sem prova automática. Não há mini-tarefa de smoke/manual/conta real; esse teste fica com a operadora.
- D-01: 0060 reservada; 0058/0059 pertencem às #11/#20. Conferir numeração no merge, manter migration/rollback/journal/FEATURE_MIGRATIONS coerentes.
- D-02 / #20: a task 06 alinhou a spec da publicação e referencia o gate RN-08/V-13 já implementado em `origin/main`; os testes da mini-tarefa 02.1 da #20 são a evidência compartilhada, sem duplicação.
- Caso #20 ganhe seu próprio plano, referenciar esta propriedade de V-13 e registrar evidência compartilhada, sem criar dois donos. Caminho de publicationRules segue a spec #20 e deverá ser confirmado quando existir.
- A timeline usa type no código atual; kind na §15 é ilustrativo. Preservar o contrato discriminado existente e documentar a tradução, sem quebrar consumidores.
- RuntimeHandle.push hoje é síncrono: 03 deve introduzir aplicação assíncrona antes de entregar. A leitura da última versão atual é por trabalho/caminho: 02 deve provar a verificação por sessão. A revisão não pode apontar apenas para arquivo mutável; 04 deve entregar o conteúdo da versão aprovada.

## Matriz de cobertura

Cada requisito/regra/decisão tem um dono abaixo. Casos da matriz compacta V-01..V-15 foram expandidos; cada ID concreto aparece em exatamente uma seção Testes atribuídos. Os demais testes citados em mini-tarefas são referências ao mesmo dono.

| ID da spec | Descrição curta | Tarefa · mini-tarefa |
|---|---|---|
| REQ-001, REQ-002, REQ-016 | Prompts com/sem aprovação e confirmação da troca | 02 · 02.5 |
| REQ-003, REQ-004, REQ-005 | Captura, descarte e repetição pendente | 02 · 02.1–02.2 |
| REQ-006, REQ-007, REQ-008, REQ-009 | Decisão, versão, transação e replay | 02 · 02.3 |
| REQ-010, REQ-011 | Expiração e autorização | 02 · 02.1/02.4 |
| REQ-012 | Seletores com escolha atual | 05 · 05.3 |
| REQ-013, REQ-014 | Escolha persistida, validada e aplicada | 03 · 03.1–03.4 |
| REQ-015 | Histórico anterior e nova escolha | 05 · 05.5 |
| REQ-017 | Aba direta somente com sessão | 05 · 05.4 |
| REQ-018, REQ-019 | Início com critérios ou confirmação sem critérios | 04 · 04.1–04.2 |
| REQ-020 | Condução direta sem contagem de tarefas | 04 · 04.3 |
| REQ-021, RN-08, D-02 | Gate de publicação e alinhamento #20 | 06 · 06.1–06.2 |
| RN-01, RN-02, RN-03 | Arquivo, estados e elegibilidade | 02 · 02.1–02.2 |
| RN-04, RN-05 | Validade por planejamento e permissão | 02 · 02.2/02.4 |
| RN-06, RN-07 | Base fixa e pré-condições de revisão | 04 · 04.1/04.3 |
| RN-09 | Agente fixo e escolha persistida | 03 · 03.1–03.4 |
| NFR-01 | Cartão na releitura e transação | 02 · 02.3–02.4 |
| NFR-02 | Origem principal da IA, dona e caminho | 02 · 02.1–02.4 |
| NFR-03 | Nomes acessíveis, busy, label e polite | 05 · 05.1–05.4 |
| NFR-04 | Limites de artefato e ajuste | 02 · 02.3–02.4; consumidor 05.1 |
| US-01/1–4 | Aprovar, ajustar e expirar | 02 · 02.2–02.5 |
| US-02/1 | Seleção atual e agente fixo | 05 · 05.3 |
| US-02/2–4 | Troca aplicada, inválida e critérios antes de implementar | 03 · 03.1–03.4 |
| US-03/1–2 | Início e rodadas da revisão | 04 · 04.1–04.3 |
| US-03/3 | Publicação depende de aprovação | 06 · 06.2 |
| US-04/1–2 | Revisão legada sem critérios | 04 · 04.1–04.2 |
| US-04/3 | Sem sessão sem aba | 05 · 05.4 |
| US-01 + US-03 integrado | Jornada pela UI | 07 · 07.1 |
| B-01, B-02 | Retomada de decisão e duas abas | 02 · 02.3–02.4 |
| B-03, B-04, B-09 | Ignorar pausa, regravar arquivo, base Issue fixa | 04 · 04.1–04.3 |
| B-05, B-06, B-07, B-08 | Já aprovado, replan, origem de bloco e exclusão | 02 · 02.2/02.6 |
| DEC-01, DEC-02 | Cartão por bloco e captura imutável | 02 · 02.1–02.4 |
| DEC-03 | Revisão compartilhada com basis | 04 · 04.1–04.3 |
| DEC-04, P-03 | Runtime vivo com nova escolha | 03 · 03.2–03.4 |
| P-01, P-02 | Prefixo de skill e arquivo antes de proposta | 02 · 02.2/02.5 |
| D-01, §14, §20 | Migration, legado e reversão | 01 · 01.1–01.2 |
| §9 PRD/Tech Spec e ciclo | Oráculos preservados | 04 · 04.4 |
| §9 abertura direta e recusa | Escolha lembrada e mensagem/modelo preservados | 03 · 03.1; consumidor 05.5 |
| §9 perguntas e permissões | Cartões e interação atuais | 02 · 02.4; consumidor 05.2 |
| §19 critérios | Logs de proposta, descarte e decisão | 02 · 02.2–02.3 |
| §19 escolha aplicada | Log com sessão/modelo/esforço | 03 · 03.4 |
| §24 gates | Comandos e evidência de fechamento | 07 · 07.1 + protocolo global |
| V-11b | Ciclos e trocas criados antes da 0060 → ciclos basis=tasks, criteria_id nulo e quatro escolhas nulas; basis inválida ou combinação criteria_id incompatível → CHECK recusa sem alterar dados anteriores · Postgres e migration reais. | 01 · 01.2 |
| V-11c | Inserir decisões inconsistentes, ajuste com 0/2001 caracteres, segunda pendente na mesma sessão e segunda aprovada na mesma decisão → CHECK/índices recusam; combinações válidas persistem · Postgres real, casos parametrizados distintos. | 01 · 01.1 |
| V-11d | Aplicar 0060, criar registros novos, parar ciclos criteria/issue e executar rollback → tabela/colunas novas removidas e dados legados preservados · Postgres descartável real. | 01 · 01.2 |
| V-01a | Bloco único ao fim, arquivo docs/specs/login-sem-senha/criterios.md → caminho válido · parser real. | 02 · 02.1 |
| V-01b | Sem bloco, cabeçalho/linha arquivo inválidos → sem proposta ou malformed conforme presença do marcador · parser real. | 02 · 02.1 |
| V-01c | Caminhos absolutos, .., outra raiz ou subpasta extra → recusados · parser real. | 02 · 02.1 |
| V-01d | Dois blocos de critérios → proposta malformada, nenhum aceito · parser real. | 02 · 02.1 |
| V-01e | Bloco válido com texto anterior → texto preservado sem o bloco · parser real. | 02 · 02.1 |
| V-01f | Segmento com 1/60 caracteres válidos versus 0/61, maiúscula ou underscore → apenas RN-01 aceita · parser real. | 02 · 02.1 |
| V-01g | Bloco em Issue, mensagem user, ferramenta ou subagente → nenhum critério nem mensagem de descarte; texto principal assistant → detecção · ingestão/recorder reais. | 02 · 02.2 |
| V-01h | Mesma mensagem com dois tipos de bloco, ou falha de um detector → outro detector e gravação funcionam; blocos ocultos só no assistant · recorder, persistência e timeline reais. | 02 · 02.2 |
| V-02a | Sessão de rota direta ativa, sem aprovação e arquivo válido → elegível · regra pura. | 02 · 02.1 |
| V-02b | Sessão de finalidade fora da rota → inelegível · regra pura. | 02 · 02.1 |
| V-02c | PRD/Tech Spec sem troca confirmada → descarte de rota não direta · regra pura. | 02 · 02.1 |
| V-02d | PRD/Tech Spec com troca confirmada nesta sessão → elegível · regra pura. | 02 · 02.1 |
| V-02e | Aprovação na decisão vigente → nova proposta recusada com caminho aprovado · regra pura. | 02 · 02.1 |
| V-02f | Sessão ended/launch_failed → nova proposta inelegível; pendente existente aparece expired, sem ações · regra pura parametrizada. | 02 · 02.1 |
| V-02g | Sessão interrompida com pendente → não expirada e decidível · regra pura. | 02 · 02.1 |
| V-02h | Pending/approved/adjust_requested → estados e ações exatos da RN-02; finais não reabrem · regra pura. | 02 · 02.1 |
| V-03a | Abertura direta sem aprovação → pede três seções, bloco e pausa antes de qualquer implementação · builder real. | 02 · 02.5 |
| V-03b | Nova sessão com aprovação → implementa contra caminho aprovado, sem novos critérios, mantendo regra de verificações/commits · builder real. | 02 · 02.5 |
| V-03c | Confirmação de troca → pede critérios e pausa, usa respostas anteriores como decisões · mensagem real. | 02 · 02.5 |
| V-03d | Pedido de ajuste → inclui texto e caminho, pede regravação/bloco e não implementação · mensagem real. | 02 · 02.5 |
| V-03e | Aprovação → prefixo executor, critérios/testes imutáveis e instrução original de verificações/commit/push/PR · mensagem real. | 02 · 02.5 |
| V-04a | Propor arquivo existente → captura v1 no momento da detecção, grava referência e timeline retorna conteúdo v1 · serviço, Postgres e arquivo reais. | 02 · 02.2 |
| V-04b | Repetir bloco pendente → uma proposta e nenhuma mensagem extra · serviço/Postgres reais. | 02 · 02.2 |
| V-04c | Pedir ajuste, regravar e propor → ajuste final com autoria/texto e novo cartão v2 · serviço/Postgres/captura reais. | 02 · 02.3 |
| V-04d | Aprovar v2 → decisão com autoria/horário e uma mensagem user para implementar na mesma transação · serviço/Postgres/fila reais. | 02 · 02.3 |
| V-04e | Decidir com sessão interrompida → fila entrega pela retomada existente, sem nova sessão · Postgres, entrega e runtime roteirizado. | 02 · 02.4 |
| V-04f | Falha controlada ao inserir mensagem → transação reverte decisão; nenhum estado parcialmente aprovado · Postgres real. | 02 · 02.3 |
| V-05a | Arquivo inexistente → sem proposta; mensagem 'não encontrei {caminho}' · serviço/Postgres/arquivo reais. | 02 · 02.2 |
| V-05b | Outra sessão propõe após aprovação → descarte 'já foram aprovados' com caminho, sem segunda aprovação · serviço/Postgres reais. | 02 · 02.2 |
| V-05c | Rota não direta ou bloco malformado → sem cartão e mensagem com motivo exato §7.5, idempotente por mensagem · serviço/Postgres reais. | 02 · 02.2 |
| V-05d | Replan após aprovação → nenhuma aprovação vigente, prompt volta a pedir critérios e aceita proposta para nova decisão · leituras/serviço/Postgres reais. | 02 · 02.2 |
| V-06a | Versão enviada anterior à última captura da mesma sessão → CONFLICT 'Os critérios mudaram. Confira a versão nova.', cartão intacto · Postgres/captura reais. | 02 · 02.3 |
| V-06b | Nova decisão com chave diferente após decidida → CONFLICT 'Esses critérios já foram decididos.' · serviço/Postgres reais. | 02 · 02.3 |
| V-06c | Mesma chave/decisão repetidas → resultado original e uma só mensagem · serviço/Postgres reais. | 02 · 02.3 |
| V-06d | Leitor, outra dona ou dona sem operação → FORBIDDEN do controle atual e nenhuma escrita · controller/autorizações/Postgres reais. | 02 · 02.4 |
| V-06e | Duas decisões simultâneas → uma vence e outra recebe CONFLICT; uma mensagem e um decisor · concorrência/Postgres reais. | 02 · 02.3 |
| V-06f | Ajuste vazio, só espaços ou >2000 → BAD_REQUEST; limites 1/2000 aceitos com texto válido · schema/serviço/Postgres reais. | 02 · 02.3 |
| V-06g | Outra sessão captura o mesmo caminho após v1 → isso não torna v1 velha naquela sessão; captura posterior na própria sessão torna · Postgres/captura reais. | 02 · 02.3 |
| V-06h | Decidir proposta pendente após sessão ended/launch_failed → controle de sessão recusa, sem decisão nem mensagem; estado permanece expirada calculado · controller/serviço/Postgres reais. | 02 · 02.3 |
| V-15a | Excluir Issue com propostas e ciclo apontando para critérios → exclusão conclui e nenhuma proposta órfã permanece · DAO/Postgres reais. | 02 · 02.6 |
| V-07a | Claude Opus/Máximo confirma Sonnet/Alto → sessão e troca guardam anterior/nova e mensagem numa transação; ID/agente não mudam · serviço/Postgres/catálogo reais. | 03 · 03.1 |
| V-07b | Modelo Codex removido ou esforço inválido → erro choice_invalid/model_unavailable atual, proposta pendente e sessão sem alteração · serviço/Postgres/catálogo reais. | 03 · 03.1 |
| V-07c | Confirmação com sessão interrompida → retomada recebe escolha nova e mesmo histórico · Postgres/entrega reais, runtime roteirizado. | 03 · 03.4 |
| V-07d | Confirmar sem escolha ou com valores atuais → mantém escolha; falha ao enfileirar reverte troca e escolha · Postgres real. | 03 · 03.1 |
| V-08a | Runtime Claude vivo recebe escolha diferente → setModel e applyFlagSettings resolvem antes de processar confirmação · adaptador real/SDK falso. | 03 · 03.2 |
| V-08b | SDK Claude rejeita troca → mensagem não é entregue ao turno e falha segue contrato de entrega · adaptador real/SDK falso. | 03 · 03.2 |
| V-08c | Dois turnos Codex separados por escolha nova → segundo turn/start carrega novos model/effort e mesmo thread · adaptador real/app-server falso. | 03 · 03.3 |
| V-08d | Runtime recusa aplicar escolha antes de push → entrega registra motivo e segue falha existente, sem turno com confirmação no modelo antigo · entrega real/runtime falso. | 03 · 03.4 |
| V-11e | Recusar troca com choice ou abrir sessão pelo diálogo normal → recusa não muda modelo/mensagem; abertura mantém escolha lembrada · serviços/Postgres reais e regressões existentes. | 03 · 03.1 |
| V-09a | Direta com critérios aprovados e sessão existente → ciclo criteria, criteria_id correto e pasta dos critérios, sem exigir conjunto · serviço/Postgres reais. | 04 · 04.1 |
| V-09b | Prompt inicial criteria → contrato Issue + critérios aprovados + regras e revisões na pasta, sem instrução de _tasks.md · builder real. | 04 · 04.2 |
| V-09c | Checkout regrava critérios após aprovação → revisão recebe conteúdo aprovado capturado, não arquivo alterado · arquivo/captura/Postgres e serviço reais. | 04 · 04.2 |
| V-09d | Reprovação, continuação, ressalvas ou sessão substituta → execução recebe 'Não altere os critérios.' e revisão conserva contrato/base · prompts/ciclo reais. | 04 · 04.2 |
| V-09e | Revisão roteirizada execute → execução review → revisão aprovada → rodadas e fechamento iguais à #9, sem contagem de tarefas · Postgres/worker reais, runtime roteirizado. | 04 · 04.3 |
| V-09f | Ciclo direto sem _tasks.md continua; posse/planejamento inválidos param e documento antigo/outra sessão não avança → apenas guarda de conjunto dispensada · Postgres/worker reais. | 04 · 04.3 |
| V-10a | Direta sem aprovação inicia sem withoutCriteria → review_criteria_missing e nenhum ciclo · serviço/Postgres reais. | 04 · 04.1 |
| V-10b | Sem aprovação, withoutCriteria=true → basis=issue e pasta docs/specs/issue-42/; prompt/relatório pedidos como sem critérios · serviço/Postgres/runtime roteirizado. | 04 · 04.1 |
| V-10c | Aprovar critérios depois de ciclo issue iniciado → ciclo antigo continua issue e novo ciclo usa criteria · serviço/Postgres reais. | 04 · 04.1 |
| V-10d | Nova rodada/retry do ciclo issue → preserva marca sem critérios, Issue e regras, sem exigir _tasks.md · prompts/ciclo reais. | 04 · 04.2 |
| V-11a | Rotas PRD/Tech Spec e linhas legadas tasks → mesmas guardas, prompts, contagem, ações, limites e documento da #9; suítes existentes permanecem com mesmos oráculos · funções/ciclo/Postgres reais. | 04 · 04.4 |
| V-12a | Pendente para dona versus leitora → dona vê Aprovar critérios/Pedir ajuste, leitora vê conteúdo sem ações; finais/expirada não têm ações · componente real/cliente falso. | 05 · 05.1 |
| V-12b | Aprovada, ajuste pedido e expirada → textos exatos com nome/data e ajuste; regravação não muda conteúdo capturado e arquivo no limite de artefato mantém corte/marcador existentes · componente real. | 05 · 05.1 |
| V-12c | Enviar ajuste vazio/whitespace ou >2000 → bloqueado; texto válido em 1/2000 → envio com rótulo O que ajustar · componente real. | 05 · 05.1 |
| V-12d | Enviar decisão → botão com aria-busy/nome visível; mudança de estado anunciada polite e erro de envio visível, sem perder conteúdo · componente real. | 05 · 05.1 |
| V-12e | Timeline recebe proposta v2 e dona aprova → mutation manda versão/chave corretas, releitura mostra aprovado; CONFLICT mostra erro e estado atual · conversa/hook reais, transporte falso. | 05 · 05.2 |
| V-12f | Troca pendente Claude Opus/Máximo → agente fixo Claude Code e seletores preenchidos; Sonnet/Alto → confirm envia choice · componente/hook reais, transporte falso. | 05 · 05.3 |
| V-12g | Modelo sai do catálogo ou ocorre erro → mensagem atual, cartão pendente e escolha corrigível; recusa não envia choice · componente/hook reais. | 05 · 05.3 |
| V-12h | Direta planejada ou trocada com sessão, versus direta sem sessão → aba Revisão aparece só nos dois primeiros; rotas tasks preservadas · componentes/hooks reais. | 05 · 05.4 |
| V-12i | Critérios aprovados → frase Revisa contra: Issue #42 e critérios em {caminho}, escolhas lembradas e início habilitado; ciclo issue preexistente continua exibindo sem critérios · componentes reais. | 05 · 05.4 |
| V-12j | Sem aprovação → aviso e início desabilitado; Revisar mesmo assim pede confirmação exata, cancelar não envia e confirmar envia withoutCriteria; leitora sem ações · componentes/hooks reais. | 05 · 05.4 |
| V-12k | Troca Opus/Máximo → Sonnet/Alto → histórico mostra anterior/nova; valores iguais/legados não inventam mudança; diálogo de abertura e cartões antigos preservados · componentes reais. | 05 · 05.5 |
| V-13a | Direta sem ciclo, mesmo com turno concluído → bloqueada por review_not_approved com texto exato · regra real da publicação #20. | 06 · 06.2 |
| V-13b | Direta com último ciclo approved → liberada quando demais pré-condições permitem · regra real da publicação #20. | 06 · 06.2 |
| V-13c | Direta com último ciclo accepted → liberada; caveats ainda não aceitas → bloqueada · regra real da publicação #20. | 06 · 06.2 |
| V-13d | Revisão antiga aprovada seguida de novo ciclo reviewing/executing/failed/stopped → bloqueada; PRD/Tech Spec e prioridades comuns conservadas · regra real da publicação #20. | 06 · 06.2 |
| V-14a | Operadora autenticada com rota direta aprovada abre sessão → cartão com critérios capturados, clica Aprovar critérios → sessão implementa após mensagem, inicia revisão pela aba → estado Aprovada e relatório acessível · navegador/API/Postgres/captura/fila/worker reais, runtime roteirizado. | 07 · 07.1 |

## Foco de revisão

1. Arquivo regravado após aprovação → revisão recebe conteúdo aprovado, não o checkout atual → V-09c em 04.2.
2. Outra sessão captura o mesmo caminho → versão só envelhece pela captura da própria sessão → V-06g em 02.3.
3. Decisões concorrentes ou fila falhando → uma decisão e uma mensagem ou rollback integral → V-06e/V-04f em 02.3.
4. Confirmação chega antes da troca de modelo → aguardar SDK/turno e falhar entrega quando recusado → V-08a/V-08d em 03.2/03.4.
5. #20 libera direta por turno → D-02 coerente e gate real depende do último ciclo → V-13a–V-13d em 06.2, evidência compartilhada da mini-tarefa 02.1 da #20.
