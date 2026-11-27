---
status: completed
title: Jornada integrada e desempenho da consulta completa
type: test
complexity: high
---

# Task 05: Jornada integrada e desempenho da consulta completa

## Visão geral
Prova a conexão UI, API e banco com uma jornada da lista e mede o custo da API completa, incluindo as leituras de progresso. Não basta medir a consulta antes de adicionar tarefas e revisão. Esta tarefa não cria um gate manual.

<critical>
- Leia as skills aplicáveis antes de implementar: `layered-backend`/`trpc-nextjs` no backend; `nextjs-folder-structure`/`trpc-nextjs` no web; sempre `.agents/skills/software-testing/SKILL.md`. No web leia PRODUCT.md, DESIGN.md e o guia Next.js local pertinente.
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md/CLAUDE.md, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- NFR-01: página de 20 trabalhos com 5.000 eventos por trabalho DEVE responder em até 500 ms no p95 no banco de teste local.
- V-10 e V-11 da matriz: comprovar ordem, etapa e dados da lista no sistema integrado e o desempenho com volume.
- Definição de pronto (§24): verificações automatizadas pertinentes passam; E2E sem fixme nem skip; nenhuma migration ou flag.

## Interfaces
- **Consome:** `assignedIssues.active` com cursor activityAt/id, `lastActivityAt` e `progress` completo (§15); componentes e polling entregues; fixtures `seed`, `workSeed`, `db`, `signInAs` em `apps/web/e2e/fixtures`.
- **Produz:** `apps/web/e2e/active-work.spec.ts`, helper `apps/web/e2e/fixtures/activitySeed.ts` e `packages/api/test/assigned-work-performance.test.ts`; logs com contagens E2E e p95 medido.

## Mini-tarefas

- [x] **05.1 — Jornada de dois trabalhos em etapas diferentes**
  - **Arquivos:** `apps/web/e2e/active-work.spec.ts` (criar), `apps/web/e2e/fixtures/activitySeed.ts` (criar).
  - **Testes:** V-10a
  - **Pronto quando:** `rtk pnpm --dir apps/web e2e:prepare` e `rtk pnpm --dir apps/web test:e2e e2e/active-work.spec.ts` passam com 1 passed, 0 failed e 0 skipped, sem fixme.
  - **Nota:** leia `.agents/skills/e2e-environment/SKILL.md`, `.agents/rules/e2e-testing.md` e `.agents/skills/software-testing/SKILL.md`; ambiente descartável na porta 3100, GitHub falso, operadora com credencial semeada. Não acessar serviços reais.
- [x] **05.2 — Medir p95 do endpoint completo com 100.000 eventos**
  - **Arquivos:** `packages/api/test/assigned-work-performance.test.ts` (criar), `packages/api/test/assigned-activity-support.ts`; leitores `workActivityReads.ts`, `activeReads.ts` e `*ProgressReads.ts` na pasta do DAO apenas se a medição exigir otimização com os índices existentes.
  - **Testes:** V-11a
  - **Pronto quando:** `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/assigned-work-performance.test.ts` passa com p95 ≤ 500 ms e valores registrados.
  - **Nota:** 1 aquecimento e 20 amostras; p95 = 19º menor tempo. Gere eventos por SQL em lote, exclua seed do cronômetro, meça chamada completa ao caller, não só SQL. Se falhar, investigue; não aumente timeout nem reduza workers. Coluna desnormalizada exige nova DEC na spec, fora desta execução.

## Detalhes de implementação
**E2E (`e2e-environment`):**
- Use `seed.operator()`, e depois `workSeed.approvedWork(project, operator)` duas vezes: A primeiro, B depois.
- Em seguida, `seedRunningSession(db, …)` insere em A uma sessão `running` do `claude`, com `planning_decision_id` de `tasks.planning_decision_id`, `route` da decisão, `request_key` aleatório, `checkout_path` e `dirty: false`. Junto vai um evento `started`, os dois com horário explícito posterior a tudo, por exemplo `um timestamp fixado pela fixture posterior às reivindicações`. Assim a ordem não depende de milissegundos.
- A limpeza de `WorkSeed.cleanup` já apaga as sessões por `task_id`, e os eventos vão junto em cascata.
- A seed dá o mesmo título e o mesmo número às duas Issues: identifique cada item pelo `href` do link (contém o `taskId`).
- Use localizadores acessíveis: `getByRole("list", { name: "Trabalho em andamento" })`.


### Arquivos relevantes
- `apps/web/e2e/work-workspace.spec.ts`, `fixtures/workSeed.ts` e `fixtures/seed.ts`: padrão de sessão, operadora e limpeza.
- `packages/api/test/assigned-support.ts` e `assigned-activity-support.ts`: Postgres real e seeds com relógio controlado.
- `packages/api/vitest.integration.config.ts`: configuração obrigatória para arquivos em `test/`.

### Arquivos afetados
- Os três arquivos novos e o suporte de atividade listados nas mini-tarefas. Divida auxiliares conforme o limite de 100 linhas.

### Decisões relacionadas
- Consome DEC-01, DEC-02 e DEC-03 sem alterar suas decisões; sem migration/flag (§14/§20). Performance mede a solução final de leitura.

## Premissas
- Docker/Postgres e binários locais necessários ao ambiente são pré-requisitos de execução, não bloqueios constatados nesta fase documental.
- A sensação de ordem com agentes reais (§22) fica fora das tarefas, pois é avaliação manual da pessoa usuária.

## Testes atribuídos
- [x] V-10a: operadora com dois trabalhos aprovados no mesmo projeto: A semeado antes de B e, depois, uma sessão do Claude `running` com um evento em A. Em `/projects/<id>/work`, na lista "Trabalho em andamento" (US-01 e US-02 ponta a ponta):
  - o primeiro item é A (link com o `taskId` de A), com "Execução · Em andamento" e "Sessão do Claude Code: Em andamento";
  - o segundo é B, com "Planejamento · Concluída" e "Rota do planejamento aprovada";
  - os dois mostram "atualizada em".

  Fronteira: UI + API + banco e2e.
- [x] V-11a: 20 trabalhos reivindicados por `u1`, cada um com uma sessão e 5.000 eventos → depois de uma chamada de aquecimento, 20 chamadas de `active` com `limit: 20`; o p95 (19º menor tempo) fica em até 500 ms (NFR-01) · caller + Postgres real.

## Critérios de sucesso
- Mini-tarefas provadas e registradas; jornada com 0 skipped e p95 ≤ 500 ms.
- Ao fechar, execute uma vez as suítes dos pacotes alterados: `rtk pnpm --dir packages/api test`, `rtk pnpm --dir packages/api test:integration`, `rtk pnpm --dir apps/web test`; `rtk pnpm typecheck`, `rtk pnpm lint` e `rtk pnpm build` passam. Build é pertinente porque a entrega altera fluxo visível coberto por spec e a entrada da rota na tarefa 03.
- Se houver falha, repetir só o que falhou até corrigir e confirmar com a suíte completa correspondente. Não executar E2E completo.
- Com todas as tarefas completed, executar spec-conformance uma vez na feature inteira, registrando o relatório em reviews/ e no manifesto.

## Registro de execução

### 05.1 — 2026-11-27
- `apps/web/e2e/fixtures/activitySeed.ts` (criado): `seedRunningSession(db, { taskId, projectId, operator, at })` insere sessão `running` do `claude` com a decisão e a rota do trabalho e um evento `started`, ambos em `at`. O spec usa `at = agora + 60 s`, posterior a todas as atividades da seed, para a ordem não depender de milissegundos.
- `apps/web/e2e/active-work.spec.ts` (criado): V-10a. Identifica cada item pelo `href`; lista localizada com `getByRole("list", { name: "Trabalho em andamento", exact: true })`, porque sem `exact` o nome casa também com "Resumo do trabalho em andamento".
- Desvio registrado: `apps/web/e2e/fixtures/workSeed.ts` ganhou `issueNumber` opcional (padrão 42, `issue_id` padrão continua "4201"). Duas chamadas de `approvedWork` no mesmo projeto violavam o índice único `task_publication_attempts_repository_issue_idx` (repositório + `issue_id`); a premissa da tarefa de "mesmo número nas duas Issues" não se sustenta no banco. Os specs existentes não mudam.
- Pronto quando: `rtk pnpm --dir apps/web e2e:prepare` → banco recriado e migrado; `rtk pnpm --dir apps/web test:e2e e2e/active-work.spec.ts` → 1 passed, 0 failed, 0 skipped, sem fixme. (A primeira execução falhou pela colisão acima e deixou resto no banco; o banco foi recriado com `e2e:prepare` antes da execução válida.)

### 05.2 — 2026-11-27
- `packages/api/test/assigned-activity-support.ts`: `seedSessionEvents(f, { taskIds, eventsPerSession, openedAt })` cria, por trabalho, plano + decisão + sessão `running` e gera os eventos num único `insert … select … generate_series` (seed fora do cronômetro, em `beforeAll`, dentro do timeout padrão).
- `packages/api/test/assigned-work-performance.test.ts` (criado): 20 trabalhos de `u1`, 100.000 eventos conferidos por `count(*)`, 1 aquecimento (20 itens, todos em Execução) e 20 chamadas completas ao caller `active` com `limit: 20`; p95 = 19º menor tempo.
- Resultado: p95 = 23,4 ms; mín. 13,9 ms; máx. 42,8 ms (amostras: 13.9, 14.1, 14.3, 14.4, 14.4, 15.0, 15.3, 15.7, 15.7, 15.8, 16.4, 17.5, 17.9, 19.4, 19.5, 20.2, 20.7, 22.4, 23.4, 42.8). Nenhum leitor alterado, sem índice, coluna ou migration nova.
- Pronto quando: `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/assigned-work-performance.test.ts` → 1 passou, p95 ≤ 500 ms.

### Fechamento — 2026-11-27
- `rtk pnpm --dir packages/api test` → 147 arquivos, 934 testes passaram.
- `rtk pnpm --dir packages/api test:integration` → 223 arquivos passaram, 2 pulados (967 testes passaram, 5 pulados). Os pulados são preexistentes e fora da feature: `session-real-claude` e `session-real-permissions` (`skipIf(!REAL_CLAUDE)`) e um caso de `checkout-file-reader` (`skipIf(isRoot)`).
- `rtk pnpm --dir apps/web test` → 130 arquivos, 708 testes passaram.
- `pnpm typecheck` (api + web) → exit 0, sem `error TS`; `rtk pnpm lint` → sem erros.
- `pnpm build` → concluído, com todas as rotas, inclusive `/projects/[projectId]/work`. Rodado com `FLOW_DEV_NEXT_DIST_DIR=.next-build-check` para não interferir no `next dev` aberto na porta 3000. O build reescreveu `apps/web/tsconfig.json`; o arquivo foi restaurado com `git checkout` e a pasta temporária removida.
- E2E: só `e2e/active-work.spec.ts` (05.1), 1 passed, 0 skipped. Nenhuma migration ou flag.
- spec-conformance (passo 4 do `_tasks.md`) não foi executado: a pessoa usuária pediu para parar ao fim das tarefas 03–05.

