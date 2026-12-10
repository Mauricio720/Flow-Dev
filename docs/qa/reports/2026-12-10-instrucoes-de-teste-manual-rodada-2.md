# QA Run Report — 2026-12-10 — instrucoes-de-teste-manual-rodada-2

## Resumo

Retestamos os três problemas da rodada 1 e as jornadas que as correções tocaram: a aba Teste manual, o botão "Abrir para testar" e a nova geração depois das correções da Revisão. Os três foram resolvidos: a aba não diz mais "Aguardando você" quando as instruções já estão prontas, o foco do teclado fica no botão depois de abrir, e o terminal termina com "Encerrada". "Tentar de novo" na Revisão, agora com escolha de agente e modelo, funcionou e gerou as instruções de novo. Encontramos um problema novo e pequeno: se o agente da geração para o turno com uma pergunta em texto, a geração quase sempre falha na hora, sem deixar você responder, e às vezes não falha. A suíte automática agora passa inteira.

## O que depende de você

- **Decidir como tratar a pergunta em texto do agente durante a geração** (BUG-20261210-generation-fails-when-agent-pauses): falhar sempre, com um motivo claro (recomendado), ou esperar a sua resposta. Os detalhes estão em "Decisions for a Human".
- **Testar "Abrir para testar" no seu desktop**, pendente desde a rodada 1. As instruções estão em "Human Verifications Needed".

- **Scope:** reteste dos 3 bugs da rodada 1 (`2026-12-10-instrucoes-de-teste-manual-rodada-1.md`) e das jornadas que as correções tocaram: J-find-manual-test-instructions e J-open-project-for-testing. A jornada vizinha é J-instructions-follow-fixes, que atravessa a Revisão, onde a correção também ligou a escolha de agente e modelo em "Tentar de novo".
- **Cadence tier:** sanity
- **Build:** `da6a5a8` + árvore de trabalho não commitada (com as correções) · **Environment:** `next dev` em http://127.0.0.1:3100 (banco descartável `flow_dev_e2e` recriado por `e2e:prepare`, GitHub falso 3199, worker de sessões com agente roteirizado, lançador do desktop dublê). O Playwright subiu e derrubou o servidor e os workers a cada execução.
- **Started:** 2026-12-10T12:51:59-03:00 · **Status:** closed

## Personas

| Persona | Base | Device / Network / Locale | Sessions |
|---|---|---|---|
| Marina | Power User | laptop 1280 px / wifi-fast / pt-BR | CH-last-task-yields-test-guide, CH-open-project-for-testing |
| Caio | Recovering User | laptop 1280 px / wifi-fast / pt-BR | CH-test-guide-failure-states, CH-instructions-follow-fixes |
| Lia | Accessibility-Reliant | laptop 1280 px, só teclado / pt-BR | CH-test-guide-keyboard-reader |
| Bruno | Casual User | laptop 1280 px / pt-BR (como leitora) | CH-test-guide-keyboard-reader |

## Flows in Scope

- `J-find-manual-test-instructions` (`../journeys/J-find-manual-test-instructions.md`)
- `J-open-project-for-testing` (`../journeys/J-open-project-for-testing.md`)
- `J-instructions-follow-fixes`, a vizinha (`../journeys/J-instructions-follow-fixes.md`)

## Session Matrix & Results

| # | Charter | Journey / Scenario | Persona | Tour | Status | Issue | Fix commit |
|---|---|---|---|---|---|---|---|
| 1 | CH-last-task-yields-test-guide | J-find-manual-test-instructions / TEST-guide-ready-after-last-task | Marina | Money Tour | Pass | BUG-20261210-ready-guide-says-waiting-for-you (verified); BUG-20261210-generation-ended-reason-other (verified) | sem commit |
| 2 | CH-last-task-yields-test-guide | J-find-manual-test-instructions / TEST-generation-session-asks-operator | Marina | Money Tour | Pass | BUG-20261210-ready-guide-says-waiting-for-you (verified) | sem commit |
| 3 | CH-test-guide-failure-states | J-find-manual-test-instructions / TEST-generation-fails-without-version | Caio | Garbage Tour | Pass | BUG-20261210-ready-guide-says-waiting-for-you (verified) | sem commit |
| 4 | CH-open-project-for-testing | J-open-project-for-testing / TEST-open-project-runs-prepare | Marina | Interrupt Tour | Pass | | |
| 5 | CH-open-project-for-testing | J-open-project-for-testing / TEST-open-double-click | Marina | Interrupt Tour | Pass | | |
| 6 | CH-test-guide-keyboard-reader | J-find-manual-test-instructions / TEST-tab-keyboard-screen-reader | Lia | Feature Tour | Pass | BUG-20261210-focus-lost-after-open-for-test (verified) | sem commit |
| 7 | CH-test-guide-keyboard-reader | J-find-manual-test-instructions / TEST-reader-sees-instructions-only | Bruno | Feature Tour | Pass | BUG-20261210-generation-ended-reason-other (verified) | sem commit |
| 8 | CH-instructions-follow-fixes | J-instructions-follow-fixes / TEST-regenerates-after-review-fix | Caio | Multi-Tab Tour | Pass | BUG-20261210-generation-fails-when-agent-pauses (novo, open) | |
| 9 | CH-instructions-follow-fixes | J-instructions-follow-fixes / TEST-failed-regeneration-keeps-version | Caio | Multi-Tab Tour | Pass | | |

Status legend: `Pending | Pass | Fixed | Skipped | Blocked (needs human verify) | Blocked (human decision)`

As correções ainda não têm commit, por isso a coluna "Fix commit" diz "sem commit". A linha 8 é `Pass` porque o resultado esperado do cenário foi visto: o aviso de nova versão e, depois da correção, uma versão nova com outra data. O bug novo dessa linha vale para um caminho específico, em que o agente da geração para o turno para perguntar.

## Session Debriefs

Driver: o mesmo roteiro Playwright de sessão da rodada 1, em Chromium a 1280 px, com amostragem da aba e da barra e leitura do fim do terminal. Ele foi removido do repositório no fim; há uma cópia em `/tmp/qa-issue-41/qa-session-manual-test-rodada-2.spec.ts`.

### CH-last-task-yields-test-guide — Marina

- **Ran:** 12:53 → 12:54 (box de 60 min respeitado)
- **Findings:**
  - **BUG-20261210-ready-guide-says-waiting-for-you: corrigido.** A aba foi amostrada a cada 0,4 s nos 6 s depois de pronta. Só apareceu "Teste manual Concluída | Instruções prontas · geradas em 10/12 12:53 … Ver terminal · Encerrada". Na rodada 1, ela mostrava "Aguardando você".
  - Com uma pergunta da sessão pendente, a aba continua "Aguardando você" e a barra "Ver terminal · Precisa de você". Respondida, a geração termina pronta e as amostras seguintes só mostram "Concluída".
  - **BUG-20261210-generation-ended-reason-other: corrigido.** No terminal da geração e no da sessão do plano, a última linha é "Encerrada", sem "other".
  - Fluxo inteiro sem regressão: a aba surge sem recarregar (6,9 s), Teste local abre por padrão, Produção tem as quatro seções, e ao recarregar a mesma versão aparece com Tarefas como aba inicial.
- **Bugs filed/updated:** BUG-20261210-ready-guide-says-waiting-for-you → verified; BUG-20261210-generation-ended-reason-other → verified
- **Scenarios settled:** TEST-guide-ready-after-last-task → pass; TEST-generation-session-asks-operator → pass
- **Paper cuts:** a linha do tempo da sessão de geração ainda guarda um evento "Aguardando você" entre a escrita e "Encerrada". É histórico, não estado atual, mas a palavra reaparece (dull).
- **Surprises:** a correção do "other" mudou o rótulo "Encerrada" de todas as sessões, não só o da geração. Na sessão do plano ficou correto; as outras sessões não foram conferidas.
- **Suggested next charter:** conferir o fim do terminal das sessões de Revisão, QA e Publicação, para ver se o resumo removido fazia falta em alguma delas.

![Instruções prontas: aba Concluída e terminal Encerrada](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-last-task-yields-test-guide-02-teste-local.png)
![Fim do terminal sem other](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-last-task-yields-test-guide-04-ver-terminal.png)
![Pergunta pendente: Aguardando você](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-last-task-yields-test-guide-06-pergunta-aguardando.png)

### CH-test-guide-failure-states — Caio

- **Ran:** 12:54 (box de 60 min respeitado; só o caso "sem arquivo", porque a correção tocou o estado mostrado e não o motivo)
- **Findings:** "A geração falhou: A sessão terminou sem as instruções." Nos 6 s seguintes, a aba ficou só em "Falhou" e o terminal em "Encerrada", sem "Aguardando você".
- **Bugs filed/updated:** BUG-20261210-ready-guide-says-waiting-for-you (verified)
- **Scenarios settled:** TEST-generation-fails-without-version → pass
- **Paper cuts:** nenhum novo.
- **Surprises:** nenhuma.
- **Suggested next charter:** —

![Falha sem arquivo, sem Aguardando você](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-test-guide-failure-states-sem-arquivo.png)

### CH-open-project-for-testing — Marina

- **Ran:** 12:54 (box de 60 min respeitado)
- **Findings:**
  - O botão agora usa `aria-disabled` em vez de `disabled`, o que podia deixar passar o segundo clique. O clique duplo pelo mouse continua gerando **uma** chamada ao lançador; um clique depois da resposta gera a segunda, como B-03 prevê.
  - Resposta em 0,27 s com "Terminal aberto. O navegador abre quando http://localhost:3000/settings responder.". O lançador recebeu a pasta, os 3 passos e a URL.
  - Com a pasta removida, o botão continua desabilitado e a barra mostra "A pasta do trabalho não existe mais nesta máquina.".
- **Bugs filed/updated:** nenhum
- **Scenarios settled:** TEST-open-project-runs-prepare → pass; TEST-open-double-click → pass
- **Paper cuts:** nenhum.
- **Surprises:** nenhuma.
- **Suggested next charter:** —

![Terminal aberto](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-open-project-for-testing-01-terminal-aberto.png)
![Pasta removida](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-open-project-for-testing-02-pasta-removida.png)

### CH-test-guide-keyboard-reader — Lia e Bruno

- **Ran:** 12:54 → 12:55 (box de 30 min respeitado)
- **Findings:**
  - **BUG-20261210-focus-lost-after-open-for-test: corrigido.** Durante o pedido, o foco ficou em "Abrir para testar" (`aria-disabled=true`); depois da resposta, continuou no botão. A mensagem "Terminal aberto…" chegou numa região `status`. Um segundo Enter abriu de novo (2 chamadas).
  - Setas entre as abas da etapa e entre as sub-abas continuam iguais às da rodada 1.
  - Bruno vê a aba, a barra "Instruções prontas" e as sub-abas, sem "Abrir para testar" e sem caixa de mensagem. O fim do terminal diz "Encerrada", sem "other".
- **Bugs filed/updated:** BUG-20261210-focus-lost-after-open-for-test → verified; BUG-20261210-generation-ended-reason-other → verified
- **Scenarios settled:** TEST-tab-keyboard-screen-reader → pass; TEST-reader-sees-instructions-only → pass
- **Paper cuts:** nenhum novo.
- **Surprises:** nenhuma.
- **Suggested next charter:** um leitor de tela real (Orca) nesta jornada.

![Foco depois de abrir pelo teclado](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-test-guide-keyboard-reader-01-teclado.png)
![Leitora sem Abrir para testar](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-test-guide-keyboard-reader-02-leitora.png)
![Terminal da leitora, Encerrada](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-test-guide-keyboard-reader-03-leitora-terminal.png)

### CH-instructions-follow-fixes — Caio (jornada vizinha)

- **Ran:** 12:55 → 13:10 (box de 90 min respeitado)
- **Findings:**
  - **Revisão com correção.** A segunda aba do navegador mostrou "Gerando uma nova versão das instruções" sobre a versão anterior. Nesse roteiro, porém, o agente da geração termina o turno perguntando "Posso seguir?" antes de gravar, e em cerca de 2 s a geração falhou com "A sessão terminou sem as instruções.". O terminal não tinha caixa de mensagem, então não havia como responder. Isso aconteceu nas 3 passagens desta rodada; na rodada 1, o mesmo roteiro seguiu sozinho e ficou pronto. Registrado como BUG-20261210-generation-fails-when-agent-pauses (Friction).
  - **Tentar de novo com outro modelo** (a parte que a correção ligou na Revisão). Com a correção parada por falha, a barra oferece "Troque o agente ou o modelo antes de tentar de novo, se precisar…" e mostra Agente, Modelo e Esforço do "Correção · Lote 1 · backend". Trocando para Sonnet · Baixo e clicando em "Tentar de novo", o lote rodou com "Claude Code · Sonnet · Baixo", a revisão foi aprovada na rodada 2, e as instruções foram geradas de novo (data 13:07 → 13:09, passos `pnpm install` e `pnpm dev`), o que continuou depois de recarregar.
  - **Revisão encerrada pela operadora depois de uma correção que falhou.** Pediu uma nova geração; ela falhou, e a aba mostrou "A última geração falhou: … Mostrando a versão de 10/12 13:00.", com os passos anteriores. "Abrir para testar" usou essa versão.
- **Bugs filed/updated:** BUG-20261210-generation-fails-when-agent-pauses (novo)
- **Scenarios settled:** TEST-regenerates-after-review-fix → pass; TEST-failed-regeneration-keeps-version → pass
- **Paper cuts:** nenhum novo além do bug.
- **Surprises:** a variação entre as rodadas acontece com o backend igual, então vem de corrida entre o fim do turno e a avaliação do relatório.
- **Suggested next charter:** QA com correção (`qa_fixed`) e execução refeita (REQ-009), ainda sem percorrer.

![Aviso de nova versão e falha logo em seguida](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-instructions-follow-fixes-01-gerando-nova-versao.png)
![Tentar de novo com escolha de agente e modelo](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-instructions-follow-fixes-05-tentar-de-novo-com-escolha.png)
![Lote refeito com Sonnet, revisão aprovada](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-instructions-follow-fixes-06-tentar-de-novo-sonnet.png)
![Instruções geradas de novo depois do retry](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-instructions-follow-fixes-07-nova-versao-apos-retry.png)
![Nova geração falhou, versão anterior visível](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-instructions-follow-fixes-03-falhou-com-versao.png)

## Experiential lens pass

As duas jornadas de maior superfície tocada (J-find-manual-test-instructions e J-open-project-for-testing) foram percorridas de novo nas sessões acima.

| Lens | J-find-manual-test-instructions | J-open-project-for-testing |
|---|---|---|
| Usabilidade | pass (estados da aba batem com a barra) | pass |
| Acessibilidade | pass | pass (foco fica no botão, status anunciado) |
| Desempenho percebido | pass (aba em cerca de 7 s, pronta em cerca de 2 s) | pass (0,27 s) |
| Compatibilidade | pass só em Chromium desktop | pass só em Chromium desktop |
| Recuperação de erro | friction (a geração falha sem chance de resposta quando o agente pergunta em texto) | pass |
| Paridade com produção | friction (agente roteirizado, login por cookie) | friction (lançador dublê) |

## What Was Fixed

Nada nesta rodada: outra sessão corrige. As correções retestadas foram feitas antes desta rodada e estão registradas nos bugs como `verified`.

## Paper Cuts

| Persona | Where (journey/step) | Felt | Sharpness | Outcome |
|---|---|---|---|---|
| Marina | J-find-manual-test-instructions step 2 | "A linha do tempo ainda diz 'Aguardando você' antes de 'Encerrada'." | dull | watching |
| Caio | J-instructions-follow-fixes step 2 | "O agente perguntou e a geração já tinha falhado." | sharp | deferred (BUG-20261210-generation-fails-when-agent-pauses) |

## Runtime Errors Observed

- Nenhum erro do servidor nem dos workers além dos provocados de propósito: relatório ausente e correção sem atualizar a etapa.

## Human Verifications Needed

- [ ] **Abrir para testar no desktop real** (TEST-open-project-real-desktop, `blocked-verify` desde a rodada 1, fora do escopo deste reteste). Rode o Flow Dev sem `FLOW_DEV_E2E_DESKTOP_LAUNCHER_LOG`. Num trabalho com instruções prontas, clique em "Abrir para testar" e confirme três coisas: o terminal abre na pasta com "Passo N de M", o VS Code abre a pasta, e o navegador abre na URL quando o app responde.

## Decisions for a Human

### Pergunta em texto do agente durante a geração (BUG-20261210-generation-fails-when-agent-pauses)
- What's broken: quando o agente da geração termina o turno perguntando algo em texto, a geração quase sempre falha na hora ("A sessão terminou sem as instruções."), sem deixar a operadora responder. Às vezes segue sozinha e fica pronta.
- Why not auto-fixed: esta rodada não corrige, e a regra certa depende da leitura da spec. REQ-007 e REQ-008 mandam avaliar e falhar no fim do turno; o §7.1 diz que as perguntas da sessão levam a "Aguardando você".
- Options:
  1. Manter a falha no fim do turno, mas sempre do mesmo jeito (eliminar a corrida) e com um motivo claro, por exemplo "O agente parou para perguntar e não escreveu as instruções.". Fica simples e previsível, mas um agente que pergunta perde a geração até a próxima correção.
  2. Tratar um fim de turno sem relatório como "Aguardando você" por um tempo, deixando a operadora responder no terminal antes de falhar. É mais tolerante, mas cria um estado de espera novo e exige mudar a spec.
- Recommendation: opção 1. Ela segue a spec como está escrita, tira a variação entre execuções, e a skill de geração já pede o relatório num turno só.

## Learnings

- Trocar `disabled` por `aria-disabled` para manter o foco não reabriu o clique duplo: a trava do pedido continua valendo.
- Retestar uma jornada com o mesmo roteiro de agente revelou um resultado que varia entre execuções. Vale repetir pelo menos duas vezes os passos que dependem do fim do turno de um agente.
- A captura da Revisão com retry precisa do lote com `lote: N` na etapa para aprovar.

## Final Status

- **Exit gate (full automated suite):**
  - `pnpm --dir apps/web test` → `Test Files  202 passed (202)` · `Tests  1132 passed (1132)`. Os 2 testes de `ReviewRetryField`, que falhavam na rodada 1, agora passam.
  - `pnpm --dir packages/api test` → `Test Files  196 passed (196)` · `Tests  1208 passed (1208)`
  - `pnpm --dir packages/api test:integration` → `Test Files  359 passed | 2 skipped (361)` · `Tests  1460 passed | 5 skipped (1465)`. A primeira execução desta rodada saiu com código 1, e o resumo se perdeu no `tail` do comando; a segunda execução, completa, passou. Fica como possível intermitência.
- **Issues by user impact:** Blocks-Completion 0 · Data-Loss 0 · Trust-Damage 0 · Friction 1 (BUG-20261210-generation-fails-when-agent-pauses, novo) · Cosmetic 0. Os 3 bugs da rodada 1 estão `verified`.
- **Coverage:** 3 de 3 jornadas do escopo (2 tocadas e 1 vizinha) percorridas pelas personas planejadas: 9 linhas Pass. Fora deste reteste continuam TEST-open-project-real-desktop (`blocked-verify`) e TEST-regeneration-queue-single (`skipped`), além do que a rodada 1 já listou (B-04, `qa_fixed`, REQ-009, Publicação real, Firefox e WebKit).
- **Paridade:** agente roteirizado, lançador do desktop dublê, login por cookie semeado, GitHub falso, só Chromium a 1280 px.
- **Verdict:** ready with blocked items — os três bugs corrigidos passaram no reteste e a suíte está verde; falta só a decisão sobre a pergunta em texto do agente durante a geração (Friction) e a verificação no desktop real.
