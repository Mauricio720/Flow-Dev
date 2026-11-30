---
status: completed
title: Página Notificações, páginas de link e jornada e2e
type: frontend
complexity: medium
---

# Task 06: Página Notificações, páginas de link e jornada e2e

## Visão geral
Entrega a tela: a página pessoal "Notificações" com os estados da §7, as páginas abertas pelos links de confirmação e de desativação, o link no cabeçalho, e a jornada e2e com um fake Resend que liga fila, worker, link e página.

<critical>
- LEIA a spec e as regras do projeto (AGENTS.md/CLAUDE.md, `.claude/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- §7 Estados da página: Sem e-mail → Aguardando confirmação → Confirmado (com interruptores geral, "Esperando você", "Etapa concluída", "Falhas"); aviso "O último e-mail não foi entregue em DD/MM/AAAA HH:MM" nos dois últimos (US-05 cen. 3).
- US-01 cen. 1–3: textos "Enviamos um link de confirmação para <e-mail>", "Aguardando confirmação", "E-mail confirmado", "Este link expirou" com o botão "Enviar novo link"; erros de REQ-005 ("Informe um e-mail válido") e REQ-006.
- REQ-020: sem envio configurado, "O envio de e-mails não está configurado neste servidor" e cadastro desabilitado.
- REQ-019, B-06: página pública de desativação pede confirmação; só o POST (mutation) desliga; "Notificações desativadas".
- B-07: confirmação sem login leva ao login e volta ao link.
- NFR-05: rótulos nos campos e interruptores, mensagens anunciadas (`role="status"`/`alert`).
- §9: tela do trabalho e login sem mudança.

## Interfaces
- **Consome:** router `notifications` (`settings.get`, `settings.saveEmail`, `settings.resendConfirmation`, `settings.confirm`, `settings.update`, `unsubscribe`) e `NotificationSettingsView` (task_04); worker `notifications:worker` e `RESEND_API_URL` (task_03).
- **Produz:** rotas `/settings/notifications`, `/settings/notifications/confirm`, `/notifications/unsubscribe`; módulo `apps/web/src/features/notifications/`; link "Notificações" em `ShellHeader.tsx`; fake Resend em `apps/web/e2e/fakeResend/`.

## Mini-tarefas

- [x] **06.1 — Página Notificações (estados, formulário, interruptores, aviso)**
  - **Arquivos:** `apps/web/src/app/settings/notifications/page.tsx` (criar), `apps/web/src/features/notifications/components/*.tsx` e `*.test.tsx` (criar), `ShellHeader.tsx` (alterar)
  - **Testes:** V-13d, V-13e, V-13f
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/notifications` passa; `pnpm --dir apps/web typecheck` sem erros
- [x] **06.2 — Páginas de confirmação e de desativação**
  - **Arquivos:** `apps/web/src/app/settings/notifications/confirm/page.tsx`, `apps/web/src/app/notifications/unsubscribe/page.tsx` (criar), componentes em `features/notifications/` e seus testes, ajuste das rotas públicas no middleware/proxy se necessário
  - **Testes:** V-13g, V-13h, V-13i
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/notifications` passa; `pnpm --dir apps/web typecheck` sem erros
- [x] **06.3 — Fake Resend e worker no ambiente e2e**
  - **Arquivos:** `apps/web/e2e/fakeResend/fakeResendServer.ts` (criar, no molde de `e2e/fakeGithub/`), script do `e2e:prepare` (gravar `RESEND_API_KEY`, `NOTIFICATION_EMAIL_FROM`, `RESEND_API_URL` em `.env.e2e`), `globalSetup.ts` (subir o fake e o worker de notificações)
  - **Testes:** —(infra do V-14; provada na 06.4)
  - **Pronto quando:** `pnpm --dir apps/web e2e:prepare` termina e `.env.e2e` contém as três variáveis apontando para o fake
- [x] **06.4 — Jornada e2e**
  - **Arquivos:** `apps/web/e2e/notifications.spec.ts` (criar)
  - **Testes:** V-14
  - **Pronto quando:** `pnpm --dir apps/web test:e2e e2e/notifications.spec.ts` passa, sem `fixme` nem `skip`; `pnpm --dir apps/web build` verde

## Detalhes de implementação
Siga a skill `nextjs-folder-structure` (rota fina, módulo em `features/notifications/`) e `trpc-nextjs` para consumir o router; espelhe `app/settings/ai-accounts/`. Leia o guia em `node_modules/next/dist/docs/` antes de criar rotas. Para o e2e, siga a skill `e2e-environment` e `.claude/rules/e2e-testing.md` (locators acessíveis, sem credenciais no arquivo). O fake Resend guarda os e-mails recebidos para o teste extrair o link de confirmação.

### Arquivos relevantes
- `apps/web/src/app/settings/ai-accounts/`: molde de página pessoal.
- `apps/web/e2e/fakeGithub/`, `e2e/globalSetup.ts`, `e2e/sessionWorkerSetup.ts`: molde de fake e de worker no e2e.
- `apps/web/DESIGN.md`: orientação visual.

### Arquivos afetados
- `apps/web/src/features/projects/project-shell/components/ShellHeader.tsx`: link "Notificações".

### Decisões relacionadas
- DEC-03 (endereço próprio, separado do login).

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-13d: REQ-020, `configured = false` → mostra "O envio de e-mails não está configurado neste servidor" e o campo e o botão de salvar ficam desabilitados · componente + Vitest
- [x] V-13e: estados da §7: `none` mostra o formulário; `pending` mostra "Aguardando confirmação" com o endereço pendente e "Enviar novo link"; `confirmed` mostra o endereço e os quatro interruptores rotulados · componente + Vitest
- [x] V-13f: US-05 cen. 3, `lastFailureAt = 2026-11-29T14:32` (fuso local) → "O último e-mail não foi entregue em 29/11/2026 14:32"; erro `invalid_email` → "Informe um e-mail válido" · componente + Vitest
- [x] V-13g: B-07, confirmação aberta sem sessão → redireciona ao login com retorno ao link; com sessão e token válido → "E-mail confirmado"; `invalid_link` → "Este link expirou" com "Enviar novo link" · página + Vitest (procedimento simulado)
- [x] V-13h: B-06 / §18, abrir a página de desativação não chama `unsubscribe`; só o clique em confirmar chama, e então aparece "Notificações desativadas" · componente + Vitest
- [x] V-13i: desativação com token inválido → mensagem de link inválido, sem login · componente + Vitest
- [x] V-14: US-01 + US-05, operadora logada abre Notificações, salva o endereço, vê "Aguardando confirmação"; o link capturado do fake Resend abre "E-mail confirmado"; desliga "Falhas", recarrega e o interruptor continua desligado · Playwright + API + Postgres de e2e + worker + fake Resend

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- `pnpm --dir apps/web test`, `typecheck`, `lint` e `build` verdes; e2e V-14 verde.
- Definição de pronto da spec (§24) conferida: `pnpm lint`, `pnpm typecheck`, `pnpm build` no monorepo.

## Registro de execução

- 06.1 / 06.2 (2026-11-30): módulo `apps/web/src/features/notifications/` (componentes, hooks, `notificationsClient.ts`, copy, `server/loadNotificationSettings.ts` e `server/confirmNotificationEmail.ts`), rotas finas `app/settings/notifications/page.tsx`, `app/settings/notifications/confirm/page.tsx` e `app/notifications/unsubscribe/page.tsx`, constantes em `lib/navigation/notificationRoutes.ts`, link "Notificações" em `ShellHeader.tsx`, mocks do tRPC em `src/test/setup.ts` e helpers em `src/test/notifications.ts`. A confirmação roda no servidor (uma execução por abertura do link, sem repetir no strict mode); o desligar só roda no clique (mutation do cliente, página pública sem cabeçalho com "Sair").
- Fora da lista de arquivos, por B-07: `packages/api/src/application/auth/destination.ts` passou a aceitar `/settings/notifications` e o link exato `/settings/notifications/confirm?token=<64 hex>` como destino de retorno do login (sem isso o login devolvia a pessoa a `/projects`); teste novo em `application/auth/auth.test.ts`. Não há middleware/proxy no app, então nenhuma rota pública precisou de ajuste. A tela do trabalho e `auth.ts` não mudaram.
- `pnpm --dir apps/web exec vitest run src/features/notifications` → 4 arquivos / 17 testes passam; `pnpm --dir apps/web typecheck` sem erros; eslint nos arquivos novos sem avisos; `pnpm --dir packages/api exec vitest run src/application/auth/auth.test.ts` → 11 passam.

- 06.3 (2026-11-30): fake Resend em `apps/web/e2e/fakeResend/fakeResendServer.ts` (porta 3198; `POST /emails` com Bearer e `Idempotency-Key`, `GET /__emails` para o teste ler os e-mails, porque o global setup e os specs rodam em processos diferentes); `e2e/notificationWorkerSetup.ts` sobe o `notificationsWorker` com o banco E2E; `globalSetup.ts` sobe o fake e o worker; `fixtures/environment.ts` e `serverEnvironment.ts` passam `RESEND_API_KEY`, `NOTIFICATION_EMAIL_FROM` e `RESEND_API_URL` ao servidor e ao worker; `packages/api/test/e2e/prepareE2eEnvironment.ts` grava as três variáveis (mais `E2E_FAKE_RESEND_PORT`) em `.env.e2e`. `pnpm --dir apps/web e2e:prepare` terminou e `.env.e2e` aponta `RESEND_API_URL=http://127.0.0.1:3198`.
- 06.4: `e2e/notifications.spec.ts` + `e2e/fixtures/fakeResend.ts` (lê o link de confirmação do fake). O desligar usa `click()` e não `uncheck()` porque o interruptor controlado só muda depois da resposta do servidor. `pnpm --dir apps/web test:e2e e2e/notifications.spec.ts` → 1 passed, 0 failed, 0 skipped (o e-mail de confirmação sai pelo worker de verdade, sem rota nova no GitHub falso); `pnpm --dir apps/web build` verde (rotas `/settings/notifications`, `/settings/notifications/confirm` e `/notifications/unsubscribe` listadas).
- Fechamento da tarefa: `pnpm --dir apps/web test` → 151 arquivos / 821 testes passam; `pnpm lint` e `pnpm typecheck` do monorepo sem erros; `pnpm --dir packages/api test` → 175 arquivos / 1114 testes passam (inclui o teste novo de destinos do login); `test/authorization.test.ts` de integração segue verde.
- Fica fora (spec §22 "Sem prova automática"): entrega real pelo Resend e o disparo real das transições por agentes; envio do e-mail de evento após 2 min não é coberto pelo e2e (coberto no despacho, task_03).
