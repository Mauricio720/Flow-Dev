# QA Run Report — 2026-12-17 — revisao-simples-na-execucao-direta-rodada-2

## Resumo

Retestamos os quatro problemas da rodada 1, as partes da revisão da execução que as correções tocaram e a jornada vizinha do bloqueio. Os quatro foram resolvidos. Quando o trabalho troca de PRD para Execução direta, o cartão da revisão aparece ao vivo e as instruções de teste manual são geradas. Encerrar a execução no meio da revisão também encerra o revisor e libera uma sessão nova sem aviso. O título do cartão passou a ser anunciado ao leitor de tela. Encontramos um problema novo e pequeno: numa de cinco execuções, o título mostrou por um instante "rodada 2 · Revisando" antes de "rodada 1 · Bloqueada". O caminho principal, as decisões de bloqueio e os trabalhos antigos continuam funcionando.

## O que depende de você

- **Leitor de tela real.** Com NVDA ou Orca, abra uma sessão direta, aprove os critérios e confirme que a mudança do cartão para "Bloqueada" e "Aprovada" é lida sem mover o foco. Aqui só foi conferida a marcação (`aria-live="polite"` no título).
- **Revisor com agente real.** Abra uma sessão direta com "Revisão da execução: Outro modelo" usando Codex ou outro modelo do Claude com a sua conta e confira a sessão "Revisão da execução", o `revisao.md` e o cartão. Esta verificação vem da rodada 1.
- **Avisos fora do app.** Com e-mail e Telegram confirmados, provoque um bloqueio e uma aprovação e confira os assuntos. Esta verificação vem da rodada 1.

- **Scope:** reteste dos 4 bugs da rodada 1 (`2026-12-17-revisao-simples-na-execucao-direta-rodada-1.md`) e das jornadas que as correções tocaram: cartão da revisão, passo da revisão no worker e gatilho das instruções de teste manual. Jornada vizinha: J-execution-review-blocked-decision. Canário: trabalho direto antigo.
- **Cadence tier:** sanity
- **Build:** `496a617` + árvore de trabalho não commitada (com as correções) · **Environment:** `next dev` em http://127.0.0.1:3100 (banco descartável `flow_dev_e2e` recriado por `e2e:prepare`, GitHub falso 3199, Resend falso 3198, worker de sessões com agente roteirizado).
- **Started:** 2026-12-17T19:45-03:00 · **Status:** closed

## Personas

| Persona | Base | Device / Network / Locale | Sessions |
|---|---|---|---|
| Marina | Power User | laptop 1280 px / wifi-fast / pt-BR | CH-route-switch-reviewer-choice, CH-direct-review-money-path |
| Caio | Recovering User | laptop 1280 px / flaky / pt-BR | CH-direct-review-interruptions, CH-blocked-review-decisions, CH-legacy-direct-work-canary |
| Lia | Accessibility-Reliant | laptop 1280 px, só teclado / pt-BR | CH-execution-review-keyboard-reader |
| Bruno | Casual User | laptop 1280 px / pt-BR (como leitora) | CH-execution-review-keyboard-reader |

## Flows in Scope

- `J-direct-execution-self-review` (`../journeys/J-direct-execution-self-review.md`)
- `J-find-manual-test-instructions`, ramo da rota direta (`../journeys/J-find-manual-test-instructions.md`)
- `J-execution-review-blocked-decision`, a vizinha (`../journeys/J-execution-review-blocked-decision.md`)

## Session Matrix & Results

| # | Charter | Journey / Scenario | Persona | Tour | Status | Issue | Fix commit |
|---|---|---|---|---|---|---|---|
| 1 | CH-route-switch-reviewer-choice | J-direct-execution-self-review / EXEC-route-switch-keeps-reviewer | Marina | Feature Tour | Pass | BUG-20261217-switched-session-hides-review-card (verified); BUG-20261217-no-test-guide-after-switched-review (verified) | sem commit |
| 2 | CH-direct-review-interruptions | J-direct-execution-self-review / EXEC-execution-ended-mid-review | Caio | Interrupt Tour | Pass | BUG-20261217-ended-execution-leaves-reviewer-asking (verified) | sem commit |
| 3 | CH-execution-review-keyboard-reader | J-direct-execution-self-review / EXEC-review-card-keyboard-reader | Lia | Feature Tour | Pass | BUG-20261217-review-status-change-not-announced (verified); BUG-20261217-review-card-flashes-next-round (novo, open) | sem commit |
| 4 | CH-execution-review-keyboard-reader | J-execution-review-blocked-decision / EXEC-reader-sees-card-only | Bruno | Feature Tour | Pass |  |  |
| 5 | CH-direct-review-money-path | J-direct-execution-self-review / EXEC-other-reviewer-fixes-then-approves | Marina | Money Tour | Pass |  |  |
| 6 | CH-direct-review-money-path | J-direct-execution-self-review / EXEC-same-model-review-approves | Marina | Money Tour | Pass |  |  |
| 7 | CH-direct-review-money-path | J-find-manual-test-instructions / TEST-guide-after-direct-execution | Marina | Money Tour | Pass |  |  |
| 8 | CH-direct-review-interruptions | J-direct-execution-self-review / EXEC-review-runs-while-away | Caio | Interrupt Tour | Pass |  |  |
| 9 | CH-direct-review-interruptions | J-direct-execution-self-review / EXEC-reviewer-turn-without-block | Caio | Interrupt Tour | Pass |  |  |
| 10 | CH-blocked-review-decisions | J-execution-review-blocked-decision / EXEC-blocked-accept-pendencies | Caio | Feature Tour | Pass |  |  |
| 11 | CH-blocked-review-decisions | J-execution-review-blocked-decision / EXEC-blocked-guide-fix | Caio | Feature Tour | Pass | BUG-20261217-review-card-flashes-next-round (novo, open) |  |
| 12 | CH-legacy-direct-work-canary | J-direct-execution-self-review / EXEC-legacy-direct-work-keeps-review | Caio | Back-Button Tour | Pass |  |  |

Status legend: `Pending | Pass | Fixed | Skipped | Blocked (needs human verify) | Blocked (human decision)`

As correções foram feitas por outra sessão e ainda não têm commit, por isso a coluna "Fix commit" diz "sem commit". As linhas 3 e 11 são `Pass` porque o resultado esperado de cada cenário foi visto. O bug novo dessas linhas é um piscar intermitente do título do cartão, que fica sozinho no estado certo na leitura seguinte.

## Session Debriefs

Driver: o mesmo roteiro Playwright da rodada 1 (Chromium, 1280 px), reunido num arquivo com 10 sessões e amostragem do título do cartão a cada 0,3 s. Ele foi removido do repositório no fim; a cópia está em `/tmp/qa-issue-50/qa-issue-50-r2.spec.ts`. As leituras de texto e de acessibilidade estão em `../evidence/2026-12-17-revisao-simples-rodada-2/observacoes.jsonl`. Nenhuma sessão caiu em "Sua sessão expirou": as esperas de 1 min entre as navegações foram mantidas.

### CH-route-switch-reviewer-choice — Marina

- **Ran:** 19:48 → 19:50 (box de 30 min respeitado)
- **Findings:**
  - **BUG-20261217-switched-session-hides-review-card: corrigido.** Na sessão trocada de PRD para Execução direta com "Outro modelo", o cartão apareceu ao vivo e passou por "Implementando", "rodada 1 · Revisando", "rodada 1 · Pendente · Corrigindo", "rodada 2 · Revisando" e "rodada 2 · Aprovada · 4 de 4 critérios cumpridos", com "Ver relatório". Continuou igual depois de recarregar e reabrir.
  - **BUG-20261217-no-test-guide-after-switched-review: corrigido.** Depois da aprovação apareceu a aba "Teste manual · Concluída" com "Instruções prontas · geradas em 17/12 19:49" e as seções de preparo, "O que testar" e "Como testar". O sino trouxe "as instruções de teste manual estão prontas" e "a revisão da execução aprovou, você pode publicar".
  - O cartão de troca continua mostrando "Revisão da execução" com "Mesmo modelo da execução" marcado.
- **Bugs filed/updated:** BUG-20261217-switched-session-hides-review-card → verified; BUG-20261217-no-test-guide-after-switched-review → verified
- **Scenarios settled:** EXEC-route-switch-keeps-reviewer → pass
- **Paper cuts:** nenhum
- **Surprises:** nenhuma
- **Suggested next charter:** —

![Cartão de troca com o revisor](../evidence/2026-12-17-revisao-simples-rodada-2/CH-route-switch-reviewer-choice-r2-01-cartao-troca.png)
![Sessão trocada com o cartão ao vivo](../evidence/2026-12-17-revisao-simples-rodada-2/CH-route-switch-reviewer-choice-r2-03-aprovada.png)
![Aba Teste manual presente depois de recarregar](../evidence/2026-12-17-revisao-simples-rodada-2/CH-route-switch-reviewer-choice-r2-04-recarregada.png)
![Instruções prontas](../evidence/2026-12-17-revisao-simples-rodada-2/CH-route-switch-reviewer-choice-06-teste-manual.png)
![Reaberta depois de recarregar](../evidence/2026-12-17-revisao-simples-rodada-2/CH-route-switch-reviewer-choice-r2-05-reaberta-com-cartao.png)

### CH-direct-review-interruptions — Caio

- **Ran:** 19:50 → 20:00 (box de 60 min respeitado)
- **Findings:**
  - **BUG-20261217-ended-execution-leaves-reviewer-asking: corrigido.** Encerrei a execução com o revisor esperando resposta. As duas abas do terminal ficaram "Encerrada", a pergunta do revisor virou "Resolvido" no sino (0 não lidas), e "Iniciar sessão" abriu direto a sessão nova, sem "Já existe uma sessão aberta para esta tarefa". A Publicação continuou "Pendente", e o cartão da sessão antiga ficou em "rodada 1 · Revisando", sem rodada nova.
  - A sessão nova começou a própria revisão do zero ("rodada 1 · Revisando" depois do primeiro turno).
  - Saí da página no meio da revisão e voltei 1 min depois: a tela mostrou o estado atual sem pedir nada.
  - Revisor sem o bloco: o cartão foi de "rodada 1 · Revisando" para "rodada 1 · Aprovada" depois da recusa, como na rodada 1.
- **Bugs filed/updated:** BUG-20261217-ended-execution-leaves-reviewer-asking → verified
- **Scenarios settled:** EXEC-execution-ended-mid-review → pass; EXEC-review-runs-while-away → pass; EXEC-reviewer-turn-without-block → pass
- **Paper cuts:** nenhum
- **Surprises:** nenhuma
- **Suggested next charter:** —

![Revisor e execução encerrados](../evidence/2026-12-17-revisao-simples-rodada-2/CH-direct-review-interruptions-09-revisor-encerrado.png)
![Sino sem pergunta pendente](../evidence/2026-12-17-revisao-simples-rodada-2/CH-direct-review-interruptions-08-sino-apos-encerrar.png)
![Sessão nova aberta sem aviso](../evidence/2026-12-17-revisao-simples-rodada-2/CH-direct-review-interruptions-05-sessao-nova.png)
![Publicação ainda bloqueada](../evidence/2026-12-17-revisao-simples-rodada-2/CH-direct-review-interruptions-04-publicacao-apos-encerrar.png)
![Revisor sem bloco, depois aprovada](../evidence/2026-12-17-revisao-simples-rodada-2/CH-direct-review-interruptions-06-sem-bloco-cartao.png)

### CH-execution-review-keyboard-reader — Lia (leitora: Bruno)

- **Ran:** 19:52 → 19:53 (box de 30 min respeitado)
- **Findings:**
  - **BUG-20261217-review-status-change-not-announced: corrigido na marcação.** O título do cartão é um `H3` com `aria-live="polite"`, com o texto "Revisão da execução · rodada 1 · Bloqueada". O teclado segue como na rodada 1: setas no grupo do revisor; Tab por "Ver relatório", "Aceitar pendências" e "Orientar correção" até "Orientação para a correção".
  - A leitora vê o cartão, os motivos do bloqueio e "Ver relatório", sem ações e sem "Iniciar sessão".
  - Com o título agora anunciado, o piscar do BUG-20261217-review-card-flashes-next-round (ver CH-blocked-review-decisions) também seria lido em voz alta.
- **Bugs filed/updated:** BUG-20261217-review-status-change-not-announced → verified
- **Scenarios settled:** EXEC-review-card-keyboard-reader → pass; EXEC-reader-sees-card-only → pass
- **Paper cuts:** depois de Enter em "Orientar correção", o foco continua no botão e não vai para o campo aberto (dull; já anotado na rodada 1).
- **Surprises:** nenhuma
- **Suggested next charter:** leitor de tela real (O que depende de você).

![Diálogo pelo teclado](../evidence/2026-12-17-revisao-simples-rodada-2/CH-execution-review-keyboard-reader-01-dialogo-teclado.png)
![Cartão bloqueado pelo teclado](../evidence/2026-12-17-revisao-simples-rodada-2/CH-execution-review-keyboard-reader-02-cartao-teclado.png)
![Leitora sem ações](../evidence/2026-12-17-revisao-simples-rodada-2/CH-execution-review-keyboard-reader-03-leitora.png)

### CH-direct-review-money-path — Marina

- **Ran:** 19:46 → 19:50 (box de 90 min respeitado)
- **Findings:**
  - Com outro modelo, sem cliques depois dos critérios, o cartão foi até "rodada 2 · Aprovada · 4 de 4 critérios cumpridos". A aba "Revisão da execução" mostra o pedido de revisão. O sino trouxe a aprovação e as instruções prontas, sem o aviso antigo da execução direta. "Iniciar QA" abre o formulário com agentes e modelos.
  - Com o mesmo modelo: "Implementando", "rodada 1 · Revisando" e "rodada 1 · Aprovada", com um único "Ver terminal". Depois de recarregar, aparecem QA "Pendente", Teste manual "Concluída" e Publicação "Aguardando você", sem aba Revisão.
- **Bugs filed/updated:** nenhum
- **Scenarios settled:** EXEC-other-reviewer-fixes-then-approves → pass; EXEC-same-model-review-approves → pass; TEST-guide-after-direct-execution → pass
- **Paper cuts:** nenhum novo
- **Surprises:** nesta rodada a amostragem não pegou "rodada 1 · Pendente · Corrigindo" na sessão com outro modelo (foi direto de "rodada 1 · Revisando" para "rodada 2 · Revisando"). Com o roteiro falso, o estado de correção dura menos de um ciclo de releitura, então isso não foi tratado como defeito.
- **Suggested next charter:** —

![Sessão do revisor](../evidence/2026-12-17-revisao-simples-rodada-2/CH-direct-review-money-path-12-sessao-do-revisor.png)
![Sino depois da aprovação](../evidence/2026-12-17-revisao-simples-rodada-2/CH-direct-review-money-path-13-sino-aprovada.png)
![Formulário Iniciar QA](../evidence/2026-12-17-revisao-simples-rodada-2/CH-direct-review-money-path-14-iniciar-qa.png)
![Mesmo modelo aprovada](../evidence/2026-12-17-revisao-simples-rodada-2/CH-direct-review-money-path-10-mesmo-modelo-aprovada.png)
![Mesmo modelo, uma sessão só](../evidence/2026-12-17-revisao-simples-rodada-2/CH-direct-review-money-path-11-mesmo-modelo-recarregada.png)

### CH-blocked-review-decisions — Caio (jornada vizinha)

- **Ran:** 19:53 → 19:56 (box de 60 min respeitado)
- **Findings:**
  - Bloqueio: "Planejamento · Aguardando você", Publicação "Pendente" e o sino com "a revisão da execução encontrou bloqueio". "Aceitar pendências" liberou a Publicação, trouxe QA e Teste manual "Concluída", deixou o aviso de bloqueio "Resolvido" e não gerou aviso de aprovação.
  - "Orientar correção" levou a "rodada 1 · Bloqueada · Corrigindo" e "rodada 2 · Aprovada", com "Orientação enviada por <login> em 17/12 19:55". O sino trouxe a aprovação e as instruções prontas.
  - **Novo (BUG-20261217-review-card-flashes-next-round):** antes de "rodada 1 · Bloqueada", o título passou por "rodada 2 · Revisando". Foi 1 vez em 5 execuções que passaram por um veredito, e não ficou em captura (dura menos de uma releitura).
- **Bugs filed/updated:** BUG-20261217-review-card-flashes-next-round (novo)
- **Scenarios settled:** EXEC-blocked-accept-pendencies → pass; EXEC-blocked-guide-fix → pass
- **Paper cuts:** os mesmos da rodada 1 (cartão fora da vista ao abrir o terminal; as duas abas dizem "Aguardando você").
- **Surprises:** nenhuma
- **Suggested next charter:** repetir o bloqueio várias vezes para medir a frequência do piscar.

![Trabalho aguardando você no bloqueio](../evidence/2026-12-17-revisao-simples-rodada-2/CH-blocked-review-decisions-02-aba-aguardando.png)
![Sino com o bloqueio](../evidence/2026-12-17-revisao-simples-rodada-2/CH-blocked-review-decisions-03-sino-bloqueio.png)
![Sino depois de aceitar](../evidence/2026-12-17-revisao-simples-rodada-2/CH-blocked-review-decisions-09-sino-apos-aceitar.png)
![Orientação digitada](../evidence/2026-12-17-revisao-simples-rodada-2/CH-blocked-review-decisions-06-orientacao-digitada.png)
![Orientada e aprovada](../evidence/2026-12-17-revisao-simples-rodada-2/CH-blocked-review-decisions-07-orientada-aprovada.png)
![Sino depois de orientar](../evidence/2026-12-17-revisao-simples-rodada-2/CH-blocked-review-decisions-08-sino-apos-orientar.png)

### CH-legacy-direct-work-canary — Caio

- **Ran:** 19:56 → 19:57 (box de 30 min respeitado)
- **Findings:**
  - O trabalho direto sem escolha de revisor seguiu o fluxo antigo: sessão encerrada depois da implementação, aba "Revisão · Pendente" com "Iniciar revisão" e Teste manual "Concluída" pelo gatilho antigo. A mudança no gatilho do teste manual não afetou esse caminho.
  - Uma sessão nova no mesmo trabalho tirou a aba Revisão e mostrou a Publicação "Pendente".
- **Bugs filed/updated:** nenhum
- **Scenarios settled:** EXEC-legacy-direct-work-keeps-review → pass
- **Paper cuts:** nenhum
- **Surprises:** nenhuma
- **Suggested next charter:** —

![Abas do trabalho antigo](../evidence/2026-12-17-revisao-simples-rodada-2/CH-legacy-direct-work-canary-01-abas-antigas.png)
![Aba Revisão do fluxo antigo](../evidence/2026-12-17-revisao-simples-rodada-2/CH-legacy-direct-work-canary-02-aba-revisao.png)
![Sessão nova sem aba Revisão](../evidence/2026-12-17-revisao-simples-rodada-2/CH-legacy-direct-work-canary-03-sessao-nova.png)

## Experiential Lens Pass

Revisitei J-direct-execution-self-review (com a troca de rota) e J-execution-review-blocked-decision, a partir das leituras e capturas desta rodada, num box de 45 min.

| Lente | J-direct-execution-self-review | J-execution-review-blocked-decision |
|---|---|---|
| Clareza do próximo passo | pass | friction (cartão fora da vista ao abrir o terminal) |
| Feedback e estado visível | pass | friction (piscar intermitente do título) |
| Recuperação de erro | pass | pass |
| Confiança no resultado | pass | pass |
| Acessibilidade | pass (marcação; falta leitor real) | friction (o piscar seria anunciado) |
| Consistência | pass | friction (as duas abas dizem "Aguardando você") |

## What Was Fixed

Nada nesta sessão: o Passo 7 foi pulado a pedido. As correções retestadas vieram de outra sessão e estão na árvore de trabalho, sem commit.

## Paper Cuts

| Persona | Where (journey/step) | Felt | Sharpness | Outcome |
|---|---|---|---|---|
| Caio | J-execution-review-blocked-decision passo 1 | "Abri o terminal e o cartão estava lá embaixo." | dull | watching |
| Caio | J-execution-review-blocked-decision passo 1 | "As duas abas dizem Aguardando você." | dull | watching |
| Lia | J-execution-review-blocked-decision passo 2a | "Abri Orientar correção e o foco ficou no botão." | dull | watching |

## Fora desta rodada

Nada novo fora das jornadas retestadas.

## Runtime Errors Observed

- Nenhum erro de servidor ou de console afetou as jornadas. Nenhuma sessão caiu em "Sua sessão expirou": as esperas de 1 min foram mantidas.
- O diálogo "Iniciar sessão" ainda estava em "Preparando a abertura…" no momento em que conferi a ausência do campo do revisor numa sessão PRD e numa sessão nova do trabalho antigo. Por isso essas duas leituras não valem como prova, e não foram usadas.

## Human Verifications Needed

- [ ] Leitor de tela real sobre o título do cartão nas mudanças para "Bloqueada" e "Aprovada" (linha 3).
- [ ] Revisor com agente real (linha 5; pendente desde a rodada 1).
- [ ] E-mail e Telegram dos avisos de bloqueio e aprovação (pendente desde a rodada 1).

## Decisions for a Human

Nenhuma.

## Learnings

- Com o título do cartão como região viva, qualquer estado intermediário errado passa a ser lido em voz alta. Vale amostrar o título em toda rodada que tocar o passo da revisão.

## Final Status

- **Exit gate (full automated suite):** `pnpm --dir apps/web test` → "Tests 1298 passed (1298)"; `pnpm --dir packages/api test` → "Tests 1349 passed (1349)"; `pnpm --dir packages/api test:integration` → "Test Files 1 failed | 402 passed | 2 skipped (405) · Tests 1 failed | 1637 passed | 5 skipped (1643)". A falha foi de novo `test/session-latency.test.ts` ("expected 2026 to be less than or equal to 2000"). Rodado sozinho logo depois, passou ("Test Files 1 passed (1)"). É a mesma oscilação de latência sob carga da rodada 1, num arquivo que esta branch não altera, por isso foi tratada como preexistente e não contada como bug. Não a reproduzi na `main` nesta sessão. E2E da feature: `pnpm --dir apps/web test:e2e e2e/direct-execution-review.spec.ts e2e/switched-direct-execution-review.spec.ts` → "2 passed (1.0m)".
- **Issues by user impact:** Blocks-Completion 0 · Data-Loss 0 · Trust-Damage 0 · Friction 1 · Cosmetic 0
- **Coverage:** 6/6 charters do escopo percorridos pela persona prevista, nas 3 jornadas (duas tocadas e a vizinha) mais o canário. Ambiente: next dev com agente roteirizado, GitHub e Resend falsos, sem revisor real.
- **Verdict:** ready with blocked items — os quatro bugs da rodada 1 estão verificados; fica aberto só um piscar intermitente do título (Friction), e as verificações com leitor de tela e contas reais esperam por você.
