---
status: completed
title: Migration 0080 e agente System Design
type: backend
complexity: high
---

# Task 01: Migration 0080 e agente System Design

## Visão geral
Cria as sete tabelas do mapa e acrescenta o agente `system_design` às Configurações. As demais tarefas gravam e leem nessas tabelas.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.agents/rules/`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Dividir um arquivo para respeitar o limite de 100 linhas é permitido. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados.
- NÃO rode a suíte completa nem e2e nesta tarefa: só os arquivos de teste citados, o typecheck e o lint dos pacotes alterados. Os e2e rodam na 09.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas; não marque nada sem prova.
</critical>

## Requisitos
- Modelo de dados da spec §14, com as restrições de cada tabela.
- REQ-015 (parte): a escolha do agente "System Design" existe por projeto; sem linha salva, vale o padrão dos demais.
- US-06 cen. 2 (parte): o administrador escolhe provedor, modelo e esforço; o membro só lê.
- Spec §21: migration só aditiva, com rollback que remove as tabelas e as escolhas do agente.
- Não muda (§9): Issue Author, Planejamento e Skill Human mantêm as próprias configurações.

## Interfaces
- **Consome:** `projects` e `users` de `infra/database/schema.ts`; `AGENT_KINDS` de `application/agents/agentTypes.ts`.
- **Produz:**
  - tabelas Drizzle `projectMaps`, `mapEntities`, `mapConnections`, `mapPositions`, `mapRevisions`, `mapChatMessages`, `mapChatRequests`, exportadas por `infra/database/schema.ts`;
  - `AgentKind` com `"system_design"`;
  - migration `0080_application_map` e `0080_application_map_rollback`.

## Mini-tarefas

- [x] **01.1 — Migration 0080, schema e rollback**
  - **Arquivos:** `packages/api/src/infra/database/schema/applicationMap.ts` e `applicationMapChat.ts` (criar), `packages/api/src/infra/database/schema.ts` (exportar), `packages/api/src/infra/database/schema/projectAgentSettings.ts`, `packages/api/drizzle/0080_application_map.sql` e `0080_application_map_rollback.sql` (criar), `packages/api/drizzle/meta/_journal.json`, `packages/api/test/databaseMigrations.ts`, `packages/api/test/application-map-migration.test.ts` (criar)
  - **Testes:** V-15a, V-15b, V-15c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-migration.test.ts test/comprehension-migration.test.ts test/agent-settings-dao.test.ts` passa
  - **Nota:** confirme que 0080 continua livre. A última entrada do journal é a 0079, com `idx` 76 e `when` 1795800000020; a nova precisa de um `when` maior.
- [x] **01.2 — Agente `system_design` na API e nas Configurações**
  - **Arquivos:** `packages/api/src/application/agents/agentTypes.ts`, `packages/api/src/infra/agents/agentInstructions.ts` (excluir o novo tipo de `InstructedAgent` até a 05), `packages/api/src/application/services/projects/agentSettingsService.test.ts`, `packages/api/test/agent-settings.test.ts`, `apps/web/src/features/projects/project-settings/agentSettingsCopy.ts`, `apps/web/src/features/projects/project-settings/AgentSettings.test.tsx`, `apps/web/src/test/projects.ts`
  - **Testes:** V-15d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/projects/agentSettingsService.test.ts`, `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/agent-settings.test.ts` e `pnpm --dir apps/web exec vitest run src/features/projects/project-settings/AgentSettings.test.tsx` passam; `pnpm --dir packages/api typecheck`, `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros

## Detalhes de implementação
Espelhe `schema/comprehension.ts` e `0076_comprehension.sql`: a 0076 já fez a mesma ampliação de `project_agent_settings_agent_check`.

- Valores gravados: os da seção "Restrições globais" de `_tasks.md`.
- `map_entities`: FK composta `(map_id, parent_id)` para `(map_id, id)`; `map_connections`: FKs compostas nas duas pontas. Elas impedem ponta de outro projeto mesmo que o serviço erre.
- `map_id` com `on delete cascade` desde `project_maps`, que cascateia de `projects`. Autoria e `request_id` das revisões usam `on delete set null`, para que excluir uma pessoa não apague o histórico. Conversa e pedidos cascateiam da pessoa.
- Índice único parcial em `map_chat_requests (map_id, user_id)` para `state in ('queued','running')` e índice por `(host_id, state, created_at)` para a fila.
- `attempts` entre 0 e 2; `removal_state` em `pending`, `confirmed`, `discarded` ou nulo.

### Arquivos relevantes
- `packages/api/test/comprehension-migration.test.ts`: modelo dos testes de aplicar, reverter e reaplicar.
- `apps/web/src/features/projects/project-settings/components/AgentSettingsEditor.tsx`: a tela lista os agentes que a API devolve.

### Arquivos afetados
- `packages/api/test/agent-settings.test.ts`: hoje espera 3 agentes; passa a 4.

### Decisões relacionadas
- DEC-02 (spec §17): fila própria, com `host_id`.
- DEC-04 e DEC-05 da arquitetura: IDs do banco, remoção lógica e revisões numeradas por mapa.

## Premissas
- O rótulo nas Configurações é "System Design", com a descrição "Interpreta os pedidos do chat e propõe as mudanças do mapa.".

## Testes atribuídos
- [ ] V-15a: projeto com `issue_author` e `skill_human` salvos → aplicar a 0080 mantém as duas linhas iguais, aceita `system_design` e recusa um agente desconhecido · Postgres
- [ ] V-15b: projeto com `system_design` salvo e um mapa → o rollback remove as sete tabelas e só a escolha de `system_design`; reaplicar funciona · Postgres
- [ ] V-15c: projeto com entidade, filha, conexão, posição, revisão, mensagem e pedido → excluir o projeto apaga tudo sem erro de FK · Postgres
- [ ] V-15d: administrador abre as Configurações → vê Issue Author, Planejamento, Skill Human e System Design; salvar o quarto não muda os outros três, e o membro só lê · router com Postgres e componente

## Critérios de sucesso
- Mini-tarefas marcadas, com o "Pronto quando" executado, e testes atribuídos passando.
- Migration registrada no journal e em `FEATURE_MIGRATIONS`, com rollback testado.
- Typecheck dos dois pacotes e lint da web sem erros.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos e resultado · desvios. -->
- 2026-12-30 · 01.1 · Adicionadas as sete tabelas, checks/FKs/índices, migration, rollback, journal, `FEATURE_MIGRATIONS` e testes de preservação, rollback/reaplicação e cascata do projeto. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-migration.test.ts test/comprehension-migration.test.ts test/agent-settings-dao.test.ts` — passou (3 arquivos, 11 testes). Instalação de dependências executada com `pnpm install --frozen-lockfile` porque o worktree não tinha Vitest instalado.
- 2026-12-30 · 01.2 · Registrei `system_design` na API e nas Configurações, com acesso de leitura para membro e edição para admin; a escolha não afeta os outros agentes. Serviço (6 testes), integração (10), componente web (10), typechecks da API/web e lint da web passaram. O lint reportou 1 warning pré-existente em `useConversationScroll.ts` (símbolo `Follow` não usado), sem erros.
