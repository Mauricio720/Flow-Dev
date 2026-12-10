# QA Run Report — 2026-12-10 — instrucoes-de-teste-manual-rodada-1

## Resumo

Testamos a nova aba "Teste manual" do começo ao fim, como a pessoa operadora e como leitora. Cobrimos a geração automática ao fim das tarefas e da execução direta, as sub-abas Teste local e Produção, o botão "Abrir para testar" e as novas gerações depois das correções da Revisão. Tudo o que a spec promete apareceu na tela e continuou lá depois de recarregar: as instruções surgem sozinhas, as falhas explicam o motivo, a versão anterior fica visível quando uma nova geração falha, e o botão roda só os passos gravados. Encontramos três problemas pequenos: a aba diz "Aguardando você" por alguns segundos depois de as instruções ficarem prontas; o foco do teclado se perde depois de "Abrir para testar"; e o terminal da geração termina com "Encerrada: other". A suíte automática do `apps/web` continua com 2 testes falhando em `ReviewRetryField.test.tsx`, uma falha anterior a esta Issue, e por isso o veredito formal é "not ready".

## O que depende de você

- **Testar "Abrir para testar" no seu desktop** (linha 16). Nesta rodada o botão usou um lançador simulado, e ninguém viu as janelas reais abrirem. As instruções estão em "Human Verifications Needed".
- **Decidir sobre os 2 testes de `ReviewRetryField.test.tsx` que já falhavam.** Corrigi-los nesta branch ou tratá-los fora dela. Hoje eles deixam a suíte vermelha e impedem o veredito "ready" (ver "Decisions for a Human").

- **Scope:** Issue #41 — aba "Teste manual" (instruções geradas ao fim da execução, sub-abas Teste local e Produção, botão "Abrir para testar", nova geração depois das correções). Mudanças não commitadas sobre `da6a5a8`.
- **Cadence tier:** targeted
- **Build:** `da6a5a8` + árvore de trabalho não commitada · **Environment:** `next dev` em http://127.0.0.1:3100 (banco descartável `flow_dev_e2e`, GitHub falso 3199, worker de sessões com agente roteirizado, lançador do desktop dublê). O próprio Playwright subiu e derrubou o servidor e os workers.
- **Started:** 2026-12-10T11:10:17-03:00 · **Status:** closed

## Personas

| Persona | Base | Device / Network / Locale | Sessions |
|---|---|---|---|
| Marina | Power User | laptop 1280 px / wifi-fast / pt-BR | CH-last-task-yields-test-guide, CH-open-project-for-testing, CH-open-project-real-desktop |
| Caio | Recovering User | laptop 1280 px / wifi-fast / pt-BR | CH-instructions-follow-fixes, CH-test-guide-failure-states |
| Lia | Accessibility-Reliant | laptop 1280 px, só teclado / pt-BR | CH-test-guide-keyboard-reader |
| Bruno | Casual User | laptop 1280 px / pt-BR (como leitora, sem operar) | CH-test-guide-keyboard-reader |

## Flows in Scope

- `J-find-manual-test-instructions` — a operadora termina a execução e já tem o roteiro de teste e a lista de produção (`../journeys/J-find-manual-test-instructions.md`)
- `J-open-project-for-testing` — um clique deixa a pasta no editor, o preparo rodando e o navegador na tela (`../journeys/J-open-project-for-testing.md`)
- `J-instructions-follow-fixes` — as instruções se refazem depois das correções da Revisão e do QA (`../journeys/J-instructions-follow-fixes.md`)

## Session Matrix & Results

| # | Charter | Journey / Scenario | Persona | Tour | Status | Issue | Fix commit |
|---|---|---|---|---|---|---|---|
| 1 | CH-last-task-yields-test-guide | J-find-manual-test-instructions / TEST-guide-ready-after-last-task | Marina | Money Tour | Pass | BUG-20261210-ready-guide-says-waiting-for-you; BUG-20261210-generation-ended-reason-other | |
| 2 | CH-last-task-yields-test-guide | J-find-manual-test-instructions / TEST-guide-after-direct-execution | Marina | Money Tour | Pass | | |
| 3 | CH-last-task-yields-test-guide | J-find-manual-test-instructions / TEST-generation-session-asks-operator | Marina | Money Tour | Pass | BUG-20261210-ready-guide-says-waiting-for-you | |
| 4 | CH-last-task-yields-test-guide | J-find-manual-test-instructions / TEST-no-tab-before-execution-done | Marina | Money Tour | Pass | | |
| 5 | CH-open-project-for-testing | J-open-project-for-testing / TEST-open-project-runs-prepare | Marina | Interrupt Tour | Pass | | |
| 6 | CH-open-project-for-testing | J-open-project-for-testing / TEST-open-double-click | Marina | Interrupt Tour | Pass | | |
| 7 | CH-open-project-for-testing | J-open-project-for-testing / TEST-open-without-prepare-steps | Marina | Interrupt Tour | Pass | | |
| 8 | CH-open-project-for-testing | J-open-project-for-testing / TEST-open-after-folder-removed | Marina | Interrupt Tour | Pass | | |
| 9 | CH-instructions-follow-fixes | J-instructions-follow-fixes / TEST-regenerates-after-review-fix | Caio | Multi-Tab Tour | Pass | | |
| 10 | CH-instructions-follow-fixes | J-instructions-follow-fixes / TEST-no-regeneration-without-fix | Caio | Multi-Tab Tour | Pass | | |
| 11 | CH-instructions-follow-fixes | J-instructions-follow-fixes / TEST-failed-regeneration-keeps-version | Caio | Multi-Tab Tour | Pass | | |
| 12 | CH-instructions-follow-fixes | J-instructions-follow-fixes / TEST-regeneration-queue-single | Caio | Multi-Tab Tour | Skipped | | |
| 13 | CH-test-guide-failure-states | J-find-manual-test-instructions / TEST-generation-fails-without-version | Caio | Garbage Tour | Pass | BUG-20261210-ready-guide-says-waiting-for-you | |
| 14 | CH-test-guide-keyboard-reader | J-find-manual-test-instructions / TEST-tab-keyboard-screen-reader | Lia | Feature Tour | Pass | BUG-20261210-focus-lost-after-open-for-test | |
| 15 | CH-test-guide-keyboard-reader | J-find-manual-test-instructions / TEST-reader-sees-instructions-only | Bruno | Feature Tour | Pass | BUG-20261210-generation-ended-reason-other | |
| 16 | CH-open-project-real-desktop | J-open-project-for-testing / TEST-open-project-real-desktop | Marina | Feature Tour | Blocked (needs human verify) | | |

Status legend: `Pending | Pass | Fixed | Skipped | Blocked (needs human verify) | Blocked (human decision)`

As linhas `Pass` com bug ligado atingiram o resultado esperado do cenário. O bug registra um atrito encontrado no caminho (Friction ou Cosmetic), não uma falha do resultado.

Linha 12 `Skipped`: a geração roteirizada leva cerca de 2 s, e a tela não oferece um jeito de fazer dois ciclos terminarem dentro dessa janela. A regra da fila de um fica com `packages/api/test/manual-test-trigger-cycles.test.ts`, que passou no portão de saída.

## Session Debriefs

Driver: roteiro Playwright de sessão (Chromium 1280 px), escrito para esta rodada e removido do repositório no fim (cópia em `/tmp/qa-issue-41/`). Ele monta o estado inicial com as fixtures do E2E (operadora com acesso, trabalho aprovado, conjunto de tarefas, pasta do clone, roteiros do agente falso) e entra no produto pelo cookie da sessão semeada. Todas as ações e leituras passaram pela tela; o único dado fora da tela foi o log do lançador dublê, a evidência de "o que o botão mandou abrir".

### CH-last-task-yields-test-guide — Marina

- **Ran:** 11:15 → 11:25 (box de 60 min respeitado)
- **Findings:**
  - A aba "Teste manual" surge 4 a 5 s depois de executar a última tarefa, sem recarregar. Ela fica entre Revisão/QA e Detalhes, e Publicação não existia nesses trabalhos. A barra mostra "Gerando as instruções de teste" e "Ver terminal".
  - Pronta: "Instruções prontas · geradas em 10/12 11:17". Teste local abre por padrão, com Preparar (lista numerada), O que testar e Como testar. Produção mostra Variáveis de ambiente (só o nome `NOVA_CHAVE`), Migrations, Pacotes ("Nada") e Outros. Depois de recarregar, a mesma versão aparece e a aba inicial é Tarefas, não Teste manual.
  - Por alguns segundos depois de pronta, a aba mostra "Aguardando você" (círculo laranja) e o terminal "Aguardando você". Isso se corrige sozinho (Friction, BUG-20261210-ready-guide-says-waiting-for-you).
  - Sessão de geração com pergunta: a aba fica "Aguardando você" e a barra "Ver terminal · Precisa de você". A pergunta aparece no terminal; respondida, a geração termina pronta.
  - Execução direta: depois de aprovar os critérios e a sessão da rota encerrar, a aba surge sem recarregar e chega a "Instruções prontas".
  - Execução incompleta (4 de 5 tarefas, sessão do plano com falha): só Planejamento, Tarefas (Em andamento), Revisão e Detalhes. Sem aba Teste manual; a aba inicial é Tarefas.
- **Bugs filed/updated:** BUG-20261210-ready-guide-says-waiting-for-you
- **Scenarios settled:** TEST-guide-ready-after-last-task → pass; TEST-guide-after-direct-execution → pass; TEST-generation-session-asks-operator → pass; TEST-no-tab-before-execution-done → pass
- **Paper cuts:** "Ver terminal" com "Aguardando você" logo depois de pronta (sharp, virou bug). No terminal, o prompt da geração mostra "Rota aprovada: direct_execution" em inglês (dull).
- **Surprises:** o sino chegou a 1 ou 2 avisos não lidos durante algumas jornadas. Não abrimos os avisos, então não sabemos se vêm da geração ou do fim do plano.
- **Suggested next charter:** abrir o sino durante a geração e conferir se algum aviso cita a sessão "Instruções de teste manual".

![Aba surge com Gerando as instruções de teste](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-last-task-yields-test-guide-01-aba-surge.png)
![Teste local pronto](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-last-task-yields-test-guide-02-teste-local.png)
![Produção com Nada em Pacotes](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-last-task-yields-test-guide-03-producao.png)
![Ver terminal da geração](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-last-task-yields-test-guide-04-ver-terminal.png)
![Depois de recarregar](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-last-task-yields-test-guide-05-depois-de-recarregar.png)
![Pergunta da sessão: aba Aguardando você](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-last-task-yields-test-guide-06-pergunta-aguardando.png)
![Pergunta no terminal](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-last-task-yields-test-guide-07-pergunta-no-terminal.png)
![Execução direta com instruções prontas](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-last-task-yields-test-guide-08-execucao-direta.png)
![Execução incompleta sem aba Teste manual](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-last-task-yields-test-guide-09-sem-aba-execucao-incompleta.png)

### CH-open-project-for-testing — Marina

- **Ran:** 11:18 → 11:20 (box de 60 min respeitado)
- **Findings:**
  - "Abrir para testar" responde em 0,15 s com "Terminal aberto. O navegador abre quando http://localhost:3000/settings responder.". O lançador recebeu a pasta do trabalho, os 3 passos e a URL da versão pronta.
  - Clique duplo: o botão fica desabilitado logo depois do primeiro clique, e o lançador recebe uma única chamada. Um novo clique depois da resposta abre outra (2 chamadas), como B-03 manda.
  - Pasta do trabalho removida: as instruções continuam visíveis, e o botão fica desabilitado com "A pasta do trabalho não existe mais nesta máquina." na barra.
  - Preparo inválido (URL `https://exemplo.com`): a sub-aba avisa "As instruções não trouxeram passos de preparo automáticos.", o resto da versão continua visível, e o botão abre o terminal sem passos (`steps: []`, `url: null`). A barra diz "Terminal aberto.".
  - A versão trocada entre carregar a aba e clicar (B-04) não foi provocada nesta sessão.
- **Bugs filed/updated:** nenhum
- **Scenarios settled:** TEST-open-project-runs-prepare → pass; TEST-open-double-click → pass; TEST-open-without-prepare-steps → pass; TEST-open-after-folder-removed → pass
- **Paper cuts:** nenhum novo.
- **Surprises:** a pasta removida foi provocada apagando o clone, não pelo fluxo de Publicação. O canário da Publicação ficou sem percorrer.
- **Suggested next charter:** chegar à pasta removida pelo fluxo real de Publicação e conferir que `.flow-spec/` não entra no PR.

![Aguardando você já virou Concluída 30 s depois](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-open-project-for-testing-00-aguardando-voce-pronta.png)
![Terminal aberto](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-open-project-for-testing-01-terminal-aberto.png)
![Pasta removida](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-open-project-for-testing-02-pasta-removida.png)
![Sem preparo automático](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-open-project-for-testing-03-sem-preparo.png)
![Sem preparo: terminal aberto](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-open-project-for-testing-04-sem-preparo-aberto.png)

### CH-instructions-follow-fixes — Caio

- **Ran:** 11:27 → 12:11 (box de 90 min respeitado)
- **Findings:**
  - Revisão reprovada, uma correção, aprovada na rodada 2. Com a aba Teste manual aberta numa segunda aba do navegador, apareceu "Gerando uma nova versão das instruções" sobre a versão anterior, e a barra dizia "Gerando as instruções de teste". Depois que a sessão de geração recebeu a mensagem, os passos mudaram para os da nova versão (`pnpm install`, `pnpm dev`), e a data passou de 12:01 para 12:03. Tudo isso continuou depois de recarregar.
  - Revisão cuja correção falhou e que a operadora encerrou ("Parada por você"): pediu uma nova geração (gatilho `review_fixed`, REQ-004 "parado"). A nova geração falhou, e a aba mostrou "A última geração falhou: A sessão terminou sem as instruções. Mostrando a versão de 10/12 12:09.", com os passos da versão anterior. "Abrir para testar" usou essa versão.
  - Revisão que parou por falha antes de qualquer correção, e ainda esperava "Tentar de novo": nenhuma geração nova, como B-11 e REQ-004 mandam.
  - QA aprovado na rodada 1 sem correção: a data das instruções continuou a mesma, sem aviso de geração.
  - Fila de um (REQ-005): não provocada (linha 12, Skipped).
- **Bugs filed/updated:** nenhum
- **Scenarios settled:** TEST-regenerates-after-review-fix → pass; TEST-failed-regeneration-keeps-version → pass; TEST-no-regeneration-without-fix → pass; TEST-regeneration-queue-single → skipped
- **Paper cuts:** com a geração falha e uma versão anterior visível, a barra diz só "A geração falhou: …" e o corpo completa com "Mostrando a versão de …". Isso segue a spec (§7.2), mas a barra sozinha sugere que não há nada utilizável (dull). Um clique na aba Teste manual enquanto "Encerrar revisão" ainda aplicava foi desfeito: a página redesenhou e voltou para Tarefas. Isso parece vir da Revisão, não desta Issue (dull).
- **Surprises:** neste trabalho, a Revisão sem critérios aprovados pede "Revisar mesmo assim" duas vezes, por um diálogo e uma confirmação. É comportamento anterior a esta Issue.
- **Suggested next charter:** um ciclo de QA com correção (`qa_fixed`) e uma execução refeita (REQ-009), que ficaram sem percorrer.

![Gerando uma nova versão, segunda aba do navegador](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-instructions-follow-fixes-01-gerando-nova-versao.png)
![Nova versão depois de recarregar](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-instructions-follow-fixes-02-nova-versao.png)
![Nova geração falhou, versão anterior visível](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-instructions-follow-fixes-03-falhou-com-versao.png)
![QA sem correção, mesma data](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-instructions-follow-fixes-04-qa-sem-correcao.png)

### CH-test-guide-failure-states — Caio

- **Ran:** 11:22 → 11:25 (box de 60 min respeitado)
- **Findings:**
  - Sem a seção Produção: "A geração falhou: As instruções vieram sem a seção Produção.". O corpo explica que as instruções serão geradas de novo depois da próxima correção ou de nova conclusão. Só "Ver terminal" aparece na barra, sem botão de gerar de novo (decisão da operadora).
  - Sem arquivo: "A geração falhou: A sessão terminou sem as instruções.", com o mesmo corpo.
  - Mais de 100 KB: "A geração falhou: As instruções passaram de 100 KB.".
  - O preparo inválido entrou no charter de abrir (linha 7).
  - Na falha, o terminal também mostrou "Aguardando você" por alguns segundos (mesmo BUG-20261210-ready-guide-says-waiting-for-you).
- **Bugs filed/updated:** BUG-20261210-ready-guide-says-waiting-for-you (mais um cenário)
- **Scenarios settled:** TEST-generation-fails-without-version → pass
- **Paper cuts:** a frase da barra se repete inteira no corpo (dull).
- **Surprises:** nenhuma.
- **Suggested next charter:** uma sessão de geração interrompida por limite de uso (B-07).

![Falhou sem a seção Produção](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-test-guide-failure-states-sem-producao.png)
![Falhou sem arquivo](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-test-guide-failure-states-sem-arquivo.png)
![Falhou por passar de 100 KB](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-test-guide-failure-states-grande.png)

### CH-test-guide-keyboard-reader — Lia e Bruno

- **Ran:** 11:21 → 11:28 (box de 30 min respeitado)
- **Findings:**
  - Lia: com a seta para a direita a partir da aba selecionada, ela passa por Tarefas e Revisão, chega a "Teste manual Concluída", e Enter seleciona. Tab passa por "Ver terminal", "Abrir para testar" e "Teste local"; as sub-abas trocam pelas setas (Teste local ↔ Produção). As sub-abas são um `tablist` chamado "Seções do Teste manual", e os passos são a lista "Passos de preparo". "Terminal aberto…" chega numa região `status`, que o leitor de tela anuncia.
  - Lia: depois de Enter em "Abrir para testar", o foco vai para o `body` (Friction, BUG-20261210-focus-lost-after-open-for-test).
  - Bruno (membro com acesso ao repositório, sem claim): vê a aba, a barra "Instruções prontas" e as duas sub-abas, com "Somente leitura" no cabeçalho. Não existe "Abrir para testar". "Ver terminal" abre a sessão sem caixa de mensagem.
  - O terminal da geração termina com "Encerrada: other" (Cosmetic, BUG-20261210-generation-ended-reason-other).
- **Bugs filed/updated:** BUG-20261210-focus-lost-after-open-for-test; BUG-20261210-generation-ended-reason-other
- **Scenarios settled:** TEST-tab-keyboard-screen-reader → pass; TEST-reader-sees-instructions-only → pass
- **Paper cuts:** com Revisão e QA presentes, as abas ficam apertadas a 1280 px e cortam os nomes ("Planejam…", "Teste ma…") (dull).
- **Surprises:** a primeira tentativa da leitora caiu na tela de autorização do GitHub porque a seed não deu acesso ao repositório. Era erro do roteiro, não do produto; refeita com acesso.
- **Suggested next charter:** um leitor de tela real (Orca) na mesma jornada, porque esta sessão leu a árvore de acessibilidade.

![Aba depois de abrir pelo teclado](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-test-guide-keyboard-reader-01-teclado.png)
![Leitora: aba sem Abrir para testar](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-test-guide-keyboard-reader-02-leitora.png)
![Leitora: terminal só leitura, Encerrada: other](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-test-guide-keyboard-reader-03-leitora-terminal.png)

### CH-open-project-real-desktop — Marina

- **Ran:** não rodou.
- **Findings:** abrir o gnome-terminal, o VS Code e o navegador de verdade abriria janelas no desktop da operadora, e só uma pessoa vê o resultado. Fica `Blocked (needs human verify)`, com as instruções abaixo.
- **Bugs filed/updated:** nenhum
- **Scenarios settled:** TEST-open-project-real-desktop → blocked-verify
- **Paper cuts:** —
- **Surprises:** —
- **Suggested next charter:** —

## Experiential lens pass

As duas jornadas de maior superfície (J-find-manual-test-instructions e J-open-project-for-testing) foram percorridas várias vezes nesta rodada: S1 três vezes, S2 uma vez, além da sessão de teclado. Os vereditos abaixo valem para essas passagens.

| Lens | J-find-manual-test-instructions | J-open-project-for-testing |
|---|---|---|
| Usabilidade | friction ("Aguardando você" depois de pronta) | pass |
| Acessibilidade | pass (abas, sub-abas e lista com nome; status anunciado) | friction (foco perdido depois de abrir) |
| Desempenho percebido | pass (aba em 4–5 s, pronta em cerca de 2 s) | pass (resposta em 0,15 s) |
| Compatibilidade | pass só em Chromium desktop; Firefox e WebKit não rodaram | pass só em Chromium desktop |
| Recuperação de erro | pass (motivo claro, versão anterior mantida) | pass (pasta removida e preparo inválido explicados) |
| Paridade com produção | friction (agente roteirizado, login por cookie) | friction (lançador dublê no lugar do desktop) |

## What Was Fixed

Nada: esta rodada não corrige, por pedido da operadora. Outra sessão corrige os achados.

## Paper Cuts

| Persona | Where (journey/step) | Felt | Sharpness | Outcome |
|---|---|---|---|---|
| Marina | J-find-manual-test-instructions step 3 | "Está pronto, mas diz que está esperando por mim?" | sharp | deferred (BUG-20261210-ready-guide-says-waiting-for-you) |
| Bruno | J-find-manual-test-instructions step 2 | "O que é 'other'?" | dull | deferred (BUG-20261210-generation-ended-reason-other) |
| Lia | J-open-project-for-testing step 2 | "Apertei Enter e voltei para o começo da página." | sharp | deferred (BUG-20261210-focus-lost-after-open-for-test) |
| Marina | J-find-manual-test-instructions step 2 | "O prompt fala em 'direct_execution'." | dull | watching |
| Caio | J-instructions-follow-fixes step 2 | "A barra diz que falhou; só no corpo vejo que ainda tenho a versão anterior." | dull | watching |
| Caio | J-instructions-follow-fixes step 1 | "Cliquei em Teste manual e a página voltou para Tarefas." | dull | watching (parece vir da Revisão) |
| Lia | J-find-manual-test-instructions step 1 | "Os nomes das abas cortam a 1280 px." | dull | watching |

## Runtime Errors Observed

- Nenhum erro do servidor nem do worker de sessões nas jornadas além dos provocados de propósito: relatórios inválidos e correção sem atualizar a etapa.
- `telegram_update_loop_failed` (TelegramClientError) apareceu em série numa execução que travou ao subir o servidor. A causa foi um `next dev` e dois workers órfãos de uma execução anterior que o `timeout` da sessão cortou. Esta sessão encerrou esses processos, a execução seguinte subiu limpa e o problema não pertence ao produto.

## Human Verifications Needed

- [ ] **Abrir para testar no desktop real** (linha 16). Rode o Flow Dev normalmente, sem `FLOW_DEV_E2E_DESKTOP_LAUNCHER_LOG`, e use um trabalho com instruções prontas de um projeto pequeno real. Na aba Teste manual, clique em "Abrir para testar". Confirme:
  - abre uma janela de terminal na pasta do trabalho, mostrando "Passo N de M: <comando>" antes de cada passo;
  - o VS Code abre a pasta;
  - o navegador padrão abre na URL das instruções quando o app responde.

  Depois, com um passo que falha de propósito, confirme "Falhou no passo N de M: <comando>" e que o terminal continua num shell na pasta.

## Decisions for a Human

### Suíte do `apps/web` vermelha por `ReviewRetryField.test.tsx` (anterior a esta Issue)
- What's broken: 2 testes falham ("retries the failed review step with the changed model" e "offers the failed batch choice when the fix step failed"). Segundo a review da task 07, eles já falhavam sem as mudanças da Issue #41: o componente não é usado em `ReviewActions.tsx`, provavelmente uma ligação perdida no merge `da6a5a8`.
- Why not auto-fixed: esta rodada não corrige (pedido da operadora), e a falha está fora do escopo da Issue #41.
- Options:
  1. Corrigir a ligação nesta branch, junto com os três bugs desta rodada. A suíte fica verde e a próxima rodada pode dar "ready", mas o PR passa a misturar escopo.
  2. Tratar numa Issue própria e aceitar esta branch com a suíte vermelha conhecida. O escopo fica limpo, mas a Issue #41 publica sobre testes falhando.
- Recommendation: opção 1. A correção é pequena, e uma suíte verde é a condição para "ready".

## Learnings

- O ambiente E2E da porta 3100 serve para QA manual com roteiros do agente falso por propósito de sessão (`manual_test`, `review`, `review_execute`, `qa`). Neste trabalho a revisão grava em `docs/specs/issue-42/reviews`, e a correção precisa escrever `lote: N` na etapa.
- Nunca corte o `pnpm test:e2e` com `timeout`: isso deixa o `next dev` e os workers órfãos, e a execução seguinte não sobe.
- As abas da etapa carregam em partes: só "Planejamento" e "Detalhes" aparecem primeiro. Uma leitura das abas precisa esperar a aba que interessa.
- O foco que se perde depois de uma ação assíncrona apareceu de novo (antes em BUG-20261130-focus-lost-after-saving-address). Vale um padrão de foco para botões que ficam desabilitados durante o pedido.

## Final Status

- **Exit gate (full automated suite):**
  - `pnpm --dir apps/web test` → `Test Files  1 failed | 200 passed (201)` · `Tests  2 failed | 1120 passed (1122)`. As 2 falhas são as de `ReviewRetryField.test.tsx`, anteriores a esta Issue.
  - `pnpm --dir packages/api test` → `Test Files  196 passed (196)` · `Tests  1208 passed (1208)`
  - `pnpm --dir packages/api test:integration` → `Test Files  359 passed | 2 skipped (361)` · `Tests  1460 passed | 5 skipped (1465)`
- **Issues by user impact:** Blocks-Completion 0 · Data-Loss 0 · Trust-Damage 0 · Friction 2 · Cosmetic 1
- **Coverage:** 3 de 3 jornadas percorridas pelas personas planejadas. 14 linhas Pass, 1 Skipped (fila de um, coberta por teste de integração), 1 Blocked (needs human verify) (desktop real). Ficaram sem percorrer: B-04 (versão trocada entre carregar e clicar), QA com correção (`qa_fixed`), execução refeita (REQ-009), pasta removida pelo fluxo real de Publicação, Firefox e WebKit.
- **Paridade:** agente roteirizado em vez de um agente real; lançador do desktop dublê; login por cookie semeado; GitHub falso; só Chromium 1280 px.
- **Verdict:** not ready — a aba Teste manual cumpre a spec em todas as jornadas percorridas, mas a suíte do `apps/web` continua vermelha (2 testes de `ReviewRetryField`, anteriores a esta Issue) e há 2 atritos e 1 problema cosmético a corrigir.
