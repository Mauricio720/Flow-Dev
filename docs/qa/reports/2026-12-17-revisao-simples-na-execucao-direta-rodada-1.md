# QA Run Report — 2026-12-17 — revisao-simples-na-execucao-direta-rodada-1

## Resumo

Testamos a nova revisão da execução direta pela tela, como a operadora: a escolha do revisor ao abrir a sessão, as rodadas que corrigem sozinhas até aprovar, o bloqueio com "Aceitar pendências" e "Orientar correção", a Publicação liberada sem a etapa Revisão, a QA opcional, as instruções de teste manual e os avisos do sino. O caminho principal funcionou de ponta a ponta, com o mesmo modelo e com outro modelo, e trabalhos diretos antigos continuam no fluxo antigo. Encontramos dois problemas sérios num caso específico, quando o trabalho começa em PRD e troca para Execução direta: o cartão da revisão não aparece na conversa enquanto a revisão roda, e as instruções de teste manual nunca são geradas depois da aprovação. Achamos ainda dois problemas menores: encerrar a execução no meio da revisão deixa o revisor aberto pedindo resposta, e o leitor de tela não anuncia quando a revisão aprova ou bloqueia. A suíte automática passou inteira.

## O que depende de você

- **Revisor com agente real.** Abra uma sessão direta com "Revisão da execução: Outro modelo" escolhendo Codex (ou outro modelo do Claude) com a sua conta. Confira que a sessão "Revisão da execução" abre sozinha, grava `revisao.md` na pasta dos critérios e termina com o cartão "Aprovada" ou "Pendente". Aqui só rodou o agente roteirizado.
- **Avisos fora do app.** Com o e-mail e o Telegram confirmados, provoque um bloqueio e uma aprovação. Confira os assuntos "a revisão da execução encontrou bloqueio" e "a revisão da execução aprovou, você pode publicar" (o sino já foi conferido aqui).
- **Leitor de tela real.** Com NVDA ou Orca, confirme se a mudança do cartão para "Bloqueada" ou "Aprovada" é anunciada (BUG-20261217-review-status-change-not-announced foi registrado a partir da árvore de acessibilidade).

- **Scope:** mudanças não commitadas da branch `flow/issue-50` (Issue #50): revisão da execução dentro da rota Execução direta, escolha do revisor, cartão e decisões de bloqueio, Publicação sem a etapa Revisão, QA opcional, instruções de teste manual depois da revisão e avisos EV-23/EV-24. Vizinha: trabalhos diretos antigos e rota PRD.
- **Cadence tier:** targeted
- **Build:** `496a617` + árvore de trabalho não commitada · **Environment:** `next dev` em http://127.0.0.1:3100 (banco descartável `flow_dev_e2e` recriado por `e2e:prepare`, GitHub falso 3199, Resend falso 3198, worker de sessões com agente roteirizado).
- **Started:** 2026-12-17T18:31-03:00 · **Status:** closed

## Personas

| Persona | Base | Device / Network / Locale | Sessions |
|---|---|---|---|
| Marina | Power User | laptop 1280 px / wifi-fast / pt-BR | CH-direct-review-money-path, CH-route-switch-reviewer-choice |
| Caio | Recovering User | laptop 1280 px / flaky / pt-BR | CH-blocked-review-decisions, CH-direct-review-interruptions, CH-review-decision-garbage-input, CH-legacy-direct-work-canary |
| Lia | Accessibility-Reliant | laptop 1280 px, só teclado / pt-BR | CH-execution-review-keyboard-reader |
| Bruno | Casual User | laptop 1280 px / pt-BR | CH-blocked-review-decisions (sino), CH-execution-review-keyboard-reader (leitora) |

## Flows in Scope

- `J-direct-execution-self-review` (`../journeys/J-direct-execution-self-review.md`)
- `J-execution-review-blocked-decision` (`../journeys/J-execution-review-blocked-decision.md`)
- `J-find-manual-test-instructions`, só o ramo da rota direta (`../journeys/J-find-manual-test-instructions.md`)

## Session Matrix & Results

| # | Charter | Journey / Scenario | Persona | Tour | Status | Issue | Fix commit |
|---|---|---|---|---|---|---|---|
| 1 | CH-direct-review-money-path | J-direct-execution-self-review / EXEC-reviewer-field-default-same | Marina | Money Tour | Pass |  | |
| 2 | CH-direct-review-money-path | J-direct-execution-self-review / EXEC-other-reviewer-fixes-then-approves | Marina | Money Tour | Pass |  | |
| 3 | CH-direct-review-money-path | J-direct-execution-self-review / EXEC-same-model-review-approves | Marina | Money Tour | Pass |  | |
| 4 | CH-direct-review-money-path | J-direct-execution-self-review / EXEC-publication-waits-for-review | Marina | Money Tour | Pass |  | |
| 5 | CH-direct-review-money-path | J-direct-execution-self-review / EXEC-qa-optional-after-review | Marina | Money Tour | Pass |  | |
| 6 | CH-direct-review-money-path | J-find-manual-test-instructions / TEST-guide-after-direct-execution | Marina | Money Tour | Pass |  | |
| 7 | CH-blocked-review-decisions | J-execution-review-blocked-decision / EXEC-blocked-accept-pendencies | Caio | Feature Tour | Pass |  | |
| 8 | CH-blocked-review-decisions | J-execution-review-blocked-decision / EXEC-blocked-guide-fix | Caio | Feature Tour | Pass |  | |
| 9 | CH-blocked-review-decisions | J-direct-execution-self-review / EXEC-bell-notices-review-outcome | Bruno | Feature Tour | Pass |  | |
| 10 | CH-direct-review-interruptions | J-direct-execution-self-review / EXEC-review-runs-while-away | Caio | Interrupt Tour | Pass |  | |
| 11 | CH-direct-review-interruptions | J-direct-execution-self-review / EXEC-execution-ended-mid-review | Caio | Interrupt Tour | Blocked (human decision) | BUG-20261217-ended-execution-leaves-reviewer-asking (open) | |
| 12 | CH-direct-review-interruptions | J-direct-execution-self-review / EXEC-reviewer-turn-without-block | Caio | Interrupt Tour | Pass |  | |
| 13 | CH-review-decision-garbage-input | J-execution-review-blocked-decision / EXEC-guidance-input-limits | Caio | Garbage Tour | Pass |  | |
| 14 | CH-review-decision-garbage-input | J-execution-review-blocked-decision / EXEC-blocked-decision-twice | Caio | Garbage Tour | Pass |  | |
| 15 | CH-route-switch-reviewer-choice | J-direct-execution-self-review / EXEC-route-switch-keeps-reviewer | Marina | Feature Tour | Blocked (human decision) | BUG-20261217-switched-session-hides-review-card (open); BUG-20261217-no-test-guide-after-switched-review (open) | |
| 16 | CH-route-switch-reviewer-choice | J-direct-execution-self-review / EXEC-reviewer-model-left-catalog | Marina | Feature Tour | Skipped | sem caminho pela tela para tirar um modelo do catálogo | |
| 17 | CH-execution-review-keyboard-reader | J-direct-execution-self-review / EXEC-review-card-keyboard-reader | Lia | Feature Tour | Blocked (human decision) | BUG-20261217-review-status-change-not-announced (open) | |
| 18 | CH-execution-review-keyboard-reader | J-execution-review-blocked-decision / EXEC-reader-sees-card-only | Bruno | Feature Tour | Pass |  | |
| 19 | CH-legacy-direct-work-canary | J-direct-execution-self-review / EXEC-legacy-direct-work-keeps-review | Caio | Back-Button Tour | Pass |  | |

Status legend: `Pending | Pass | Fixed | Skipped | Blocked (needs human verify) | Blocked (human decision)`

Nesta rodada não houve correção (o Passo 7 foi pulado a pedido; outra sessão corrige). Pela convenção do `README.md`, uma falha não corrigida fica como `Blocked (human decision)` na matriz, com o bug aberto na linha, e o cenário fica `qa_status: fail` com `fix_status: pending`. Essas linhas não esperam decisão da operadora: esperam a correção.

## Session Debriefs

Driver: roteiros Playwright de sessão (Chromium, 1280 px), um teste por charter. Cada teste semeava a pessoa, o projeto e o trabalho, ligava a pasta do clone pela tela de Configurações e andava pela tela de trabalho como a operadora, amostrando o título do cartão a cada 0,3 s. Os roteiros foram removidos do repositório no fim; as cópias estão em `/tmp/qa-issue-50/`. As leituras de texto e de acessibilidade estão em `../evidence/2026-12-17-revisao-simples-rodada-1/observacoes.jsonl`. Três sessões foram repetidas: duas caíram em "Sua sessão expirou" (ver Runtime Errors), e na de teclado o meu roteiro trocou por engano o agente da sessão para Codex.

### CH-direct-review-money-path — Marina

- **Ran:** 18:31 → 18:53 (box de 90 min respeitado)
- **Findings:**
  - O diálogo "Iniciar sessão" da rota direta mostra o grupo "Revisão da execução" com "Mesmo modelo da execução" marcado. Com "Outro modelo" aparecem Agente (Claude Code, Codex), Modelo (Opus, Sonnet, Haiku) e Esforço (Baixo a Máximo).
  - Com outro modelo, sem nenhum clique depois de aprovar os critérios, o cartão passou por "Implementando", "rodada 1 · Revisando", "rodada 1 · Pendente · Corrigindo", "rodada 2 · Revisando" e "rodada 2 · Aprovada · 4 de 4 critérios cumpridos". "Ver relatório" mostra o veredito e a tabela por critério. A aba "Revisão da execução" do terminal mostra o pedido de revisão com o caminho e a versão dos critérios.
  - Com o mesmo modelo, o pedido de revisão chegou à própria conversa ("Revise a execução deste trabalho. Compare as mudanças…"). A rodada 1 aprovou, a sessão encerrou e o trabalho continuou com um único "Ver terminal".
  - Depois de recarregar: sem aba Revisão. A Publicação mostra "Publicar" sem "Aceitar". A QA fica "Pendente" (sem "Aguardando você"), e "Iniciar QA" abre o formulário com agentes e modelos para QA e Execução. O Teste manual fica "Concluída" com as instruções prontas.
  - O sino mostrou "a revisão da execução aprovou, você pode publicar" e "as instruções de teste manual estão prontas", e nenhum aviso de "a execução direta terminou".
- **Bugs filed/updated:** nenhum
- **Scenarios settled:** EXEC-reviewer-field-default-same → pass; EXEC-other-reviewer-fixes-then-approves → pass; EXEC-same-model-review-approves → pass; EXEC-publication-waits-for-review → pass; EXEC-qa-optional-after-review → pass; TEST-guide-after-direct-execution → pass
- **Paper cuts:** "Ver relatório" abre o relatório dentro do cartão, que fica no fim de uma conversa longa (dull).
- **Surprises:** o cartão aparece já em "Implementando" antes da aprovação dos critérios. É coerente, mas a pessoa vê um título de revisão antes de qualquer revisão.
- **Suggested next charter:** revisor Codex real (O que depende de você).

![Diálogo com Mesmo modelo marcado](../evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-money-path-01-dialogo-padrao.png)
![Outro modelo com Agente, Modelo e Esforço](../evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-money-path-02-outro-modelo.png)
![Cartão rodada 2 aprovada](../evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-money-path-03-cartao-aprovada.png)
![Ver relatório](../evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-money-path-04-ver-relatorio.png)
![Página recarregada sem aba Revisão](../evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-money-path-05-recarregada.png)
![Publicação liberada](../evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-money-path-06-publicacao.png)
![QA opcional com Iniciar QA](../evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-money-path-07-qa.png)
![Teste manual pronto](../evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-money-path-08-teste-manual.png)
![Mesmo modelo aprovada](../evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-money-path-10-mesmo-modelo-aprovada.png)
![Mesmo modelo, uma sessão só](../evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-money-path-11-mesmo-modelo-recarregada.png)
![Sessão do revisor](../evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-money-path-12-sessao-do-revisor.png)
![Sino depois da aprovação](../evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-money-path-13-sino-aprovada.png)
![Formulário Iniciar QA](../evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-money-path-14-iniciar-qa.png)

### CH-blocked-review-decisions — Caio (sino: Bruno)

- **Ran:** 18:37 → 18:58 (box de 60 min respeitado)
- **Findings:**
  - Rodada 1 bloqueada: o cartão mostra "rodada 1 · Bloqueada", a lista "Motivos do bloqueio" com "CA-04 o ambiente não tem a variável SMTP_HOST", "Ver relatório", "Aceitar pendências" e "Orientar correção". Na tela do trabalho, "Planejamento · Aguardando você" e "Sessão aguardando sua resposta". A Publicação fica "Pendente".
  - O sino trouxe "a revisão da execução encontrou bloqueio · Não lida".
  - "Aceitar pendências" mostrou "Pendências aceitas por <login> em 17/12 18:38" e encerrou as sessões. Depois de recarregar, Publicação "Aguardando você", QA e Teste manual presentes. O aviso de bloqueio passou a "Resolvido", e não veio aviso de aprovação.
  - "Orientar correção" com "Use o dublê de e-mail dos testes.": a conversa recebeu "Orientação da operadora:" seguido do texto antes do pedido de correção. O cartão foi para "rodada 1 · Bloqueada · Corrigindo", "rodada 2 · Revisando" e "rodada 2 · Aprovada", com "Orientação enviada por <login> em 17/12 18:41".
- **Bugs filed/updated:** nenhum
- **Scenarios settled:** EXEC-blocked-accept-pendencies → pass; EXEC-blocked-guide-fix → pass; EXEC-bell-notices-review-outcome → pass
- **Paper cuts:** ao abrir o terminal no bloqueio, a conversa abre no topo e o cartão com a decisão fica no fim, fora da vista (dull). As duas abas de sessão, revisor e execução, dizem "Aguardando você", mas a decisão está só na aba da execução (dull).
- **Surprises:** nenhuma
- **Suggested next charter:** dois bloqueios seguidos na mesma revisão, para conferir "uma vez por rodada" no sino.

![Cartão bloqueado](../evidence/2026-12-17-revisao-simples-rodada-1/CH-blocked-review-decisions-01-bloqueada.png)
![Trabalho aguardando você](../evidence/2026-12-17-revisao-simples-rodada-1/CH-blocked-review-decisions-02-aba-aguardando.png)
![Sino com o bloqueio](../evidence/2026-12-17-revisao-simples-rodada-1/CH-blocked-review-decisions-03-sino-bloqueio.png)
![Pendências aceitas](../evidence/2026-12-17-revisao-simples-rodada-1/CH-blocked-review-decisions-04-aceitas.png)
![Publicação liberada após aceitar](../evidence/2026-12-17-revisao-simples-rodada-1/CH-blocked-review-decisions-05-publicacao-liberada.png)
![Orientação digitada](../evidence/2026-12-17-revisao-simples-rodada-1/CH-blocked-review-decisions-06-orientacao-digitada.png)
![Orientada e aprovada](../evidence/2026-12-17-revisao-simples-rodada-1/CH-blocked-review-decisions-07-orientada-aprovada.png)
![Sino após aceitar](../evidence/2026-12-17-revisao-simples-rodada-1/CH-blocked-review-decisions-09-sino-apos-aceitar.png)

### CH-direct-review-interruptions — Caio

- **Ran:** 18:33 → 19:09 (box de 60 min respeitado, contando as repetições)
- **Findings:**
  - Saí da página com a revisão em "rodada 1 · Revisando" e voltei depois de 1 min: o trabalho mostrava o estado atual sem pedir nada. A Publicação mostrava "Publique depois da revisão da execução aprovada ou das pendências aceitas.", sem as abas QA e Teste manual.
  - Encerrei a sessão de execução no meio da revisão: o cartão ficou em "rodada 1 · Revisando", sem novas rodadas, e a Publicação continuou bloqueada. Mas a sessão do revisor continuou aberta com "Precisa de você", o sino manteve "o agente fez uma pergunta" e "Iniciar sessão" pediu "Já existe uma sessão aberta para esta tarefa. Abrir outra?" (BUG-20261217-ended-execution-leaves-reviewer-asking).
  - Revisor sem o bloco no fim do turno: com o mesmo modelo, a conversa recebeu uma vez "O relatório não foi aceito: o bloco veio fora do formato. Corrija e termine a mensagem com o bloco de novo." e o cartão continuou "Revisando". Com outro modelo, a recusa levou o revisor a mandar o bloco e o cartão chegou a "rodada 1 · Aprovada".
- **Bugs filed/updated:** BUG-20261217-ended-execution-leaves-reviewer-asking (novo)
- **Scenarios settled:** EXEC-review-runs-while-away → pass; EXEC-execution-ended-mid-review → fail; EXEC-reviewer-turn-without-block → pass
- **Paper cuts:** nenhum além do bug
- **Surprises:** quando o roteiro do agente acaba sem mais mensagens, o terminal mostra "Sem atualização da sessão" (artefato do agente roteirizado, fora do escopo).
- **Suggested next charter:** confirmar "Abrir outra" depois de encerrar e ver se a revisão nova começa do zero com o revisor antigo ainda aberto.

![Volta com a revisão em andamento](../evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-interruptions-01-volta-revisando.png)
![Publicação bloqueada durante a revisão](../evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-interruptions-02-publicacao-bloqueada.png)
![Execução encerrada no meio](../evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-interruptions-03-execucao-encerrada.png)
![Publicação ainda bloqueada](../evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-interruptions-04-publicacao-apos-encerrar.png)
![Sino ainda com a pergunta](../evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-interruptions-08-sino-apos-encerrar.png)
![Revisor ainda pedindo resposta](../evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-interruptions-09-revisor-ainda-pergunta.png)
![Revisor sem bloco, depois aprovada](../evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-interruptions-06-sem-bloco-cartao.png)

### CH-review-decision-garbage-input — Caio

- **Ran:** 18:41 → 18:42 (box de 30 min respeitado)
- **Findings:**
  - "Enviar orientação" fica desabilitado com o campo vazio (0 / 2.000) e só com espaços. Com 2.000 caracteres fica habilitado (2.000 / 2.000). Com 2.001 fica desabilitado e mostra "A orientação pode ter até 2.000 caracteres.". Emoji e quebra de linha são aceitos.
  - Um duplo clique em "Aceitar pendências" gravou uma decisão só. Na segunda aba aberta no mesmo bloqueio, o cartão se atualizou sozinho para "Pendências aceitas…" antes do clique, então a mensagem "Essa revisão já foi decidida." não chegou a aparecer pela tela.
- **Bugs filed/updated:** nenhum
- **Scenarios settled:** EXEC-guidance-input-limits → pass; EXEC-blocked-decision-twice → pass
- **Paper cuts:** nenhum
- **Surprises:** nenhuma
- **Suggested next charter:** —

![2.001 caracteres](../evidence/2026-12-17-revisao-simples-rodada-1/CH-review-decision-garbage-input-01-2001.png)
![Outra aba já atualizada](../evidence/2026-12-17-revisao-simples-rodada-1/CH-review-decision-garbage-input-02-outra-aba.png)

### CH-route-switch-reviewer-choice — Marina

- **Ran:** 18:41 → 19:07 (box de 30 min estourado em 2 min pela repetição de confirmação; registrado)
- **Findings:**
  - O cartão "Proposta de troca de rota" mostra o grupo "Revisão da execução" com "Mesmo modelo da execução" marcado. Com "Outro modelo" aparecem Agente, Modelo e Esforço. A escolha vale: o terminal ganhou a aba "Revisão da execução" e a conversa recebeu o pedido de correção.
  - Na sessão trocada, o cartão "Revisão da execução" não aparece na conversa durante o laço nem depois de tudo encerrado; só aparece depois de recarregar e reabrir (BUG-20261217-switched-session-hides-review-card).
  - Depois da aprovação, a aba "Teste manual" nunca apareceu, nem 45 s depois, em duas execuções (BUG-20261217-no-test-guide-after-switched-review).
  - Não consegui confirmar pela tela que o diálogo de uma sessão PRD não mostra o campo do revisor: nas duas leituras o diálogo ainda estava em "Preparando a abertura…".
- **Bugs filed/updated:** BUG-20261217-switched-session-hides-review-card (novo), BUG-20261217-no-test-guide-after-switched-review (novo)
- **Scenarios settled:** EXEC-route-switch-keeps-reviewer → fail; EXEC-reviewer-model-left-catalog → skipped
- **Paper cuts:** nenhum além dos bugs
- **Surprises:** o modelo fora do catálogo não pode ser provocado pela tela neste ambiente. O catálogo do Claude é fixo, e escolher Codex como agente da sessão a deixa "Interrompida". Por isso o cenário ficou skipped.
- **Suggested next charter:** repetir a troca com "Mesmo modelo" depois da correção.

![Cartão de troca com o revisor](../evidence/2026-12-17-revisao-simples-rodada-1/CH-route-switch-reviewer-choice-r2-01-cartao-troca.png)
![Outro modelo no cartão de troca](../evidence/2026-12-17-revisao-simples-rodada-1/CH-route-switch-reviewer-choice-r2-02-outro-modelo.png)
![Sessão trocada sem o cartão](../evidence/2026-12-17-revisao-simples-rodada-1/CH-route-switch-reviewer-choice-r2-03-aprovada.png)
![Sem aba Teste manual](../evidence/2026-12-17-revisao-simples-rodada-1/CH-route-switch-reviewer-choice-r2-04-recarregada.png)
![Reaberta depois de recarregar](../evidence/2026-12-17-revisao-simples-rodada-1/CH-route-switch-reviewer-choice-r2-05-reaberta-com-cartao.png)

### CH-execution-review-keyboard-reader — Lia (leitora: Bruno)

- **Ran:** 18:43 → 19:06 (box de 30 min respeitado)
- **Findings:**
  - Só com teclado: Tab chega a "Mesmo modelo da execução"; ArrowDown marca "Outro modelo"; Tab segue para Agente, Modelo e Esforço. No cartão, Tab percorre "Ver relatório", "Aceitar pendências" e "Orientar correção". Enter em "Orientar correção" mantém o foco no botão, e o próximo Tab leva ao campo "Orientação para a correção".
  - O cartão é a região "Revisão da execução" com o título como cabeçalho, sem região viva. A mudança para "Bloqueada" não é anunciada (BUG-20261217-review-status-change-not-announced).
  - Leitora (membro com acesso ao repositório): não vê "Iniciar sessão". No terminal, vê o cartão, os motivos do bloqueio e "Ver relatório", sem "Aceitar pendências" nem "Orientar correção".
- **Bugs filed/updated:** BUG-20261217-review-status-change-not-announced (novo)
- **Scenarios settled:** EXEC-review-card-keyboard-reader → fail; EXEC-reader-sees-card-only → pass
- **Paper cuts:** depois de Enter em "Orientar correção", o foco não vai para o campo que acabou de abrir (dull).
- **Surprises:** nenhuma
- **Suggested next charter:** leitor de tela real (O que depende de você).

![Diálogo pelo teclado](../evidence/2026-12-17-revisao-simples-rodada-1/CH-execution-review-keyboard-reader-01-dialogo-teclado.png)
![Cartão pelo teclado](../evidence/2026-12-17-revisao-simples-rodada-1/CH-execution-review-keyboard-reader-02-cartao-teclado.png)
![Leitora sem ações](../evidence/2026-12-17-revisao-simples-rodada-1/CH-execution-review-keyboard-reader-03-leitora.png)

### CH-legacy-direct-work-canary — Caio

- **Ran:** 18:46 → 18:47 (box de 30 min respeitado)
- **Findings:**
  - Trabalho direto sem escolha de revisor (registro da revisão removido no banco E2E logo depois de abrir, como um trabalho de antes da mudança): o Flow Dev encerrou a sessão depois da implementação. Apareceram a aba "Revisão · Pendente", com "A revisão ainda não começou." e "Iniciar revisão", e o Teste manual "Concluída", como no fluxo antigo.
  - Uma sessão nova no mesmo trabalho seguiu o fluxo novo: a aba Revisão sumiu e a Publicação apareceu "Pendente".
  - Voltar e avançar no navegador leva para a página anterior (Configurações) e de volta ao trabalho, sem misturar estados.
- **Bugs filed/updated:** nenhum
- **Scenarios settled:** EXEC-legacy-direct-work-keeps-review → pass
- **Paper cuts:** nenhum
- **Surprises:** nenhuma
- **Suggested next charter:** —

![Abas do trabalho antigo](../evidence/2026-12-17-revisao-simples-rodada-1/CH-legacy-direct-work-canary-01-abas-antigas.png)
![Aba Revisão do fluxo antigo](../evidence/2026-12-17-revisao-simples-rodada-1/CH-legacy-direct-work-canary-02-aba-revisao.png)
![Sessão nova sem aba Revisão](../evidence/2026-12-17-revisao-simples-rodada-1/CH-legacy-direct-work-canary-03-sessao-nova.png)

## Experiential Lens Pass

Revisitei J-direct-execution-self-review (caminho principal e troca de rota) e J-execution-review-blocked-decision, com base nas capturas e leituras das sessões, num box de 45 min.

| Lente | J-direct-execution-self-review | J-execution-review-blocked-decision |
|---|---|---|
| Clareza do próximo passo | pass | friction (cartão fora da vista ao abrir o terminal) |
| Feedback e estado visível | fail (troca de rota sem cartão) | pass |
| Recuperação de erro | friction (revisor órfão depois de encerrar) | pass |
| Confiança no resultado | fail (instruções de teste ausentes depois da troca) | pass |
| Acessibilidade | friction (sem anúncio da mudança de estado) | friction (idem) |
| Consistência | pass | friction (as duas abas dizem "Aguardando você") |

## What Was Fixed

Nada. O Passo 7 (correção) foi pulado a pedido; outra sessão corrige os bugs abertos.

## Paper Cuts

| Persona | Where (journey/step) | Felt | Sharpness | Outcome |
|---|---|---|---|---|
| Caio | J-execution-review-blocked-decision passo 1 | "Abri o terminal e não vi o que decidir; o cartão estava lá embaixo." | dull | watching |
| Caio | J-execution-review-blocked-decision passo 1 | "As duas abas dizem Aguardando você; em qual eu respondo?" | dull | watching |
| Lia | J-execution-review-blocked-decision passo 2a | "Abri Orientar correção e o foco ficou no botão." | dull | watching |
| Marina | J-direct-execution-self-review passo 2 | "O cartão já fala em revisão antes de eu aprovar os critérios." | dull | watching |

## Runtime Errors Observed

- **"Sua sessão expirou. Entre novamente para voltar a este trabalho."** apareceu em duas sessões (interrupção e bloqueio), ao navegar entre o projeto e o trabalho logo depois de várias leituras da tela. A causa provável é o limite de 10 chamadas por minuto das rotas de autenticação (`rateLimit` em `apps/web/src/lib/auth/auth.ts`), que esta branch não altera. Por isso o problema não foi registrado como bug desta rodada. As sessões foram repetidas com uma espera de 1 min entre as navegações, e o aviso não voltou (nenhum registro `sessionExpired` em `observacoes.jsonl`). A mesma armadilha está registrada para os testes e2e (`apps/web/e2e/fixtures/session.ts`).
- Nenhum outro erro de console ou de servidor afetou as jornadas.

## Human Verifications Needed

- [ ] Revisor com agente real (Codex ou outro modelo do Claude com a sua conta): abrir uma sessão direta com "Outro modelo" e conferir a sessão "Revisão da execução", o `revisao.md` e o cartão (linha 2).
- [ ] E-mail e Telegram dos avisos de bloqueio e de aprovação com endereço e chat confirmados (linha 9).
- [ ] Leitor de tela real sobre o cartão nas mudanças para "Bloqueada" e "Aprovada" (linha 17).

## Decisions for a Human

Nenhuma decisão de produto ficou aberta. As linhas `Blocked (human decision)` esperam só a correção dos bugs registrados (convenção do `README.md`).

## Learnings

- O agente roteirizado avança o laço em 1–2 s por estado. Para ver estados intermediários, amostre o título do cartão a cada 0,3 s em vez de esperar por um texto exato.
- Navegar várias vezes por minuto com a mesma pessoa esbarra no limite de autenticação. Nas sessões longas, espere 1 min entre as idas e voltas.
- O diálogo "Iniciar sessão" passa alguns segundos em "Preparando a abertura…". Espere o grupo "Revisão da execução" aparecer antes de ler ou navegar pelo teclado.

## Final Status

- **Exit gate (full automated suite):** `pnpm --dir apps/web test` → "Test Files 233 passed (233) · Tests 1294 passed (1294)"; `pnpm --dir packages/api test` → "Test Files 218 passed (218) · Tests 1349 passed (1349)"; `pnpm --dir packages/api test:integration` → "Test Files 1 failed | 400 passed | 2 skipped (403) · Tests 1 failed | 1630 passed | 5 skipped (1636)". A falha foi `test/session-latency.test.ts` ("expected 2028 to be less than or equal to 2000", p95 de entrada sob carga). Rodado sozinho logo depois, o mesmo arquivo passou ("Test Files 1 passed (1)"). Esta branch não altera o arquivo, e a mesma oscilação só sob a carga da suíte completa já tinha aparecido em rodadas de outras Issues. Por isso foi tratada como preexistente e não contada como bug. Nesta sessão não a reproduzi na `main`. Os specs e2e da branch não foram reexecutados como suíte; a V-12 (`e2e/direct-execution-review.spec.ts`) passou no início da rodada.
- **Issues by user impact:** Blocks-Completion 1 · Data-Loss 0 · Trust-Damage 1 · Friction 2 · Cosmetic 0
- **Coverage:** 7/7 charters percorridos; 3 jornadas em escopo, todas andadas pela persona prevista. EXEC-reviewer-model-left-catalog ficou skipped (sem caminho pela tela neste ambiente). Ambiente: next dev com agente roteirizado e GitHub/Resend falsos, sem revisor real.
- **Verdict:** not ready — corrija primeiro BUG-20261217-no-test-guide-after-switched-review e BUG-20261217-switched-session-hides-review-card, que só aparecem quando o trabalho troca de PRD para Execução direta; o caminho principal da rota direta está pronto.
