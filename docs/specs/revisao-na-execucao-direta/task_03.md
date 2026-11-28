---
status: completed
title: Aplicar modelo e esforço na sessão que troca de rota
type: backend
complexity: high
---

# Task 03: Aplicar modelo e esforço na sessão que troca de rota

## Visão geral

Entrega a escolha transacional no catálogo do agente atual e sua aplicação antes do próximo turno. Preserva a sessão, o contexto e o caminho de falha de entrega.

> Spec: [spec.md](spec.md). Dependências e ordem: [_tasks.md](_tasks.md).

<critical>
- LEIA spec.md, AGENTS.md/CLAUDE.md e regras aplicáveis antes de começar. Siga .agents/rules/code-standards.md (inclusive limite de 100 linhas de código por arquivo) e mantenha espelhos .claude quando forem alterados.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque [x] após executar e ver passar o Pronto quando. Caminhos novos estão identificados; divida helpers/testes por responsabilidade para respeitar limites de tamanho.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Não implemente sugestões fora do escopo, não altere skills, estados/vereditos do ciclo ou publique código.
- TESTES JUNTO COM O CÓDIGO: leia .agents/skills/software-testing/SKILL.md e references/escolha-e-desenho.md. Use cenário → resultado da spec → fronteira real; asserções específicas, relógio/IDs controlados e dublês só nos runtimes externos. Não copie o resultado da implementação nem use mera ausência de exceção.
- Ao começar, mude status para in_progress aqui e no manifesto. Atualize contagem e anote comandos, resultados e desvios por mini-tarefa. completed exige todas as provas; nenhuma revisão individual é exigida.
- A revisão spec-conformance acontece uma vez na feature inteira, depois de todas as tarefas completed; se reprovada, corrigir e revisar novamente.
</critical>

## Requisitos

- REQ-013 e REQ-014: DEVE validar escolha no catálogo e gravar escolha anterior/nova, sessão e mensagem atomicamente; erro mantém proposta pendente.
- RN-09: DEVE manter agente e escolha atual quando não modificada; retomadas usam escolha persistida.
- US-02 cenários 2–4; DEC-04 e P-03: DEVE aplicar escolha no runtime vivo antes do turno da confirmação; recusa segue falha de entrega existente.
- §19: DEVE registrar route_switch.choice_applied com sessão, modelo e esforço.
- §9: recusar troca DEVE manter mensagem de spec e modelo; diálogo de abertura e última escolha DEVEM permanecer.

## Interfaces

- **Consome:** Colunas de escolha da task_01, mensagem de confirmação produzida na task_02, catálogo sessionAgentCatalog e runtime handle atual.
- **Produz:** tasks.session.decideRouteSwitch com choice?: {model:string;effort:string} em confirm; escolha persistida e campos anterior/nova em RouteSwitchView/histórico; contrato assíncrono do RuntimeHandle para aplicar escolha antes da entrega.

## Mini-tarefas

- [x] **03.1 — Validar escolha e persistir confirmação atomicamente**
  - **Arquivos:** `packages/api/src/application/database/dao/routeSwitchDao.ts`, `packages/api/src/application/terminal/routeSwitch.ts`, `packages/api/src/application/terminal/agentSessionRuntime.ts`, `packages/api/src/application/services/terminal/routeSwitchService.ts`, `packages/api/src/controllers/routeSwitchController.ts`, `packages/api/src/schemas/session.ts`, `packages/api/src/infra/sessionInteractionComposition.ts`, `packages/api/src/infra/database/dao/terminal/routeSwitchDecision.ts`, `packages/api/src/infra/database/dao/terminal/routeSwitchReads.ts`, `packages/api/test/route-switch-choice.test.ts (criar)`.
  - **Testes:** V-07a, V-07b, V-07d, V-11e.
  - **Pronto quando:** `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/route-switch-choice.test.ts` passa.
  - **Nota:** Espelhar validação de abertura; choice ausente mantém valores atuais. Acrescentar capacidade de escolha no handle sem quebrar adaptadores existentes; operações externas só na entrega.

- [x] **03.2 — Aplicar escolha no adaptador Claude**
  - **Arquivos:** `packages/api/src/infra/terminal/agentSdkSession.ts`, `packages/api/src/infra/terminal/agentSdkSessionRuntime.ts`, `packages/api/src/infra/terminal/agentSdkSession.test.ts`.
  - **Testes:** V-08a, V-08b.
  - **Pronto quando:** `rtk pnpm --dir packages/api exec vitest run src/infra/terminal/agentSdkSession.test.ts` passa.
  - **Nota:** setModel e applyFlagSettings({effortLevel}) devem concluir antes da mensagem do turno; rejeição propagada à entrega.

- [x] **03.3 — Escolha atual a cada turno Codex**
  - **Arquivos:** `packages/api/src/infra/terminal/codex/codexTurnDispatch.ts`, `packages/api/src/infra/terminal/codex/codexSessionStart.ts`, `packages/api/test/codex-runtime-choice.test.ts (criar)`.
  - **Testes:** V-08c.
  - **Pronto quando:** `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/codex-runtime-choice.test.ts` passa.
  - **Nota:** Conferir turn/start com model/effort atuais em turnos sucessivos, usando dublê de app-server existente.

- [x] **03.4 — Entrega e retomada usam escolha persistida**
  - **Arquivos:** `packages/api/src/application/services/terminal/messageDelivery.ts`, `packages/api/src/application/services/terminal/sessionResume.ts`, `packages/api/src/infra/sessionWorkerComposition.ts`, `packages/api/test/session-delivery.test.ts`, `packages/api/test/route-switch-choice-resume.test.ts (criar)`.
  - **Testes:** V-07c, V-08d.
  - **Pronto quando:** `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-delivery.test.ts test/route-switch-choice-resume.test.ts && rtk pnpm --dir packages/api typecheck` passa.
  - **Nota:** RuntimeHandle.push hoje é síncrono; aguardar aplicação da escolha antes de push. Se falhar, registrar falha normal, sem entregar confirmação como se aplicada.

## Detalhes de implementação

Espelhe os padrões existentes abaixo e os contratos da spec; não crie abstrações ou decisões novas para preencher lacunas. Cada teste atribuído especifica sua fronteira. Testes em packages/api/test exigem --config vitest.integration.config.ts; a configuração padrão inclui apenas src/**/*.test.ts.

### Arquivos relevantes

- `packages/api/src/application/terminal/sessionAgentCatalog.ts`: padrão ou restrição a consultar.
- `packages/api/src/application/terminal/agentSessionRuntime.ts`: padrão ou restrição a consultar.
- `packages/api/src/application/services/terminal/messageDelivery.ts`: padrão ou restrição a consultar.
- `packages/api/test/codex-runtime-start.test.ts`: padrão ou restrição a consultar.

### Arquivos afetados

Os caminhos exatos e a indicação de criação constam em cada mini-tarefa. Os arquivos de publicação da task 06 são previstos e não existem ainda.

### Decisões relacionadas

DEC-04; não trocar agente, fechar sessão viva ou abrir sessão nova.

### Skills obrigatórias

- `.agents/skills/layered-backend/SKILL.md`.
- `.agents/skills/trpc-nextjs/SKILL.md`.
- `.agents/skills/software-testing/SKILL.md`.

## Premissas

P-03 cobre apenas expectativa dos SDKs reais; dublês provam chamadas e ordem, não eficácia no fornecedor. Nenhuma skill é modificada.

## Testes atribuídos

- [x] V-07a: Claude Opus/Máximo confirma Sonnet/Alto → sessão e troca guardam anterior/nova e mensagem numa transação; ID/agente não mudam · serviço/Postgres/catálogo reais.
- [x] V-07b: Modelo Codex removido ou esforço inválido → erro choice_invalid/model_unavailable atual, proposta pendente e sessão sem alteração · serviço/Postgres/catálogo reais.
- [x] V-07c: Confirmação com sessão interrompida → retomada recebe escolha nova e mesmo histórico · Postgres/entrega reais, runtime roteirizado.
- [x] V-07d: Confirmar sem escolha ou com valores atuais → mantém escolha; falha ao enfileirar reverte troca e escolha · Postgres real.
- [x] V-08a: Runtime Claude vivo recebe escolha diferente → setModel e applyFlagSettings resolvem antes de processar confirmação · adaptador real/SDK falso.
- [x] V-08b: SDK Claude rejeita troca → mensagem não é entregue ao turno e falha segue contrato de entrega · adaptador real/SDK falso.
- [x] V-08c: Dois turnos Codex separados por escolha nova → segundo turn/start carrega novos model/effort e mesmo thread · adaptador real/app-server falso.
- [x] V-08d: Runtime recusa aplicar escolha antes de push → entrega registra motivo e segue falha existente, sem turno com confirmação no modelo antigo · entrega real/runtime falso.
- [x] V-11e: Recusar troca com choice ou abrir sessão pelo diálogo normal → recusa não muda modelo/mensagem; abertura mantém escolha lembrada · serviços/Postgres reais e regressões existentes.

## Critérios de sucesso

- Todas as mini-tarefas marcadas somente após seus comandos passarem e todos os casos atribuídos comprovados.
- Escolha aplicada antes da confirmação para ambos agentes, inclusive retomada e falhas, sem perder histórico.
- Ao fechar a tarefa, executar rtk pnpm --dir packages/api test e rtk pnpm --dir packages/api test:integration uma vez, sem TEST_DATABASE_URL; typecheck API após agrupar edições.
- Não aumentar timeouts nem reduzir workers. Explicar qualquer verificação bloqueada; não descrevê-la como aprovada.

## Registro de execução

- 2026-11-27 · 03.1 — O input de `decideRouteSwitch` aceita `choice?: { model, effort }`, que só vale em `confirm`. `routeSwitchChoice.ts` (novo) valida a escolha com `requireValidChoice`, que agora é exportado de `reviewStartChecks.ts`, contra o catálogo do agente da sessão. Sem escolha, a sessão mantém os valores atuais. A DAO grava anterior e nova em `task_route_switches` e atualiza `model`/`effort` da sessão na mesma transação da mensagem. `RouteSwitchView`/`RouteSwitchRecord` ganharam os quatro campos. `RuntimeHandle.applyChoice?` é opcional. A validação vem de `infra/routeSwitchChoiceComposition.ts` (novo) ou de `overrides.choices`. `vitest run --config vitest.integration.config.ts test/route-switch-choice.test.ts` → 8/8. A parte de abertura da V-11e (escolha lembrada) segue coberta por `terminal-preflight-remembered-choice.test.ts` e pelos testes `route-switch-*`, todos verdes. Desvio: `routeSwitchView.test.ts` e `apps/web/src/test/session.ts` ganharam os quatro campos nulos nos fixtures.
- 2026-11-27 · 03.2 — `agentSdkChoice.ts` (novo) chama `setModel` e depois `applyFlagSettings({ effortLevel })`, só para o valor que mudou, e devolve `false` sem chamar nada quando a escolha não mudou. `AgentSdkSession.applyChoice` delega para ele. `agentSdkSessionRuntime.ts` não precisou mudar. `vitest run src/infra/terminal/agentSdkSession.test.ts` → 4/4.
- 2026-11-27 · 03.3 — `CodexSession.applyChoice` guarda a escolha atual, e `sendCodexTurn` recebe `choice` e monta cada `turn/start` com ela. `codexSessionStart.ts` não precisou mudar. `vitest run --config vitest.integration.config.ts test/codex-runtime-choice.test.ts` → 1/1.
- 2026-11-27 · 03.4 — `MessageDeliveryStep` lê `model`/`effort` da sessão e espera `handle.applyChoice` antes do `push`. Quando a escolha muda, registra `route_switch.choice_applied`; quando o runtime recusa, marca as mensagens como `undelivered`, registra `delivery_failed` (`choice_rejected`) e não faz `push`. A retomada já usava a escolha gravada, então `sessionResume.ts` não mudou. `vitest run --config vitest.integration.config.ts test/session-delivery.test.ts test/route-switch-choice-resume.test.ts` → 6/6; typecheck da API sem erros.
- Fechamento: `pnpm --dir packages/api test` → 972 passaram. `pnpm --dir packages/api test:integration` → 1027 passaram e 5 foram pulados. `pnpm --dir apps/web test` → 710 passaram; `tsc --noEmit` do web sem erros. Playwright `route-switch.spec.ts` não foi executado: a tela ainda não envia `choice` (task 05), e o prefixo da mensagem que ele confere não mudou.
- 2026-11-28 · review-002/003 — Na recusa de `applyChoice`, `MessageDeliveryStep` agora cancela pedidos pendentes, fecha o runtime, faz flush, remove o handle, encerra a sessão, registra a nota de sistema e marca mensagens como não entregues; os casos foram isolados em `session-delivery-choice.test.ts`. A correção de review-003 agrupa `sessionId`, `handle`, `queued` e `error` no tipo `ChoiceRejection`, preservando a ordem de encerramento. Verificações prescritas pela review-003: integração focada e typecheck da API, ambas aprovadas.
