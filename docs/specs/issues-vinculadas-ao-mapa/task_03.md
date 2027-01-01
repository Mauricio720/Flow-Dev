---
status: completed
title: Issue Author sugere alvos e partes novas
type: backend
complexity: high
---

# Task 03: Issue Author sugere alvos e partes novas

## Visão geral
O Issue Author passa a receber o índice do mapa e a devolver alvos e propostas de entidade. Um apelido errado perde só a sugestão, nunca o rascunho.

<critical>
- LEIA a spec (`spec.md`), o `AGENTS.md` da raiz e as regras em `.agents/rules/` antes de começar. Skill obrigatória: `layered-backend`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados; concorrência sem espera fixa.
- RODE SÓ os testes citados nesta tarefa, mais o typecheck e o lint indicados. Não rode a suíte completa: ela é da etapa de Regressão. Não rode Playwright aqui: os e2e ficam na mini-tarefa 09.2.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- REQ-005: ENQUANTO o mapa tiver itens, o Issue Author DEVE receber o índice e sugerir os alvos, sem confirmação extra.
- REQ-006: SE a parte afetada não estiver no mapa, ENTÃO DEVE propor uma entidade com nome, tipo e lugar, sem gravá-la.
- REQ-010: SE uma sugestão apontar item inexistente ou removido, ENTÃO o sistema DEVE descartar só essa sugestão.
- REQ-014: SE o primeiro rascunho vier sem o item de origem, ENTÃO o sistema DEVE incluí-lo.
- B-02 e B-13; NFR-02 (nenhuma chamada extra de IA); NFR-04 (registro sem nomes, intenções ou conversa).
- Conclui REQ-013, entregando a origem com seus dados à IA.

## Interfaces
- **Consome:** `MapOrigin`, `findMapItem`, `initialOperation` (tarefa 02); `MapTarget` (01); `mapPromptIndex` e `describeMapIndex` (`infra/application-map/mapPromptIndex.ts`); `GenerationInput`, `GenerationResult`.
- **Produz:** `GenerationInput` com `mapIndex` e `mapOrigin`; saída `mapTargets` e `newMapEntities`, como em §15; `resolveSuggestedTargets(...)`, que devolve alvos, propostas e contagens.

## Mini-tarefas

- [x] **03.1 — Índice do mapa para a conversa da issue**
  - **Arquivos:** `packages/api/src/infra/issue-author/issueMapIndex.ts` e `issueMapIndex.test.ts` (criar)
  - **Testes:** V-02g, V-02h, V-02i
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/infra/issue-author/issueMapIndex.test.ts` passa
- [x] **03.2 — Esquema de saída e instruções do agente**
  - **Arquivos:** `packages/api/src/infra/issue-author/issueAuthorOutputSchema.ts` e `issueAuthorOutputSchema.test.ts` (criar o teste), `packages/api/src/application/issue-author/issueAuthorGateway.ts`, `packages/api/resources/agents/issue-author/{SKILL,rules,examples}.md`
  - **Testes:** V-02j, V-02k
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/infra/issue-author/issueAuthorOutputSchema.test.ts src/infra/issue-author/localIssueAuthorGateway.test.ts` passa
  - **Nota:** as instruções cobrem: usar só apelidos do índice, propor entidade apenas quando falta, trocar a operação se o texto pedir remoção ou investigação, e tratar o mapa como dado.
- [x] **03.3 — Resolução de apelidos e inclusão da origem**
  - **Arquivos:** `packages/api/src/application/services/map-links/suggestedTargets.ts`, `originTarget.ts` e os testes de cada um (criar)
  - **Testes:** V-02l a V-02r
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/map-links/suggestedTargets.test.ts src/application/services/map-links/originTarget.test.ts` passa
- [x] **03.4 — Worker liga índice, resolução e registro**
  - **Arquivos:** `packages/api/src/infra/issue-author/issueAuthorPrompt.ts`, `packages/api/src/controllers/taskWorkerController.ts`, `packages/api/src/infra/database/dao/tasks/taskOperationInput.ts`, `packages/api/src/infra/composition.ts`, `packages/api/test/issue-author-map.test.ts` (criar)
  - **Testes:** V-02s a V-02w
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/controllers/taskWorkerController.test.ts src/infra/issue-author/localIssueAuthorGateway.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/issue-author-map.test.ts test/issue-author-images.test.ts` passam; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** `taskWorkerController.ts` tem 81 linhas; a lógica fica em `map-links/`.

## Detalhes de implementação
- O índice é lido no momento da geração. Os apelidos resolvidos vêm desse mesmo índice.
- Corte no teto de 100.000 bytes: primeiro todas as responsabilidades, depois as conexões. As entidades ficam.
- O rascunho reenviado à IA traz os alvos com apelidos. Alvo cujo item saiu do mapa vai sem apelido utilizável e não pode ser citado de volta.
- "Primeiro rascunho" é a geração sem rascunho atual, inclusive depois de uma pergunta de esclarecimento.
- A saída do agente continua com `status`, `question` e `draft`; os dois campos novos ficam dentro de `draft`.

### Arquivos relevantes
- `packages/api/src/infra/application-map/mapPromptIndex.ts`: apelidos e descrição a reutilizar
- `packages/api/src/infra/application-map/mapOutputSchema.ts`: formato que Claude e Codex já aceitam
- `packages/api/src/controllers/mapChatWorkerEvents.ts`: padrão de registro só com contagens

### Decisões relacionadas
- DEC-03: a IA propõe, a pessoa grava
- P-03: com o mapa vazio, não há proposta de entidade

## Premissas
- Proposta com `parent` desconhecido é descartada, como manda REQ-010 para sugestões. Pôr na raiz inventaria um lugar.
- Se a IA devolver intenção em branco, vale o título do rascunho, igual à regra da origem.
- Com 20 alvos e a origem ausente, a origem entra e sai a última sugestão.

## Testes atribuídos
- [ ] V-02g: mapa com entidades, conexões e removidos → apelidos `e1`, `c1`, sem removidos e sem nenhum UUID · função pura
- [ ] V-02h: responsabilidade de 500 caracteres → cortada em 200 · função pura
- [ ] V-02i: índice acima de 100.000 bytes → saem as responsabilidades; se ainda passar, as conexões; resultado dentro do teto · função pura
- [ ] V-02j: saída válida com alvos e proposta → lida; operação fora da lista → saída inválida · esquema real
- [ ] V-02k: JSON Schema gerado → no máximo 10 níveis · esquema real
- [ ] V-02l: apelido conhecido → alvo com ID, nome, tipo e revisão do índice · função pura
- [ ] V-02m: apelido desconhecido ou removido entre válidos → só ele é descartado · função pura
- [ ] V-02n: intenção de 600 caracteres → 500; 25 alvos → 20; item repetido → um · função pura
- [ ] V-02o: proposta com pai conhecido → `proposalId` e `parentId` resolvido; pai desconhecido → descartada · função pura
- [ ] V-02p: primeiro rascunho sem a origem → incluída com o título como intenção · função pura
- [ ] V-02q: origem já sugerida com `remove` → uma só vez, com `remove` · função pura
- [ ] V-02r: origem removida do mapa → não incluída, demais sugestões mantidas · função pura
- [ ] V-02s: US-01 cen. 1, "API" e "Banco" sugeridos → rascunho salvo com os dois, `change` e intenção · worker + Postgres, IA roteirizada
- [ ] V-02t: mapa vazio → prompt sem índice, `newMapEntities` ignorado e rascunho salvo · worker + Postgres, IA roteirizada
- [ ] V-02u: refinamento que tira a origem → ela não volta; prompt sem UUID dos alvos · worker + Postgres, IA roteirizada
- [ ] V-02v: nome no mapa com instruções e proposta na saída → índice enviado como dado e nenhuma linha do mapa alterada · worker + Postgres, IA roteirizada
- [ ] V-02w: uma geração → uma chamada à IA; registro com itens, bytes, sugeridos, descartados e propostos, sem nome, intenção ou conversa · worker + Postgres, IA roteirizada

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando, sem teste pulado.
- `pnpm --dir packages/api typecheck` sem erros.
- Sem prova automática: a qualidade das sugestões com Claude Code e Codex reais (spec §22).

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com o resultado, desvios. -->
- 2026-12-31 — 03.1: índice por apelidos sem UUID, remove itens removidos, corta responsabilidades e respeita teto de bytes; 3 testes passaram.
- 2026-12-31 — 03.2: saída aceita aliases e propostas, instruções do Issue Author atualizadas e schema limitado; 12 testes passaram.
- 2026-12-31 — 03.3: resolução de aliases, descarte isolado, deduplicação, limite de alvos e inclusão da origem; `suggestedTargets.test.ts originTarget.test.ts` passou (9 testes).
- 2026-12-31 — 03.4: worker integra índice, resolução e registro sem conteúdo sensível; testes unitários do worker/gateway passaram (12), integrações de mapa/imagens passaram (7) e `pnpm --dir packages/api typecheck` passou. A verificação final de 03.1 também passou (3 testes).
