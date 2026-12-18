# BUG-20261217-no-test-guide-after-switched-review: Num trabalho que trocou de PRD para Execução direta, as instruções de teste manual nunca são geradas depois da revisão aprovada

- **Status:** verified <!-- open | fixed | verified | wont-fix | invalid -->
- **Impact (user-side):** Blocks-Completion
- **Severity:** High · **Priority:** P1
- **Persona Affected:** Marina
- **Journey Step:** J-find-manual-test-instructions, passo 1 (ramo "Direta nova"), a partir de J-direct-execution-self-review pelo cartão de troca
- **Scenarios:** EXEC-route-switch-keeps-reviewer
- **Found:** 2026-12-17 · **Report:** ../reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-1.md
- **Origin:** —

## Summary

Quando a revisão da execução aprova um trabalho que nasceu direto na rota Execução direta, a aba "Teste manual" aparece em poucos segundos com as instruções prontas, e o sino avisa "as instruções de teste manual estão prontas". No mesmo fluxo, mas começando pela troca de PRD para Execução direta, a revisão aprova, a Publicação fica liberada e a QA aparece, mas a aba "Teste manual" nunca aparece. Nenhum aviso chega e nada explica por quê. Marina fica sem o roteiro de teste prometido e não tem como pedir que ele seja gerado. Classificado como Blocks-Completion porque a jornada de encontrar as instruções não pode ser concluída. A severidade é High, e não Critical, porque a Publicação continua possível.

## Reproduction

- **Charter:** CH-route-switch-reviewer-choice · **Tour:** Feature Tour
- **Environment:** laptop 1280 px, Chromium, pt-BR, ambiente E2E (porta 3100, agente roteirizado com roteiro `manual_test` na pasta do clone)

1. Num trabalho na rota PRD, iniciar a sessão, responder a pergunta e confirmar "Trocar para execução direta" (o revisor pode ser "Mesmo modelo" ou "Outro modelo").
2. Aprovar os critérios e esperar a revisão da execução terminar aprovada.
3. Fechar o terminal, esperar 45 s e recarregar a página.

**Expected:** a aba "Teste manual" aparece entre QA e Publicação, primeiro com "Gerando as instruções de teste" e depois com "Instruções prontas", e o sino avisa que elas estão prontas, como num trabalho aberto direto na rota direta.
**Actual:** as abas são "Planejamento · Concluída", "QA · Pendente", "Publicação · Aguardando você" e "Detalhes", sem "Teste manual", em duas execuções (2 s e mais de 45 s depois da aprovação). No mesmo ambiente, os trabalhos diretos sem troca tiveram a aba "Teste manual · Concluída" (`money.afterReload.tabs`, `r.accept.after.tabs`).

## Evidence

![Trabalho trocado e aprovado: sem a aba Teste manual](../evidence/2026-12-17-revisao-simples-rodada-1/CH-route-switch-reviewer-choice-r2-04-recarregada.png)

![Trabalho direto sem troca: a aba Teste manual aparece concluída](../evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-money-path-07-qa.png)

- Abas lidas depois de recarregar: `switch.afterReload.tabs` e `r2.switch.afterReload.tabs` em `../evidence/2026-12-17-revisao-simples-rodada-1/observacoes.jsonl`.

## Fix

<!-- filled when status moves to fixed -->
- **Root cause:** não registrado pela sessão de correção
- **Fix commit:** sem commit (árvore de trabalho da branch `flow/issue-50`)
- **Regression test:** `packages/api/test/manual-test-trigger-switched-session.test.ts` (novo na correção)

## Verification

<!-- filled when status moves to verified -->
- **Retested:** 2026-12-17, mesma persona e jornada · **Report:** ../reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-2.md
- **Result:** Depois da aprovação no trabalho trocado, apareceu a aba "Teste manual · Concluída" com "Instruções prontas · geradas em 17/12 19:49", e o sino avisou "as instruções de teste manual estão prontas".

![CH-route-switch-reviewer-choice-r2-04-recarregada](../evidence/2026-12-17-revisao-simples-rodada-2/CH-route-switch-reviewer-choice-r2-04-recarregada.png)
![CH-route-switch-reviewer-choice-06-teste-manual](../evidence/2026-12-17-revisao-simples-rodada-2/CH-route-switch-reviewer-choice-06-teste-manual.png)
