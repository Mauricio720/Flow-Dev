# BUG-20261217-switched-session-hides-review-card: Depois de trocar de PRD para Execução direta, a revisão roda sem o cartão "Revisão da execução" na conversa

- **Status:** verified <!-- open | fixed | verified | wont-fix | invalid -->
- **Impact (user-side):** Trust-Damage
- **Severity:** High · **Priority:** P1
- **Persona Affected:** Marina
- **Journey Step:** J-direct-execution-self-review, passos 3–5 (entrada pelo cartão de troca)
- **Scenarios:** EXEC-route-switch-keeps-reviewer
- **Found:** 2026-12-17 · **Report:** ../reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-1.md
- **Origin:** —

## Summary

Marina confirma a troca de PRD para Execução direta com "Outro modelo" como revisor, aprova os critérios e acompanha a conversa. A revisão de fato acontece: a conversa recebe "A revisão da rodada 1 marcou pendências…", a sessão corrige, uma sessão "Revisão da execução" aparece nas abas do terminal, e no fim a Publicação fica liberada. Mas o cartão "Revisão da execução" com a rodada, o veredito e "Ver relatório" nunca aparece na conversa enquanto ela está aberta, nem depois de tudo encerrado. Ele só surge quando ela recarrega a página e abre o terminal de novo. Para Marina, a execução corrigiu algo sem que ela visse que houve revisão nem o resultado dela. Numa sessão aberta direto na rota Execução direta, o cartão aparece e se atualiza ao vivo.

## Reproduction

- **Charter:** CH-route-switch-reviewer-choice · **Tour:** Feature Tour
- **Environment:** laptop 1280 px, Chromium, pt-BR, ambiente E2E (porta 3100, agente roteirizado)

1. Num trabalho na rota PRD, clicar em "Iniciar sessão" e confirmar com as escolhas padrão.
2. Responder a pergunta da sessão. Quando aparecer o cartão "Proposta de troca de rota", marcar "Outro modelo" em "Revisão da execução" e clicar em "Trocar para execução direta".
3. Aprovar os critérios no cartão "Critérios de aceite".
4. Sem fechar o terminal, esperar a rodada 1 (pendente), a correção e a rodada 2 (aprovada). São cerca de 15 s com o roteiro falso; esperar até 60 s.
5. Fechar o terminal, recarregar a página e abrir "Ver terminal".

**Expected:** no passo 4, a conversa da sessão trocada mostra o cartão "Revisão da execução" passando por "Implementando", "rodada 1 · Revisando", "rodada 1 · Pendente · Corrigindo" e "rodada 2 · Aprovada · 4 de 4 critérios cumpridos", com "Ver relatório", como na sessão aberta direto na rota. No passo 5, o mesmo cartão continua lá.
**Actual:** no passo 4, as regiões da conversa são "Histórico da conversa", "Pergunta do Claude", "Proposta de troca de rota" e "Critérios de aceite", sem "Revisão da execução", mesmo depois de 60 s e com as sessões já encerradas. Só no passo 5 o cartão aparece. Reproduzido em duas execuções.

## Evidence

![Sessão trocada encerrada, conversa com o pedido de correção e sem o cartão](../evidence/2026-12-17-revisao-simples-rodada-1/CH-route-switch-reviewer-choice-r2-03-aprovada.png)

![Primeira execução: o mesmo estado sem cartão](../evidence/2026-12-17-revisao-simples-rodada-1/CH-route-switch-reviewer-choice-03-aprovada.png)

- Na reabertura depois de recarregar, a lista de regiões passa a incluir "Revisão da execução" (`r2.switch.reopen.regions` em `../evidence/2026-12-17-revisao-simples-rodada-1/observacoes.jsonl`). A captura é `../evidence/2026-12-17-revisao-simples-rodada-1/CH-route-switch-reviewer-choice-r2-05-reaberta-com-cartao.png`; o cartão fica abaixo da dobra.
- Comparação: na sessão aberta direto na rota direta, o cartão é amostrado ao vivo (`money.headings`, `r.money.headings`).

## Fix

<!-- filled when status moves to fixed -->
- **Root cause:** não registrado pela sessão de correção
- **Fix commit:** sem commit (árvore de trabalho da branch `flow/issue-50`)
- **Regression test:** `apps/web/e2e/switched-direct-execution-review.spec.ts` e `apps/web/src/features/issues/assigned-work/components/SessionConversationSwitchedReview.test.tsx` (novos na correção)

## Verification

<!-- filled when status moves to verified -->
- **Retested:** 2026-12-17, mesma persona e jornada · **Report:** ../reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-2.md
- **Result:** Na sessão trocada de PRD para Execução direta, o cartão apareceu ao vivo e passou por "Implementando", "rodada 1 · Revisando", "rodada 1 · Pendente · Corrigindo", "rodada 2 · Revisando" e "rodada 2 · Aprovada · 4 de 4 critérios cumpridos". A conversa listou a região "Revisão da execução" sem precisar recarregar.

![CH-route-switch-reviewer-choice-r2-03-aprovada](../evidence/2026-12-17-revisao-simples-rodada-2/CH-route-switch-reviewer-choice-r2-03-aprovada.png)
