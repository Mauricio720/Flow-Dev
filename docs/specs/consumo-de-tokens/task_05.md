---
status: completed
title: Telas de limites
type: frontend
complexity: medium
---

# Task 05: Telas de limites

## Visão geral
Mostra os limites guardados em "Contas de IA" (linha de cada conta e cartão "Login padrão desta máquina") e o resumo abaixo de cada escolha em "Contas deste trabalho", com nova busca a cada 30 s, e prova a jornada com Playwright.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md/CLAUDE.md, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-006: "<rótulo> · <percentual>% · reinicia <quando>", na ordem recebida da API.
- REQ-007: "Este login não tem limites de assinatura".
- REQ-008, RN-03: "Lido às HH:MM" (com data quando não for hoje); reinício "hoje às HH:MM", "amanhã às HH:MM" ou "<dia abreviado>, DD/MM às HH:MM", no fuso do navegador; sem horário, a parte "reinicia …" some.
- REQ-009: "Não foi possível atualizar às HH:MM: <motivo>" junto com os números anteriores.
- REQ-010: "Lendo os limites…" sem leitura boa; com falha, só o aviso de REQ-009.
- REQ-011: "Uso adicional · 12,50 de 50,00 USD (25%) neste mês" / "Uso adicional · desligado"; sem moeda, sem símbolo (B-10).
- REQ-012: "Créditos · saldo 120" / "ilimitado" / "sem créditos"; "Limite de gasto · 10 de 40 · reinicia 01/01".
- REQ-013: cartão "Login padrão desta máquina" com Claude Code e Codex, sem e-mail nem plano; "Codex não encontrado nesta máquina"; conta deslogada: "Faça login para ver os limites".
- REQ-014: em "Contas deste trabalho", abaixo de cada escolha: "Janela de 5 h · 14% · Semana · 18%" e "Lido às …"; a troca de escolha muda o resumo.
- REQ-015: nova busca a cada 30 s com a página ou a seção abertas.
- NFR-05: texto acessível completo por janela ("Semana, 18% usado, reinicia terça-feira, 22 de dezembro, às 10:59"); barra, se houver, decorativa ou `role="progressbar"` com valor; nada só por cor.
- US-04 cen. 3: leitor do trabalho não vê resumo (a seção já é só da operadora).

## Interfaces
- **Consome:** `agentAccounts.limits` e `tasks.workAccounts.limits` (task 03); `UsageLimitsState`/`UsageLimitsView` inferidos do `AppRouter`.
- **Produz:** `UsageLimitsPanel`, `DefaultLoginLimitsCard`, `WorkAccountLimitsSummary`, `usageLimitsCopy.ts` (formatação RN-02/RN-03, reaproveitável).

## Mini-tarefas

- [x] **05.1 — `usageLimitsCopy` + `UsageLimitsPanel` na linha da conta**
  - **Arquivos:** `apps/web/src/features/agent-accounts/usageLimitsCopy.ts` (criar), `apps/web/src/features/agent-accounts/usageLimitsCopy.test.ts` (criar), `apps/web/src/features/agent-accounts/components/UsageLimitsPanel.tsx` (criar), `UsageLimitsPanel.test.tsx` (criar), `AgentAccountRow.tsx`, `apps/web/src/test/agentAccounts.ts` (dados prontos)
  - **Testes:** V-10a, V-10b, V-10c, V-10d, V-10e, V-10f, V-10g, V-10h
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/agent-accounts/usageLimitsCopy.test.ts src/features/agent-accounts/components/UsageLimitsPanel.test.tsx` passa
- [x] **05.2 — Busca a cada 30 s e cartão do login padrão em "Contas de IA"**
  - **Arquivos:** `apps/web/src/features/agent-accounts/hooks/useUsageLimits.ts` (criar), `agentAccountsClient.ts`, `components/DefaultLoginLimitsCard.tsx` (criar), `components/AgentAccountsPage.tsx`, `AgentAccountList.tsx`, `components/DefaultLoginLimitsCard.test.tsx` (criar)
  - **Testes:** V-10i, V-10j
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/agent-accounts/components/DefaultLoginLimitsCard.test.tsx src/features/agent-accounts/components/AgentAccountList.test.tsx` passa; `pnpm --dir apps/web typecheck` sem erros
- [x] **05.3 — Resumo em "Contas deste trabalho"**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/WorkAccountLimitsSummary.tsx` (criar), `WorkAccountLimitsSummary.test.tsx` (criar), `apps/web/src/features/issues/assigned-work/hooks/useWorkAccountLimits.ts` (criar), `WorkAccountSelect.tsx` ou `WorkAccountsSection.tsx`, `workAccountsContract.ts`, `apps/web/src/test/workAccounts.ts`
  - **Testes:** V-11a, V-11b, V-11c
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/WorkAccountLimitsSummary.test.tsx src/features/issues/assigned-work/components/WorkAccountsSection.test.tsx` passa; typecheck sem erros
- [x] **05.4 — E2E de "Contas de IA" com limites inseridos pelo seed**
  - **Arquivos:** `apps/web/e2e/ai-accounts.spec.ts`, seed/helpers do e2e que já criam contas (inserir linhas em `agent_usage_limits`)
  - **Testes:** V-13a, V-13b, V-13c
  - **Pronto quando:** `pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web test:e2e e2e/ai-accounts.spec.ts` verdes, sem `skip` nem `fixme`
  - **Nota:** leia a skill `e2e-environment` antes; o e2e não roda CLIs.

## Detalhes de implementação
Siga `nextjs-folder-structure`: componentes na feature, formatação em `*Copy.ts` pura, relógio injetável (`now`) para testar "hoje/amanhã". Valores numéricos com `Intl.NumberFormat("pt-BR")`, usando `decimals` informado.

### Arquivos relevantes
- `apps/web/src/features/agent-accounts/components/AgentAccountRow.tsx`, `AgentAccountsPage.tsx`, `hooks/useAgentAccounts.ts`.
- `apps/web/src/features/issues/assigned-work/components/WorkAccountsSection.tsx`, `WorkAccountSelect.tsx`, `hooks/useWorkAccounts.ts`.
- `apps/web/DESIGN.md`: orientação visual.

## Premissas
- Q-01: rótulos por modelo como recebidos da API ("Semana · Opus").

## Testes atribuídos
- [x] V-10a: `formatResetsAt` com agora 16:02 de 16/12 (fuso de São Paulo): 18:49 do mesmo dia → "hoje às 18:49"; 17/12 09:00 → "amanhã às 09:00"; 22/12 10:59 → "ter., 22/12 às 10:59"; null → sem "reinicia" · função pura com relógio fixo
- [x] V-10b: `formatPercent` 99 → "99%" e janela renderizada "Janela de 5 h · 14% · reinicia hoje às 18:49" e "Semana · 18% · reinicia ter., 22/12 às 10:59", nessa ordem, com "Lido às 16:02" (US-01 cen. 1) · RTL
- [x] V-10c: Codex free → "30 dias · 100% · reinicia …" e nenhum "Janela de 5 h"/"Semana" (US-01 cen. 2) · RTL
- [x] V-10d: `needs_login` → "Faça login para ver os limites", sem números (US-01 cen. 3) · RTL
- [x] V-10e: `read` de 16:02 com falha às 16:04 → números de 16:02, "Lido às 16:02" e "Não foi possível atualizar às 16:04: O provedor não respondeu a tempo" (US-01 cen. 4); leitura de ontem → "Lido em 15/12 às 16:02" (B-04) · RTL
- [x] V-10f: `pending` sem falha → "Lendo os limites…"; `pending` com falha → só o aviso de falha · RTL
- [x] V-10g: uso adicional Claude ligado → "Uso adicional · 12,50 de 50,00 USD (25%) neste mês"; desligado → "Uso adicional · desligado"; sem moeda → "12,50 de 50,00 (25%)"; Codex → "Créditos · saldo 120" e "Limite de gasto · 10 de 40 · reinicia 01/01"; ilimitado → "Créditos · ilimitado" · RTL
- [x] V-10h: cada janela tem nome acessível "Semana, 18% usado, reinicia terça-feira, 22 de dezembro, às 10:59"; percentual também em texto (não só cor) · RTL
- [x] V-10i: cartão do login padrão com Claude `read` semana 40% → "Login padrão desta máquina", "Claude Code", "Semana · 40% · …", sem e-mail nem plano; Codex `not_installed` → "Codex não encontrado nesta máquina"; Claude `no_subscription_limits` → "Este login não tem limites de assinatura" (US-03) · RTL
- [x] V-10j: com temporizador falso, a página chama `agentAccounts.limits` de novo aos 30 s e não aos 29 s · RTL com cliente dublê
- [x] V-11a: "Pessoal" escolhida no Claude → abaixo da escolha, "Janela de 5 h · 14% · Semana · 18%" e "Lido às 16:02" (US-04 cen. 1) · RTL com cliente dublê
- [x] V-11b: troca para "Login padrão desta máquina" salva → resumo passa ao do login padrão (nova busca depois de salvar) (US-04 cen. 2) · RTL
- [x] V-11c: com temporizador falso, `tasks.workAccounts.limits` é buscado de novo aos 30 s · RTL
- [x] V-13a: seed com "Pessoal" de Ana e limites (5 h 14%, semana 18%) → Ana abre "Contas de IA" e vê as duas janelas na linha de "Pessoal" · Playwright + Postgres e2e
- [x] V-13b: seed com login padrão do Claude em 40% → cartão "Login padrão desta máquina" com "Semana · 40%" · Playwright
- [x] V-13c: outra pessoa entra e abre "Contas de IA" → não vê "Pessoal" nem os números dela, vê o cartão do padrão · Playwright

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- `pnpm --dir apps/web test` verde no fim da tarefa; `ai-accounts.spec.ts` verde.
- Typecheck e lint de `apps/web` sem erros.

## Registro de execução

- 2026-12-16 · 05.1: `pnpm --dir apps/web exec vitest run src/features/agent-accounts/usageLimitsCopy.test.ts src/features/agent-accounts/components/UsageLimitsPanel.test.tsx` → 21 testes passando.
  - Fora da lista: a formatação usada pelas duas features (horários, percentual, avisos de estado, tipos) ficou em `src/lib/agentAccounts/usageLimits{Contract,Time,Text}.ts`, porque features irmãs não se importam (`nextjs-folder-structure`); `usageLimitsCopy.ts` reexporta.
  - Uso adicional do Claude: `used_credits` e `monthly_limit` vêm na menor unidade da moeda (tipo `SDKUsageReport` do SDK 0.3.330: "minor units of currency (cents for USD)"; o CLI preenche com `usedCents`). A tela divide por 10^`decimals` (2 quando não vier). A API continua entregando o valor cru.
- 2026-12-16 · 05.2: `vitest run …/DefaultLoginLimitsCard.test.tsx …/AgentAccountList.test.tsx` → 9 testes passando; `pnpm --dir apps/web typecheck` sem erros.
  - Fora da lista: `src/test/setup.ts` ganhou os dublês de `agentAccounts.limits` e `tasks.workAccounts.limits`. O hook reusa `usePolling` e busca de novo quando o estado de alguma conta muda.
- 2026-12-16 · 05.3: `vitest run …/WorkAccountLimitsSummary.test.tsx …/WorkAccountsSection.test.tsx` → 10 testes passando; typecheck sem erros.
  - Fora da lista: `useWorkAccounts` passou a devolver `taskId`. O resumo some enquanto a leitura da escolha nova não chega, para não mostrar números da conta anterior.
- 2026-12-16 · 05.4: `pnpm --dir apps/web e2e:prepare` e `test:e2e e2e/ai-accounts.spec.ts` → 3 passed, 0 skipped, 0 fixme.
  - A primeira execução, logo após o `e2e:prepare` (servidor frio), teve 1 falha no V-12a, que já existia: o clique em "Contas de IA" não navegou em 5 s. Repetida, passou.
  - Seed novo em `e2e/fixtures/usageLimitsSeed.ts` (o `seed.ts` já passa de 100 linhas). A linha do login padrão é gravada com upsert e não é apagada, para os testes em paralelo não apagarem a linha um do outro; o banco é descartável.
- 2026-12-16 · Fim da tarefa: `pnpm --dir apps/web test` → 1243 passando (226 arquivos); `typecheck` e `lint` sem erros.
