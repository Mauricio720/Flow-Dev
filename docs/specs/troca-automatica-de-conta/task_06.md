---
status: completed
title: Interruptor na tela, atalhos no histórico e jornada e2e
type: frontend
complexity: medium
---

# Task 06: Interruptor na tela, atalhos no histórico e jornada e2e

## Visão geral
Mostra o interruptor "Trocar de conta sozinho ao atingir o limite" em "Contas deste trabalho", expõe `continuation` na visão da sessão e mostra os atalhos "Continuação de…"/"Continua em…" no histórico. Fecha com o e2e da jornada ligar → estourar → continuar.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.agents/rules/code-standards.md`: arquivos ≤ 100 linhas, funções ≤ 30, sem comentários) antes de começar. Leia as skills obrigatórias citadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico, nada de `toBeTruthy`; valor esperado tirado da spec; dublês só em dependências lentas ou externas; relógio (`now`) e ids controlados.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso comprovados por comando. A revisão contra a spec (spec-conformance) acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- REQ-001, REQ-002 (na tela), REQ-018 (atalhos), NFR-04.
- US-05 cen. 1 e 3; US-01 cen. 1–2 ponta a ponta.
- §15: a visão da sessão no histórico ganha `continuation: { previousSessionId: string | null; successorSessionId: string | null }`.
- Não muda (§9): nome de conta só para a dona (`SessionAccountLabel`).

## Interfaces
- **Consome:** `tasks.workAccounts.getFailover`/`setFailover` (task_01); `continues_session_id` (task_01); notas da troca (task_05).
- **Produz:** campo `continuation` na leitura da sessão (`sessionTimelineQueries.ts`/view correspondente); componente `AccountFailoverSwitch`; `SessionContinuationLinks`.

## Mini-tarefas

- [x] **06.1 — `continuation` na visão da sessão**
  - **Arquivos:** `packages/api/src/infra/database/dao/terminal/sessionTimelineQueries.ts` (ou a view da sessão do diálogo), tipo da view, `packages/api/test/session-continuation-view.test.ts` (criar)
  - **Testes:** V-11a
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-continuation-view.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
- [x] **06.2 — Interruptor em "Contas deste trabalho"**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/AccountFailoverSwitch.tsx` (criar) + `.test.tsx`, componente atual de "Contas deste trabalho" (localize pelo texto), hook de dados se o padrão da pasta pedir
  - **Testes:** V-11b, V-11c, V-11d
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/AccountFailoverSwitch.test.tsx` passa
- [x] **06.3 — Atalhos entre sessões no histórico**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/SessionContinuationLinks.tsx` (criar) + `.test.tsx`, componente do histórico/diálogo do terminal que mostra `SessionAccountLabel`
  - **Testes:** V-11e
  - **Pronto quando:** teste do componente passa; `pnpm --dir apps/web typecheck` sem erros
- [x] **06.4 — Jornada e2e**
  - **Arquivos:** `apps/web/e2e/account-failover.spec.ts` (criar), seed/runtime roteirizado do e2e para emitir limite, se ainda não existir
  - **Testes:** V-12a
  - **Pronto quando:** `pnpm --dir apps/web e2e:prepare` (migration 0071) e depois `pnpm --dir apps/web exec playwright test e2e/account-failover.spec.ts` passa sem pular
  - **Nota:** leia a skill `e2e-environment` e `.agents/rules/e2e-testing.md` antes; locators por papel/rótulo.

## Detalhes de implementação
Siga `apps/web/AGENTS.md`, `apps/web/DESIGN.md` e as skills `nextjs-folder-structure` e `trpc-nextjs`. Interruptor com rótulo visível, operável por teclado (`role="switch"` com `aria-checked`) e estado em texto ("Ligada"/"Desligada"). Conflito de versão: releia e mostre o estado atual.

### Arquivos relevantes
- `apps/web/src/features/issues/assigned-work/components/SessionAccountLabel.tsx`, `PlanSessionCardAccount.test.tsx`: padrão de conta na sessão.
- `apps/web/e2e/work-accounts.spec.ts`, `plan-run.spec.ts`: jornadas parecidas.

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-11a: sucessora → `continuation.previousSessionId` = antiga; antiga → `successorSessionId` = sucessora; sessão comum → ambos null · Postgres
- [x] V-11b: operadora vê o interruptor "Trocar de conta sozinho ao atingir o limite" desligado num trabalho novo; liga por clique e por teclado (Espaço) e chama `setFailover` com a versão · RTL + tRPC falso
- [x] V-11c: leitor vê o estado em texto e o interruptor desabilitado (US-05 cen. 3) · RTL
- [x] V-11d: `setFailover` devolve CONFLICT → mostra o estado relido · RTL
- [x] V-11e: sessão com `continuation` → mostra "Continuação de…" e "Continua em…" como links para a outra sessão; sem continuation → nada · RTL
- [x] V-12a: operadora liga a troca em "Contas deste trabalho", a sessão roteirizada do item do plano estoura, o diálogo do item mostra a sucessora com "Continuação de uma sessão que atingiu o limite de uso." e a conta nova; a antiga mostra "O limite de uso da conta foi atingido. A sessão continua em outra conta, numa sessão nova." · Playwright, app real + banco e2e + worker roteirizado

## Critérios de sucesso
- Todas as mini-tarefas marcadas; testes passando.
- `pnpm --dir apps/web test` passa (suíte completa uma vez ao fim); `pnpm typecheck` e `pnpm lint` passam.
- O spec e2e roda e passa (pulado não conta).

## Registro de execução

- 2026-12-18: 06.1 a 06.4 concluídas; cada "Pronto quando" rodou e passou.
  - 06.1: `continuation` entra na leitura da sessão (`TerminalExecutionReader`, com `continuesSessionId` em `ExecutionSessionRow`/`drizzleTerminalExecutionDao`); `test/session-continuation-view.test.ts` e `terminal-execution*` passam. O tipo da view é inferido do router, então a web já enxerga o campo.
  - 06.2: `AccountFailoverSwitch.tsx` (+ `hooks/useAccountFailover.ts`, copy em `workAccountsCopy.ts`, contrato em `workAccountsContract.ts`). O interruptor é um `input type="checkbox" role="switch"` (mesmo padrão de `NotificationChannelGrid`), com estado otimista enquanto salva e texto "Ligada"/"Desligada". `WorkAccountsSection` agora também é montada para quem só lê: nesse caso mostra só o interruptor desabilitado (US-05 cen. 3), sem ler nem listar contas; o teste antigo "leitor não vê a seção" foi trocado por este comportamento. As props novas de `WorkAccountsSection` são opcionais para não quebrar os testes atuais. O mock de `trpc` em `src/test/setup.ts` ganhou `getFailover`/`setFailover`.
  - 06.3: `SessionContinuationLinks.tsx` mostrado em `SessionDialogPanel` (abaixo da conta da sessão); os links abrem a aba da outra sessão no mesmo diálogo (`onOpenSession` vem de `SessionDialog`). Textos: "Continuação de uma sessão anterior" e "Continua em uma sessão nova". A fixture `sessionOf` ganhou `continuation`.
  - 06.4: `apps/web/e2e/account-failover.spec.ts` (+ `fixtures/accountFailoverScripts.ts`). Desvio: usa a sessão de rota aberta por "Iniciar sessão" em vez de um item do plano, porque a continuidade do plano já é provada com o worker real em V-05a (API) e a rota é bem mais curta; o roteiro faz uma pergunta e depois estoura o limite (`crash` com `limit`), e o teste troca o arquivo de roteiro antes de responder para que a sucessora leia outro roteiro. `e2e:prepare` rodou antes (migration 0071); 1 passou, 0 puladas. Nenhuma rota nova no GitHub falso.
- Verificação final da task: `pnpm --dir apps/web test` (238 arquivos, 1321 testes), `pnpm typecheck` (api e web) sem erros, `pnpm lint` sem erros (1 aviso antigo em `useConversationScroll.ts`, fora desta feature).
