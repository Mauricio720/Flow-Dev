# BUG-20261217-ended-execution-leaves-reviewer-asking: Encerrar a execução no meio da revisão deixa a sessão do revisor aberta, pedindo resposta e travando a sessão nova

- **Status:** verified <!-- open | fixed | verified | wont-fix | invalid -->
- **Impact (user-side):** Friction
- **Severity:** Medium · **Priority:** P2
- **Persona Affected:** Caio
- **Journey Step:** J-direct-execution-self-review, abandono do passo 4 (encerrar a sessão de execução antes da aprovação)
- **Scenarios:** EXEC-execution-ended-mid-review
- **Found:** 2026-12-17 · **Report:** ../reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-1.md
- **Origin:** —

## Summary

Caio encerra a sessão de execução enquanto a revisão com "Outro modelo" ainda está em "rodada 1 · Revisando", e nesse momento o revisor fez uma pergunta. A revisão para como a spec promete: não há rodada nova e a Publicação continua bloqueada. Mas a sessão "Revisão da execução" continua aberta com "Precisa de você", e o sino mantém "o agente fez uma pergunta" como não lida. Quando ele clica "Iniciar sessão" para recomeçar, o Flow Dev pergunta "Já existe uma sessão aberta para esta tarefa. Abrir outra?". Para Caio, ele encerrou o trabalho, mas o produto continua pedindo uma resposta que não serve para mais nada. Ele precisa descobrir e encerrar à mão a sessão do revisor ou confirmar "Abrir outra".

## Reproduction

- **Charter:** CH-direct-review-interruptions · **Tour:** Interrupt Tour
- **Environment:** laptop 1280 px, Chromium, pt-BR, ambiente E2E (roteiro do revisor que faz uma pergunta e termina o turno)

1. Iniciar uma sessão direta com "Revisão da execução: Outro modelo" e aprovar os critérios.
2. Esperar o cartão "rodada 1 · Revisando", com a aba do revisor em "Precisa de você".
3. Na aba "Execução direta" do terminal, clicar em "Encerrar" e confirmar "Encerrar sessão".
4. Fechar o terminal, esperar 1 min e recarregar a página. Abrir o sino e depois "Ver terminal".
5. Clicar em "Iniciar sessão" e depois em "Iniciar sessão" no diálogo.

**Expected:** ao encerrar a execução, a revisão para e a sessão do revisor também é encerrada (ou deixa de pedir resposta). O sino não fica com uma pergunta pendente desse revisor. Uma sessão nova abre direto e começa uma revisão nova.
**Actual:** no passo 4, as abas do terminal mostram "Revisão da execução · Precisa de você" e "Execução direta · Encerrada", e o sino traz "o agente fez uma pergunta · Não lida". No passo 5 aparece o aviso "Já existe uma sessão aberta para esta tarefa. Abrir outra?".

## Evidence

![Depois de encerrar a execução, o revisor continua precisando de resposta](../evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-interruptions-09-revisor-ainda-pergunta.png)

![Sino com a pergunta do revisor ainda não lida](../evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-interruptions-08-sino-apos-encerrar.png)

- O texto do aviso no passo 5 está em `r2.int.newSession.alerts` (`../evidence/2026-12-17-revisao-simples-rodada-1/observacoes.jsonl`). A captura `../evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-interruptions-05-sessao-nova.png` mostra o diálogo, com o aviso abaixo da dobra.

## Fix

<!-- filled when status moves to fixed -->
- **Root cause:** não registrado pela sessão de correção
- **Fix commit:** sem commit (árvore de trabalho da branch `flow/issue-50`)
- **Regression test:** `packages/api/test/execution-review-step-abandoned.test.ts` (novo na correção)

## Verification

<!-- filled when status moves to verified -->
- **Retested:** 2026-12-17, mesma persona e jornada · **Report:** ../reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-2.md
- **Result:** Ao encerrar a execução no meio da revisão, a aba do revisor passou a "Revisão da execução · Encerrada". A pergunta do revisor ficou "Resolvido" no sino (0 não lidas), e "Iniciar sessão" abriu a sessão nova direto, sem "Já existe uma sessão aberta…". A Publicação continuou "Pendente".

![CH-direct-review-interruptions-09-revisor-encerrado](../evidence/2026-12-17-revisao-simples-rodada-2/CH-direct-review-interruptions-09-revisor-encerrado.png)
![CH-direct-review-interruptions-08-sino-apos-encerrar](../evidence/2026-12-17-revisao-simples-rodada-2/CH-direct-review-interruptions-08-sino-apos-encerrar.png)
![CH-direct-review-interruptions-05-sessao-nova](../evidence/2026-12-17-revisao-simples-rodada-2/CH-direct-review-interruptions-05-sessao-nova.png)
