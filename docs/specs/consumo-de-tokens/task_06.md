---
status: completed
title: Tokens no diálogo da sessão
type: frontend
complexity: medium
---

# Task 06: Tokens no diálogo da sessão

## Visão geral
Mostra a linha de tokens no `SessionDialogPanel`, logo abaixo de "Conta: …", com os dados que já chegam pela leitura da conversa (busca a cada 1,5 s), e prova com Playwright que os números aparecem e crescem. Fecha a feature atualizando `PRODUCT.md` e a spec.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md/CLAUDE.md, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-017: "Tokens · <total> no total" e "Entrada <n> · Cache <lido + gravado> · Saída <n>", com separador de milhar (pt-BR).
- REQ-018: com o diálogo aberto, novos totais aparecem em até 5 s após o fim da resposta (pela busca existente, DEC-05).
- REQ-019: sem totais, "Tokens · aguardando a primeira resposta" se a sessão estiver aberta; "Tokens · não registrado" se terminada (inclui B-06 terminal externo e B-07).
- REQ-021: leitor do trabalho vê os mesmos tokens; nenhum limite de conta no diálogo.
- §24: `apps/web/PRODUCT.md` menciona os limites e os tokens por sessão; a spec registra o que mudou na implementação.

## Interfaces
- **Consome:** `tokens: (RuntimeTokenTotals & { total: number; at: string }) | null` na leitura da conversa (task 04); passo roteirizado `tokens` (task 04.4).
- **Produz:** `SessionTokenUsage` e `tokenUsageCopy.ts`.

## Mini-tarefas

- [x] **06.1 — `tokenUsageCopy` + `SessionTokenUsage` no `SessionDialogPanel`**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/tokenUsageCopy.ts` (criar), `apps/web/src/features/issues/assigned-work/components/SessionTokenUsage.tsx` (criar), `SessionTokenUsage.test.tsx` (criar), `SessionDialogPanel.tsx`, contrato da conversa no front (onde `accountLabel` é tipado)
  - **Testes:** V-12a, V-12b, V-12c, V-12d, V-12e
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/SessionTokenUsage.test.tsx src/features/issues/assigned-work/components/SessionDialogPanelSwitch.test.tsx` passa; `pnpm --dir apps/web typecheck` sem erros
- [x] **06.2 — E2E dos tokens com o runtime roteirizado + PRODUCT.md**
  - **Arquivos:** `apps/web/e2e/session-conversation.spec.ts`, roteiro do e2e com dois passos `tokens`, `apps/web/PRODUCT.md`, `docs/specs/consumo-de-tokens/spec.md` (Histórico)
  - **Testes:** V-14a, V-14b
  - **Pronto quando:** `pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web test:e2e e2e/session-conversation.spec.ts` verdes, sem `skip` nem `fixme`
  - **Nota:** leia a skill `e2e-environment` antes; o worker roteirizado precisa ser reiniciado para pegar o passo novo.

## Detalhes de implementação
Espelhe `SessionAccountLabel.tsx` para posição e estilo. O número usa `Intl.NumberFormat("pt-BR")`.

### Arquivos relevantes
- `apps/web/src/features/issues/assigned-work/components/SessionDialogPanel.tsx`, `SessionAccountLabel.tsx`.
- `packages/api/src/infra/terminal/scriptedSessionSteps.ts`: passo `tokens` (task 04.4).

### Decisões relacionadas
- DEC-05 (spec §17).

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-12a: `tokens` { 1.200, 250.000, 8.000, 3.400 } → "Tokens · 262.600 no total" e "Entrada 1.200 · Cache 258.000 · Saída 3.400" (US-05 cen. 1) · RTL
- [x] V-12b: sessão aberta com `tokens: null` → "Tokens · aguardando a primeira resposta" (US-05 cen. 3) · RTL
- [x] V-12c: sessão encerrada com `tokens: null` → "Tokens · não registrado"; sessão de terminal externo → "Tokens · não registrado" (B-06) · RTL
- [x] V-12d: diálogo visto por leitor do trabalho → mesma linha de tokens e nenhum texto de limite ("Janela", "Semana", "%") (US-05 cen. 4) · RTL
- [x] V-12e: total 3.000.000.000 → "Tokens · 3.000.000.000 no total" (B-12) · RTL
- [x] V-14a: sessão roteirizada responde com o primeiro passo `tokens` → o diálogo mostra os totais do passo · Playwright + worker roteirizado + Postgres e2e
- [x] V-14b: com o diálogo aberto, o segundo passo `tokens` (maior) → o total cresce em até 5 s, sem reabrir o diálogo (US-05 cen. 2) · Playwright

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- `pnpm --dir apps/web test` verde no fim da tarefa; `session-conversation.spec.ts` verde.
- Typecheck e lint de `apps/web` sem erros.

## Registro de execução

- 2026-12-16 · 06.1: `vitest run …/SessionTokenUsage.test.tsx …/SessionDialogPanelSwitch.test.tsx` → 15 testes passando; `pnpm --dir apps/web typecheck` sem erros.
  - O contrato do front não precisou mudar: `tokens` já é inferido em `ExecutionSession`, no mesmo lugar de `account`.
  - Diferença para a DEC-05: a task 04 pôs `tokens` no detalhe do trabalho (lido a cada 3 s com sessão ativa), e não na leitura de mensagens de 1,5 s. O prazo de 5 s do REQ-018 continua atendido (V-14b).
- 2026-12-16 · 06.2: `pnpm --dir apps/web e2e:prepare` e `test:e2e e2e/session-conversation.spec.ts` → 3 passed, 0 skipped, 0 fixme (duas vezes seguidas e de novo depois de separar os passos auxiliares).
  - O roteiro ficou em `e2e/fixtures/tokenScripts.ts`; `PRODUCT.md` e o Histórico da spec atualizados.
  - V-30a e V-30b estavam em `test.fixme` por "verificação do GitHub". Voltaram com `seed.operator()` e três ajustes ao produto atual: o colega precisa de `repositoryAccess`; quem só lê abre a conversa por "Ver terminal"; o cartão de permissão junta comando e descrição no mesmo bloco.
  - Fora da lista: passos auxiliares em `e2e/fixtures/conversationSteps.ts`, para o spec ficar abaixo de 100 linhas.
  - Instabilidade: antes dos 3 passed, várias execuções em paralelo falharam por tempo, com a máquina em load 9–17 (8 núcleos) e swap cheia (`tasks.terminal.preflight` chegou a 14 s). Nenhum timeout nem worker foi alterado.
- 2026-12-16 · Fim da tarefa: `pnpm --dir apps/web test` → 1254 passando (227 arquivos); `typecheck` e `lint` sem erros.
