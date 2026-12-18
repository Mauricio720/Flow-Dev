# QA do Flow Dev

Esta árvore guarda jornadas e cenários de uso real do Flow Dev. Os relatórios de sessão registram evidências e veredictos; os arquivos de cenário guardam apenas o estado mais recente.

## Áreas

- `FLOW`: planejamento de uma Issue publicada.
- `ISSUE`: criação e edição de Issues.
- `WORK`: fila e acompanhamento de trabalho atribuído.
- `AUTH`: entrada e retorno ao app depois de perder a sessão.
- `NOTI`: notificações por e-mail (endereço, preferências, desativação e e-mails das etapas).
- `TEST`: aba Teste manual do trabalho (instruções geradas, Produção e Abrir para testar).
- `EXEC`: rota Execução direta com a revisão da execução (escolha do revisor, cartão, bloqueios, Publicação e QA opcional).

## Pontos de entrada

- Aplicação web local: `http://localhost:3000`.
- Inicie o ambiente documentado no README da raiz com `pnpm dev` e use uma conta/repositório de QA próprios.
- Não use dados de produção nem altere o banco diretamente durante uma sessão.

## Ambiente das sessões de notificações (`NOTI`)

O `next dev` da porta 3000 pode pertencer a outro checkout; não o use para as sessões `NOTI`. Use o ambiente E2E do próprio worktree (skill `e2e-environment`):

- `pnpm --dir apps/web e2e:prepare` recria o banco `flow_dev_e2e` e escreve `apps/web/.env.e2e`.
- O servidor sobe em `http://127.0.0.1:3100` com `e2eServerEnvironment()` (`apps/web/e2e/fixtures/serverEnvironment.ts`), que aponta `RESEND_API_URL` para o Resend falso.
- O Resend falso (`apps/web/e2e/fakeResend/fakeResendServer.ts`, porta 3198) guarda em memória o que recebe; `GET http://127.0.0.1:3198/__emails` devolve assunto, HTML, texto e destinatário. Ele é a caixa de entrada das sessões.
- O worker de notificações (`packages/api/src/cli/notificationsWorker.ts`) e o worker de sessões rodam como em `apps/web/e2e/globalSetup.ts`.
- Não existe login pela interface: a pessoa entra com `seed.user()`/`seed.operator()` e o cookie de `signInAs` (`apps/web/e2e/fixtures`). Os trabalhos vêm de `workSeed` e o agente é o roteiro falso de sessão.
- O atraso dos e-mails de etapa é real (2 min). Um e-mail num endereço de verdade exige Resend real e domínio verificado; isso fica com uma pessoa (`blocked-verify`).
- Prova de viabilidade em 2026-11-30: `pnpm --dir apps/web test:e2e e2e/notifications.spec.ts` passou (V-14, Chromium) com o worker de notificações e o Resend falso.

## Evidências

Capturas ficam em `docs/qa/evidence/<data>-<escopo>/` e são ignoradas pelo Git. Relatórios referenciam os caminhos; não inclua tokens, credenciais ou logs brutos.

## Mapeamento conservador de falhas

O relatório da skill de execução não define `Fail` entre os seis estados da matriz, embora use esse nome nas regras de fechamento. Enquanto a skill mantiver esse enum, uma falha não corrigida na sessão fica como `Blocked (human decision)` na matriz, com o bug e a decisão necessária descritos na linha e no relatório. O cenário correspondente permanece `qa_status: fail`, ligado a um bug `open` e `fix_status: pending`. Nunca converta essa falha em `Pass` ou `Skipped`. Use `Fixed` só depois da correção governada e de reteste aprovado; registre então `qa_status: pass`, `fix_status: fixed` e `retest_status: pass`.

## Ambiente das sessões da aba Teste manual (`TEST`)

Também usam o ambiente E2E do próprio worktree (porta 3100), como as sessões `NOTI`:

- `pnpm --dir apps/web e2e:prepare` escreve em `apps/web/.env.e2e` a variável `FLOW_DEV_E2E_DESKTOP_LAUNCHER_LOG`. Com ela, "Abrir para testar" não abre janela nenhuma: o lançador dublê grava uma linha JSON (`folder`, `steps`, `url`) nesse arquivo. É a evidência do clique.
- A sessão de geração é o roteiro falso de sessão: `writeSessionScript(<pasta do clone>, <passos>, "manual_test")`. Os roteiros prontos ficam em `apps/web/e2e/fixtures/manualTestSeed.ts` (`COMPLETE_LAST_TASK`, `MANUAL_TEST_SESSION`). Para os estados de falha, troque o relatório do roteiro: sem arquivo, sem uma seção, maior que 100 KB, ou com bloco de preparo inválido.
- O trabalho vem de `workSeed.approvedWork` + `workSeed.taskSet` e a pasta do clone de `createGitRepository`, ligada em Configurações → "Pasta do clone" (ver `apps/web/e2e/manual-test.spec.ts`).
- O terminal real (gnome-terminal), o VS Code e o navegador padrão abrindo na URL só existem no desktop da operadora: `TEST-open-project-real-desktop` fica com uma pessoa (`blocked-verify`) se a sessão não tiver display.
- Prova de viabilidade em 2026-12-10: `pnpm --dir apps/web test:e2e e2e/manual-test.spec.ts` passou (V-13, Chromium, 1 passed).

## Ambiente das sessões da revisão da execução (`EXEC`)

Também usam o ambiente E2E do próprio worktree (porta 3100):

- O trabalho vem de `workSeed.approvedWork` e a pasta do clone de `createGitRepository`, ligada em Configurações → "Pasta do clone" (ver `apps/web/e2e/direct-execution-review.spec.ts`).
- Os agentes são o roteiro falso de sessão. A sessão da rota usa `writeSessionScript(<clone>, <passos>, "route")`; o revisor de "Outro modelo" usa o propósito `"execution_review"`. Roteiros prontos em `apps/web/e2e/fixtures/directExecutionReviewScripts.ts` (rodada 1 pendente, rodada 2 aprovada). Para os outros estados, troque o relatório do roteiro: `veredito: bloqueada` com uma linha `bloqueado`, tudo `cumprido` na rodada 1, turno sem o bloco `flow-dev-revisao-da-execucao`.
- No modo "Mesmo modelo da execução", o pedido de revisão chega à própria sessão da rota: o roteiro `route` precisa escrever o `revisao.md` e o bloco depois do turno de implementação.
- O laço anda um passo por ciclo do worker de sessões; a tela relê a cada 3 s. Estados intermediários ("rodada 1 · Pendente · Corrigindo") duram 1–2 s com o roteiro falso: confira-os pela conversa e pelo relatório, não pelo cabeçalho.
- Um trabalho do fluxo antigo é uma sessão de execução direta sem linha em `task_execution_reviews` (seed direto no banco E2E, nunca no banco dev).
- Revisor de outro agente de verdade (Codex, Claude real) e o e-mail/Telegram dos avisos EV-23/EV-24 só existem com contas reais: ficam com uma pessoa (`blocked-verify`).
- Prova de viabilidade em 2026-12-17: `pnpm --dir apps/web test:e2e e2e/direct-execution-review.spec.ts` passou (V-12, Chromium, 1 passed).
