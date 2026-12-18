# QA Run Report — 2026-12-17 — revisao-simples-na-execucao-direta-rodada-3

## Resumo

Retestamos o problema da rodada 2: o título do cartão da revisão às vezes mostrava por um instante uma rodada que ainda não tinha começado. Repetimos onze vezes as jornadas que passam por um veredito (quatro delas só para o bloqueio com orientação), lendo o título a cada 0,3 s, e ele só andou para frente. O problema não apareceu mais. As partes vizinhas continuam funcionando: aceitar pendências, o leitor de tela e a leitora, a troca de PRD para Execução direta com as instruções de teste manual, o revisor sem o bloco e os trabalhos antigos. Não encontramos problema novo.

## O que depende de você

- **Leitor de tela real.** Com NVDA ou Orca, confirme que o cartão anuncia "Bloqueada" e "Aprovada" sem mover o foco. Aqui só foi conferida a marcação (`aria-live="polite"` no título).
- **Revisor com agente real.** Abra uma sessão direta com "Revisão da execução: Outro modelo" usando Codex ou outro modelo do Claude com a sua conta e confira a sessão "Revisão da execução", o `revisao.md` e o cartão.
- **Avisos fora do app.** Com e-mail e Telegram confirmados, provoque um bloqueio e uma aprovação e confira os assuntos.

- **Scope:** reteste do BUG-20261217-review-card-flashes-next-round (rodada 2) e da jornada que a correção tocou (o título do cartão "Revisão da execução" em todos os estados, montado pela leitura da revisão). Vizinha: J-execution-review-blocked-decision. Canário: trabalho direto antigo.
- **Cadence tier:** sanity
- **Build:** `496a617` + árvore de trabalho não commitada (com a correção) · **Environment:** `next dev` em http://127.0.0.1:3100 (banco descartável `flow_dev_e2e` recriado por `e2e:prepare`, GitHub falso 3199, Resend falso 3198, worker de sessões com agente roteirizado).
- **Started:** 2026-12-17T20:26-03:00 · **Status:** closed

## Personas

| Persona | Base | Device / Network / Locale | Sessions |
|---|---|---|---|
| Lia | Accessibility-Reliant | laptop 1280 px, só teclado / pt-BR | CH-execution-review-keyboard-reader |
| Caio | Recovering User | laptop 1280 px / flaky / pt-BR | CH-blocked-review-decisions, CH-direct-review-interruptions, CH-legacy-direct-work-canary |
| Marina | Power User | laptop 1280 px / wifi-fast / pt-BR | CH-direct-review-money-path, CH-route-switch-reviewer-choice |
| Bruno | Casual User | laptop 1280 px / pt-BR (como leitora) | CH-execution-review-keyboard-reader |

## Flows in Scope

- `J-execution-review-blocked-decision` (`../journeys/J-execution-review-blocked-decision.md`)
- `J-direct-execution-self-review` (`../journeys/J-direct-execution-self-review.md`)

## Session Matrix & Results

| # | Charter | Journey / Scenario | Persona | Tour | Status | Issue | Fix commit |
|---|---|---|---|---|---|---|---|
| 1 | CH-blocked-review-decisions | J-execution-review-blocked-decision / EXEC-blocked-guide-fix | Caio | Feature Tour | Pass | BUG-20261217-review-card-flashes-next-round (verified) | sem commit |
| 2 | CH-execution-review-keyboard-reader | J-direct-execution-self-review / EXEC-review-card-keyboard-reader | Lia | Feature Tour | Pass | BUG-20261217-review-card-flashes-next-round (verified) | sem commit |
| 3 | CH-execution-review-keyboard-reader | J-execution-review-blocked-decision / EXEC-reader-sees-card-only | Bruno | Feature Tour | Pass |  |  |
| 4 | CH-direct-review-money-path | J-direct-execution-self-review / EXEC-other-reviewer-fixes-then-approves | Marina | Money Tour | Pass |  |  |
| 5 | CH-direct-review-money-path | J-direct-execution-self-review / EXEC-same-model-review-approves | Marina | Money Tour | Pass |  |  |
| 6 | CH-route-switch-reviewer-choice | J-direct-execution-self-review / EXEC-route-switch-keeps-reviewer | Marina | Feature Tour | Pass |  |  |
| 7 | CH-direct-review-interruptions | J-direct-execution-self-review / EXEC-reviewer-turn-without-block | Caio | Interrupt Tour | Pass |  |  |
| 8 | CH-blocked-review-decisions | J-execution-review-blocked-decision / EXEC-blocked-accept-pendencies | Caio | Feature Tour | Pass |  |  |
| 9 | CH-legacy-direct-work-canary | J-direct-execution-self-review / EXEC-legacy-direct-work-keeps-review | Caio | Back-Button Tour | Pass |  |  |

Status legend: `Pending | Pass | Fixed | Skipped | Blocked (needs human verify) | Blocked (human decision)`

Nesta rodada não houve correção (o Passo 7 foi pulado a pedido). A correção retestada veio de outra sessão e está na árvore de trabalho, sem commit.

## Session Debriefs

Driver: o roteiro Playwright das rodadas anteriores (Chromium, 1280 px), com o título do cartão lido a cada 0,3 s e quatro repetições da sessão de orientação. Ele foi removido do repositório no fim; a cópia está em `/tmp/qa-issue-50/qa-issue-50-r3.spec.ts`. As leituras estão em `../evidence/2026-12-17-revisao-simples-rodada-3/observacoes.jsonl`. Nenhuma sessão caiu em "Sua sessão expirou".

### CH-blocked-review-decisions — Caio

- **Ran:** 20:27 → 20:32 (box de 60 min respeitado)
- **Findings:**
  - **BUG-20261217-review-card-flashes-next-round: corrigido.** Nas quatro repetições, até o bloqueio a sequência foi "Implementando" → "rodada 1 · Revisando" (lida em 2 das 4) → "rodada 1 · Bloqueada". Depois da orientação, foi "rodada 1 · Bloqueada · Corrigindo" → "rodada 2 · Revisando" (lida em 2 das 4) → "rodada 2 · Aprovada · 4 de 4 critérios cumpridos". Não apareceu mais "rodada 2 · Revisando" antes do bloqueio.
  - "Orientação enviada por <login> em 17/12 20:28" aparece no cartão aprovado. O sino traz o bloqueio como "Resolvido", a aprovação e as instruções prontas.
  - "Aceitar pendências": durante o bloqueio, "Planejamento · Aguardando você", Publicação "Pendente" e o aviso de bloqueio no sino. Depois do aceite, Publicação "Aguardando você", QA e Teste manual "Concluída", sem aviso de aprovação.
- **Bugs filed/updated:** BUG-20261217-review-card-flashes-next-round → verified
- **Scenarios settled:** EXEC-blocked-guide-fix → pass; EXEC-blocked-accept-pendencies → pass
- **Paper cuts:** os mesmos das rodadas anteriores (cartão fora da vista ao abrir o terminal; as duas abas dizem "Aguardando você").
- **Surprises:** nenhuma
- **Suggested next charter:** —

![Orientação digitada, repetição 1](../evidence/2026-12-17-revisao-simples-rodada-3/CH-blocked-review-decisions-rep1-06-orientacao-digitada.png)
![Aprovada depois da orientação, repetição 1](../evidence/2026-12-17-revisao-simples-rodada-3/CH-blocked-review-decisions-rep1-07-orientada-aprovada.png)
![Aprovada depois da orientação, repetição 4](../evidence/2026-12-17-revisao-simples-rodada-3/CH-blocked-review-decisions-rep4-07-orientada-aprovada.png)
![Sino depois de orientar](../evidence/2026-12-17-revisao-simples-rodada-3/CH-blocked-review-decisions-rep4-08-sino-apos-orientar.png)
![Trabalho aguardando você no bloqueio](../evidence/2026-12-17-revisao-simples-rodada-3/CH-blocked-review-decisions-02-aba-aguardando.png)
![Sino com o bloqueio](../evidence/2026-12-17-revisao-simples-rodada-3/CH-blocked-review-decisions-03-sino-bloqueio.png)
![Sino depois de aceitar](../evidence/2026-12-17-revisao-simples-rodada-3/CH-blocked-review-decisions-09-sino-apos-aceitar.png)

### CH-execution-review-keyboard-reader — Lia (leitora: Bruno)

- **Ran:** 20:33 → 20:33 (box de 30 min respeitado)
- **Findings:**
  - O título segue como `H3` com `aria-live="polite"` e passou por "Implementando", "rodada 1 · Revisando" e "rodada 1 · Bloqueada", nessa ordem. O teclado funciona como nas rodadas anteriores.
  - A leitora vê o cartão e "Ver relatório", sem "Aceitar pendências" nem "Orientar correção".
- **Bugs filed/updated:** nenhum
- **Scenarios settled:** EXEC-review-card-keyboard-reader → pass; EXEC-reader-sees-card-only → pass
- **Paper cuts:** foco fica em "Orientar correção" depois de Enter (dull; já anotado).
- **Surprises:** nenhuma
- **Suggested next charter:** leitor de tela real (O que depende de você).

![Diálogo pelo teclado](../evidence/2026-12-17-revisao-simples-rodada-3/CH-execution-review-keyboard-reader-01-dialogo-teclado.png)
![Cartão bloqueado pelo teclado](../evidence/2026-12-17-revisao-simples-rodada-3/CH-execution-review-keyboard-reader-02-cartao-teclado.png)
![Leitora sem ações](../evidence/2026-12-17-revisao-simples-rodada-3/CH-execution-review-keyboard-reader-03-leitora.png)

### CH-direct-review-money-path — Marina

- **Ran:** 20:26 → 20:28 (box de 90 min respeitado)
- **Findings:**
  - Com outro modelo, o título foi de "Implementando" a "rodada 1 · Pendente · Corrigindo", "rodada 2 · Revisando" e "rodada 2 · Aprovada · 4 de 4 critérios cumpridos". O sino trouxe a aprovação e as instruções prontas, e "Iniciar QA" abre o formulário com agentes.
  - Com o mesmo modelo, foi de "Implementando" a "rodada 1 · Revisando" e "rodada 1 · Aprovada", com uma sessão só.
- **Bugs filed/updated:** nenhum
- **Scenarios settled:** EXEC-other-reviewer-fixes-then-approves → pass; EXEC-same-model-review-approves → pass
- **Paper cuts:** nenhum novo
- **Surprises:** nenhuma
- **Suggested next charter:** —

![Sessão do revisor](../evidence/2026-12-17-revisao-simples-rodada-3/CH-direct-review-money-path-12-sessao-do-revisor.png)
![Sino depois da aprovação](../evidence/2026-12-17-revisao-simples-rodada-3/CH-direct-review-money-path-13-sino-aprovada.png)
![Formulário Iniciar QA](../evidence/2026-12-17-revisao-simples-rodada-3/CH-direct-review-money-path-14-iniciar-qa.png)
![Mesmo modelo aprovada](../evidence/2026-12-17-revisao-simples-rodada-3/CH-direct-review-money-path-10-mesmo-modelo-aprovada.png)
![Mesmo modelo, uma sessão só](../evidence/2026-12-17-revisao-simples-rodada-3/CH-direct-review-money-path-11-mesmo-modelo-recarregada.png)

### CH-route-switch-reviewer-choice — Marina

- **Ran:** 20:35 → 20:36 (box de 30 min respeitado)
- **Findings:**
  - Na sessão trocada de PRD para Execução direta, o cartão apareceu ao vivo: "Implementando" → "rodada 1 · Revisando" → "rodada 2 · Revisando" → "rodada 2 · Aprovada". A passagem por "Pendente · Corrigindo" foi rápida demais para a amostragem, mas a ordem continua só para frente.
  - Depois de recarregar, o Teste manual fica "Concluída" com as instruções prontas, e o sino traz a aprovação e as instruções.
- **Bugs filed/updated:** nenhum
- **Scenarios settled:** EXEC-route-switch-keeps-reviewer → pass
- **Paper cuts:** nenhum
- **Surprises:** nenhuma
- **Suggested next charter:** —

![Cartão de troca com o revisor](../evidence/2026-12-17-revisao-simples-rodada-3/CH-route-switch-reviewer-choice-r2-01-cartao-troca.png)
![Sessão trocada com o cartão](../evidence/2026-12-17-revisao-simples-rodada-3/CH-route-switch-reviewer-choice-r2-03-aprovada.png)
![Instruções prontas](../evidence/2026-12-17-revisao-simples-rodada-3/CH-route-switch-reviewer-choice-06-teste-manual.png)
![Reaberta depois de recarregar](../evidence/2026-12-17-revisao-simples-rodada-3/CH-route-switch-reviewer-choice-r2-05-reaberta-com-cartao.png)

### CH-direct-review-interruptions — Caio

- **Ran:** 20:33 → 20:34 (box de 60 min respeitado; só a sessão do revisor sem bloco, que passa pelo título)
- **Findings:**
  - Revisor sem o bloco: o título foi de "rodada 1 · Revisando" a "rodada 1 · Aprovada" depois da recusa, sem rodada fantasma.
- **Bugs filed/updated:** nenhum
- **Scenarios settled:** EXEC-reviewer-turn-without-block → pass
- **Paper cuts:** nenhum
- **Surprises:** nenhuma
- **Suggested next charter:** —

![Revisor sem bloco, depois aprovada](../evidence/2026-12-17-revisao-simples-rodada-3/CH-direct-review-interruptions-06-sem-bloco-cartao.png)

### CH-legacy-direct-work-canary — Caio

- **Ran:** 20:34 → 20:35 (box de 30 min respeitado)
- **Findings:**
  - O trabalho direto antigo continua no fluxo antigo: aba "Revisão · Pendente" com "Iniciar revisão", Teste manual "Concluída" e nenhum cartão de revisão da execução. Uma sessão nova tira a aba Revisão e mostra a Publicação "Pendente".
- **Bugs filed/updated:** nenhum
- **Scenarios settled:** EXEC-legacy-direct-work-keeps-review → pass
- **Paper cuts:** nenhum
- **Surprises:** nenhuma
- **Suggested next charter:** —

![Abas do trabalho antigo](../evidence/2026-12-17-revisao-simples-rodada-3/CH-legacy-direct-work-canary-01-abas-antigas.png)
![Aba Revisão do fluxo antigo](../evidence/2026-12-17-revisao-simples-rodada-3/CH-legacy-direct-work-canary-02-aba-revisao.png)
![Sessão nova sem aba Revisão](../evidence/2026-12-17-revisao-simples-rodada-3/CH-legacy-direct-work-canary-03-sessao-nova.png)

## Experiential Lens Pass

Revisitei J-execution-review-blocked-decision e J-direct-execution-self-review a partir das leituras e capturas desta rodada, num box de 45 min.

| Lente | J-direct-execution-self-review | J-execution-review-blocked-decision |
|---|---|---|
| Clareza do próximo passo | pass | friction (cartão fora da vista ao abrir o terminal) |
| Feedback e estado visível | pass | pass |
| Recuperação de erro | pass | pass |
| Confiança no resultado | pass | pass |
| Acessibilidade | pass (marcação; falta leitor real) | pass (marcação; falta leitor real) |
| Consistência | pass | friction (as duas abas dizem "Aguardando você") |

## What Was Fixed

Nada nesta sessão. A correção retestada veio de outra sessão.

## Paper Cuts

| Persona | Where (journey/step) | Felt | Sharpness | Outcome |
|---|---|---|---|---|
| Caio | J-execution-review-blocked-decision passo 1 | "Abri o terminal e o cartão estava lá embaixo." | dull | watching |
| Caio | J-execution-review-blocked-decision passo 1 | "As duas abas dizem Aguardando você." | dull | watching |
| Lia | J-execution-review-blocked-decision passo 2a | "Abri Orientar correção e o foco ficou no botão." | dull | watching |

## Fora desta rodada

Nada novo.

## Runtime Errors Observed

- Nenhum erro de servidor ou de console afetou as jornadas, e nenhuma sessão caiu em "Sua sessão expirou".

## Human Verifications Needed

- [ ] Leitor de tela real sobre o título do cartão nas mudanças para "Bloqueada" e "Aprovada" (linha 2).
- [ ] Revisor com agente real (linha 4).
- [ ] E-mail e Telegram dos avisos de bloqueio e aprovação.

## Decisions for a Human

Nenhuma.

## Learnings

- Para um defeito intermitente de estado, repetir a mesma sessão várias vezes com amostragem curta é o que dá confiança. Um único passe não prova nada.

## Final Status

- **Exit gate (full automated suite):** `pnpm --dir apps/web test` → "Test Files 234 passed (234) · Tests 1298 passed (1298)"; `pnpm --dir packages/api test` → "Test Files 219 passed (219) · Tests 1353 passed (1353)"; `pnpm --dir packages/api test:integration` → "Test Files 1 failed | 402 passed | 2 skipped (405) · Tests 1 failed | 1637 passed | 5 skipped (1643)", com a falha em `test/session-latency.test.ts` ("expected 2130 to be less than or equal to 2000"). **Preexistente:** a mesma suíte na `main` (`496a617`, numa worktree temporária já removida) falhou igual, "Test Files 1 failed | 381 passed | 2 skipped (384)", com "expected 2133 to be less than or equal to 2000" no mesmo teste. Não conta como bug desta rodada. E2E da feature: `pnpm --dir apps/web test:e2e e2e/direct-execution-review.spec.ts e2e/switched-direct-execution-review.spec.ts` → "2 passed (1.0m)".
- **Issues by user impact:** Blocks-Completion 0 · Data-Loss 0 · Trust-Damage 0 · Friction 0 · Cosmetic 0 (nenhum bug aberto desta funcionalidade)
- **Coverage:** 6/6 charters do escopo percorridos pela persona prevista (11 sessões, 14 vereditos amostrados), nas 2 jornadas mais o canário. Ambiente: next dev com agente roteirizado, GitHub e Resend falsos, sem revisor real.
- **Verdict:** ready with blocked items — nenhum bug aberto; faltam só as verificações com leitor de tela e contas reais, que esperam por você.
